// The rock islets of Hyeongjeseom off Jeju: the outlines, the ground, the baked rocks and what stops a walker fit each other
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HJ, ROCKS, SHORE, edge, rock, top, outside, paint, near } from '../public/app-ext/hyeongje-ground.js';
import { near as nearJeju, paint as paintJeju } from '../public/nature/jeju-ground.js';
import { assemble, LIMIT, SANBANG } from '../public/nature/rock-domes.js';
import { BEACHES } from '../public/props/beaches-data.js';
import { BEACH_AT } from '../public/props/small-parks.js';

const run = g => { let r; do r = g.next(); while (!r.done); return r.value; };
const O = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))).origin, D = JSON.parse(readFileSync(new URL('../public/data/nature/sanbangsan.json', import.meta.url)));
{ const x = (126.31419 - O.lon) * O.kx - HJ.x, z = (O.lat - 33.20796) * O.kz - HJ.z; assert(edge(ROCKS[0].at, x, z) < -10, 'Otseom stands on its mapped islet'); }
assert(edge([0, 0, 10, 0, 10, 10, 0, 10], 5, 5) === -5 && edge([0, 0, 10, 0, 10, 10, 0, 10], 15, 5) === 5);

// heights as seen in photographs: the block falls from north to south, the peak rises towards the sea
let a = 0, b = 0, south = 0; for (let x = -75; x < 30; x += 1) for (let z = -40; z < 185; z += 1) { const h = rock(x, z); if (z > 85) { a = Math.max(a, h); if (z > 160) south = Math.max(south, h); } else b = Math.max(b, h); }
assert(a > 44 && a < 53 && south < 32, `Otseom ${a}, south end ${south}`); assert(b > 26 && b < 35, `peak of Bonseom ${b}`);
for (const R of ROCKS) { const n = R.at.length / 2; let x = 0, z = 0; for (let i = 0; i < n; i++) { x += R.at[i * 2] / n; z += R.at[i * 2 + 1] / n; } assert(outside(x, 1, z)[0] < 0 && outside(x, top(R, x, z) + 8, z)[0] > 3, 'a rock is solid and ends at its top'); }

// ground: one tile, low, no wood, the sea stays the sea, nothing pierces the rocks
const n = 105; for (let tx = -61; tx < -56; tx++) for (let tz = 482; tz < 486; tz++) {
  const h = new Float32Array(n * n).fill(20), c = new Uint8Array(n * n).fill(1); c[50 * n + 50] = 3; paint(tx * 1000 - 20, tz * 1000 - 20, n, 10, h, c); assert.equal(nearJeju(tx, tz), near(tx, tz));
  if (!near(tx, tz)) { for (let j = 2; j < 102; j++) for (let i = 2; i < 102; i++) assert.equal(h[j * n + i], 20, `tile ${tx},${tz} changes but is not named`); continue; }
  const h2 = h.slice().fill(20), c2 = c.slice().fill(1); c2[50 * n + 50] = 3; paintJeju(tx * 1000 - 20, tz * 1000 - 20, n, 10, h2, c2); assert.deepEqual(h2, h); assert.equal(c[50 * n + 50], 3); assert.equal(h[50 * n + 50], 20);
  let land = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = tx * 1000 - 20 + i * 10 - HJ.x, z = tz * 1000 - 20 + j * 10 - HJ.z; if (edge(SHORE, x, z) > 0 || c[j * n + i] === 3) continue; land++; assert(h[j * n + i] > 0 && h[j * n + i] < 8.5 && c[j * n + i] !== 1); const r = rock(x, z); assert(r < 9 || h[j * n + i] < r, 'ground through a rock'); } assert(land > 250);
}

// the mesh shares the draw of Sanbangsan and its limit whichever islet is fine
const M = run(assemble(D)), G = M.groups.slice(3); assert.deepEqual(G.map(g => g.k), ['otseom', 'bonseom']);
const far = M.groups.reduce((s, g) => s + g.far[1] / 3, 0); for (const g of G) {
  assert(far + (g.fine[1] - g.far[1]) / 3 <= LIMIT); assert(g.far[1] / 3 <= 1000 && Math.hypot(g.x - SANBANG.at[0], g.z - SANBANG.at[1]) < SANBANG.seen / 2); let red = 0, hi = 0;
  for (let i = g.fine[0]; i < g.fine[0] + g.fine[1]; i++) { const v = M.i[i], x = M.p[v * 3] - HJ.x, y = M.p[v * 3 + 1], z = M.p[v * 3 + 2] - HJ.z; hi = Math.max(hi, y); red += M.k[v * 4 + 2] > 200; assert(M.k[v * 4 + 2] > 100, 'dyed as lava or scoria'); assert(outside(x, Math.max(0, y), z)[0] < 6, `${g.k}: spike at ${x | 0},${y | 0},${z | 0}`); }
  assert(g.k === 'otseom' ? !red && hi > 44 : red > g.fine[1] * .4 && hi > 26, `${g.k} ${red} ${hi}`);
}
for (const g of M.groups.slice(0, 3)) for (let i = g.fine[0]; i < g.fine[0] + 3000; i++) { const v = M.i[i]; if (!M.k[v * 4 + 3]) assert.equal(M.k[v * 4 + 2], 0, 'Sanbangsan keeps its own stone'); }
const inside = (L, x, z) => { let c = false; for (let i = 0, j = L.length - 2; i < L.length; j = i, i += 2) if ((L[i + 1] > z) !== (L[j + 1] > z) && x < (L[j] - L[i]) * (z - L[i + 1]) / (L[j + 1] - L[i + 1]) + L[i]) c = !c; return c; }, solid = D.groups.slice(3).flatMap(g => g.solid);
assert(solid.some(([t, L]) => t > 40 && inside(L, HJ.x - 28, HJ.z + 118)) && !solid.some(([, L]) => inside(L, HJ.x - 60, HJ.z - 60)), 'the block stops a walker, the lawn does not');
{ const s = BEACHES.find(q => q[0] === 'hyeongje'); assert(s && s[4].length && s[6].length > 1 && BEACH_AT.some(p => p[0] === s[1][0] && p[1] === s[1][1])); }
console.log(`[PASS] Hyeongjeseom: Otseom ${a.toFixed(0)} m, peak ${b.toFixed(0)} m, far level +${G.reduce((s, g) => s + g.far[1] / 3, 0)} triangles, ${solid.length} outlines`);
