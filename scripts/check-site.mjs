// Pre-deploy checks for the static site. No dependencies: node scripts/check-site.mjs
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const root = 'public';
const problems = [];
const html = readFileSync(join(root, 'index.html'), 'utf8');

// Local files referenced by the page exist
for (const [, ref] of html.matchAll(/\s(?:src|href)="([^"]+)"/g)) {
  if (/^(?:[a-z]+:|\/\/|#)/i.test(ref)) continue;
  if (!existsSync(join(root, ref.split(/[?#]/)[0]))) problems.push(`Missing file: ${ref}`);
}

// In-page links point at a real id, and ids are unique
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) problems.push(`Duplicate id: ${id}`);
for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) if (!ids.includes(id)) problems.push(`Broken link: #${id}`);

// Icon paths are not truncated or corrupted
for (const [, d] of html.matchAll(/<path[^>]*\sd="([^"]*)"/g)) {
  if (/[^\d\s.,+\-a-z]/i.test(d)) problems.push(`Corrupt SVG path: ${d.slice(0, 40)}…`);
}

// Scripts parse
const parse = (code, name) => { try { new vm.Script(code, { filename: name }); } catch (e) { problems.push(`${name}: ${e.message}`); } };
[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m, i) => parse(m[1], `inline script ${i + 1}`));
for (const f of readdirSync(join(root, 'js'))) parse(readFileSync(join(root, 'js', f), 'utf8'), f);

// Every line Iniyal says has an up-to-date recording
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(join(root, 'js/guide-lines.js'), 'utf8'), sandbox);
const collect = o => o && typeof o === 'object' ? (o.id && o.text ? [o] : Object.values(o).flatMap(collect)) : [];
const voice = JSON.parse(readFileSync(join(root, 'audio/voice.json'), 'utf8'));
for (const { id, text, steps = [] } of collect(sandbox.window.GUIDE_LINES)) {
  for (const [phrase] of steps) if (!text.includes(phrase)) problems.push(`"${id}" never says "${phrase}"`);
  if (!existsSync(join(root, 'audio', `${id}.mp3`)) || voice[id]?.text !== text) {
    problems.push(`Recording for "${id}" is missing or out of date: run scripts/make-voice.py`);
  } else if (voice[id].words.length !== text.split(' ').length) problems.push(`Word timing for "${id}" is wrong`);
}

for (const f of ['firebase.json', '.firebaserc']) {
  try { JSON.parse(readFileSync(f, 'utf8')); } catch (e) { problems.push(`${f}: ${e.message}`); }
}

if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('Site checks passed.');
