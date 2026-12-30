// Jamsu Bridge without cars (public/nature/jamsu.js): axis and heights follow the river data, the way for people stays clear, boards have English.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { surveyed, surveyedLower } from '../src/han-survey.js';
import * as J from '../public/nature/jamsu.js';
import { sculpt, CAP } from '../public/nature/kit.js';
import { onLine, RUN } from '../public/sights/banpo.js';
import { walker, crowd, MOST, FROM, TO } from '../public/sights/jamsu.js';

const json = f => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url)));
const p = json('data/han-river.json').packed[13], [D, sA, yA, sa, sb, sB, yB] = p.slice(15);
assert.deepEqual(Object.values(J.AXIS), p.slice(2, 6));
assert.deepEqual(J.ROAD, surveyedLower[13]); assert.deepEqual(J.ABOVE, surveyed[13]);
for (const [s, y] of [[sA, yA], [sa, D], [600, D], [sb, D], [sB, yB]]) assert.ok(Math.abs(J.levelAt(s) - y) < .01, `height at ${s}`);
assert.ok(J.SOUTH > sA && J.NORTH < sB);

const all = J.sites(null, 1620, 5735, 1000), en = json('i18n/en.json');
assert.equal(all.length, 31); assert.equal(new Set(all.map(s => s.k)).size, 31);
assert.equal(J.sites(null, 0, 0, 200).length, 0);
const coll = [], heavy = []; let tris = 0;
for (const s of all) {
  const out = { far: sculpt(), near: sculpt(), coll, solid: (x, z, r, top) => coll.push({ x, z, r, top }), text: t => assert.ok(en[t], t) };
  for (const _ of J.build(s, {}, out));
  heavy.push(out.far.tris + out.near.tris); tris += out.far.tris;
  // Two 34 by 12 cm fork slots on each face, even on a ramp. Count their
  // triangles by size and facing so an inward face cannot hide a pair.
  if (s.k.startsWith('bay')) {
    const { p, v } = out.near.done(s.x, s.z), sides = [0, 0];
    for (let j = 0; j < p.length; j += 9) {
      const w = Math.max(Math.hypot(p[j + 3] - p[j], p[j + 5] - p[j + 2]), Math.hypot(p[j + 6] - p[j], p[j + 8] - p[j + 2]));
      if (Math.abs(w - .34) > .001 || Math.abs(p[j + 7] - p[j + 1] - .12) > .001) continue;
      const i = j / 3 * 4, face = -J.AXIS.uz * v[i] + J.AXIS.ux * v[i + 2];
      if (Math.abs(face) > 125) sides[+(face > 0)]++;
    }
    assert.deepEqual(sides, [60, 60], s.k + ' barrier openings on both sides');
  }
}
// All 31 far pieces share the same pool with the Banpo entrance and furniture.
assert.ok(tris <= 11400, 'bridge far pieces ' + tris);
assert.ok(Math.max(...heavy) < 1500, 'one site ' + Math.max(...heavy)); assert.ok(tris / 31 * 11 < CAP / 3 * .6, 'far parts in view');
// nobody meets anything solid on the run, or on the way of the walkers of the map (0.3 m beside the axis)
const hit = (x, z, m) => coll.some(c => c.pts ? x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m && inside(c.pts, x, z, m) : Math.hypot(x - c.x, z - c.z) < c.r + m);
function inside(P, x, z, m) { for (let i = 0; i < 8; i += 2) { const a = P[i], b = P[i + 1], c = P[(i + 2) % 8], d = P[(i + 3) % 8], L = Math.hypot(c - a, d - b), side = ((c - a) * (z - b) - (d - b) * (x - a)) / L, mid = ((c - a) * ((P[1] + P[5]) / 2 - b) - (d - b) * ((P[0] + P[4]) / 2 - a)) / L; if (side * Math.sign(mid) < -m) return false; } return true; }
for (let s = 192; s <= 1107; s += .5) for (const l of [-1.2, 0, .8]) assert.ok(!hit(...J.at(s, l), .35), `way blocked at ${s}, ${l}`);
for (const l of [-9, 4, 8]) assert.ok(hit(...J.at(J.SOUTH, l), .3), `south end open at ${l}`);
const [x, z] = J.at(RUN.from), q = onLine(RUN.from); assert.ok(Math.hypot(x - q[0], z - q[1]) < .01);
// walkers keep off barriers, posts and columns, do not jump, and stay on the deck
for (let i = 0; i < MOST; i++) for (let t = 0, was = null; t < 1800; t += 1) {
  const w = walker(i, t), p = J.at(w.s, w.l); assert.ok(w.s >= FROM && w.s <= TO && w.l < -2 && w.l > -7);
  if (w.s > 199 && w.s < 1088) assert.ok(!hit(...p, .15), `walker ${i} in something at ${w.s.toFixed(1)}, ${w.l.toFixed(2)}`);
  if (was) assert.ok(Math.hypot(p[0] - was[0], p[1] - was[1]) < 3.6, `walker ${i} jumps`); was = p;
}
assert.ok(crowd(3, 12) < 5 && crowd(18, 5) === MOST && crowd(18, 12, true) < 10);
// the bicycles' way over the deck
const { p: B, y: Y } = J.bikeWay(); assert.equal(B.length, Y.length * 2);
for (let i = 0; i + 3 < B.length; i += 2) for (let k = 0; k < 400; k++) { const x = B[i] + (B[i + 2] - B[i]) * k / 400, z = B[i + 1] + (B[i + 3] - B[i + 1]) * k / 400; if (i > 0) for (const e of [-.9, .9]) assert.ok(!hit(x + e * .934, z - e * .356, .25), `bicycle hits something near ${x.toFixed(0)}, ${z.toFixed(0)}`); }
// every light tube lights the deck below it, in rows the lamp map understands
const { glowSources } = await import('../public/app-ext/street-glow.js'), rows = J.lightRows(), lamps = glowSources([], [], rows, .2);
assert.ok(rows.length > 60 && lamps.length === rows.length); for (const q of lamps) { const s = (q.x - J.AXIS.x) * J.AXIS.ux + (q.z - J.AXIS.z) * J.AXIS.uz; assert.ok(Math.abs(q.y - J.levelAt(s)) < .01 && q.h > 2.5 && q.h < 8.5 && q.k > .1); }
// Banpo Bridge above and the open half of Jamsu Bridge are both lit, though the lamp map keeps one height for a spot (sum of light, mean foot)
{
  const { Scene } = await import('three'), R = await import('../src/hanriver.js'), { buildHanRiverSystem } = await import('../src/han-river-build.js');
  R.setHanRiverData(json('data/han-river.json')); R.setHanWaterShader(json('data/streamer-shaders.json').hanWater); const scene = new Scene(); buildHanRiverSystem(scene, json('chunks/manifest.json').origin);
  const han = scene.userData.hanLamps, src = glowSources([], [[], [], [], han], rows, 1), step = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  assert.ok(han.length > 600 && han.length < 1000, `${han.length} lamps`);
  const light = (x, z, y) => { let g = 0, m = 0; for (const q of src) { const r2 = (q.x - x) ** 2 + (q.z - z) ** 2; if (r2 > q.r * q.r) continue; const e = q.k * (1 - r2 / (q.r * q.r)) ** 2 * (1 + .75 * r2 / (q.h * q.h)) ** -1.5; g += e; m += e * q.y; } const over = y - m / g; return g ? g * (1 - step(6, 13, over)) * step(-6, -2.5, over) / (1 + .3 * g) : 0; };
  const range = (a, b) => Array.from({ length: (b - a) / 4 + 1 | 0 }, (_, i) => a + i * 4);
  for (let s = 340; s <= 860; s += 4) { for (const l of [-8, 8]) assert.ok(light(...J.at(s, l), J.aboveAt(s)) > .3, `Banpo dark at ${s}, ${l}: ${light(...J.at(s, l), J.aboveAt(s))}`); assert.ok(light(...J.at(s, -4), J.levelAt(s)) > .4, `Jamsu dark at ${s}: ${light(...J.at(s, -4), J.levelAt(s))}`); }
  for (const s of [...range(215, 335), ...range(1050, 1100)]) assert.ok(light(...J.at(s, -4), J.levelAt(s)) > .2, `ramp dark at ${s}: ${light(...J.at(s, -4), J.levelAt(s))}`);
}
console.log('jamsu ok:', all.length, 'sites, heaviest', Math.max(...heavy), 'triangles');
