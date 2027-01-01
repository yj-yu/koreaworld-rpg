// The summit of Hallasan: the cover grid decodes, tiles agree on their shared edge, the lake lies level in the crater, the baked walls stand on the painted ground
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HL, near, decode, rock, rise, fins, paint } from '../public/nature/halla-ground.js';
import { assemble, LIMIT, HALLA, SANBANG } from '../public/nature/rock-domes.js';
const run = g => { let r; do r = g.next(); while (!r.done); return r.value; };
const O = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))).origin, read = f => JSON.parse(readFileSync(new URL('../public/data/nature/' + f, import.meta.url)));
const D = decode(read('halla-ground.json')), n = 105;
assert.equal(D.k.length, D.nx * D.nz); assert(D.x % 10 === 0 && D.z % 10 === 0, 'on the grid of the terrain');
for (const [x, z] of [[D.x, D.z], [D.x + D.nx * 10 - 10, D.z + D.nz * 10 - 10]]) assert(near(Math.floor(x / 1000), Math.floor(z / 1000)), 'the tiles hold the whole grid'); assert(!near(-42, 466) && !near(-39, 463));
{ const x = (126.5333 - O.lon) * O.kx, z = (O.lat - 33.3613) * O.kz; assert(Math.hypot(x - HL.x, z - HL.z) < 5, 'middle of the crater'); }
// the lake (OpenStreetMap: 백록담, about 8,200 square metres) lies north of the middle of the crater, the grass floor round it; wood only lower down
const lake = []; D.k.forEach((v, q) => { if (v === 3) lake.push([D.x + q % D.nx * 10 - HL.x, D.z + Math.floor(q / D.nx) * 10 - HL.z]); });
assert(lake.length > 60 && lake.length < 110, `lake of ${lake.length} cells`); assert(lake.every(([x, z]) => Math.hypot(x, z + 100) < 110)); assert(D.water > 1820 && D.water < 1850);
{ const at = (x, z) => D.k[Math.floor((HL.z + z - D.z) / 10) * D.nx + Math.floor((HL.x + x - D.x) / 10)]; assert.equal(at(-100, 0), 2, 'crater floor is open'); assert.equal(at(900, -900), 0, 'fir wood on the north east slope stays'); }
// rock: on the south and west walls, none in the lake or on the floor
let south = 0, east = 0; D.r.forEach((v, q) => { if (!v) return; const x = D.x + q % D.nx * 10 - HL.x, z = D.z + Math.floor(q / D.nx) * 10 - HL.z; assert(D.k[q] !== 3); if (z > 150 || x < -200) south++; if (x > 500) east++; });
assert(south > 1200 && east < south * .05, `${south} cells of rock on the walls, ${east} in the east`);
for (let i = 0; i < 400; i++) { const x = HL.x - 700 + (i * 37) % 1100, z = HL.z - 300 + (i * 91) % 900, f = fins(x - HL.x, z - HL.z); assert(f >= 0 && f <= 1); const s = rock(D, x, z), up = rise(D, x, z, 1700), tall = rise(D, x, z, 1700, 1); assert(s >= 0 && s <= 1 && up <= 16 && up >= -24 * s - 1e-9 && tall >= up && tall - up <= 37 * s + 1e-9, `rise ${up} ${tall}`); }
// tiles: the shared edge agrees, only wild land changes, the lake is water at one level
const tile = (tx, tz, kind = 1, y = 1800) => { const h = new Float32Array(n * n).fill(y), v = new Uint8Array(n * n).fill(kind); paint(D, tx * 1000 - 20, tz * 1000 - 20, n, 10, h, v); return { h, v }; };
const A = tile(-40, 466), B = tile(-39, 466), C = tile(-40, 467);
for (let j = 0; j < n; j++) for (let i = 0; i < 5; i++) { assert.equal(A.h[j * n + 100 + i], B.h[j * n + i], 'seam of two tiles'); assert.equal(A.v[j * n + 100 + i], B.v[j * n + i]); assert.equal(A.h[(100 + i) * n + j], C.h[i * n + j]); }
assert(A.v.includes(3) && A.v.includes(12) && A.v.includes(2)); A.v.forEach((v, q) => { if (v === 3) assert.equal(A.h[q], Math.fround(D.water)); });
for (const s of [0, 11, 4]) { const t = tile(-40, 466, s); assert(t.v.every(v => v === s) && t.h.every(v => v === 1800), 'roads, fields and anything built stay'); }
// the baked walls: indices, budget, never under the terrain, well away from the other set on the island
const M = run(assemble(read('hallasan-rock.json'))), N = M.p.length / 3; assert(M.p.every(Number.isFinite) && M.i.every(i => i < N)); assert.equal(M.groups.length, 3);
const far = M.groups.reduce((s, g) => s + g.far[1] / 3, 0), most = Math.max(...M.groups.map(g => far + (g.fine[1] - g.far[1]) / 3)); assert(most <= LIMIT, `${most} triangles`);
assert(Math.hypot(HALLA.at[0] - SANBANG.at[0], HALLA.at[1] - SANBANG.at[1]) > HALLA.seen + SANBANG.seen, 'never drawn together with Sanbangsan'); assert(Math.hypot(HALLA.at[0] - HL.x, HALLA.at[1] - HL.z) < 50);
for (const g of M.groups) { let lo = 1e9, hi = -1e9, out = 0; for (let i = g.fine[0]; i < g.fine[0] + g.fine[1]; i++) { const v = M.i[i], x = M.p[v * 3], y = M.p[v * 3 + 1], z = M.p[v * 3 + 2]; lo = Math.min(lo, y); hi = Math.max(hi, y); if (rock(D, x, z) <= 0 && rock(D, x + 12, z) <= 0 && rock(D, x - 12, z) <= 0 && rock(D, x, z + 12) <= 0 && rock(D, x, z - 12) <= 0) out++; }
  assert(lo > 1400 && hi < 1990 && hi - lo > 120, `${g.k}: ${lo} to ${hi} m`); assert(out < g.fine[1] * .01, `${g.k}: ${out} corners off the rock`); assert.equal(g.solid.length, 0); }
assert(readFileSync(new URL('../public/app-ext/korea-stream.js', import.meta.url), 'utf8').includes("'../nature/halla-ground.js'"));
console.log(`[PASS] hallasan: lake of ${lake.length} cells at ${D.water} m, ${south} cells of rock, at most ${most} triangles`);
