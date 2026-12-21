// Check the real audit commands, including the dynamically imported canopy.
// A successful process with zero checked tiles used to mask the omission.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { roadTiles } from '../scripts/lib/road-tiles.mjs';

const [x, z] = WORKER_TABLES[17][6][0];
const root = fileURLToPath(new URL('../', import.meta.url));
const folder = mkdtempSync(join(tmpdir(), 'KOOP station audit '));
const read = f => JSON.parse(readFileSync(join(folder, f), 'utf8'));
const run = (file, ...args) => execFileSync(process.execPath, [file, ...args], {
  cwd: root, encoding: 'utf8', env: { ...process.env, A5CT_OUT: folder },
});
try {
  for (const [name, script] of [['road-terrain', 'scripts/audit-road-terrain.mjs'], ['road-barriers', 'scripts/audit-road-barriers.mjs']]) {
    run(script, '--chunks=' + x + ',' + z, '--json=' + join(folder, name + '.json'));
    const { sum } = read(name + '.json');
    assert.equal(sum.chunks, 1, name);
    if (name === 'road-terrain') assert.ok(sum.roadTris > 0, 'station road mesh was not examined');
  }
  // A missing packaged DEM used to discard every terrain comparison.
  const manifest = JSON.parse(readFileSync(join(root, 'public/chunks/manifest.json'), 'utf8'));
  // The offline worker owns one global message handler per thread.
  // Simulate the two failures through the same reader, before decoding.
  let dropNeighbour = false;
  const missing = await roadTiles(manifest, null, [], {
    chunk(a, b) {
      const key = a + ',' + b;
      if (!manifest.chunks[key] || (dropNeighbour && (a !== x || b !== z))) return null;
      return new ArrayBuffer(1);
    },
    terrain: () => null,
  });
  assert.throws(() => missing(x, z), /Missing terrain tile/);
  assert.equal(missing(90000, 90000), null);
  dropNeighbour = true;
  assert.throws(() => missing(x, z), /Missing road chunk/);
  // A real outer chunk currently lies beyond the authored DEM.
  if (manifest.chunks['43,5'] && !manifest.terrain.tiles.includes('21,2')) {
    const edge = run('scripts/audit-road-terrain.mjs', '--chunks=43,5', '--top=0');
    const { roadTris, skippedTris } = JSON.parse(edge);
    assert.equal(roadTris, 0);
    assert.ok(skippedTris > 0);
    assert.throws(() => run('scripts/audit-road-terrain.mjs', '--chunks=43,5', '--check=0'),
      e => e.status === 1 && /compared no terrain samples/.test(e.stderr));
  }
  assert.throws(() => run('scripts/audit-road-terrain.mjs', '--chunks=90000,90000', '--check=0'),
    e => e.status === 1 && /Requested road chunk not found/.test(e.stderr));
  assert.throws(() => run('scripts/audit-road-barriers.mjs', '--chunks=' + x + ',' + z, '--lod=mid', '--check=0'),
    e => e.status === 1 && /checked no chunks/.test(e.stderr));
  const station = 'c_' + x + '_' + z;
  const buildings = 'scripts/audit-building-defects.mjs';
  run(buildings, '--threads', '1', '--chunks', 'c_' + (x - 1) + '_' + z + ',' + station);
  const { meta } = read('defects.json');
  assert.deepEqual(meta.errors, []);
  assert.equal(meta.ok, 2);
  assert.ok(meta.tris > 0 && meta.buildings > 0);
  // A failed chunk must leave the report useful and fail the command.
  assert.throws(() => run(buildings, '--threads', '1', '--chunks', 'c_90000_90000,' + station),
    e => e.status === 1);
  const partial = read('defects.json').meta;
  assert.equal(partial.ok, 1);
  assert.deepEqual(partial.errors.map(([key]) => key), ['c_90000_90000']);
  console.log('[PASS] Station roads, barriers and building faces measured after a neighbouring tile');
} finally {
  rmSync(folder, { recursive: true, force: true });
}
