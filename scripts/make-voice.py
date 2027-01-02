"""Record Iniyal's lines from public/js/guide-lines.js into public/audio.

Runs on your own computer with Qwen3-TTS, an open-source (Apache 2.0) voice
model. It needs an NVIDIA graphics card. Her voice was designed from a written
description, not copied from a person. The sample in scripts/iniyal-voice.wav
keeps her sounding the same in every line.

Setup, once:
    pip install torch --index-url https://download.pytorch.org/whl/cu126
    pip install qwen-tts faster-whisper lameenc
Then, from the project folder:
    python scripts/make-voice.py                 record everything
    python scripts/make-voice.py --only intro    record just some lines
"""
import argparse
import difflib
import hashlib
import json
import re
import subprocess
from pathlib import Path

import lameenc
import numpy as np
import soundfile as sf
import torch
from faster_whisper import WhisperModel
from qwen_tts import Qwen3TTSModel

HERE = Path(__file__).parent
# Names and terms the model would misread, spelled the way they sound
SOUNDS = {
    "Iniyal": "Ini-yahl", "Thoothukudi": "Toothoo-koody", "Stutzee": "Stutsy",
    "SMAAKER": "Smocker", "Medizura": "Meddi-zoora", "Next JS": "Next J S",
    "AWS": "A W S", "2020": "twenty twenty", "2024": "twenty twenty-four",
    "4.7": "four point seven",
}

parser = argparse.ArgumentParser()
parser.add_argument("--model", default="Qwen/Qwen3-TTS-12Hz-0.6B-Base", help="model name or folder")
parser.add_argument("--voice", type=Path, default=HERE / "iniyal-voice.wav", help="sample of her voice, with a .txt beside it")
parser.add_argument("--takes", type=int, default=4, help="takes per line; the best one is kept")
parser.add_argument("--seed", type=int, default=1, help="change it for a fresh set of takes")
parser.add_argument("--out", type=Path, default=Path("public/audio"))
parser.add_argument("--only", nargs="*", help="record just these ids")
args = parser.parse_args()

dump = ("globalThis.window={};require('./public/js/guide-lines.js');const g=window.GUIDE_LINES;"
        "const all=o=>o&&typeof o==='object'?(o.id&&o.text?[o]:Object.values(o).flatMap(all)):[];"
        "console.log(JSON.stringify(all(g)))")
lines = json.loads(subprocess.run(["node", "-e", dump], capture_output=True, check=True, encoding="utf-8").stdout)

tts = Qwen3TTSModel.from_pretrained(args.model, device_map="cuda:0", dtype=torch.bfloat16, attn_implementation="sdpa")
ears = WhisperModel("base.en", device="cpu", compute_type="int8")
voice = tts.create_voice_clone_prompt(ref_audio=str(args.voice), ref_text=args.voice.with_suffix(".txt").read_text(encoding="utf-8").strip())


def spoken(text):
    return re.sub(rf"\b({'|'.join(map(re.escape, SOUNDS))})(?!\w)", lambda m: SOUNDS[m[0]], text)


def letters(text):
    return re.sub(r"[^a-z0-9]", "", text.lower())


def trim(audio, rate):
    """Cut the silence at both ends, and leave a short, even one."""
    loud = np.flatnonzero(np.abs(audio) > 0.012)
    audio = audio[max(0, loud[0] - rate // 50): loud[-1] + rate // 8].copy()
    fade = np.linspace(0, 1, rate // 100)
    audio[:len(fade)] *= fade
    audio[-len(fade) * 6:] *= np.linspace(1, 0, len(fade) * 6)
    return np.concatenate([np.zeros(rate // 10), audio, np.zeros(rate // 6)]).astype(np.float32)


def pitch(audio, rate):
    """Her typical pitch in Hz, used to drop takes that drift out of character."""
    size, found = rate // 25, []
    for i in range(0, len(audio) - size, size // 2):
        w = audio[i:i + size] - audio[i:i + size].mean()
        if np.sqrt(np.mean(w ** 2)) < .03:
            continue
        near = np.fft.irfft(np.abs(np.fft.rfft(w * np.hanning(size), size * 4)) ** 2)
        low, high = rate // 450, rate // 130
        best = low + int(near[low:high].argmax())
        if near[best] > .5 * near[0]:
            found.append(rate / best)
    return float(np.median(found)) if found else 0.0


def listen(audio, rate):
    """What a speech recogniser hears, as (word, start, end)."""
    at = np.arange(0, len(audio), rate / 16000)
    heard = np.interp(at, np.arange(len(audio)), audio).astype(np.float32)
    parts, _ = ears.transcribe(heard, word_timestamps=True, beam_size=5)
    return [(w.word, w.start, w.end) for p in parts for w in p.words]


def word_starts(text, heard, length):
    """When each word of the text starts, matched letter by letter to what was heard."""
    said, when = "", []
    for word, start, end in heard:
        plain = letters(word)
        when += [start + (end - start) * i / max(1, len(plain)) for i in range(len(plain))]
        said += plain
    words = [letters(spoken(w)) for w in text.split(" ")]
    known_at, known_time = [-1], [0.0]
    for block in difflib.SequenceMatcher(None, "".join(words), said, autojunk=False).get_matching_blocks():
        for i in range(block.size):
            known_at.append(block.a + i)
            known_time.append(when[block.b + i])
    known_at.append(sum(map(len, words)))
    known_time.append(length)
    first = np.cumsum([0] + [len(w) for w in words[:-1]])
    return [round(float(t), 2) for t in np.maximum.accumulate(np.interp(first, known_at, known_time))]


sample, sample_rate = sf.read(args.voice, dtype="float32")
usual = pitch(sample / np.abs(sample).max(), sample_rate)


def decode_singly(decode):
    """Turn clips into sound one at a time, so the graphics card does not run out of memory."""
    def each(clips, **options):
        done = []
        for clip in clips:
            torch.cuda.empty_cache()
            sound, rate = decode([clip], **options)
            done += sound
        return done, rate
    return each


tts.model.speech_tokenizer.decode = decode_singly(tts.model.speech_tokenizer.decode)


def perform(texts):
    """Several takes of several lines at once, which takes about as long as one."""
    say = [spoken(t) for t in texts for _ in range(args.takes)]
    torch.manual_seed(args.seed)
    made, rate = tts.generate_voice_clone(text=say, language=["English"] * len(say), voice_clone_prompt=voice * len(say),
                                          max_new_tokens=50 + 8 * max(len(t.split()) for t in say))
    return [made[i:i + args.takes] for i in range(0, len(made), args.takes)], rate


def best(text, made, rate):
    say, takes = spoken(text), []
    for take, raw in enumerate(made):
        audio = trim(raw / np.abs(raw).max(), rate)
        heard = listen(audio, rate)
        clear = difflib.SequenceMatcher(None, letters(say), letters("".join(w for w, *_ in heard)), autojunk=False).ratio()
        drift = abs(12 * np.log2(max(pitch(audio, rate), 1) / usual))
        pace = len(say.split()) / (len(audio) / rate)
        score = clear - .03 * max(0, drift - 1.5) - .1 * max(0, pace - 3.4) - .1 * max(0, 2 - pace)
        takes.append((score, take, audio, heard))
    score, take, audio, heard = max(takes, key=lambda t: t[0])
    return audio, heard, f"take {take + 1} of {args.takes}, score {score:.2f}"


args.out.mkdir(parents=True, exist_ok=True)
index_file = args.out / "voice.json"
# Recording only some lines keeps the rest as they are
index = json.loads(index_file.read_text(encoding="utf-8")) if args.only and index_file.exists() else {}
wanted = sorted((l for l in lines if not args.only or l["id"] in args.only), key=lambda l: len(l["text"]))
ready = []
for i in range(0, len(wanted), 6):
    group = wanted[i:i + 6]
    takes, rate = perform([l["text"] for l in group])
    ready += [(line, *best(line["text"], made, rate)) for line, made in zip(group, takes)]
    print(f"{len(ready)} of {len(wanted)} lines recorded", flush=True)

for line, audio, heard, note in ready:
    # The same loudness for every line, without clipping the peaks
    speech = np.sqrt(np.mean(audio[np.abs(audio) > .02] ** 2))
    audio = np.tanh(audio * (.16 / speech) * 1.1) / 1.1
    # Loudness 20 times a second, 0 to 9: moves the mouth
    step = rate // 20
    level = np.array([np.sqrt(np.mean(audio[i:i + step] ** 2)) for i in range(0, len(audio), step)])
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(80)
    encoder.set_in_sample_rate(rate)
    encoder.set_channels(1)
    encoder.set_quality(2)
    encoder.silence()
    mp3 = bytes(encoder.encode((audio * 32767).astype(np.int16).tobytes()) + encoder.flush())
    (args.out / f"{line['id']}.mp3").write_bytes(mp3)
    index[line["id"]] = {
        "text": line["text"], "v": hashlib.sha1(mp3).hexdigest()[:8], "words": word_starts(line["text"], heard, len(audio) / rate),
        "level": [int(x) for x in np.clip(level / np.percentile(level, 95) * 9, 0, 9)],
    }
    print(f"{line['id']:<11} {len(audio) / rate:5.1f}s {len(mp3) // 1024:4d} KB  {note} |{''.join(w for w, *_ in heard)}", flush=True)
index_file.write_text(json.dumps(index, separators=(",", ":")), encoding="utf-8", newline="\n")
