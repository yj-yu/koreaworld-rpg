// node scripts/regional-services/audit-dong-grid.mjs
// Compare HUD labels to the nearest encoded representative point. These
// samples test the game's distance rule, not administrative boundaries.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDongs } from '../../public/app-ext/kr-dongs.js';
import { REGIONS } from '../../public/traffic-ext/bases.js';
import { decodeTerrainOverview } from '../../src/chunk-format.js';
import { detectSeoulDistrictStrict, setSeoulDistricts, setSeoulDistrictBoundaries } from '../../src/districts.js';

const root = new URL('../../public/', import.meta.url);
const read = file => readFileSync(new URL(file, root));
const json = file => JSON.parse(read(file));
const data = json('data/kr-dong-points.json');
const { origin } = json('chunks/manifest.json');
setSeoulDistricts(json('data/world-static.json').districts);
setSeoulDistrictBoundaries(json('data/seoul-district-boundaries.json'));
const hud = createDongs(data);
const raw = Buffer.from(data.p, 'base64');
const names = data.names.map(value => {
  const [i, gu, dong] = value.split('|');
  return [data.sido[i], gu, dong].join('|');
});
const points = [];
for (let i = 0; i < raw.length; i += 6) {
  const y = raw.readUInt16LE(i), x = raw.readUInt16LE(i + 2);
  points.push({ x, y, col: Math.floor(x / 300), row: Math.floor(y / 300),
    name: names[raw.readUInt16LE(i + 4)], index: i });
}

// Use an independent latitude sweep. Restrict only the old comparison to
// the 3x3 neighbourhood. For ties both scans follow row, column, file order.
points.sort((a, b) => a.y - b.y);
function earlier(a, b) {
  return a.row < b.row || (a.row === b.row &&
    (a.col < b.col || (a.col === b.col && a.index < b.index)));
}
function reference(lat, lon) {
  const y = (lat - 33) * 1e4, x = (lon - 124) * 8000;
  const row = Math.trunc(y / 300), col = Math.trunc(x / 300);
  let lo = 0, hi = points.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid].y < y - 380) lo = mid + 1;
    else hi = mid;
  }
  let old = null, exact = null, oldD = 380 ** 2, exactD = oldD;
  for (let i = lo; i < points.length && points[i].y <= y + 380; i++) {
    const p = points[i], d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d >= 380 ** 2) continue;
    if (d < exactD || (d === exactD && earlier(p, exact))) {
      exact = p;
      exactD = d;
    }
    if (Math.abs(p.row - row) <= 1 && Math.abs(p.col - col) <= 1 &&
        (d < oldD || (d === oldD && earlier(p, old)))) {
      old = p;
      oldD = d;
    }
  }
  return [old?.name, exact?.name];
}

const samples = [], changes = [], errors = [];
function probe(source) {
  const stats = { source, skippedSeoul: 0, checked: 0, before: 0, after: 0, added: 0, relabelled: 0, mismatches: 0 };
  samples.push(stats);
  return (x, z, label) => {
    const lat = origin.lat - z / origin.kz, lon = origin.lon + x / origin.kx;
    // Routes from neighbouring provinces also call at stations inside
    // Seoul, where the HUD uses a separate district lookup.
    if (detectSeoulDistrictStrict(lat, lon)) { stats.skippedSeoul++; return; }
    const [old, exact] = reference(lat, lon);
    const hit = hud.at(lat, lon);
    const result = hit && [hit.sido, hit.gu, hit.dong].join('|');
    stats.checked++;
    if (old) stats.before++;
    if (exact) stats.after++;
    if (old !== exact) {
      if (old) stats.relabelled++;
      else stats.added++;
      if (changes.length < 8) changes.push({ source, label, x, z, old, exact });
    }
    if ((result ?? undefined) !== exact) {
      stats.mismatches++;
      if (errors.length < 3) errors.push({ source, x, z, result, exact });
    }
  };
}

const town = probe('towns');
for (const [name, x, z] of json('data/country/towns.json').towns) town(x, z, name);
const stop = probe('regional bus coordinates');
const seen = new Set();
for (const { id } of REGIONS) {
  for (const key of json('bus/' + id + '/index.json')) {
    const tile = json('bus/' + id + '/t_' + key + '.json');
    for (const [x, z, , , name] of tile.s) {
      const coord = x + ',' + z;
      if (seen.has(coord)) continue;
      seen.add(coord);
      stop(x / 10, z / 10, name);
    }
  }
}

// Sample at 1 km steps, skipping water according to the game's coarse
// terrain overview. Avoid extrapolating these grid points to settlements.
const grid = probe('1 km terrain samples');
const map = decodeTerrainOverview(Uint8Array.from(read('data/korea-overview.bin')).buffer);
for (let v = 0; v < map.nz * map.cell; v += 1000) {
  const j = Math.round(v / map.cell), z = map.z0 + v;
  for (let u = 0; u < map.nx * map.cell; u += 1000) {
    const i = Math.round(u / map.cell), x = map.x0 + u;
    if (i >= map.nx || j >= map.nz || map.cover[j * map.nx + i] === 3) continue;
    grid(x, z);
  }
}
console.log({ representatives: points.length });
console.table(samples);
console.table(changes);
assert.deepEqual(errors, [], 'HUD result differs from the strict 380-unit search');
