// One isolated HDR1 tile covers the three output shapes, chaining and --check.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const cli = fileURLToPath(new URL('../scripts/export-hd-tiles-geojson.mjs', import.meta.url));
const cwd = mkdtempSync(join(tmpdir(), 'hd-export-'));
const run = (...args) => execFileSync(process.execPath, [cli, '--out=out', ...args], { cwd, stdio: 'pipe' });
const read = layer => JSON.parse(gunzipSync(readFileSync(join(cwd, 'out', layer + '.geojson.gz'))));
try {
  const hd = join(cwd, 'public', 'data', 'hd'), chunks = join(cwd, 'public', 'chunks');
  mkdirSync(hd, { recursive: true });
  mkdirSync(chunks);
  writeFileSync(join(chunks, 'manifest.json'), JSON.stringify({ origin: { lon: 127, lat: 38, kx: 100000, kz: 100000 } }));
  writeFileSync(join(hd, 'index.json'), '{"1_-1":1}');
  const values = [
    10, 20, 7,                  // signal
    60, 60, 0, 40, 15,          // crossing, 8 by 3 metres
    0, 0, 10, 0, 501, 111,     // join the first two lane segments only
    10, 0, 20, 0, 501, 111,
    20, 0, 30, 0, 503, 112,
  ];
  const tile = Buffer.alloc(28 + 2 * values.length);
  tile.write('HDR1');
  [0, 1, 0, 1, 0, 3].forEach((count, i) => tile.writeUInt32LE(count, 4 + i * 4));
  values.forEach((v, i) => tile.writeInt16LE(v, 28 + i * 2));
  const input = join(hd, '1_-1.bin');
  writeFileSync(input, tile);
  run();
  assert.deepEqual(read('signals').features[0].geometry, { type: 'Point', coordinates: [127.02001, 38.01998] });
  const lanes = read('lanes').features;
  assert.deepEqual(lanes.map(f => [f.properties.kind, f.properties.type, f.geometry.coordinates.length]),
    [[501, 111, 3], [503, 112, 2]]);
  assert.equal(lanes[0].geometry.type, 'LineString');
  const cross = read('crossings').features[0];
  assert.deepEqual(cross.properties, { length_m: 8, depth_m: 3 });
  assert.equal(cross.geometry.type, 'Polygon');
  const [ring] = cross.geometry.coordinates;
  assert.equal(ring.length, 5);
  assert.deepEqual(ring[0], ring.at(-1));
  run('--check');
  writeFileSync(input, Buffer.concat([tile, Buffer.alloc(1)]));
  assert.throws(() => run('--check'), /tile length 1_-1/);
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
console.log('[PASS] HD tile export, coordinates, lane joins, crossings and invalid length');
