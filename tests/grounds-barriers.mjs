// Walls and fences outside Seoul: the rules of the bake on made up places, and every kind built on level and rough ground
import assert from 'node:assert/strict';
import * as theme from '../public/grounds/barriers/theme.js';
import { KINDS, NOTE, decodeBarrier, kindOf, packBarrier } from '../public/grounds/barriers/format.js';
import { held, seasonOf } from '../public/grounds/barriers/earth.js';
import { levels } from '../public/grounds/barriers/lay.js';
import { besideRoads, clearance, piecesOf, runsOf, simplify, createTwins } from '../scripts/lib/grounds/barriers/clip.mjs';
import { fromHouse, fromRoad } from '../scripts/lib/grounds/barriers/around.mjs';
import { withGates } from '../scripts/lib/grounds/barriers/gates.mjs';
import { heightOf, mapped, usual } from '../scripts/lib/grounds/barriers/kinds.mjs';
import { linesOf, middleOf } from '../scripts/lib/grounds/barriers/lines.mjs';
import { lengthOf } from '../scripts/lib/grounds/shapes.mjs';
import { inPoly } from '../scripts/lib/korea-cells.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const near = (a, b, e = .01, text = '') => assert(Math.abs(a - b) <= e, `${text} ${a} is not ${b}`);

// ---- lines ----

const item = (id, points, kind = 'wall', tags = { barrier: kind }) => ({ id, kind, tags, points });
const none = new Set();
const one = linesOf([item('a', [[0, 0], [10, 0]]), item('b', [[20, 5], [10, .1]]), item('c', [[20, 5], [30, 5]])], none);
assert.equal(one.length, 1, 'lines that go on from one another are one');
near(lengthOf(one[0].points), 31.2, .2);
assert.equal(linesOf([item('a', [[0, 0], [10, 0]]), item('b', [[10, 0], [20, 0]], 'fence')], none).length, 2, 'a wall does not go on as a fence');
assert.equal(linesOf([item('a', [[0, 0], [10, 0]]), item('b', [[10, 0], [20, 0]]), item('c', [[10, 0], [10, 9]])], none).length, 3, 'nothing is joined where three meet');
const square = [[0, 0], [20, 0], [20, 20], [0, 20]];
assert.equal(linesOf([item('a', square)], none)[0].points.length, 4, 'an open line stays open');
assert.deepEqual(linesOf([item('a', square)], new Set(['a']))[0].points.at(-1), [0, 0], 'the ring of an area is closed');
const [thin] = linesOf([item('h', [[0, 0], [30, 0], [30, 1.5], [0, 1.5]], 'hedge')], new Set(['h']));
near(lengthOf(thin.points), 30, .1, 'a thin area is one line');
assert(thin.wide > 1.2 && thin.wide < 1.6 && thin.points.every(p => Math.abs(p[1] - .75) < .01));
assert.equal(middleOf(square, 10), null);

// ---- kinds ----

for (const [kind, tags, name] of [
  ['fence', { fence_type: 'chain_link' }, 'chain'], ['fence', { fence_type: 'barbed_wire', material: 'metal' }, 'wire'], ['fence', { material: 'wood' }, 'wood'],
  ['fence', { fence_type: 'railing', material: 'metal' }, 'picket'], ['fence', { fence_type: 'concrete' }, 'concrete'], ['fence', {}, null],
  ['wall', { wall: 'noise_barrier', material: 'glass' }, 'noise'], ['wall', { wall: 'dry_stone' }, 'stone'], ['wall', { material: 'soil' }, null], ['wall', { wall: 'yes', material: 'brick' }, 'brick'],
  ['hedge', {}, 'hedge'], ['guard_rail', { material: 'steel' }, 'rail'], ['city_wall', {}, 'rampart'], ['retaining_wall', { material: 'stone' }, 'retaining'], ['retaining_wall', { material: 'gabion' }, 'gabion'],
]) assert.equal(mapped(kind, tags), name, `${kind} ${JSON.stringify(tags)}`);
assert.deepEqual(['1.5', '.8', '0.5m', '2', '15', '0', 'high', undefined].map(height => heightOf({ height })), [1.5, .8, .5, 2, null, null, null, null]);
for (const setting of ['school', 'public', 'works', 'track', 'flats', 'home', 'shop', 'faith', 'field', 'open']) {
  for (const kind of ['fence', 'wall']) {
    for (const jeju of [false, true]) {
      for (const draw of [0, .5, .7, .99]) {
        const [name, high] = usual(kind, setting, jeju, draw);
        assert(kindOf(name) >= 0 && high >= .9 && high <= 2, `${kind} ${setting}: ${name} ${high}`);
      }
    }
  }
}
assert.equal(usual('wall', 'home', true, 0)[0], 'basalt');
assert.deepEqual(usual('fence', 'school', false, 0), ['picket', 1.5]);

// ---- openings ----

/** Ground of a few roads and houses, as around.mjs answers it. Far south, where no other data lie */
const [X, Z] = [900000, 900000];
const land = ({ roads = [], houses = [], rails = [] }) => {
  const all = {
    roads: roads.map(([ax, az, bx, bz, half = 2, c = 4, bridge = 0]) => ({ ax: X + ax, az: Z + az, bx: X + bx, bz: Z + bz, half, c, bridge })),
    houses: houses.map(P => ({ P: P.map((v, i) => v + (i % 2 ? Z : X)), use: 2, high: 4, x: X + P[0], z: Z + P[1] })),
    rails: rails.map(([ax, az, bx, bz]) => ({ ax: X + ax, az: Z + az, bx: X + bx, bz: Z + bz })),
    spots: [],
  };
  return { at: () => all, near: what => new Set(all[what]) };
};
const moved = P => P.map(([x, z]) => [x + X, z + Z]);
const cut = (points, ground) => {
  const lost = {};
  return { runs: runsOf({ points: moved(points) }, land(ground), { why: () => null, twins: createTwins(), lost }), lost };
};
{
  const { runs, lost } = cut([[0, 0], [60, 0]], { roads: [[30, -40, 30, 40]] });
  assert.equal(runs.length, 2);
  const gate = runs[1].points[0][0] - runs[0].points.at(-1)[0];
  const wide = 2 * clearance({ half: 2, c: 4 });
  assert(gate >= wide - .01 && gate < wide + 1.1, `an opening of ${gate} m for a road of 4 m`);
  assert(runs[0].end && runs[1].start && !runs[0].start && !runs[1].end && lost.opening > 4);
}
{
  const { runs } = cut([[0, 3], [60, 3]], { roads: [[-10, 0, 70, 0]] });
  const by = clearance({ half: 2, c: 4 }) - 3;
  assert.equal(runs.length, 1, 'a wall on the edge of a road stands beside it');
  for (const p of runs[0].points) near(p[1] - Z, 3 + by, .02);
  assert.equal(cut([[0, .5], [60, .5]], { roads: [[-10, 0, 70, 0]] }).runs.length, 0, 'a wall in the middle of a road goes');
  assert.equal(cut([[0, 3], [60, 3]], { roads: [[-10, 0, 70, 0, 2, 4, 1]] }).runs.length, 0, 'what is mapped on a bridge does not stand below it');
}
assert.equal(besideRoads([10, 1, 0, 1], [{ ax: 0, az: 0, bx: 20, bz: 0, half: 2, c: 4 }]), null);
{
  const house = [20, -5, 30, -5, 30, 5, 20, 5];
  const { runs } = cut([[0, 0], [50, 0]], { houses: [house] });
  assert.equal(runs.length, 2);
  near(runs[0].points.at(-1)[0] - X, 20, .6, 'a wall goes up to a house');
  assert.equal(cut([[19, 5.3], [31, 5.3]], { houses: [house] }).runs.length, 0, 'none runs along a house within half a metre');
  assert.equal(cut([[19, 6], [31, 6]], { houses: [house] }).runs.length, 1);
}
assert.equal(cut([[0, 0], [60, 0]], { rails: [[30, -40, 30, 40]] }).runs.length, 2);
assert.equal(simplify([[0, 0], [1, .01], [2, 0], [3, 3]]).length, 3);
for (const long of [5, 36, 36.4, 37, 200]) {
  const all = piecesOf({ points: [[0, 0], [long * .3, 0], [long, 0]], start: true, end: true }, 36);
  near(all.reduce((s, p) => s + lengthOf(p.points), 0), long, 1e-6);
  all.forEach((p, i) => {
    assert(lengthOf(p.points) < 36.6);
    if (i) assert.deepEqual(p.points[0], all[i - 1].points.at(-1), 'pieces go on from one another');
    assert.equal(!!p.start, !i);
    assert.equal(!!p.end, i === all.length - 1);
  });
}

// ---- gates ----

{
  const ring = moved([[0, 0], [40, 0], [40, 30], [0, 30], [0, 0]]);
  const round = piecesOf({ points: ring }, 36).map(p => ({ ...p, notes: 0 }));
  const ground = { roads: [[-30, -8, 80, -8]], houses: [[15, 10, 25, 10, 25, 20, 15, 20]] };
  const { pieces, gates, taken } = withGates(round, land(ground));
  assert.deepEqual([gates, taken], [1, 0]);
  near(round.reduce((s, p) => s + lengthOf(p.points), 0) - pieces.reduce((s, p) => s + lengthOf(p.points), 0), 3.6, .01, 'a gate');
  const ends = pieces.flatMap(p => [p.notes & NOTE.start ? p.points[0] : null, p.notes & NOTE.end ? p.points.at(-1) : null]).filter(Boolean);
  assert.equal(ends.length, 2);
  for (const p of ends) near(p[1], Z, .01, 'the gate opens to the road');
  assert.equal(withGates(round, land({ roads: ground.roads })).gates, 0, 'a yard without a house stays shut');
  assert.equal(withGates(round.slice(1), land(ground)).gates, 0, 'one that is open stays as it is');
}

// ---- rows ----

const sample = { kind: kindOf('brick'), notes: 6, high: 1.45, wide: 0, look: 9, points: [[100.2, 50.1], [110, 55], [130.7, 40]] };
const row = [1155, 500, ...packBarrier(sample, 115.5, 50)];
const back = decodeBarrier(row, 115.5, 50);
back.points.forEach((p, i) => p.forEach((v, k) => near(v, sample.points[i][k], .051)));
assert.deepEqual([back.name, back.notes, back.look, back.wide], ['brick', 6, 9, .22]);
assert(back.points.every(p => Math.hypot(p[0] - 115.5, p[1] - 50) < back.r));

// ---- shapes ----

const [CX, CZ] = [100000, 200000];
const lines = {
  straight: [[-18, 0], [18, 0]],
  bent: [[-14, -6], [-4, 5], [3, 5], [9, -4]],
  short: [[0, 0], [1.6, .4]],
  round: Array.from({ length: 12 }, (_, i) => [6 * Math.cos(i / 2), 6 * Math.sin(i / 2)]),
};
const lands = {
  level: () => 20,
  slope: (x, z) => 60 + .12 * (x - CX) - .08 * (z - CZ),
  steep: (x, z) => 60 + .4 * (x - CX) + .3 * (z - CZ),
  rough: (x, z) => 20 + .8 * Math.sin(x / 9) * Math.cos(z / 11),
};
const most = {};
for (const [where, H] of Object.entries(lands)) {
  for (const day of [15, 120, 200, 300]) {
    const env = await testEnv({ H, day });
    for (const [form, line] of Object.entries(lines)) {
      for (const [kind, { name, high }] of KINDS.entries()) {
        for (const tall of day === 15 ? [high, .3, 5] : [high]) {
          const points = line.map(([x, z]) => [CX + x, CZ + z]);
          const site = decodeBarrier([0, 0, ...packBarrier({ kind, notes: 15, high: tall, look: day % 16, points }, CX, CZ)], CX, CZ);
          const label = `${name} ${tall} m, ${form}, ${where}`;
          const colls = [];
          const own = { ...theme, build: (s, e, out) => theme.build(s, e, Object.assign(out, { coll: colls })) };
          Object.defineProperty(site, 'k', { value: label });
          const built = checkSite(own, site, env, { high: 7, deep: 2.6 });
          most[name] = built.tris.map((n, i) => Math.max(n, most[name]?.[i] || 0));
          if (where === 'level') assert(built.tris[0] >= 8, `${label}: nothing there`);
          // leaves are lit from above on both sides
          built.shapes.forEach((g, i) => assert(outward(g) > (i && name === 'hedge' ? .49 : .99), `${label}: ${outward(g)} of the faces look out`));
          assert.equal(built.texts.length, 0);
          if (tall < .45) assert.equal(colls.length, 0, 'one steps over it');
          else assert.equal(colls.length, 2 * (site.points.length - 1), `${label}: a slab for each straight part`);
          for (const c of colls) {
            assert(c.pts.length === 8 && c.x0 <= c.x1 && c.z0 <= c.z1 && c.top > H((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2));
            const P = [...c.pts];
            assert(P.every((v, i) => (i % 2 ? v >= c.z0 && v <= c.z1 : v >= c.x0 && v <= c.x1)));
          }
        }
      }
    }
  }
}
assert.deepEqual([0, 100, 200, 300, 360].map(seasonOf), [0, 1, 2, 3, 0]);

{
  // on a slope the top of a wall goes down in steps, never below the usual height
  const env = await testEnv({ H: lands.slope });
  const site = decodeBarrier([0, 0, ...packBarrier({ ...sample, points: [[CX - 18, CZ], [CX + 18, CZ]] }, CX, CZ)], CX, CZ);
  const all = levels(site, env);
  assert(all.length > 3 && all.every(q => q.high - q.low < .6));
  near(all.reduce((s, q) => s + q.long, 0), 36, .01);
  // a retaining wall stands over the ground it holds, its face to the lower side
  const wall = { high: 1.2 };
  const p = held({ x: CX, z: CZ, y: 60 }, { ux: 1, uz: 0 }, wall, { H: (x, z) => 60 - (z - CZ) });
  assert(p.top >= 61.7 && p.foot < 58.5 && p.side === 1);
  assert.equal(held({ x: CX, z: CZ, y: 60 }, { ux: 1, uz: 0 }, wall, { H: (x, z) => 60 + (z - CZ) }).side, -1);
}
{
  const env = await testEnv({ H: (x, z) => 50 - 2 * (z - CZ) });
  const site = decodeBarrier([0, 0, ...packBarrier({ ...sample, notes: 0, points: [[CX, CZ - 15], [CX, CZ + 15]] }, CX, CZ)], CX, CZ);
  assert.deepEqual(buildSite({ build: (s, e, out) => theme.build(s, e, Object.assign(out, { coll: [] })) }, site, env).tris, [0, 0], 'nothing on a rock face');
}
assert(inPoly(1, 1, [0, 0, 2, 0, 2, 2, 0, 2]) && fromHouse({ P: [0, 0, 2, 0, 2, 2, 0, 2] }, 1, 3).d === 1 && fromRoad({ ax: 0, az: 0, bx: 2, bz: 0 }, 1, 3) === 3);
console.log('[OK] barriers: lines, kinds, openings, gates and shapes; most triangles far and near by kind:', JSON.stringify(most));
