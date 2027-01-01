// Sanbangsan on Jeju: the ground, the baked cliffs and what stops a walker fit each other
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SB, cliff, rock, soil, foot, ground, polar, onto, paint, near } from '../public/nature/sanbang-ground.js';
import { near as nearJeju, paint as paintJeju } from '../public/nature/jeju-ground.js';
import { near as nearHyeongje } from '../public/app-ext/hyeongje-ground.js';
import { assemble, LIMIT, SANBANG, SEOUL, MAISAN } from '../public/nature/rock-domes.js';

const run = g => { let r; do r = g.next(); while (!r.done); return r.value; };
const O = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))).origin, D = JSON.parse(readFileSync(new URL('../public/data/nature/sanbangsan.json', import.meta.url)));
{ const x = (126.31334 - O.lon) * O.kx - SB.x, z = (O.lat - 33.24155) * O.kz - SB.z; assert(Math.hypot(x, z) < 60, 'the ring lies round the mapped summit'); }

// a ring of walls: the edge over the foot everywhere, tall and upright on the sides people see from the road and the sea, no jump at north
for (let b = 0; b < 360; b += 1) {
  const [r0, y0, r1, y1] = cliff(b), n = cliff(b + 1); assert(r1 - r0 > 8 && y0 - y1 > 15, `cliff at ${b}`); assert(Math.abs(n[0] - r0) < 30 && Math.abs(n[2] - r1) < 30, `ring torn at ${b}`);
  if (b > 80 && b < 260) assert((y0 - y1) / (r1 - r0) > 1.2 && y0 - y1 > 100, `wall at ${b}`);
  const [px, pz] = onto(b, 300), [q, r] = polar(px, pz); assert(Math.abs(((q - b + 540) % 360) - 180) < .01 && Math.abs(r - 300) < .01);
}
// ground: hidden under the wall, level with its edge on the crown, untouched far out
let bare = 0, over = 0;
for (let b = 0; b < 360; b += 2) { const [r0, y0, r1, y1] = cliff(b); for (let r = r0 + 1; r < r1 - 1; r += 4) { const [x, z] = onto(b, r); if (soil(x, z) > 0) continue; bare++; over += ground(x, z, 200) > rock(x, z) - 1; } const [x, z] = onto(b, r0 - 14); assert(ground(x, z, 390) >= y0 && ground(x, z, 100) >= y0, `crown at ${b}`); const [u, v] = onto(b, r1 + 2); assert(Math.abs(ground(u, v, 200) - y1) < 4, `foot at ${b}`); }
assert(over < bare * .02, `${over} of ${bare} places show ground through the wall`); assert.equal(ground(...onto(40, SB.r + 5), 77), 77);

const n = 105, T = new Map(); for (let tx = -62; tx < -56; tx++) for (let tz = 477; tz < 483; tz++) { const h = new Float32Array(n * n).fill(150), c = new Uint8Array(n * n).fill(1); paint(tx * 1000 - 20, tz * 1000 - 20, n, 10, h, c); if (!near(tx, tz)) assert(h.every(v => v === 150), `tile ${tx},${tz} changes but is not named`); T.set(tx + ',' + tz, h); assert.equal(nearJeju(tx, tz), near(tx, tz) || nearHyeongje(tx, tz)); }
for (let j = 0; j < n; j++) assert(Math.abs(T.get('-59,479')[j * n + 2] - T.get('-60,479')[j * n + 102]) < .01, 'seam of two tiles');
{ const h = new Float32Array(n * n).fill(150), c = new Uint8Array(n * n).fill(1); paintJeju(-59020, 478980, n, 10, h, c); assert(h.some(v => v !== 150) && c.includes(12)); }

// the mesh: indices, budget, green shrubs, no spikes over the wall
const M = run(assemble(D)), N = M.p.length / 3; assert(M.p.every(Number.isFinite) && M.i.every(i => i < N));
const walls = M.groups.reduce((s, g) => s + g.walls / 3, 0), most = Math.max(M.groups.reduce((s, g) => s + g.far[1] / 3, 0), ...M.groups.slice(0, 3).map(g => walls + (g.fine[1] - g.walls) / 3)); // beside one side the others show their walls only, as in show() of rock-domes.js
 assert(most <= LIMIT, `${most} triangles`);
for (const g of M.groups.slice(0, 3)) { let green = 0; for (let i = g.fine[0]; i < g.fine[0] + g.fine[1]; i++) { const v = M.i[i]; if (M.k[v * 4 + 3]) continue; green += M.k[v * 4 + 1] > 128; const x = M.p[v * 3] - SB.x, z = M.p[v * 3 + 2] - SB.z, [b, r] = polar(x, z), y = M.p[v * 3 + 1], e = r > 12 ? Math.max(...[-2, 0, 2].map(d => cliff(b + d)[1])) : 0; assert(y < e + 14, `${g.k}: spike at bearing ${b | 0}, ${r | 0} m out: ${y} over ${e}`); assert(r < Math.max(...[-2, 0, 2].map(d => cliff(b + d)[2])) + 9, `${g.k}: rock beyond the foot at bearing ${b | 0}`); } assert(green > g.fine[1] * .03 && green < g.fine[1] * .6, `${g.k}: shrubs`); }

const inside = (L, x, z) => { let c = false; for (let i = 0, j = L.length - 2; i < L.length; j = i, i += 2) if ((L[i + 1] > z) !== (L[j + 1] > z) && x < (L[j] - L[i]) * (z - L[i + 1]) / (L[j + 1] - L[i + 1]) + L[i]) c = !c; return c; }, solids = D.groups.slice(0, 3).flatMap(g => g.solid);
for (const g of M.groups.slice(0, 3)) assert(g.walls > 900 && g.walls < g.far[1] * .85, `${g.k} ${g.walls} of ${g.far[1]}: near by only the walls of the coarse level are drawn`);
for (let b = 85; b < 255; b += 5) { const [r0, , r1, y1] = cliff(b), [x, z] = onto(b, (r0 + r1) / 2 - 8); assert(solids.some(([top, L]) => top > y1 + 6 && inside(L, x + SB.x, z + SB.z)), `nothing stops a walker at ${b}`); const [u, v] = onto(b, r1 + 25); assert(!solids.some(([top, L]) => top > y1 && inside(L, u + SB.x, v + SB.z)), `a wall beside the rock at ${b}`); }
for (const s of [SEOUL, MAISAN]) assert(Math.hypot(SANBANG.at[0] - s.at[0], SANBANG.at[1] - s.at[1]) > SANBANG.seen + s.seen, 'the sets are never drawn together');
console.log(`[PASS] Sanbangsan: ${Math.round(most)} triangles at most, ${solids.length} outlines`);
