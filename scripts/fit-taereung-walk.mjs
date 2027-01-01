// Taereung exit 2. OpenStreetMap contributors (ODbL), sidewalk way 810680655
// to crossing node 10301311875, beside Dongil-ro way 1478788847.
// https://www.openstreetmap.org/way/810680655
// The map establishes a route. It does not identify an address or a fixture
// at this footprint. Retire only the estimated house blocking both surfaces.
// Run with --write to apply. To revisit a field survey, --restore --write
// restores the original ring and both archive digests. Default is check only.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';
import { propHostTest } from './lib/carriageway-buildings.mjs';

const root = resolve(import.meta.dirname, '..'), file = name => resolve(root, 'public', name);
const name = 'c_17_-12.bin', path = file('chunks/' + name), inst = file('data/arch-inst/17_-12.bin');
const index = file('data/arch-map/index.json'), digest = b => createHash('sha256').update(b).digest('hex');
const raw = readFileSync(path), { tx, tz, buildings, roads } = decodeChunk(raw);
const b = buildings[349], restore = process.argv.includes('--restore');
assert.deepEqual([tx, tz, b.k, b.hEst, b.h, b.pts.length], [17, -12, 2, 1, 3.5, 8]);
const encode = () => Buffer.from(encodeChunk(tx, tz, buildings, roads));
b.pts.set([8585, -5739.8, 8583.6, -5745.8, 8586.2, -5746.4, 8588, -5740.2]);
const original = encode();
assert.equal(digest(original), '4592c717edb41b34c3d2c5890deaffb1edffa39d20ff34253225de0097bfe21f',
  'Review changed Taereung roads or neighbours');
const manifest = JSON.parse(readFileSync(file('chunks/manifest.json')));
assert.equal(manifest.chunks['17,-12'].bytes, raw.length);
assert.ok(!propHostTest(root, manifest.origin)(b.pts), 'Review attached community prop');
const signs = JSON.parse(readFileSync(file('chunks/s_17_-12.json')));
assert.ok(signs.every(([x,z]) => Math.hypot(x-8585.7, z+5743.05) > 16.5), 'Review nearby sign');

// A zero-area ring keeps the slot, record width and all road and building indices.
for (let i = 0; i < b.pts.length; i += 2) b.pts.set([8585.7, -5743], i);
const clear = encode(), out = restore ? original : clear;
assert.ok(raw.equals(original) || raw.equals(clear), 'Review updated Taereung footprint');
const text = readFileSync(index, 'utf8'), ref = JSON.parse(text).chunks[name];
const arch = readFileSync(inst), before = digest(raw), after = digest(out);
assert.equal(ref.chunkSha256, before);
assert.equal(ref.count, buildings.length);
assert.equal(arch.toString('ascii', 0, 4), 'ARCH');
assert.equal(arch.readUInt16LE(14), buildings.length);
assert.equal(arch.toString('hex', 16, 48), before);
assert.equal(arch.length, 48 + 28 * arch.readUInt16LE(12));
for (let i = 48; i < arch.length; i += 28) assert.notEqual(arch.readUInt16LE(i + 26), 349);
if (before !== after) {
  assert.ok(process.argv.includes('--write') && !process.argv.includes('--check'),
    'Run node scripts/fit-taereung-walk.mjs ' + (restore ? '--restore ' : '') + '--write');
  assert.equal(text.split(before).length, 2);
  for (const p of [path, inst, index]) assert.equal(realpathSync(p), p);
  arch.write(after, 16, 'hex');
  writeFileSync(path, out);
  writeFileSync(inst, arch);
  writeFileSync(index, text.replace(before, after));
}
console.log('Taereung exit 2', restore ? 'original footprint' : 'clear', after);
