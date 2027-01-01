// Rebuild the banks together, starting with the grids in docs/places/seorae.md.
// A second pass over a blended bank would deepen the channel and move the paths.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setHanRiverData } from '../src/hanriver.js';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';
import { BRIDGES, WY } from '../public/nature/banpo.js';
import { editBank, surface } from './lib/han-meter.mjs';
import { gradeSeorae } from './lib/seorae-grade.mjs';
import { editSeoulRoads } from './lib/edit-seoul-roads.mjs';

const [action, source, dest, ...extra] = process.argv.slice(2);
const preview = action === '--preview';
if (!source || extra.length || (preview ? !dest : dest !== undefined || !['--check', '--write'].includes(action))) {
  throw Error('Use --check or --write with the original pair, or --preview INPUT NEW_DIRECTORY for another bank');
}
const data = new URL('../public/', import.meta.url);
setHanRiverData(JSON.parse(readFileSync(new URL('data/han-river.json', data))));
const originals = [
  'ffb6858a8b56ed6bc0075c0d32e8f3997a35b8867630724911c91c88100f9110',
  '2cf00e324ff3fe208c507d51df8020b3bd6136636318e8e2ddc12aab42ce36f5',
];
const banks = originals.map((hash, tx) => {
  const name = 'height_' + tx + '_6.bin';
  const input = readFileSync(join(source, name));
  if (!preview) assert.equal(createHash('sha256').update(input).digest('hex'), hash, 'Check the original ' + name);
  const bank = editBank(Buffer.from(input));
  assert.equal(bank.tile.tx, tx);
  assert.equal(bank.tile.tz, 6);
  assert(input.equals(Buffer.from(bank.encode())), 'Unsupported bank format in ' + name);
  return { ...bank, input, file: preview ? join(dest, name) : new URL('chunks/' + name, data) };
});
// Refit after a change to the levee, never blend twice into a cut channel.
const height = (x, z) => surface(banks[Math.floor(x / 1000)].tile, x, z);
const middle = ([a, b, c, d]) => height((a + c) / 2, (b + d) / 2);
assert(middle(BRIDGES[0]) > WY, 'Start with the uncut ground under Seorae 1');
gradeSeorae(banks);
for (const bridge of BRIDGES) {
  const [x, z, u, v, name] = bridge;
  assert(middle(bridge) < WY && Math.min(height(x, z), height(u, v)) > WY, name);
}
// Two mapped paths share a single apron west of Seorae 2. Their
// default 2.6 m strips left a thin triangle of grass. Only move the
// interior bend between the junctions, estimated from the aerial view.
const pathFile = new URL('chunks/c_1_13.bin', data);
const input = readFileSync(pathFile);
const seoul = preview ? null : editSeoulRoads();
const { tx, tz, buildings, roads } = seoul?.tile(1, 13) ?? decodeChunk(Uint8Array.from(input).buffer);
const pack = () => Buffer.from(encodeChunk(tx, tz, buildings, roads));
assert(tx === 1 && tz === 13 && input.equals(pack()));
const strips = roads.filter(({ c, flags, w, pts: p }) => c === 7 && !flags && Math.abs(w - 2.6) < .01 &&
  Math.hypot(p[0] - 1000.2, p[1] - 6589.3) < .05 && Math.hypot(p[4] - 972.4, p[5] - 6591.1) < .05);
assert.equal(strips.length, 1, 'Check the island path by Seorae 2');
const bend = strips[0].pts;
assert(Math.abs(bend[3] - 6591.3) < .05 && [979.6, 993.8].some(x => Math.abs(bend[2] - x) < .05));
bend[2] = 993.8;
const path = pack();
if (action === '--check') assert(input.equals(path), 'Island path needs refitting');

// Validate both sides of the tile edge before writing either one.
for (const bank of banks) {
  bank.output = Buffer.from(bank.encode());
  if (preview) continue;
  const saved = readFileSync(bank.file);
  bank.done = saved.equals(bank.output);
  if (action === '--check') assert(bank.done, 'Seorae survey differs ' + bank.file);
  else assert(bank.done || saved.equals(bank.input), 'Other changes in ' + bank.file);
}
if (preview) {
  // An independent grade can move the same path. Inspect both candidates
  // before adopting a new pair of inputs. Never write through an old path.
  mkdirSync(dest);
  writeFileSync(join(dest, 'c_1_13.bin'), path, { flag: 'wx' });
  for (const b of banks) writeFileSync(b.file, b.output, { flag: 'wx' });
}
if (action === '--write') for (const b of banks) if (!b.done) writeFileSync(b.file, b.output);
if (seoul) {
  // The building index also identifies its road chunk. School field
  // clearance uses the points of every path, even on an island.
  const write = action === '--write';
  const original = structuredClone(seoul.map);
  seoul.save(write);
  execFileSync(process.execPath, ['scripts/build-playgrounds.mjs', ...(write ? [] : ['--check'])],
    { cwd: new URL('../', import.meta.url), stdio: 'inherit' });
  const current = JSON.parse(readFileSync(new URL('chunks/manifest.json', data)));
  original.playgroundsMeta.inputSum = current.playgroundsMeta.inputSum;
  assert.deepEqual(current, original, 'Review unexpected changes to the map or school fields');
}
console.log('Seorae channel and footbridge landings', banks.map(b => b.output.length));
