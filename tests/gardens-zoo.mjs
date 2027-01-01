// The animals of the zoos: each inside its walls, off pool, house and the others; out by day, in at night and in the cold; calm at noon, in the heat and in the rain.
// Gardeners by season, and what the boards say.
import assert from 'node:assert/strict';
import { BREEDS } from '../public/countryside/animals/species.js';
import { SEASON, doing } from '../public/countryside/animals/calendar.js';
import { momentOf } from '../public/retreats/calendar.js';
import { bedsOf, inGardens, workOf } from '../public/gardens/live/crew.js';
import { told } from '../public/gardens/live/index.js';
import { PEN } from '../public/gardens/places.js';
import { load } from '../public/gardens/theme.js';
import { shiftOf } from '../public/gardens/plants/bloom.js';
import { boardNote, isOut, resting } from '../public/gardens/zoo/behaviour.js';
import { createFence, createZoos } from '../public/gardens/zoo/herds.js';
import { herdSpots, obstacles } from '../public/gardens/zoo/plan.js';
import { ANIMALS } from '../public/gardens/zoo/species.js';
import { testEnv } from './lib/countryside.mjs';

const env = await testEnv({ day: 145, hour: 11, dayMs: Date.parse('2027-05-26T09:00+09:00') });
const data = await load(env);
const pens = data.places.all.flatMap(p => (data.places.near(p.x, p.z, 1), p.pieces)).filter(p => p.role === 'pen');

let count = 0;
for (const pen of pens) {
  const kind = ANIMALS[pen.place.animals[pen.n]];
  const herd = herdSpots(kind, pen.seed % 9973);
  assert.equal(herd.length, kind.herd.reduce((n, [, k]) => n + k, 0), `${pen.place.name}: ${kind.ko} has no room`);
  count += herd.length;
  for (const [i, a] of herd.entries()) {
    const far = a.roam + BREEDS[a.breed].reach * .5;
    assert(Math.abs(a.u) + far < PEN[0] && Math.abs(a.v) + far < PEN[1], `${kind.ko} walks through the wall`);
    for (const o of obstacles(kind)) assert(Math.hypot(a.u - o.u, a.v - o.v) > o.r + a.roam, `${kind.ko} walks into a thing`);
    for (const b of herd.slice(i + 1)) assert(Math.hypot(a.u - b.u, a.v - b.v) > a.roam + b.roam, `${kind.ko}: two walks cross`);
  }
}

// plans for the mesh of the farm animals
const zoos = createZoos(env);
await new Promise(r => setTimeout(r, 5));
const jeonju = data.places.all.find(p => p.name === '전주동물원');
const plans = zoos(jeonju.x, jeonju.z);
assert.equal(plans.length, jeonju.animals.length);
assert.deepEqual(zoos(jeonju.x, jeonju.z), plans, 'the same plans every time');
assert.equal(zoos(0, 0).length, 0);
for (const p of plans) {
  assert(p.state(145, 11) && !p.state(145, 22), p.key);
  const members = [];
  for (const _ of p.place('out', a => members.push(a), env));
  assert(members.length && members.every(a => a.place === 'zoo' && Math.hypot(a.x - p.x, a.z - p.z) < p.r), p.key);
  for (const a of members) { const d = doing(a, 11, { rise: 5, set: 20 }); assert(d.lie >= 0 && d.run >= 0 && !(d.lie && d.run)); }
}

// no animal before its fence, and none lost while the fence is built anew
{
  const fenced = createFence({ x: 5, z: -7 });
  const there = new Map([['garden:at:bed5,-7:g0', { far: { n: 9 } }], ['zoo:at:pen5,-7:i|', { far: { n: 900 } }]]);
  assert(!fenced(new Map(), 1e5) && !fenced(new Map([['zoo:at:pen5,-7:|', { far: { n: 0 } }]]), 1e5), 'an enclosure that found no level ground has no animals');
  assert(fenced(there, 2e5) && fenced(new Map(), 2e5 + 3000) && !fenced(new Map(), 2e5 + 30000));
}

// hours and weather
const t = (day, hour) => momentOf(Date.parse(day + 'T09:00+09:00'), { hour });
const tigers = data.places.all.find(p => p.name === '백두대간 호랑이숲');
assert(isOut(tigers, t('2026-12-29', 10), ANIMALS.tiger, -8) && !isOut(tigers, t('2026-12-29', 16.5), ANIMALS.tiger, -8) && isOut(tigers, t('2027-06-01', 16.5), ANIMALS.tiger, 24));
assert(!isOut(jeonju, t('2026-12-29', 12), ANIMALS.elephant, 3) && isOut(jeonju, t('2026-12-29', 12), ANIMALS.elephant, 6) && isOut(jeonju, t('2026-12-29', 12), ANIMALS.wolf, -9));
assert.equal(boardNote(jeonju, t('2026-12-29', 12), ANIMALS.elephant, -2), '추워서 내실에 있어요');
assert.equal(boardNote(jeonju, t('2026-12-29', 22), ANIMALS.wolf, -2), '내실에서 쉬어요');
assert.equal(boardNote(jeonju, t('2026-12-29', 12), ANIMALS.wolf, -2), '');
assert(resting('tiger', 13.5) > resting('tiger', 9) && resting('elephant', 13.5, { celsius: 33 }) === 0);
assert(resting('wolf', 10, { celsius: 33 }) > resting('wolf', 10) && resting('lion', 10, { wet: true }) > resting('lion', 10) && resting('sikaDeer', 10, { wet: true }) < resting('sikaDeer', 10));
for (const kind of Object.values(ANIMALS)) for (const [breed] of kind.herd) { assert(BREEDS[breed], breed); assert(!SEASON[breed], breed); }

// gardeners
const sejong = data.places.all.find(p => p.name === '국립세종수목원');
assert(bedsOf(sejong, 100).length <= 3 && [100, 101, 102, 103].some(d => bedsOf(sejong, d).length));
assert.notDeepEqual(workOf(360), workOf(200));
const crews = inGardens(env);
await new Promise(r => setTimeout(r, 5));
const day = [140, 141, 142, 143].find(d => bedsOf(sejong, d).length);
const clock = { day, hour: 10, wet: false, festival: false };
const [crew] = crews(sejong.x, sejong.z, 200, clock);
assert(crew.state(clock, { rise: 5.3, set: 19.7 }) && !crew.state({ ...clock, wet: true }, { rise: 5.3, set: 19.7 }) && !crew.state({ ...clock, hour: 22 }, { rise: 5.3, set: 19.7 }));
const put = [];
for (const _ of crew.place(a => put.push(a), env, clock));
assert.equal(put.length, 1);
assert(Math.hypot(put[0].x - crew.x, put[0].z - crew.z) < crew.r);

// boards
sejong.shift = shiftOf(sejong);
const say = (p, when, celsius = 15) => { const [text, slots] = told(p, when, celsius, s => s); return Object.entries(slots).reduce((s, [k, v]) => s.replace(`{${k}}`, v), text); };
const iris = sejong.pieces.find(p => p.role === 'bed' && sejong.themes[p.n] === '붓꽃원');
assert.match(say(iris, t('2027-05-25', 12)), /지금 붓꽃/);
assert.match(say(iris, t('2026-12-28', 12)), /심은 식물: 붓꽃, 꽃창포/);
assert.match(say(sejong.pieces.find(p => p.role === 'board'), t('2026-12-28', 12)), /오늘은 쉽니다/);
console.log(`gardens zoo: ${count} animals in ${pens.length} enclosures [OK]`);
