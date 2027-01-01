// Sparse release rasters and compatibility with canonical SKSG assets.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { encodeSchoolGround, packSchoolGround } from '../scripts/lib/pack-school-ground.mjs';
import { packedSchoolRaster, copySchoolGround } from '../public/app-ext/campus-ground.js';

const raw = Buffer.alloc(2560008);
raw.write('SKSG');
raw.writeUInt16LE(1600, 4);
raw.writeUInt16LE(10, 6);
const encode = source => inflateRawSync(encodeSchoolGround(deflateRawSync(source)));
assert.equal(encode(raw).length, 5008);
// First and last block, both sides of every word, a dense row and a halo.
for (const point of [0, 63, 64, 65, 1023, 1024, 1599, 1600, 2559999]) raw[8 + point] = point % 10 + 1;
raw.fill(3, 8 + 1600 * 73, 8 + 1600 * 74);
const encoded = encode(raw);
const offset = Buffer.concat([Buffer.alloc(1), encoded]).subarray(1);
const raster = packedSchoolRaster(offset);
assert.equal(raster.blocks.byteLength + raster.masks.byteLength, 10000);
for (const x of [-104, -2, 0, 62, 1021, 1549, 1600]) {
  for (const z of [-2, 0, 73, 1599, 1601]) {
    const actual = new Uint8Array(105 * 105).fill(17), expected = actual.slice();
    for (let j = 0; j < 105; j++) for (let i = 0; i < 105; i++) {
      const a = x + i, b = z + j;
      if (a < 0 || a >= 1600 || b < 0 || b >= 1600) continue;
      expected[i + j * 105] = raw[8 + a + b * 1600] || 17;
    }
    assert.equal(copySchoolGround(raster, x, z, actual, 105), expected.some(v => v !== 17));
    assert.deepEqual(actual, expected);
  }
}
for (const broken of [raw, encoded.subarray(0, 5007), encoded.subarray(0, -1),
  encoded.subarray(0, -64), Buffer.concat([encoded, Buffer.alloc(64)])]) {
  assert.throws(() => packedSchoolRaster(broken));
}
for (const byte of [0, 4, 6, 8]) {
  const bad = Buffer.from(encoded);
  bad[byte] ^= 1;
  assert.throws(() => packedSchoolRaster(bad));
}
assert.throws(() => encodeSchoolGround(deflateRawSync(encoded)));
assert.throws(() => encode(raw.subarray(0, -1)));
raw.fill(10, 8);
assert.equal(encode(raw).length, 2565008);

const root = mkdtempSync(join(tmpdir(), 'koop-school-'));
try {
  const page = join(root, 'index.html');
  mkdirSync(join(root, 'data'));
  writeFileSync(page, '<!doctype html><html lang="ko"></html>');
  const atlas = join(root, 'data', 'korea-atlas.json');
  const keys = process.argv.includes('--all') ? JSON.parse(readFileSync('public/data/korea-atlas.json')).sgTiles : [-1, 0, 0, 1];
  writeFileSync(atlas, JSON.stringify({ sgTiles: keys }));
  // No dist/korea was copied, as in a split R2 deployment.
  const stats = packSchoolGround(root);
  assert.ok(stats.tiles === keys.length / 2 && stats.after < stats.before);
  assert.ok(readFileSync(page, 'utf8').includes('data-sg="' + stats.version + '"'));
  const key = keys[0] + '_' + keys[1] + '.bin';
  const source = readFileSync('public/korea/sg_' + key);
  const file = join(root, 'korea', 'sp' + stats.version + '_' + key);
  assert.deepEqual(readFileSync(file), encodeSchoolGround(source));
  // Regular deployments keep the old file and never modify its bytes.
  const old = join(root, 'korea', 'sg_' + key);
  writeFileSync(old, source);
  writeFileSync(atlas, JSON.stringify({ sgTiles: keys.slice(0, 2) }));
  const single = packSchoolGround(root);
  assert.deepEqual(readFileSync(old), source);
  assert.deepEqual(packSchoolGround(root), single);
  assert.equal(readFileSync(page, 'utf8').match(/ data-sg=/g).length, 1);
  writeFileSync(page, '<html lang="ko"><script type="importmap" data-build="ABC"></script><script>const V={};</script></html>');
  for (const step of ['pack-chunks-v2', 'content-keys', 'app-files']) {
    execFileSync(process.execPath, ['scripts/' + step + '.mjs', root], {
      env: { ...process.env, SPLIT_R2_ASSETS: '1' }
    });
  }
  assert.ok(readFileSync(page, 'utf8').includes('data-sg="' + single.version + '"'));
  console.log('School raster deployment round trip', stats);
} finally {
  rmSync(root, {recursive: true, force: true});
}
