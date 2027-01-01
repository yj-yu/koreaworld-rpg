// Ulsanbawi of Seoraksan: the grids decode, the three peaks stand at their mapped heights, tiles agree on their shared edge, people keep their ground, the baked rock stands on the painted ground
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MID, near, decode, at, domes, skin, rock, paint } from '../public/nature/ulsan-ground.js';
import { assemble, LIMIT, ULSAN, SEOUL, MAISAN, SANBANG, HALLA } from '../public/nature/rock-domes.js';
const run = g => { let r; do r = g.next(); while (!r.done); return r.value; };
const O = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))).origin, read = f => JSON.parse(readFileSync(new URL('../public/data/nature/' + f, import.meta.url)));
const D = decode(read('ulsan-ground.json')), n = 105, xz = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
assert(D.x % 10 === 0 && D.z % 10 === 0, 'on the grid of the terrain'); assert(Math.abs(Math.hypot(MID.ux, MID.uz) - 1) < 1e-3);
for (const [x, z] of [[D.x, D.z], [D.x + D.nx * 10 - 10, D.z + D.nz * 10 - 10]]) assert(near(Math.floor(x / 1000), Math.floor(z / 1000)), 'the tiles hold the whole grid'); assert(!near(129, -70) && !near(131, -69));
// the outline (OpenStreetMap: bare rock, about 409,000 square metres) and the peaks: 873 m in the west, 780 m in the east
let cells = 0, top = 0, west = 0, east = 0; for (let j = 0; j < D.nz; j++) for (let i = 0; i < D.nx; i++) { const x = D.x + i * 10, z = D.z + j * 10, [d, f, c] = at(D, x, z), h = skin(D, x, z), k = domes(x, z); assert(k > .1 && k < 1.1); if (d <= 0) { assert.equal(h, 0); continue; }
  cells++; assert(c >= f && h <= c + 12 && h >= f - 12, `skin ${h} between ${f} and ${c}`); top = Math.max(top, h); const s = (x - MID.x) * MID.ux + (z - MID.z) * MID.uz; if (s < -500) west = Math.max(west, h); if (s > 500) east = Math.max(east, h); }
assert(cells > 3600 && cells < 4500, `${cells} cells of rock`); assert(top > 850 && top < 880 && west > 840 && west > east + 50 && east > 740 && east < 800, `peaks ${west} and ${east} m`);
// people: the top of the stairs with its rail and stone (thread of the hiking courses) keeps its ground, no baked rock within 4 m
{ const [x, z] = xz(38.19413, 128.4745); for (let a = 0; a < 8; a++) assert.equal(rock(D, x + 4 * Math.cos(a * Math.PI / 4), z + 4 * Math.sin(a * Math.PI / 4)), 0, 'summit stone stands free'); }
// tiles: the shared edge agrees, the rock is bare ground, nothing changes outside the outline
const tile = (tx, tz, kind = 1, y = 600) => { const h = new Float32Array(n * n).fill(y), v = new Uint8Array(n * n).fill(kind); paint(D, tx * 1000 - 20, tz * 1000 - 20, n, 10, h, v); return { h, v }; };
const A = tile(131, -70), B = tile(132, -70), C = tile(131, -71);
for (let j = 0; j < n; j++) for (let i = 0; i < 5; i++) { assert.equal(A.h[j * n + 100 + i], B.h[j * n + i], 'seam of two tiles'); assert.equal(A.v[j * n + 100 + i], B.v[j * n + i]); assert.equal(C.h[(100 + i) * n + j], A.h[i * n + j]); }
let bare = 0; A.v.forEach((v, q) => { if (v === 12) bare++; else assert(v === 1 && A.h[q] === 600, 'wood outside the outline stays'); }); assert(bare > 1000, `${bare} points of bare rock in the middle tile`);
// the baked rock: indices, budget, on the outline, far from every other set
const M = run(assemble(read('ulsanbawi-rock.json'))), N = M.p.length / 3; assert(M.p.every(Number.isFinite) && M.i.every(i => i < N)); assert.equal(M.groups.length, 4);
const far = M.groups.reduce((s, g) => s + g.far[1] / 3, 0), most = Math.max(...M.groups.map(g => far + (g.fine[1] - g.far[1]) / 3)); assert(most <= LIMIT, `${most} triangles`);
for (const S of [SEOUL, MAISAN, SANBANG, HALLA]) assert(Math.hypot(ULSAN.at[0] - S.at[0], ULSAN.at[1] - S.at[1]) > ULSAN.seen + S.seen, 'never drawn together with ' + S.file); assert(Math.hypot(ULSAN.at[0] - MID.x, ULSAN.at[1] - MID.z) < 50);
for (const g of M.groups) { let lo = 1e9, hi = -1e9, out = 0; for (let i = g.fine[0]; i < g.fine[0] + g.fine[1]; i++) { const v = M.i[i], x = M.p[v * 3], y = M.p[v * 3 + 1], z = M.p[v * 3 + 2]; lo = Math.min(lo, y); hi = Math.max(hi, y); if (rock(D, x, z) <= 0 && rock(D, x + 12, z) <= 0 && rock(D, x - 12, z) <= 0 && rock(D, x, z + 12) <= 0 && rock(D, x, z - 12) <= 0) out++; }
  assert(lo > 380 && hi < 900 && hi - lo > 150, `${g.k}: ${lo} to ${hi} m`); assert(out < g.fine[1] * .03, `${g.k}: ${out} corners off the rock`); assert.equal(g.solid.length, 0); } // the rim dives under the ground beside the paths
assert(readFileSync(new URL('../public/app-ext/korea-stream.js', import.meta.url), 'utf8').includes("'../nature/ulsan-ground.js'"));
console.log(`[PASS] ulsanbawi: ${cells} cells of rock, peaks ${west.toFixed(0)} and ${east.toFixed(0)} m, at most ${most} triangles`);
