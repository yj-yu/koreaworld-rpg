import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { packGroundClasses, schoolRaster, copySchoolGround } from '../public/app-ext/campus-ground.js';

const dir = new URL('../public/korea/', import.meta.url);
const size = 1600 * 1600;
function check(source) {
  const cache = packGroundClasses(source);
  const bytes = cache.bytes.byteLength + (cache.blocks?.byteLength ?? 0);
  assert.ok(bytes <= source.byteLength);
  if (cache.blocks) assert.notEqual(cache.bytes.buffer, source.buffer);
  const out = new Uint8Array(size);
  const any = copySchoolGround(cache, 0, 0, out, 1600);
  assert.ok(Buffer.from(out.buffer).equals(source.subarray(8)));
  assert.equal(any, out.some(Boolean));
  return bytes;
}

const synthetic = new Uint8Array(size + 8);
synthetic.fill(255, 0, 8);
assert.ok(check(synthetic) < 81000);
for (const q of [0, 63, 64, 1599, 1600, 1601, size - 1]) synthetic[q + 8] = q % 254 + 1;
assert.ok(check(synthetic) < 82000);
let compact;
globalThis.requestIdleCallback = fn => { compact = fn; };
const deferred = schoolRaster(synthetic);
delete globalThis.requestIdleCallback;
assert.equal(deferred.bytes, synthetic);
for (const pass of [0, 1]) {
  if (pass) compact();
  for (const x of [-105, -102, -2, 0, 63, 1598, 1600]) for (const z of [-2, 0, 1598, 1600]) {
    const out = new Uint8Array(105 * 105).fill(241);
    const expected = out.slice();
    let any = false;
    for (let j = 0; j < 105; j++) for (let i = 0; i < 105; i++) {
      if (x+i < 0 || z+j < 0 || x+i >= 1600 || z+j >= 1600) continue;
      const v = synthetic[8 + (z+j) * 1600 + x+i];
      if (v) { expected[j * 105+i] = v; any = true; }
    }
    assert.equal(copySchoolGround(deferred, x, z, out, 105), any);
    assert.deepEqual(out, expected);
  }
}
assert.notEqual(deferred.bytes.buffer, synthetic.buffer);
synthetic.fill(20);
assert.equal(check(synthetic), synthetic.byteLength);

// A quick sample covers the travel route and dense city tiles. --all
// checks every cell against the original satellite rasters.
const files = process.argv.includes('--all')
  ? readdirSync(dir).filter(f => /^sg_.*\.bin$/.test(f))
  : ['0_0', '-1_0', '8_-1', '-8_-1', '-5_17', '-1_28'].map(key => `sg_${key}.bin`);
let raw = 0, kept = 0;
for (const f of files) {
  const source = inflateRawSync(readFileSync(new URL(f, dir)));
  assert.equal(source.length, size + 8);
  kept += check(source);
  raw += source.length;
}
assert.ok(kept < raw / 2);
console.log('School ground cache', { tiles: files.length, cells: files.length * size, raw, kept });
