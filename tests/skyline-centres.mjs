// Exercise both hand-placed towers and lots that were set back from a road.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decodeChunk, decodeHLOD, encodeChunk, encodeHLOD } from '../src/chunk-format.js';
import { automaticBox, centre, markFittedBlock, moveSkyline, proxyShape } from '../scripts/lib/skyline-lots.mjs';

const decode = bytes => decodeHLOD(Uint8Array.from(bytes).buffer);
const packed = boxes => Buffer.from(encodeHLOD(boxes));
const read = name => readFileSync('public/chunks/' + name);
const map = JSON.parse(read('manifest.json'));
const raw = read('hlod.bin'), blocks = decode(raw);
assert.equal(map.hlod.blocks, blocks.length);
assert.equal(map.stats.hlodBlocks, blocks.length);
assert.equal(map.hlod.bytes, raw.length);
assert.equal(map.stats.hlodBytes, raw.length);
assert.equal(map.stats.initialBootBytes, map.stats.initial3x3Bytes + map.stats.initialTerrainBytes + raw.length);
for (const [key, x, z] of [
  ['8,15#30', 4368.59, 7701.8], ['8,15#106', 4478.03, 7757.25],
  ['8,15#110', 4493.8, 7790.24], ['9,14#333', 4647.55, 7452.61],
  ['0,-1#33', 222.37, -459.67], ['0,-2#163', 173.9, -618.27],
]) {
  const [tile, i] = key.split('#');
  const lot = decodeChunk(read(map.chunks[tile].file)).buildings[i];
  const [cx, cz] = map.hlod.centres[key];
  assert.ok(Math.hypot(cx - x, cz - z) < .02, key);
  // LINA Tower stands in full from afar, so its box is lowered into the model.
  const matches = blocks.filter(b => Math.hypot(b.cx - cx, b.cz - cz) < .02 && (key === '0,-2#163' ? b.h < lot.h : Math.abs(lot.h - b.h) < .06));
  assert.equal(matches.length, 1, 'missing fitted box at ' + key);
  assert.ok(!blocks.some(b => automaticBox(b, lot)), 'second box at the vertex mean of ' + key);
}
assert.deepEqual(map.signMountCm['9,15']['45190,76319'], [20, 20, 0]);

const lot = x => ({ pts: [x-8,40, x+8,40, x+8,52, x-8,52], k: 3, h: 51 });
const box = o => {
  const [cx, cz] = centre(o.pts);
  return { cx, cz, ...proxyShape(o.pts), kind: o.k, h: o.h, r: 47, g: 74, b: 90 };
};
const old = lot(50), next = lot(52), neighbour = lot(80);
const original = box(old), current = box(next), adjacent = box(neighbour);
const adjusted = decode(packed([original, adjacent]));
assert.equal(moveSkyline(adjusted, [{ from: old, to: next.pts }]), 1);
assert.ok(packed(adjusted).equals(packed([current, adjacent])));
assert.equal(moveSkyline(adjusted, [{ from: old, to: next.pts }]), 0);

// Each setback updates coordinates in a Float32Array. Another rounding
// when the parcel is packed must not change the identity of its new box.
const parcel = { ...lot(50.1), pts: Float32Array.from(lot(50.1).pts) };
const shifted = parcel.pts.map((v, i) => i % 2 ? v : v + .1);
const moved = decode(packed([box(parcel)]));
const stored = decodeChunk(encodeChunk(0, 0, [{ ...parcel, pts: shifted }], [])).buildings[0];
assert.equal(moveSkyline(moved, [{ from: parcel, to: shifted }]), 1);
assert.ok(automaticBox(decode(packed(moved))[0], stored), 'setback must use the stored outline');

const work = mkdtempSync(join(tmpdir(), 'skyline-'));
try {
  const before = join(work, 'previous');
  mkdirSync(before);
  const tile = (dir, lots) => writeFileSync(join(dir, 'c_0_0.bin'), Buffer.from(encodeChunk(0, 0, lots, [])));
  const file = join(work, 'hlod.bin'), mf = join(work, 'manifest.json');
  const skyline = list => writeFileSync(file, packed(list));
  const run = (name, ...args) => execFileSync(process.execPath, ['scripts/hlod-' + name + '.mjs', '--dir', work, ...args]);
  const prune = (...args) => run('prune-stale', '--replaced-only', '--before', before, ...args);
  tile(before, [old, neighbour]);
  tile(work, [next, neighbour]);
  for (const alt of [[], [{ ...current, w: current.w + .1 }], [{ ...current, kind: 1 }], [{ ...current, h: 49 }]]) {
    const unchanged = [original, ...alt, adjacent];
    skyline(unchanged);
    prune();
    assert.ok(readFileSync(file).equals(packed(unchanged)), 'keep the only box if the replacement is uncertain');
  }
  // Same index, height, use and vertex count can also mean a different
  // lot after a block has been rebuilt. Keep the old box in that case.
  const rebuilt = lot(68), separate = [original, box(rebuilt), adjacent];
  tile(work, [rebuilt, neighbour]);
  skyline(separate);
  prune();
  assert.ok(readFileSync(file).equals(packed(separate)), 'do not match a different lot by index');
  tile(work, [next, neighbour]);
  const pair = [original, current, adjacent];
  skyline(pair);
  prune('--check');
  assert.ok(readFileSync(file).equals(packed(pair)));
  prune();
  prune();
  assert.ok(readFileSync(file).equals(packed([current, adjacent])));
  const custom = { ...current, cx: 56, r: 119 };
  const list = decode(packed([custom, current, adjacent])), hlod = {};
  markFittedBlock(hlod, list, '0,0#0', next, 56, 46);
  assert.deepEqual(hlod.centres, { '0,0#0': [56, 46] });
  assert.ok(packed(list).equals(packed([custom, adjacent])));
  writeFileSync(mf, JSON.stringify({ hlod }));
  skyline(list);
  run('add-tall');
  const first = readFileSync(mf);
  run('add-tall');
  assert.ok(readFileSync(file).equals(packed(list)));
  assert.ok(readFileSync(mf).equals(first));
  // A recorded centre alone does not prove that a proxy exists.
  skyline([adjacent]);
  run('add-tall');
  assert.ok(readFileSync(file).equals(packed([adjacent, { ...current, r: 128, g: 128, b: 128 }])));
} finally {
  rmSync(work, { recursive: true, force: true });
}
console.log('Fitted and moved skyline boxes, neighbours, dry run, missing replacements and repeat bakes checked');
