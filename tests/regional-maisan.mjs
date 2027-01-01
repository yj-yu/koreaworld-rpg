// The two rock peaks of Maisan in Jinan: the ground under them, the baked rock, the stairs and what stops a walker fit each other
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MA, rock, soil, tree, foot, paint, near } from '../public/nature/maisan-ground.js';
import { assemble, picture, LIMIT, SEOUL, MAISAN } from '../public/nature/rock-domes.js';

const run = g => { let r; do r = g.next(); while (!r.done); return r.value; };
const O = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))).origin, D = JSON.parse(readFileSync(new URL('../public/data/nature/maisan.json', import.meta.url)));
const at = (lat, lon) => [(lon - O.lon) * O.kx - MA.x, (O.lat - lat) * O.kz - MA.z];

// the summits stand where OpenStreetMap has them, near the published 687.4 and 681.1 m
for (const [lat, lon, h] of [[35.76054, 127.41149, 687.4], [35.76114, 127.41624, 681.1]]) assert(Math.abs(rock(...at(lat, lon)) - h) < 3, `summit ${rock(...at(lat, lon))}`);
assert.equal(rock(144, -120), -1, 'the pass between the peaks stays open');

// a grid as the game has it: tiles that change, ground outside that stays, no hole or needle left of the elevation data
const n = 105, cell = 10, T = new Map();
for (let tx = 36; tx < 40; tx++) for (let tz = 198; tz < 202; tz++) {
  const h = new Float32Array(n * n).fill(480), c = new Uint8Array(n * n).fill(2), was = h.slice(); h[5000] = 704; paint(tx * 1000 - 20, tz * 1000 - 20, n, cell, h, c); was[5000] = 704;
  assert.equal(near(tx, tz), h.some((v, i) => v !== was[i]) || near(tx, tz)); if (!near(tx, tz)) assert(h.every((v, i) => v === was[i]), `tile ${tx},${tz} changes but is not named`); T.set(tx + ',' + tz, h);
}
const H = (x, z) => { x += MA.x; z += MA.z; const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), h = T.get(tx + ',' + tz), u = (x - tx * 1000 + 20) / cell, v = (z - tz * 1000 + 20) / cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return (h[j * n + i] * (1 - a) + h[j * n + i + 1] * a) * (1 - b) + (h[(j + 1) * n + i] * (1 - a) + h[(j + 1) * n + i + 1] * a) * b; };
for (let z = -450; z < 450; z += 10) assert(Math.abs(H(-365.61, z) - H(-365.59, z)) < .5, `seam of two tiles at ${z}`);

// bare rock hides the ground under it, woods and stairs stand on the ground
let bare = 0, over = 0, woods = 0, off = 0;
for (let x = -330; x < 400; x += 7) for (let z = -300; z < 200; z += 7) { const y = rock(x, z); if (y < 0) continue; if (tree(x, z) > .9) { woods++; off += Math.abs(H(x, z) - y) > 6; } if (soil(x, z) > 0 || y < foot(x, z)[1] + 5) continue; bare++; over += H(x, z) > y - 1; }
assert(off < woods * .08, `${off} of ${woods} places in the woods are off the rock`); assert(woods > 100 && bare > 2000 && over < bare * .02, `${over} of ${bare} places show ground through the rock`);

// the mesh: indices, budget, no lone spikes over the rock
const M = run(assemble(D)), N = M.p.length / 3; assert(M.p.every(Number.isFinite) && M.i.every(i => i < N));
const far = M.groups.reduce((s, g) => s + g.far[1] / 3, 0), most = Math.max(...M.groups.map(g => far + (g.fine[1] - g.far[1]) / 3)); assert(most <= LIMIT && most < 14000, `${most} triangles`);
for (const g of M.groups) for (const lv of ['fine', 'far']) for (let i = g[lv][0]; i < g[lv][0] + g[lv][1]; i++) { const v = M.i[i]; if (M.k[v * 4 + 3]) continue; const x = M.p[v * 3] - MA.x, z = M.p[v * 3 + 2] - MA.z; let top = -1; for (const [a, b] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6], [5, 5], [-5, 5], [5, -5], [-5, -5]]) top = Math.max(top, rock(x + a, z + b)); assert(M.p[v * 3 + 1] < Math.max(top, foot(x, z)[1]) + 9, `${g.k} ${lv}: spike at ${x | 0},${z | 0}`); }
{ let g = 0, m = 0; for (const G of M.groups) for (let i = G.far[0]; i < G.far[0] + G.far[1]; i++) { m++; g += M.k[M.i[i] * 4 + 1] > 128 && !M.k[M.i[i] * 4 + 3]; } assert(g > m * .01, 'woods are green from afar'); }

// the stairs of OpenStreetMap to the summit of Ammaibong: ground without cliffs, nothing in the way
const stairs = [66, -269, 57, -263, 49, -259, 54, -243, 39, -238, 23, -227, 2, -216, 3, -205, 6, -195, 5, -170, -3, -164, -12, -163, -27, -147, -33, -136, -49, -122, -75, -109, -87, -106, -113, -96];
const inside = (L, x, z) => { let c = false; for (let i = 0, j = L.length - 2; i < L.length; j = i, i += 2) if ((L[i + 1] > z) !== (L[j + 1] > z) && x < (L[j] - L[i]) * (z - L[i + 1]) / (L[j + 1] - L[i + 1]) + L[i]) c = !c; return c; };
for (let i = 2; i < stairs.length; i += 2) for (let t = 0; t <= 1; t += .1) {
  const x = stairs[i - 2] + (stairs[i] - stairs[i - 2]) * t, z = stairs[i - 1] + (stairs[i + 1] - stairs[i - 1]) * t, y = H(x, z);
  for (const g of D.groups) for (const [top, L] of g.solid) if (top > y + .4) assert(!inside(L, x + MA.x, z + MA.z), `a wall of ${top} m stands on the stairs at ${x | 0},${z | 0} (${y.toFixed(1)} m)`);
}
// a walker is stopped at the wall over Tapsa
assert(D.groups[0].solid.some(([top, L]) => top > 440 && inside(L, MA.x - 170, MA.z + 145)));

const G = run(picture(true)), S = run(picture()); assert.equal(G.stone.length, S.stone.length); assert(G.stone.some((v, i) => v !== S.stone[i])); { let m = 0; for (let i = 0; i < G.slope.length; i += 4) m += G.slope[i]; assert(Math.abs(m * 4 / G.slope.length - 127.5) < 1.5, 'the wall is flat from afar'); }
assert(Math.hypot(SEOUL.at[0] - MAISAN.at[0], SEOUL.at[1] - MAISAN.at[1]) > SEOUL.seen + MAISAN.seen, 'the two sets are never drawn together');
console.log(`[PASS] Maisan: ${Math.round(most)} triangles at most, ${D.groups.reduce((s, g) => s + g.solid.length, 0)} outlines, stairs free`);
