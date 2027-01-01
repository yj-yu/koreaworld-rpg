// Smelt fishing on the ice: places on water, only on ice that carries, hours and crowds, parties that fit together, modules that come and go, and the cost
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as plan from '../public/nature/ice-fishing-plan.js';
import { HOLDS, profile, winterDay } from '../public/nature/ice-plan.js';
import { PEOPLE, SEEN, THINGS, choose } from '../public/nature/ice-fishing.js';
import { ARMS, HEAD, OWN, folk, gear, place } from '../public/nature/ice-fishing-shapes.js';
import { createNear } from '../public/nature/near.js';

const { ANGLER, CELL, CHILD, ENOUGH, HOLE, SHORE, SPOTS, TENT, cellsRound, crowdAt, partyAt, present, sits, week } = plan;
const xz = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];

// ---- the lakes ----

const files = new Map();
function cover(x, z) {
  const f = `public/korea/lc_${Math.floor(x / 16e3)}_${Math.floor(z / 16e3)}.bin`;
  if (!files.has(f)) files.set(f, existsSync(f) ? new Uint8Array(inflateRawSync(readFileSync(f))) : null);
  const t = files.get(f);
  return t ? t[8 + Math.floor((z - Math.floor(z / 16e3) * 16e3) / 40) * 400 + Math.floor((x - Math.floor(x / 16e3) * 16e3) / 40)] : -1;
}
const day = 20844; // 26 January 2027, a Tuesday
const places = SPOTS.map(s => { const [x, z] = xz(...s.at); return { ...s, x, z }; });
for (const s of places) {
  assert.equal(cover(s.x, s.z), 13, `${s.name} lies on land`);
  let parties = 0;
  for (const [i, j] of cellsRound(s.x, s.z, s.reach)) {
    const p = partyAt(i, j, day, crowdAt(places, (i + .5) * CELL, (j + .5) * CELL));
    if (p && sits(p.x, p.z, () => 20, (x, z) => cover(x, z) === 13)) parties++;
  }
  assert(parties > 8, `${s.name}: ${parties} parties find a place`);
}

// ---- ice and season ----

assert(ENOUGH > HOLDS);
const late = profile(37.97, 127.67, 105, winterDay(25));
const early = profile(37.97, 127.67, 105, winterDay(360));
assert(late[5] >= ENOUGH, `Chuncheon Lake carries late in January: ${late[5]}`);
assert(early[5] < ENOUGH, 'and not yet at Christmas');
assert(profile(35.84, 127.12, 61, winterDay(25))[0] < ENOUGH, 'nobody on the ice of Jeonju');
const lake = (x, z) => Math.hypot(x, z) < 500;
assert(sits(400, 0, () => 20, lake) && !sits(400, 0, () => ENOUGH - 1, lake), 'only where it carries');
assert(!sits(495, 0, () => 20, lake), 'not on the bank');
assert(!sits(0, 0, () => 20, lake), 'not far out');
assert(SHORE[0] < SHORE[1]);

// ---- crowds and hours ----

const [first] = places;
assert(crowdAt(places, first.x, first.z) === 1 && crowdAt(places, 0, 0) < .1);
assert(week(0) === 1 && week(6) === 1 && week(3) < .5, 'the weekend is full');
function census(share, d = day) {
  const list = [];
  for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) { const p = partyAt(i, j, d, share); if (p) list.push(p); }
  return list;
}
const full = census(1);
assert(Math.abs(full.length / 1600 - .62) < .06 && census(.05).length < 90);
for (const p of full) {
  assert(!present(p, 5) && !present(p, 17.2), 'off the ice in the dark');
  assert(p.hours[1] - p.hours[0] > 2.5);
}
assert(full.filter(p => present(p, 12)).length === full.length);
assert.deepEqual(partyAt(3, 4, day, 1), partyAt(3, 4, day, 1));

// ---- a party ----

const kinds = { tent: 0, child: 0 };
for (const p of full) {
  const holes = p.things.filter(t => t.what === HOLE);
  const anglers = p.people.filter(e => e.who === ANGLER);
  const tent = p.things.find(t => t.what === TENT);
  assert(holes.length === anglers.length && anglers.length >= 1 && anglers.length <= 3);
  anglers.forEach((a, k) => {
    const [dx, dz] = [holes[k].x - a.x, holes[k].z - a.z];
    assert(Math.abs(Math.hypot(dx, dz) - .78) < 1e-6, 'the line hangs into the hole');
    assert(Math.abs(Math.sin(a.yaw) * .78 - dx) < 1e-6 && Math.abs(Math.cos(a.yaw) * .78 - dz) < 1e-6, 'he looks at it');
    for (const b of anglers) assert(a === b || Math.hypot(a.x - b.x, a.z - b.z) > .8, 'elbow room');
    if (tent) assert(Math.hypot(a.x - tent.x, a.z - tent.z) > 1.6, 'nobody sits in the wall of the tent');
  });
  kinds.tent += !!tent;
  for (const c of p.people.filter(e => e.who === CHILD)) {
    kinds.child++;
    assert(c.r > 4.8, 'the sledge goes round the tent');
  }
}
assert(kinds.tent > full.length * .4 && kinds.child > full.length * .2);

// ---- who is shown ----

const party = (key, x, hours = [8, 15]) => ({ key, x, z: 0, hours, things: [1, 2], people: [1, 2] });
const at = choose([party('a', 20), party('b', 200)], new Map(), 0, 0, 10, true);
assert.deepEqual([...at.keys()], ['a', 'b']);
const next = choose([party('a', 20, [8, 9.5]), party('b', 200, [8, 9.5]), party('n', 30), party('f', 250)], at, 0, 0, 10, false);
assert(next.has('a') && !next.has('b') && !next.has('n') && next.has('f'), 'nobody comes or goes close by');
const crowd = choose(Array.from({ length: 90 }, (_, k) => party('k' + k, 140 + k)), new Map(), 0, 0, 10, true);
assert(crowd.size === Math.min(THINGS / 2, PEOPLE / 2) && crowd.has('k0') && !crowd.has('k89'), 'the nearest first');
assert(SEEN < 400);

// ---- shapes and cost ----

const [G, F] = [gear(), folk()];
for (const s of [G, F]) assert(s.P.every(Number.isFinite) && s.P.length === s.C.length && s.K.length / 4 === s.P.length / 3);
const all = G.P.length / 9 * THINGS + F.P.length / 9 * PEOPLE;
assert(all <= 20000, `${all} triangles`);
const does = (s, what) => s.K.some((v, k) => k % 4 === 1 && v === what);
assert(does(G, OWN) && does(F, OWN) && does(F, ARMS), 'coats, tents and arms');
const high = Math.max(...F.P.filter((_, k) => k % 3 === 1));
assert(high > 1.1 && high < 1.3, `a man on a stool: ${high}`);
assert(HEAD.includes('aIfOwn') && place(true).length > place(false).length);

// ---- modules that come and go ----

const log = [];
let open;
const near = createNear(() => new Promise(done => { open = done; }), m => ({ stats: {}, tick: v => log.push(v), dispose: () => log.push('gone') }));
const breath = () => new Promise(done => setTimeout(done, 0));
near.tick(true, 1);
near.tick(false);
open({});
await breath();
assert(near.stats === null, 'left while it was loading');
near.tick(true, 2);
open({});
await breath();
near.tick(true, 3);
near.tick(false);
near.tick(false);
assert.deepEqual(log, [3, 'gone']);
const index = readFileSync(new URL('../public/nature/index.js', import.meta.url), 'utf8');
assert(index.includes("import('./ice-fishing.js')") && !/^import .*ice-fishing/m.test(index), 'loaded only near the ice');
console.log(`[OK] ${G.counts.join(', ')} and ${F.counts.join(', ')} triangles, ${all} at most`);
