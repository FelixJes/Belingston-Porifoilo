"""Record Iniyal's lines from public/js/guide-lines.js into public/audio.

Runs on your own computer with Kokoro, an open-source (Apache 2.0) voice model.
Setup, once:
    pip install kokoro-onnx lameenc
    Download kokoro-v1.0.onnx and voices-v1.0.bin (about 350 MB) from
    https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
Then, from the project folder:
    python scripts/make-voice.py path/to/model/folder
"""
import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path

import lameenc
import numpy as np
from kokoro_onnx import Kokoro

# Names and terms the model would misread, in phonetic spelling (IPA)
SOUNDS = {
    "Iniyal": "ˈɪnijˌʌl", "Belingston": "bˈɛlɪŋstən", "Thoothukudi": "tˈuːtʊkˌʊdi",
    "Sumanas": "sˈʊmənəs", "Medizura": "mˌɛdɪzˈʊɹə", "Stutzee": "stˈʌtsi",
    "GetX": "ɡɛt ˈɛks", "BLoC": "blˈɑːk", "iOS": "ˌaɪ oʊ ˈɛs",
    "AWS": "ˌeɪ dˌʌbəljuː ˈɛs", "SMAAKER": "smˈɑːkɚ",
    "2020": "twˈɛnti twˈɛnti", "2024": "twˈɛnti twˈɛnti fˈoːɹ",
}
RATE = 24000

parser = argparse.ArgumentParser()
parser.add_argument("model", type=Path, help="folder with the two Kokoro files")
parser.add_argument("--voice", default="af_heart", help="a voice, or a blend such as af_heart+af_bella")
parser.add_argument("--speed", type=float, default=0.95)
parser.add_argument("--out", type=Path, default=Path("public/audio"))
parser.add_argument("--only", nargs="*", help="record just these ids")
args = parser.parse_args()

kokoro = Kokoro(str(args.model / "kokoro-v1.0.onnx"), str(args.model / "voices-v1.0.bin"))
style = sum(kokoro.get_voice_style(v) for v in args.voice.split("+")) / len(args.voice.split("+"))

dump = ("globalThis.window={};require('./public/js/guide-lines.js');const g=window.GUIDE_LINES;"
        "const all=o=>o&&typeof o==='object'?(o.id&&o.text?[o]:Object.values(o).flatMap(all)):[];"
        "console.log(JSON.stringify(all(g)))")
lines = json.loads(subprocess.run(["node", "-e", dump], capture_output=True, check=True, encoding="utf-8").stdout)


def phonetic(text):
    """The model's own reading of the text, with SOUNDS put in where they apply."""
    out = ""
    for piece in re.split(rf"\b({'|'.join(SOUNDS)})\b", text):
        if piece in SOUNDS:
            out += SOUNDS[piece]
            continue
        if piece.startswith("'s"):  # a possessive belongs to the name before it
            out += "z"
            piece = piece[2:]
        if not piece:
            continue
        if piece.strip():
            lead = " " if piece[0] == " " else ""
            tail = " " if piece[-1] == " " else ""
            # Bare punctuation has nothing to pronounce
            said = kokoro.tokenizer.phonemize(piece.strip(), "en-us") if re.search(r"\w", piece) else piece.strip()
            out += lead + said.strip() + tail
        else:
            out += piece
    return out


def trim(audio):
    """Cut the silence the model adds, so pauses are ours to set."""
    loud = np.flatnonzero(np.abs(audio) > 0.01)
    return audio[max(0, loud[0] - 480): loud[-1] + 1400] if len(loud) else audio


def record(text):
    """Sentence by sentence, which gives natural pauses and keeps the word timing close."""
    parts, starts, at = [np.zeros(int(RATE * .12), np.float32)], [], .12
    for sentence in re.split(r"(?<=[.?!]) ", text):
        audio, rate = kokoro.create(phonetic(sentence), voice=style, speed=args.speed, lang="en-us", is_phonemes=True)
        assert rate == RATE
        audio = trim(audio)
        words = sentence.split(" ")
        # Longer words, and words before a comma, take longer to say
        weight = [len(phonetic(w)) + 2 + (5 if w[-1] in ",:" else 0) for w in words]
        share = np.cumsum([0] + weight[:-1]) / sum(weight)
        starts += [round(float(at + s * len(audio) / RATE), 2) for s in share]
        pause = .22 if len(words) < 4 else .34
        parts += [audio, np.zeros(int(RATE * pause), np.float32)]
        at += len(audio) / RATE + pause
    audio = np.concatenate(parts)
    return audio * (.89 / np.abs(audio).max()), starts


args.out.mkdir(parents=True, exist_ok=True)
index_file = args.out / "voice.json"
# Recording only some lines keeps the rest as they are
index = json.loads(index_file.read_text(encoding="utf-8")) if args.only and index_file.exists() else {}
for line in lines:
    if args.only and line["id"] not in args.only:
        continue
    audio, starts = record(line["text"])
    # Loudness 20 times a second, 0 to 9: moves the mouth
    step = RATE // 20
    level = np.array([np.sqrt(np.mean(audio[i:i + step] ** 2)) for i in range(0, len(audio), step)])
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(56)
    encoder.set_in_sample_rate(RATE)
    encoder.set_channels(1)
    encoder.set_quality(2)
    encoder.silence()
    mp3 = bytes(encoder.encode((audio * 32767).astype(np.int16).tobytes()) + encoder.flush())
    (args.out / f"{line['id']}.mp3").write_bytes(mp3)
    index[line["id"]] = {
        "text": line["text"], "v": hashlib.sha1(mp3).hexdigest()[:8], "words": starts,
        "level": [int(x) for x in np.clip(level / np.percentile(level, 95) * 9, 0, 9)],
    }
    print(f"{line['id']:<11} {len(audio) / RATE:5.1f}s {len(mp3) // 1024:4d} KB")
index_file.write_text(json.dumps(index, separators=(",", ":")), encoding="utf-8", newline="\n")
