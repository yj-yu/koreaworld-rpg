// Storm basins, a sewage works and swimming pools must not come back as lakes when the ground tiles are rebuilt, and real ponds must stay.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { decodeTerrainTile, terrainTileCoords } from '../src/chunk-format.js';

execFileSync(process.execPath, ['scripts/drain-dry-basins.mjs', '--check'], { stdio: 'inherit' });

const { origin: O, terrain } = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const cover = (lat, lon) => {
  const x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz, [tx, tz] = terrainTileCoords(x, z);
  const b = fs.readFileSync('public/' + terrain.template.replace('{tx}', tx).replace('{tz}', tz)), t = decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  return t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)];
};
assert.notEqual(cover(37.47579, 126.98253), 3, 'the storm basin at the Sadang crossing is dry');
assert.notEqual(cover(37.50112, 127.07033), 3, 'the Daechi basin is a park');
assert.equal(cover(37.62146, 127.04216), 3, 'the pond of the Dream Forest park is water');
assert.equal(cover(37.54483, 127.03831), 3, 'the lake of Seoul Forest is water');
console.log('[PASS] dry basins are ground, real ponds are water');
