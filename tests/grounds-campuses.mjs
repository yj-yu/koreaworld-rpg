// The grounds of schools, hospitals and religious places: hours and seasons, the flag, and every kind built on level and on rough ground
import assert from 'node:assert/strict';
import * as skyline from '../public/grounds/campuses/skyline.js';
import * as theme from '../public/grounds/campuses/theme.js';
import { cribUp, flagUp, gateOpen, lanternsUp, stateOf, toBirthday } from '../public/grounds/campuses/calendar.js';
import { crossNear } from '../public/grounds/campuses/faith.js';
import { BARS } from '../public/grounds/campuses/flags.js';
import { KINDS, LEVEL, NAMES, PLATE, boxOf, pack, treesOf, unpack } from '../public/grounds/campuses/format.js';
import { HIGH } from '../public/grounds/campuses/gates.js';
import { campusRings, store } from '../public/grounds/campuses/real.js';
import { encodeTile } from '../public/grounds/format.js';
import { make as makeYards } from '../public/props/school-yards.js';
import { createRaster } from '../scripts/lib/grounds/campuses/raster.mjs';
import { corners, guessedYards } from '../scripts/lib/grounds/campuses/yard.mjs';
import { inside } from '../scripts/lib/grounds/shapes.mjs';
import * as street from '../src/street-props.js';
import * as THREE from 'three';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const kept = m => ({ ...m, build: (s, env, out) => m.build(s, env, Object.assign(out, { coll: [] })) });
const [ground, high] = [kept(theme), kept(skyline)];
const moduleOf = kind => (skyline.HIGH.has(kind) ? high : ground);

// ---- hours and seasons ----

const at = (key, hour) => ({ dayMs: Date.parse(key), year: Number(key.slice(0, 4)), day: (Date.parse(key) - Date.UTC(Number(key.slice(0, 4)), 0, 1)) / 864e5, hour });
const [workday, sunday, holiday, summer] = ['2027-04-14', '2027-04-18', '2027-05-05', '2027-08-04']; // a Wednesday, a Sunday, Children's Day, the summer holidays
const gate = { level: LEVEL.elementary, through: 0 };
assert(gateOpen(at(workday, 9), gate) && !gateOpen(at(workday, 21), gate) && !gateOpen(at(sunday, 9), gate) && !gateOpen(at(holiday, 9), gate) && !gateOpen(at(summer, 9), gate));
assert(gateOpen(at(workday, 21), { level: LEVEL.high, through: 0 }), 'pupils of a high school stay into the evening');
assert(gateOpen(at(sunday, 3), { ...gate, through: 1 }), 'a road of the game is never shut');
assert(flagUp(at(workday, 7), 'clear') && flagUp(at(workday, 17.9), 'clear') && !flagUp(at(workday, 18), 'clear') && !flagUp(at(workday, 6.9), 'clear'));
assert(flagUp(at('2027-11-10', 16.9), 'clear') && !flagUp(at('2027-11-10', 17.1), 'clear'), 'in winter it is taken in at 17 h');
assert(!flagUp(at(workday, 12), 'storm') && !flagUp(at(sunday, 12), 'clear') && !flagUp(at(summer, 12), 'clear'));
assert.equal(toBirthday(at('2027-05-13', 12)), 0);
assert.equal(toBirthday(at('2026-05-20', 12)), -4);
assert.equal(toBirthday(at('2060-05-20', 12)), null);
assert(lanternsUp(at('2027-05-01', 12)) && !lanternsUp(at('2027-04-01', 12)) && !lanternsUp(at('2027-06-01', 12)) && !lanternsUp(at('2060-05-13', 12)));
assert(cribUp(at('2026-12-24', 12)) && cribUp(at('2027-01-03', 12)) && !cribUp(at('2026-11-20', 12)) && !cribUp(at('2027-07-03', 12)));

// ---- the flag: three whole bars at the upper hoist, three broken ones at the lower fly, six parts at the other two together with the disc between them ----

assert.deepEqual(BARS.map(([x, y, bars]) => [x, y, bars.join('')]), [[-1, 1, '111'], [1, -1, '000'], [1, 1, '010'], [-1, -1, '101']]);
assert(Object.values(PLATE).every(w => /^[가-힣]+$/.test(w)), 'kinds of places, no names');
assert(HIGH.wicket > 1, 'a shut gate leaves a way for one who walks');

// ---- rows ----

const MORE = {
  slide: [{ wide: 6, level: 1, side: 0, through: 0 }, { wide: 8.6, level: 3, side: 1, through: 1 }], leaves: [{ wide: 3, level: 4, through: 0 }, { wide: 7, level: 2, through: 0 }], portal: [{ wide: 10, level: 5 }],
  path: [{ long: 16, wide: 4, paving: 1 }, { long: 2, wide: 2.2, paving: 2 }], row: [{ long: 48, count: 7, tree: 0 }, { long: 0, count: 1, tree: 2 }, { long: 21, count: 4, tree: 1 }],
  bed: [{ long: 7 }, { long: 2.4 }], pots: [{ long: 2.4 }], crop: [{ long: 8, wide: 4.4 }, { long: 4, wide: 2.4 }], lawn: [{ long: 24, wide: 15 }], platform: [{ roof: 1 }, { roof: 0 }],
  rack: [{ wide: 7.5 }, { wide: 4.5 }], fence: [{ long: 10 }, { long: .5 }], play: [0, 1, 2, 3].map(toy => ({ toy })), bay: [{ count: 8, use: 0 }, { count: 2, use: 1 }, { count: 2, use: 2 }], tower: [{ cross: 1 }, { cross: 0 }],
  strings: [{ long: 14, wide: 9 }, { long: 8, wide: 5 }],
};
const [X, Z] = [48000, 96000];
const make = (kind, look, more) => unpack([0, 0, ...pack({ kind, x: X, z: Z, yaw: look * .7, look, ...more })], X, Z);
for (const kind of NAMES) {
  for (const more of MORE[kind] || [{}]) {
    const s = make(kind, 3, more);
    assert.equal(s.kind, kind);
    for (const [k, v] of Object.entries(more)) assert(Math.abs(s[k] - v) < 1e-9, `${kind} ${k}`);
    assert(s.r > Math.hypot(...boxOf(s)) / 2 - 1e-9);
  }
  if (KINDS[kind].sizes || KINDS[kind].notes) assert(MORE[kind], `${kind} is built here`);
}
assert.deepEqual(treesOf({ long: 14, count: 3 }), [-7, 0, 7]);

// ---- every kind, on level and on rough ground, at the times that change it ----

const over = (key, hour, H, more = {}) => ({ ...at(key, hour), winter: /-(12|01|02)-/.test(key), ...(H && { H }), ...more });
const level = () => 20;
const rough = (x, z) => 20 + 1.8 * Math.sin(x / 17) + 1.5 * Math.cos(z / 21);
const times = [['2027-05-12', 10], ['2026-12-22', 20], ['2027-10-14', 13]];
const worst = { far: 0, near: 0 };
let built = 0;
for (const H of [level, null, rough]) {
  for (const [key, hour] of times) {
    const env = await testEnv(over(key, hour, H));
    for (const kind of NAMES) {
      for (const more of MORE[kind] || [{}]) {
        for (const look of [0, 7]) {
          const s = make(kind, look, more);
          s.version = stateOf(env, s);
          const a = checkSite(moduleOf(kind), s, env);
          if (s.absent) continue;
          built++;
          worst.far = Math.max(worst.far, a.tris[0]);
          worst.near = Math.max(worst.near, a.tris[1]);
          if (kind === 'rack') continue; // the bicycles of ../points, checked there
          assert.equal(outward(a.shapes[0]), 1, `${kind}: a face looks inwards`);
          if (kind !== 'pond') assert.equal(outward(a.shapes[1]), 1, `${kind}: a small face looks inwards`); // blades of reed are lit from above
        }
      }
    }
  }
}
assert(built > 700, String(built));

const day = await testEnv(over('2027-05-12', 10, level));
const night = await testEnv(over('2027-05-12', 23, level));
const winter = await testEnv(over('2026-12-22', 20, level));
const of = (kind, env, more = MORE[kind]?.[0]) => {
  const s = make(kind, 3, more);
  s.version = stateOf(env, s);
  return buildSite(moduleOf(kind), s, env);
};
// the leaf of a gate stands aside by day; by night it stops people, but for the last metre
const spans = kind => env => {
  const s = { ...make(kind, 0, MORE.slide[0]) };
  s.version = stateOf(env, s);
  const out = { coll: [] };
  buildSite({ ...theme, build: (q, e, o) => theme.build(q, e, Object.assign(o, out)) }, s, env);
  // places along the gate at which nothing stands
  let free = 0;
  for (let u = -3; u <= 3; u += .1) if (!out.coll.some(c => X + u > c.x0 - .05 && X + u < c.x1 + .05)) free += .1;
  return free;
};
assert(spans('slide')(day) > 5.5, `open: ${spans('slide')(day)}`);
assert(spans('slide')(night) > .9 && spans('slide')(night) < 1.6, `shut: ${spans('slide')(night)}`);
assert(of('poles', day).tris[0] > of('poles', night).tris[0] + 20, 'no flag by night');
assert(of('strings', day).tris[0] > 300 && of('strings', winter).tris[0] === 0);
assert(of('crib', winter).tris[0] > 100 && of('crib', day).tris[0] === 0);
const words = of('slide', day).texts.map(t => t[0]);
assert.deepEqual(words, ['초등학교']);
assert.equal(of('slide', day, { ...MORE.slide[0], level: 0 }).texts.length, 0, 'a school of unknown level says nothing');

// crowns are planted, one for each tree, on the ground; none where something stands
const row = buildSite(high, make('row', 2, MORE.row[0]), day);
assert.equal(row.planted.length, 7);
assert(row.planted.every(([pool, , y, , h]) => pool === 'zelk' && Math.abs(y - 20) < .1 && h > 7 && h < 11));
assert.equal(row.tris[0] + row.tris[1], 0, 'trees cost no triangle of the shared mesh');
const shut = await testEnv(over('2027-05-12', 10, level, { free: () => false }));
assert.equal(buildSite(high, make('row', 2, MORE.row[0]), shut).planted.length, 0);
for (const kind of ['booth', 'poles', 'bed', 'pagoda', 'bay']) assert.deepEqual(of(kind, shut).tris, [0, 0], `${kind} gives way`);

// a cross only where the game has none
assert(crossNear(0, 0, [[10, 10]]) && !crossNear(0, 0, [[40, 10]]) && !crossNear(0, 0, undefined));

// ---- the store: the same objects while they are listed, small things not from afar ----

const tile = encodeTile([make('bench', 1), make('slide', 1, MORE.slide[0]), make('row', 1, MORE.row[0]), make('tower', 1, MORE.tower[0])].map((s, i) => [100 + 300 * i, 100, ...pack({ ...s, yaw: 0 })]));
globalThis.fetch = async url => ({ ok: true, json: async () => ({ groups: { campuses: [3, 6] } }), arrayBuffer: async () => { assert(String(url).endsWith('campuses_3_6.bin')); return tile.slice().buffer; } });
while (!store.ready(X, Z)) await new Promise(r => setTimeout(r, 2));
const near = theme.sites(store, X + 10, Z + 10, theme.R, day);
assert.deepEqual(near.map(s => s.kind).sort(), ['bench', 'slide']);
assert.deepEqual(theme.sites(store, X + 10, Z + 130, theme.R, day).map(s => s.kind), ['slide'], 'a bench is not listed from 130 m');
assert.deepEqual(skyline.sites(store, X + 10, Z + 300, skyline.R).map(s => s.kind).sort(), ['row', 'tower']);
assert(theme.sites(store, X + 10, Z + 10, theme.R, night).every(s => near.includes(s)), 'the same objects');
assert.equal(near.find(s => s.kind === 'slide').version, 0, 'built anew when the gate is shut');
assert.equal(theme.away().length, 0);
// ---- the yard that the game guesses beside a classroom block: the bake keeps the same ground free, and the guess gives way to what stands ----

const rings = [];
for (const w = campusRings({ tx: Math.floor(X / 500), tz: Math.floor(Z / 500) }); ;) {
  const { done, value } = w.next();
  if (done) {
    rings.push(...value);
    break;
  }
  await new Promise(r => setTimeout(r, 2)); // its tile was dropped above and comes again
}
assert.equal(rings.length, 4);
assert(rings.every(r => r.length === 8 && r.every(Number.isFinite)));
const yards = makeYards({ THREE, ...street });
for (const [turn, long, deep] of [[0, 62, 14], [.5, 48, 12], [2.2, 90, 18]]) {
  const [c, q] = [Math.cos(turn), Math.sin(turn)];
  const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [X + c * a * long / 2 - q * b * deep / 2, Z + q * a * long / 2 + c * b * deep / 2]);
  const [xs, zs] = [0, 1].map(k => P.map(p => p[k]));
  const block = { k: 4, top: 36, pts: P.flat(), x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  const field = [[X - 200, Z - 200], [X + 200, Z - 200], [X + 200, Z + 200], [X - 200, Z + 200]];
  const guess = taken => {
    yards.place({ coll: [block], bAt: (x, z) => (inside(x, z, P) ? [block] : []), rd: () => false, H: () => 20, taken });
    return yards.placeSteps.yards[0];
  };
  const [ours] = guessedYards({ buildings: [{ P, type: 4, high: 16 }], raster: createRaster(field) }, () => true);
  const game = guess([]);
  assert(Math.hypot(ours.x - game.cx, ours.z - game.cz) < .01 && Math.abs(ours.long - game.Lx) < .01 && ours.wide === game.D, `the same yard at a turn of ${turn}`);
  assert(inside(game.cx, game.cz, corners(ours)));
  const bench = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [game.cx + 2.5 * a, game.cz + 2.5 * b]);
  const moved = guess([bench]);
  assert(!moved || Math.hypot(moved.cx - game.cx, moved.cz - game.cz) > 10, 'no yard over a thing of the campus');
}
console.log(`[OK] campuses: ${NAMES.length} kinds, ${built} built, at most ${worst.far} triangles far and ${worst.near} near`);
