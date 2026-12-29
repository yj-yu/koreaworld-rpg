// One-time release: pass a temporary JSON from junction-survey/import-nodes.py.
// Verification needs only checked-in evidence, game road packs and signals.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { candidates } from './lib/junction-names/catalog.mjs';
import { probe } from './lib/junction-names/graph.mjs';
import { line, read, strip, shipped, directory, release, insert, metadata } from './lib/junction-names/national.mjs';
import { tileOf, encodeTile, tileError } from '../public/traffic-ext/junction-names/codec.js';

const check = process.argv[2] === '--check';
if (!check && !process.argv[2]) throw Error('Specify temporary source JSON or --check');
const { index, tiles } = shipped();
const old = existsSync(release) ? read(release) : [];
if (old.length) strip(tiles, old);
const chunks = read(new URL('../public/chunks/manifest.json', import.meta.url)).chunks;
const source = check ? old.flatMap(r => r.points.map(([id, lon, lat]) => [id, r.ko, lon, lat])) :
  read(pathToFileURL(resolve(process.argv[2])));
const prior = [...tiles.values()].flat();
const rows = candidates(source, prior, tiles, chunks);
const order = (a, b) => a.x - b.x || a.z - b.z;
const key = r => tileOf(r.x, r.z);
const at = probe();
const matched = [];
for (const row of rows.sort((a,b) => key(a).localeCompare(key(b)) || order(a,b))) {
  const hit = at(row.x, row.z);
  if (!hit) continue;
  matched.push({ ...row, lamp: [Math.round(hit.x), Math.round(hit.z)], survey: hit.measured });
}
// Prefer lights retained by the independent NGII survey and closer matches.
// A nearby light inferred by the road graph alone is explicitly recorded.
const dist = r => Math.hypot(r.lamp[0] - r.x, r.lamp[1] - r.z);
matched.sort((a,b) => Number(b.survey) - Number(a.survey) || dist(a) - dist(b) || order(a,b));
const selected = insert(tiles, matched, true);
if (!selected.length) throw Error('Empty release');
if (check && line(selected) !== line(old)) throw Error('Recheck national junctions');
const output = new Map();
for (const id of new Set([...old, ...selected].map(key))) {
  const data = encodeTile(id, tiles.get(id));
  const issue = tileError(data);
  if (issue) throw Error(issue);
  output.set(new URL(id + '.json', directory), data);
}
index.national = metadata(selected);
output.set(new URL('index.json', directory), index);
output.set(release, selected);
for (const [file, data] of output) {
  if (check) {
    if (readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== line(data)) throw Error('Rebuild ' + file);
  } else writeFileSync(file, line(data));
}
console.log('[national plates]', { names: selected.length, tiles: new Set(selected.map(key)).size,
  survey: selected.filter(r => r.survey).length, sources: source.length });
