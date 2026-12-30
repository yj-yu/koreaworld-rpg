// Driving schools and dog parks: the course has the sizes of the rules and hangs together, nothing on buildings, roads and rails, every kind built on level and on
// rough ground, whatever stands there first
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TILE, decodeTile, tileName } from '../public/grounds/format.js';
import { createStore } from '../public/grounds/store.js';
import { BAY, CORE, HILL, JUNCTION, KINDS, NAMES, ROAD, SPEED, boxOf, pack, unpack } from '../public/grounds/training/format.js';
import { bayOutline, cornersOf, rise } from '../public/grounds/training/course.js';
import * as theme from '../public/grounds/training/theme.js';
import { gridOver, onBuilding, onRail, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { area, fromSegment, inside, placer } from '../scripts/lib/grounds/shapes.mjs';
import { LEAST, covers, course, lengthOf } from '../scripts/lib/grounds/training/course.mjs';
import { fitCourse, waysOf } from '../scripts/lib/grounds/training/fit.mjs';
import { fenceAlong } from '../scripts/lib/grounds/training/dogs.mjs';
import { thing } from '../scripts/lib/grounds/training/school.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const DATA = new URL('../public/data/grounds/', import.meta.url);
const own = { ...theme, build: (s, env, out) => theme.build(s, env, Object.assign(out, { coll: [] })) };
const close = (a, b, e, text = '') => assert(Math.abs(a - b) <= e, `${text} ${a} is not ${b}`);

// ---- the rules: 도로교통법 시행규칙 별표 23, 1의2 ----

assert(2 * ROAD.half >= 7 && ROAD.edge === 3 && ROAD.line >= .1 && ROAD.line <= .15 && ROAD.high >= .1 && ROAD.kerb >= .1);
assert(ROAD.half - ROAD.edge - ROAD.line / 2 >= .25, 'kerb 25 cm or more from the line');
assert(HILL.high >= 1 && HILL.up >= .1 && HILL.up <= .125 && HILL.down >= .065 && HILL.down <= .09 && HILL.wall >= .5);
let most = 0;
let [up, down] = [0, 0];
for (let t = -14; t < 14; t += .1) {
  most = Math.max(most, rise(t));
  up = Math.max(up, (rise(t + .1) - rise(t)) / .1);
  down = Math.max(down, (rise(t) - rise(t + .1)) / .1);
}
close(most, HILL.high, 1e-9);
close(up, HILL.up, 1e-9);
close(down, HILL.down, 1e-9);
assert(JUNCTION.corner >= 4 && JUNCTION.walk === 2 && JUNCTION.before === 2 && JUNCTION.stop === .3 && SPEED === 40);
for (const side of [-1, 1]) {
  const P = bayOutline(side);
  const corner = BAY.corner ** 2 * (1 - Math.PI / 4); // what a rounded corner adds
  close(Math.abs(area(P)), BAY.long * BAY.lane + BAY.bay * BAY.deep + 2 * corner, .08, 'lane and bay');
  assert(inside(0, side * (BAY.lane / 2 + BAY.deep - .1), P) && !inside(0, -side * (BAY.lane / 2 + .1), P));
}
for (const arms of [15, 7, 11, 13, 14]) {
  const P = cornersOf(arms).flat();
  assert(area(P) > 0);
  for (let k = 0; k < 4; k++) {
    const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k];
    assert.equal(inside(c * (CORE - .1), s * (CORE - .1), P), !!(arms >> k & 1), `arm ${k} of ${arms}`);
  }
}

// ---- the course by itself ----

for (const [a, b] of [[LEAST.a, LEAST.plain], [LEAST.a, LEAST.b], [80, 46], [108, LEAST.b], [140, 66]]) {
  const list = course(a, b).map(({ kind, u, v, turn, ...more }) => thing(kind, u, v, turn, more));
  const what = `${a} by ${b}`;
  const rects = covers(a, b);
  const paved = list.filter(t => /road|bend|core|hill|bay/.test(t.kind));
  for (const t of paved) {
    const at = placer(t);
    for (const [u, v] of gridOver({ long: t.w - .4, wide: t.d - .4 }, 2)) {
      const [x, z] = at(u, v);
      if (t.kind === 'bay' && v < -BAY.lane / 2) continue; // its box is wide on both sides
      if (t.kind === 'bend' && Math.hypot(u + t.w / 2, v - t.d / 2) < 4) continue; // inside of the bend
      if (t.kind === 'core' && !inside(u, v, cornersOf(t.arms).flat())) continue;
      assert(rects.some(([p, q, s, e]) => x > p - .3 && x < q + .3 && z > s - .3 && z < e + .3), `${what}: ${t.kind} at ${x.toFixed(1)}, ${z.toFixed(1)} lies off the ground it was given`);
    }
  }
  // each end of a road meets the next piece
  const ends = paved.flatMap(t => {
    const at = placer(t);
    if (t.kind === 'bend') return [at(-t.w / 2, t.d / 2 - ROAD.turn), at(-t.w / 2 + ROAD.turn, t.d / 2)];
    if (t.kind === 'core') return [0, 1, 2, 3].filter(k => t.arms >> k & 1).map(k => at(...[[CORE, 0], [0, CORE], [-CORE, 0], [0, -CORE]][k]));
    return t.kind === 'bay' ? [] : [at(-t.w / 2, 0), at(t.w / 2, 0)];
  });
  for (const p of ends) assert.equal(ends.filter(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < .02).length, 2, `${what}: a road ends at ${p}`);
  // 40 m between the lines of the straight, no junction on them
  const lines = list.filter(t => t.kind === 'bar' && t.size === .3);
  close(Math.hypot(lines[0].x - lines[1].x, lines[0].z - lines[1].z), SPEED, 1e-6);
  for (const t of list) if (t.kind === 'arm') assert(!(Math.abs(t.z + b / 2) < 1 && t.x - 2.3 < Math.max(...lines.map(l => l.x)) - .2 && t.x + 2.3 > Math.min(...lines.map(l => l.x))), `${what}: a crossing on the straight`);
  assert(b < LEAST.b || lengthOf(list) > 210, `${what}: ${lengthOf(list)} m of road`);
}
const field = [[0, 0], [90, 0], [90, 60], [0, 60]];
const flat = { ring: field, fall: () => 0 };
const best = fitCourse({ ...flat, open: (x, z) => inside(x, z, field) });
assert(best.a >= 74 && best.b >= 46, `${best.a} by ${best.b} on 90 by 60 m`);
assert.equal(fitCourse({ ...flat, open: (x, z) => inside(x, z, field) && Math.abs(x - 45) > 12 }), null, 'none where something stands across');
assert(fitCourse({ ...flat, open: (x, z) => inside(x, z, field) && Math.hypot(x - best.x, z - best.z - 12) > 5 }), 'a house may stand within the loop');
assert.equal(waysOf(field).length, 2);

// a fence is cut at its lock and where one stands already
const fence = fenceAlong([0, 0], [30, 0], [{ x: 12, z: 0 }], () => true, x => x > 24);
close(fence.reduce((s, t) => s + t.long, 0), 24 - 2.7, .8);
for (const t of fence) assert(t.long <= 10.3 && Math.abs(t.x - 12) >= t.long / 2 + 1.1 && t.x + t.long / 2 < 24.3);

// ---- all rows ----

const tiles = JSON.parse(readFileSync(new URL('index.json', DATA))).groups.training;
const all = [];
for (let i = 0; i < tiles.length; i += 2) {
  const keys = new Set();
  for (const row of decodeTile(new Uint8Array(readFileSync(new URL(tileName('training', tiles[i], tiles[i + 1]), DATA))))) {
    const s = unpack(row, tiles[i] * TILE + row[0] / 10, tiles[i + 1] * TILE + row[1] / 10);
    assert.deepEqual(pack(s), row.slice(2), 'a row comes back');
    assert(!keys.has(s.k), `no two sites have one key: ${s.k}`);
    keys.add(s.k);
    all.push(s);
  }
}
for (const name of NAMES) assert(all.filter(s => s.kind === name).length > 10, name);
for (const s of all) {
  const [w, d] = boxOf(s);
  const at = placer(s);
  for (const [u, v] of gridOver({ long: w, wide: d }, 3)) {
    if (s.kind === 'bay' && v < -BAY.lane / 2) continue;
    if (s.kind === 'core' && !inside(u, v, cornersOf(s.arms).flat())) continue;
    if (s.kind === 'bend' && Math.hypot(u + w / 2, v - d / 2) > ROAD.turn + 4) continue;
    if (s.kind === 'bend' && Math.hypot(u + w / 2, v - d / 2) < ROAD.turn - 4) continue;
    const p = at(u, v);
    assert(!onBuilding(...p) && !onRoad(...p) && !onRail(...p), `${s.kind} at ${s.x}, ${s.z} on a building, road or rail`);
  }
}

// ---- every kind ----

const level = await testEnv({ H: () => 12, day: 200 });
const rough = await testEnv({ H: (x, z) => 20 + .04 * x + .3 * Math.sin(x / 9) * Math.cos(z / 12) });
const tris = {};
for (const kind of Object.keys(KINDS)) {
  const list = all.filter(s => s.kind === kind);
  for (const found of [0, .2, .4, .6, .8, .99].map(t => list[Math.floor(t * list.length)])) {
    for (const env of [level, rough]) {
      const site = { ...found, x: 40, z: -30 };
      const a = checkSite(own, site, env, { high: 6.5, deep: 1.6 });
      assert(a.tris[0] > 0, `${kind} is seen`);
      a.shapes.forEach((g, i) => assert(outward(g) > .98, `${kind}: ${outward(g).toFixed(3)} of side ${i} looks outward`));
      a.tris.forEach((t, i) => { (tris[kind] ||= [0, 0])[i] = Math.max(tris[kind][i], t); });
      if (kind === 'hill') {
        const [, , y, , way, half] = a.ways[0];
        assert(half === ROAD.half && Math.max(...way.map(p => p[1])) + y - env.H(40, -30) > .9, 'one can walk over the hill');
      }
    }
  }
}

// whatever is built first, all of a school and of a dog park comes
for (const kind of ['booth', 'aframe']) {
  for (const middle of all.filter(s => s.kind === kind).slice(0, 5)) {
    const parts = all.filter(s => Math.hypot(s.x - middle.x, s.z - middle.z) < 70);
    for (const list of [parts, [...parts].reverse()]) {
      const solids = [];
      const free = (x, z, r) => !solids.some(P => Math.hypot(P[0][0] - x, P[0][1] - z) < 40 && (inside(x, z, P) || P.some((p, i) => fromSegment(x, z, P.at(i - 1), p) < r + .1)));
      const env = await testEnv({ H: () => 12, free });
      for (const s of list) {
        const coll = [];
        const { tris: n, solids: round } = buildSite({ build: (q, e, out) => theme.build(q, e, Object.assign(out, { coll })) }, s, env);
        assert(n[0] > 0, `${s.kind} at ${s.x}, ${s.z} finds no room beside its neighbours`);
        solids.push(...coll.map(({ pts }) => [0, 2, 4, 6].map(i => [pts[i], pts[i + 1]])), ...round.map(([x, z, r]) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]));
      }
    }
  }
}

// ---- the store ----

const store = createStore('training', unpack, { get: async name => (name.endsWith('.json') ? JSON.parse(readFileSync(new URL(name, DATA))) : new Uint8Array(readFileSync(new URL(name, DATA)))) });
const hill = all.find(s => s.kind === 'hill');
for (let i = 0; i < 2; i++) {
  theme.sites(store, hill.x, hill.z, theme.R);
  await new Promise(r => setTimeout(r, 50));
}
const listed = theme.sites(store, hill.x, hill.z, theme.R);
assert(listed.some(s => s.kind === 'hill') && listed.length > 20);
assert(theme.sites(store, hill.x, hill.z, theme.R).every((s, i) => s === listed[i]), 'the same objects each time');
assert.deepEqual(theme.away(store), []);

console.log(`[PASS] ${all.length} things, most triangles far and near:`, Object.entries(tris).map(([k, t]) => `${k} ${t.join('+')}`).join(', '));
