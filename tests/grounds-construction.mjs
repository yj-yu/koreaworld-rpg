// Building sites outside Seoul: the rules, how kind and stage are decided, and every kind of thing built on level, sloping and rough ground by day and night
import assert from 'node:assert/strict';
import { FIELDS, KINDS, LINES, SIZE, TALL, decode, encode, footprint } from '../public/grounds/construction/format.js';
import { APART, HOARDING, LEVEL, LIT, LUFFING, NET, RAIL, STOREY, craneHeight, standing } from '../public/grounds/construction/rules.js';
import * as skyline from '../public/grounds/construction/skyline.js';
import * as theme from '../public/grounds/construction/theme.js';
import { packPoints } from '../public/grounds/format.js';
import { kindOf, progress, stageOf, yearOf } from '../scripts/lib/grounds/construction/kinds.mjs';
import { createRoom } from '../scripts/lib/grounds/construction/room.mjs';
import { bodiesOn, southOf } from '../scripts/lib/grounds/construction/bodies.mjs';
import { checkSite, outward, testEnv } from './lib/countryside.mjs';

const close = (a, b, e, text = '') => assert(Math.abs(a - b) <= e, `${text} ${a} is not ${b}`);

// ---- rules ----

assert(HOARDING.low >= 1.8 && HOARDING.high >= 3 && HOARDING.near === 50, 'Clean Air Conservation Act, table 14');
const steep = Math.atan2(NET.rise, NET.out) * 180 / Math.PI;
assert(NET.every <= 10 && NET.out >= 2 && steep >= 20 && steep <= 30, `nets: ${steep} degrees`);
assert(RAIL.top >= .9 && RAIL.top <= 1.2 && close(RAIL.middle, RAIL.top / 2, .01) === undefined);
for (const built of [1, 5, 12, 30]) for (const kind of ['tower', 'frame']) assert(craneHeight(standing({ kind, built })) >= standing({ kind, built }) + 12, 'the jib clears the work');

// ---- kind and stage ----

assert.deepEqual(['2027', '2027-03', '2025.04.', '20270601', '2027년 3월', '2026-01-01'].map(t => Math.round(yearOf(t) * 100) / 100), [2028, 2027.25, 2025.33, 2027.5, 2027.25, 2026.08]);
for (const t of [undefined, '미정', '0000-00-00', '6']) assert.equal(yearOf(t), null);
const box = (long, wide) => [[0, 0], [long, 0], [long, wide], [0, wide]];
const alone = { flats: 0, homes: 0, shops: 0, works: 0, all: 0, high: 0 };
const town = { flats: 9, homes: 60, shops: 20, works: 1, all: 90, high: 45 };
const kind = (tags, long, wide, near = town) => kindOf({ tags, points: box(long, wide) }, long * wide, near);
assert.equal(kind({}, 900, 20), 'road');
assert.equal(kind({ construction: 'trunk_link' }, 100, 80), 'earth');
assert.equal(kind({}, 150, 90), 'flats');
assert.equal(kind({}, 40, 30), 'house');
assert.equal(kind({ construction: 'school' }, 150, 90), 'house');
assert.equal(kind({ construction: 'industrial' }, 150, 90), 'plant');
assert.equal(kind({}, 900, 700), 'town');
assert.equal(kind({}, 90, 90, alone), 'earth');
assert.equal(kind({ construction: 'no' }, 90, 90), null);
assert.equal(stageOf(progress('flats', '2027-01', 1)), 'shell', 'it opens next month');
assert.equal(stageOf(progress('flats', '2030', 1)), 'earth', 'and here not for years');

// ---- room and buildings ----

const ring = box(160, 120);
const room = createRoom(ring, { buildings: [box(20, 20)], lines: [{ a: [0, 118], b: [160, 118], half: 3 }] }, 19200);
assert.equal(room.free(10, 10), 0);
assert(room.free(80, 60) > 40 && room.free(80, 60) < 57 && room.within(-5, 5) === 0);
assert(!room.fits({ x: 24, z: 24, yaw: 0, long: 10, wide: 10 }, 1, 1) && room.fits({ x: 60, z: 60, yaw: .4, long: 30, wide: 10 }, 1, 1));
close(room.covered(5).under, 400 / 19200, .01);
for (const yaw of [0, .3, 1.2, 2, 2.9]) assert(Math.cos(southOf(yaw)) > .7);
{
  const blocks = [];
  const rows = bodiesOn({ x: 90, z: 60, yaw: 0, long: 160, wide: 120 }, { kind: 'flats', room, near: town, area: 19200, share: .7, seed: 5, most: 10, blocks, ok: () => true });
  assert(rows.some(s => s.kind === 'tower') && rows.some(s => s.kind === 'crane') && blocks.length > 1, 'flats with cranes');
  for (const a of blocks) for (const b of blocks) if (a !== b && Math.abs(a.x - b.x) < 30) assert(Math.abs(a.z - b.z) >= a.wide + a.apart - .1, 'half the height apart');
  assert(blocks.every(b => b.apart >= APART * 12 * STOREY.tower));
}

// ---- rows ----

const usual = {
  yaw: .7, long: 30, wide: 18, high: 3, reach: 50, look: 5, floors: 12, built: 7, count: 2, type: 0,
};
const own = { heap: { long: 20, wide: 13, high: 4 }, gate: { long: 7 }, hall: { high: 8 }, crane: { high: 74 }, rig: { high: 30 }, barrier: { high: .8 }, tower: { long: 52, wide: 13 }, office: { floors: 2 } };
const LINE = [[-14, 3], [-2, -1], [9.5, -4], [14, 2]];
function make(kind, more = {}, x = 412.3, z = -230.4) {
  const s = { ...usual, ...own[kind], ...more, kind };
  const row = [0, 0, ...encode(s), ...(LINES.has(kind) ? packPoints(LINE.map(([a, b]) => [x + a, z + b]), x, z) : [])];
  assert(row.every(Number.isInteger));
  return decode(row, x, z);
}
for (const k of KINDS) {
  const s = make(k);
  for (const name of FIELDS[k]) close(s[name], { ...usual, ...own[k] }[name], .06, `${k} ${name}`);
  assert(LINES.has(k) || footprint(s).every(v => v > 0));
}
assert(Object.keys(SIZE).every(k => KINDS.includes(k)));

// ---- shapes ----

const grounds = {
  level: () => 30,
  slope: (x, z) => 200 + .05 * x - .03 * z,
  rough: (x, z) => 40 + .5 * Math.sin(x / 9) * Math.cos(z / 11),
};
const most = {};
const ways = {
  hoarding: [...Array.from({ length: 16 }, (_, look) => ({ look, high: look % 2 ? 3 : 1.8 })), { look: 16, high: 7.5 }],
  office: [1, 2, 4].flatMap(count => [1, 2].map(floors => ({ count, floors }))),
  gate: [{ look: 0 }, { look: 5 }, { look: 14 }, { look: 16, long: 12, high: 5.6 }],
  heap: [...[0, 1, 2, 3].map(look => ({ look })), { look: 16, long: 80, wide: 28, high: 5 }, { look: 17 }],
  heads: [{}, { long: 52, wide: 13 }, { long: 10, wide: 8 }],
  pit: [{}, { long: 56, wide: 30 }, { long: 10, wide: 8 }],
  raft: [{}, { long: 52, wide: 13 }, { long: 96, wide: 48 }],
  tower: [[52, 13], [25, 22], [24, 12]].flatMap(([long, wide]) => [[12, 1], [18, 7], [30, 22], [30, 29], [30, 30], [14, 14]].map(([floors, built], look) => ({ long, wide, floors, built, look }))),
  frame: [[56, 30], [24, 16], [10, 8]].flatMap(([long, wide]) => [[2, 1], [4, 4], [8, 5], [15, 9], [15, 14], [15, 15]].map(([floors, built], look) => ({ long, wide, floors, built, look }))),
  hall: [[96, 48], [20, 14]].flatMap(([long, wide]) => [1, 2, 3].map(built => ({ long, wide, built, high: Math.min(12, Math.max(6, wide * .3)) }))),
  crane: [LEVEL, LUFFING].flatMap(type => [[30, 40], [58, 45], [103, type === LEVEL ? 60 : 45]].map(([high, reach], look) => ({ type, high, reach, look }))),
};
const moduleOf = k => (TALL.has(k) ? skyline : theme);
for (const [name, H] of Object.entries(grounds)) {
  for (const hour of [11, 22]) {
    const env = await testEnv({ H, hour, day: 190 });
    for (const k of KINDS) {
      for (const way of ways[k] || [{ look: 0 }, { look: 5 }, { look: 14 }]) {
        const s = make(k, way);
        const m = moduleOf(k);
        const coll = [];
        const with0 = { ...m, build: (site, e, out) => m.build(site, e, Object.assign(out, { coll })) };
        const label = `${k} ${JSON.stringify(way)} on ${name} ground at ${hour}`;
        const built = checkSite(with0, s, env, { high: TALL.has(k) ? 170 : 9, deep: 6.5 });
        assert(built.tris[0] > 0, `${label}: nothing there`);
        most[k] = built.tris.map((n, i) => Math.max(n, most[k]?.[i] || 0));
        built.shapes.forEach(g => assert(outward(g) > .95, `${label}: ${outward(g)}`));
        assert(coll.length + built.solids.length > 0, `${label}: one walks through it`);
        for (const c of coll) {
          assert(c.top > H(s.x, s.z) - 3 && c.x0 < c.x1 && c.z0 < c.z1, label);
          for (let i = 0; i < c.pts.length; i += 2) assert(Math.hypot(c.pts[i] - s.x, c.pts[i + 1] - s.z) < s.r + 1.5, `${label}: solid outside`);
        }
        const glows = built.shapes[0].k.filter((v, i) => i % 4 === 1 && v > 200).length > 0;
        if (k === 'crane') {
          const jib = s.type === LEVEL ? s.high + 7 : s.high + s.reach * .87;
          if (Math.abs(jib - LIT) > 3) assert.equal(glows, jib > LIT, `${label}: obstacle lights`);
        }
      }
    }
  }
}
// nothing stands on water or on a cliff
const wet = await testEnv({ H: grounds.level, cover: () => 3 });
const cliff = await testEnv({ H: x => 3 * x });
for (const k of ['tower', 'crane', 'office', 'rebar', 'excavator']) {
  for (const env of [wet, cliff]) checkSite({ ...moduleOf(k), build: (s, e, out) => moduleOf(k).build(s, e, Object.assign(out, { coll: [] })) }, make(k), env, { far: 0, near: 0 });
}
console.log(`[PASS] construction: ${KINDS.length} kinds of things; most triangles far and near ${JSON.stringify(most)}`);
