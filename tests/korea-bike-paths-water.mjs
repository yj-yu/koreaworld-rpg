// Taehwa bike paths off the rendered river (node tests/korea-bike-paths-water.mjs)
// shots-1213-c 1: riders rode over the water at 35.55367,129.30575 and 35.55368,129.30593 (rendered cover 3): the 'taehwa' line traced
// from 40 m WorldCover cells ran over water the runtime terrain draws. scripts/fix-bike-paths-water.mjs moves those points onto the bank
// (scripts/bike-paths-water-fix.json, applied by scripts/bake-regional-bike-paths.mjs).
//  1. data (always): the bake applies the fix (taehwa paths in bike-paths.json are the fix's paths); every taehwa segment middle is over
//     5 m from the OSM river park paths (river-parks.json, e 0), as tests/regional-river-parks (rails on the moved bends: tests/regional-promenades)
//  2. rendered (only with the bake's terrain cover cache raw/terrain-cover): rider positions (0.9 m either side, every 2 m) over rendered
//     water (cover 3) under 1 % (before the fix 10 %); the two reported spots are over 15 m from every taehwa line
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const BP = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/traffic-ext/bike-paths.json'), 'utf8'));
const FIX = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/bike-paths-water-fix.json'), 'utf8'));
const P = BP.rivers.find(r => r.id === 'taehwa').paths;
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return Math.hypot(x - ax - t * dx, z - az - t * dz); };

// 1) data
assert.deepEqual(P, FIX.rivers.taehwa.paths, 'the bake applies the water fix to the taehwa paths');
const rp = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/props/river-parks.json'), 'utf8'));
const osm = rp.rivers.find(r => r.id === 'taehwa').paths.filter(q => q.e === 0).map(q => q.pts);
let minMid = Infinity, km = 0;
for (const p of P) for (let i = 2; i < p.length; i += 2) {
  km += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / 1000;
  for (const q of osm) for (let j = 0; j + 3 < q.length; j += 2) minMid = Math.min(minMid, segD((q[j] + q[j + 2]) / 2, (q[j + 1] + q[j + 3]) / 2, p[i - 2], p[i - 1], p[i], p[i + 1]));
}
console.log(`[info] taehwa: ${P.length} paths, ${km.toFixed(1)} km, ${osm.length} OSM park paths, nearest park path segment middle ${minMid.toFixed(1)} m`);
assert.ok(osm.length > 0, 'river-parks.json has OSM park paths');
assert.ok(km > 10, `taehwa keeps its bank paths (${km.toFixed(1)} km)`);
assert.ok(minMid > 5, `OSM park paths stay over 5 m from the taehwa lines (${minMid.toFixed(2)} m)`);
console.log('[PASS] 1. data: fix applied, clear of the OSM park paths');

// 2) rendered water (only with the bake's terrain cover cache)
const COV = path.join(ROOT, 'raw/terrain-cover');
if (fs.existsSync(COV) && fs.readdirSync(COV).length >= 200) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (u, o) => (/^https?:/.test(String(u)) ? new Response(null, { status: 599 }) : realFetch(u, o));
  const { renderTerrain } = await import('../scripts/lib/render-terrain.mjs');
  const RT = await renderTerrain();
  const tiles = new Set(); for (const p of P) for (let i = 0; i < p.length; i += 2) tiles.add(Math.floor(p[i] / 1000) + ',' + Math.floor(p[i + 1] / 1000));
  for (const k of tiles) { const [tx, tz] = k.split(',').map(Number); await RT.tileOf(tx, tz); }
  let n = 0, w = 0;
  for (const p of P) for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2], az = p[i - 1], bx = p[i], bz = p[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L;
    for (let s = 0; s < L; s += 2) for (const o of [0.9, -0.9]) { n++; const t = s / L; if (RT.coverNow(ax + (bx - ax) * t + nx * o, az + (bz - az) * t + nz * o) === 3) w++; }
  }
  const spots = [[35.55367, 129.30575], [35.55368, 129.30593]].map(([la, lo]) => { const x = (lo - O.lon) * O.kx, z = (O.lat - la) * O.kz; let b = Infinity; for (const p of P) for (let j = 0; j + 3 < p.length; j += 2) b = Math.min(b, segD(x, z, p[j], p[j + 1], p[j + 2], p[j + 3])); return b; });
  console.log(`[info] rider positions over rendered water ${w} of ${n} (${(100 * w / n).toFixed(2)} %), reported spots ${spots.map(d => d.toFixed(1) + ' m').join(', ')} from the lines`);
  assert.ok(w / n < 0.01, `riders stay off the rendered river (${(100 * w / n).toFixed(2)} %)`);
  for (const d of spots) assert.ok(d > 15, `reported water spot is off the lines (${d.toFixed(1)} m)`);
  console.log('[PASS] 2. rendered: riders off the rendered river');
} else console.log('[SKIP] 2. rendered: no terrain cover cache (raw/terrain-cover)');
