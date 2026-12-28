// Seonbichon, Sosuseowon, the Sosu Museum and Museom village: the lecture hall stands on its mapped outline and not on the education hall,
//   every plot has the roof the guide map gives it, collision fits the models, no house stands in another, and the museum court is level
//   (node tests/regional-yeongju-houses.mjs)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { box } from '../scripts/lib/yeongju-houses.mjs';
import * as village from '../scripts/lib/r4-north/seonbichon-outer.mjs';
import * as academy from '../scripts/lib/r4-north/sosu-yard.mjs';
import * as museum from '../scripts/lib/r4-north/sosu-museum.mjs';
import * as brook from '../scripts/lib/r4-north/okgye.mjs';
import * as temple from '../scripts/lib/r4-north/buseoksa.mjs';
import * as museom from '../scripts/lib/r4-north/museom-houses.mjs';
import { COURT, level, near, paint } from '../public/nature/sosu-ground.js';

const rd = f => JSON.parse(fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'));
const { heroLandmarks: heroes, landmarkDemY } = rd('data/world-static.json');
const { origin: O } = rd('chunks/manifest.json'), metas = rd('data/landmarks-meta.json').meta, en = rd('i18n/en.json');
const world = h => [(h.lon - O.lon) * O.kx, (O.lat - h.lat) * O.kz], inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
let walls = 0;
for (const [id, m] of Object.entries({ 'yeongju-seonbichon-outer': village, 'yeongju-sosuseowon-yard': academy, 'yeongju-sosu-museum': museum, 'folk-yeongju-museom-houses': museom, 'yeongju-seonbichon-okgye': brook, 'yeongju-buseoksa-halls': temple })) {
  const hero = heroes.find(h => h.id === id), meta = metas.find(x => x.id === id), s = JSON.parse(JSON.stringify(m.solids())), [x, z] = world(hero);
  // The web loader before terrain arrives and the PC exporter both use this model origin.
  assert.equal(landmarkDemY[id], +m.S.y0.toFixed(2), id + ' ground at the model origin');
  assert.ok(Math.hypot(x - m.S.X, z - m.S.Z) < .2, `${id} is off its place`); assert.ok(en[hero.name], hero.name);
  assert.deepEqual(meta.coll, s.coll); assert.deepEqual(meta.plat ?? [], s.plat); walls += s.coll.length;
  const edge = hero.exclusionPoly.map(([lat, lon]) => { const p = world({ lat, lon }); return [p[0] - x, p[1] - z]; });
  assert.ok(s.coll.every(c => c.pts.every(p => Math.hypot(...p) < meta.r)));
  // the plan of every plot lies inside the edge, so that no map box stays inside a model
  const plans = m === village ? Object.values(m.PLOT) : m === museom ? [...m.COURTS, ...m.TILED, ...m.STRAW] : m === academy || m === temple ? Object.values(m.HALL) : [];
  for (const p of plans) { const b = box(p); assert.ok(inside(edge, b.x - m.S.ox, b.z - m.S.oz), `${id}: ${b.x.toFixed()}, ${b.z.toFixed()} outside the edge`); }
}
// The lecture hall: on the outline south of the long house, 80 m from where it stood in the education hall.
{ const h = heroes.find(q => q.id === 'yeongju-sosuseowon'), [x, z] = world(h), X = x - academy.S.X + academy.S.ox, Z = z - academy.S.Z + academy.S.oz;
  assert.ok(Math.hypot(X - academy.LECTURE.x, Z - academy.LECTURE.z) < .2); const long = box(academy.HALL.jikbang), gate = box(academy.HALL.gate); assert.ok(Z > long.z + 8 && Z < gate.z - 8, 'between the long house and the gate');
  assert.ok(!academy.SCHOOL.some(p => { const b = box(p); return Math.hypot(X - b.x, Z - b.z) < 40; })); assert.ok(Math.abs(metas.find(q => q.id === h.id).ry - Math.PI / 2) < .01, 'long side north to south'); }
// Market houses keep clear of each other and of the village plots.
// The brook: water falls all the way, stays under its banks, over its bed, and off every house; both bridges reach from bank to bank over it.
let water = 0;
for (const R of brook.RUNS) R.forEach(([x, z, y, nx, nz], i) => { water++; if (i) assert.ok(y <= R[i - 1][2] + 1e-6, 'uphill at ' + z); assert.ok(y - brook.S.y(x, z) > .1 && y - brook.S.y(x, z) < 1.2, `depth ${(y - brook.S.y(x, z)).toFixed(2)} at ${z.toFixed()}`);
  for (const b of [...village.MARKET.map(m => m[0]), village.JUKGYERU, ...Object.values(village.PLOT).map(box)]) { const e = x - b.x, g = z - b.z; assert.ok(Math.abs(e * b.ux + g * b.uz) > b.a + 1.8 || Math.abs(g * b.ux - e * b.uz) > b.b + 1.8, 'water in a house at ' + z.toFixed()); } });
for (const B of brook.BRIDGES) { const l = Math.hypot(B.ux, B.uz), ends = [-1, 1].map(k => [B.x + B.ux / l * k * B.l / 2, B.z + B.uz / l * k * B.l / 2]), near = Math.min(...brook.RUNS.flat().map(q => Math.hypot(q[0] - B.x, q[1] - B.z))), w = brook.RUNS.flat().reduce((a, q) => Math.hypot(q[0] - B.x, q[1] - B.z) < Math.hypot(a[0] - B.x, a[1] - B.z) ? q : a);
  assert.ok(near < 2, B.name + ' misses the water'); for (const p of ends) assert.ok(brook.S.y(...p) > w[2] + .6, B.name + ' ends in the bed'); }
// Buseoksa: thirteen roofs, a gate one can walk through on the axis, stairs that climb to every terrace, twin pagodas on both sides of the axis.
{ const s = temple.solids(), stairs = s.plat.filter(p => p.slope); assert.equal(stairs.length, temple.TERRACES.filter(T => T.stair).length); for (const p of stairs) { const [a, kz, , kx] = p.slope, g = Math.hypot(kz, kx); assert.ok(g > .3 && g < .95, 'slope ' + g); }
  const [W, E] = temple.PAGODAS, t = q => (q[0] + 21) * .73 + (q[1] - 5) * .683; assert.ok(t(W) < -6 && t(E) > 6); assert.ok(temple.ROW.length === 4 && Math.abs(t([temple.ROW[2].x, temple.ROW[2].z])) < 3);
  assert.ok(!fs.readFileSync(new URL('../public/data/heritage-kr/s_9_3.json', import.meta.url), 'utf8').includes('석탑",'), 'the registered pagodas have a model of their own'); }
// The museum: two wings that share their corner, on the map outline (565 m2), level with a court whose ground does not come through, inside the edge.
{ const [A, B] = temple.MUSEUM, C = temple.TERRACES.find(T => T.id === 'museum'), q = (p, r) => temple.mu(p, r); assert.ok(Math.abs(4 * A.a * A.b + 4 * B.a * B.b - 4 * A.b * B.b - 565) < 60); assert.ok(Math.abs(A.ux * B.ux + A.uz * B.uz) < 1e-6);
  for (let p = 1; p < 29; p += 2) for (let r = 0; r < 28; r += 2) assert.ok(temple.S.y(...q(p, r)) + temple.S.y0 < C.y + .05, `ground through the court at ${p}, ${r}`);
  for (const c of C.p) assert.ok(inside(temple.EDGE, ...c), 'the museum leaves the edge'); }
// The two large shops of the market have the floor area of the letting notices, 269 and 274 m2 (walls at .95 m or .8 m inside the eaves).
{ const M = village.MARKET, floor = (I, o) => 2 * (M[I[0]][0].a - o) * (Math.hypot(M[I[0]][0].x - M[I.at(-1)][0].x, M[I[0]][0].z - M[I.at(-1)][0].z) + M[I[0]][0].b + M[I.at(-1)][0].b - 2 * o); for (const [I, o] of [[[6, 7, 8], .9], [[14, 15], .8]]) { const f = floor(I, o); assert.ok(f > 245 && f < 285, 'shop of ' + f.toFixed()); } }
const boxes = [...village.MARKET.map(m => m[0]), village.JUKGYERU, ...Object.values(village.PLOT).map(box)], corner = (b, k = .8) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [b.x + b.ux * s * b.a * k - b.uz * t * b.b * k, b.z + b.uz * s * b.a * k + b.ux * t * b.b * k]);
const wings = new Set(['4,5', '9,10', '12,13']); // the two wings of one house
boxes.forEach((a, i) => boxes.forEach((b, j) => { if (j <= i || wings.has(`${i},${j}`) || i > 17) return; const A = corner(a), B = corner(b); assert.ok(!A.some(p => inside(B, ...p)) && !B.some(p => inside(A, ...p)), `houses ${i} and ${j}`); }));
assert.ok(village.STRAW.every(k => village.PLOT[k]) && !['sangjin', 'haeudang', 'seungunjeong', 'jeongsa', 'manjukjae'].some(k => village.STRAW.includes(k)));
// The museum court is level, its banks join the old ground, and only its own tile changes.
for (let i = -1; i <= 1; i += .25) for (let j = -1; j <= 1; j += .25) assert.equal(level(COURT.x + i * COURT.a, COURT.z + j * COURT.b, 240), COURT.y);
assert.equal(level(COURT.x + 60, COURT.z, 240), 240); assert.ok(near(141, 71) && !near(140, 71));
for (const [x, z] of [[COURT.x, COURT.z + 300], [150000, 63500]]) assert.equal(level(x, z, 240), 240);
// The brook runs from one tile into the next: both give the same ground along their seam.
{ const n = 101, tile = z0 => { const H = new Float32Array(n * n).fill(240); paint(141000, z0, n, 10, H); return H; }, A = tile(70000), B = tile(71000); assert.ok(B.some(v => v === Math.fround(COURT.y))); assert.ok(near(141, 70) && near(150, 63) && near(150, 62));
  for (let i = 0; i < n; i++) { assert.equal(A[(n - 1) * n + i], B[i], 'the seam of the tiles'); for (const q of [i * n, i * n + n - 1, (n - 1) * n + i]) assert.equal(B[q], 240); } }
// No pine through a roof: the middle of every hall lies in a circle that keeps the woods off (scripts/yeongju-tree-clear.mjs).
{ const r = spawnSync(process.execPath, [new URL('../scripts/yeongju-tree-clear.mjs', import.meta.url).pathname, '--check'], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr);
  const clear = rd('data/landmark-tree-clear.json').circles.map(([lat, lon, m]) => [...world({ lat, lon }), m]);
  for (const p of Object.values(academy.HALL).concat(academy.SCHOOL)) { const b = box(p), x = b.x - academy.S.ox + academy.S.X, z = b.z - academy.S.oz + academy.S.Z; assert.ok(clear.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2]), `trees in the hall at ${b.x.toFixed()}, ${b.z.toFixed()}`); } }
console.log(`yeongju houses OK: ${walls} walls, ${boxes.length} plots of Seonbichon, lecture hall in its place`);
