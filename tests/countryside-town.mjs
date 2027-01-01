// Centres of the eup and myeon towns: the list of places, what stands there on which day and hour, that nothing stands in anything else, sizes, budget
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as town from '../public/countryside/town/index.js';
import * as cal from '../public/countryside/town/calendar.js';
import { hand, isOpen, survey } from '../public/countryside/town/ground.js';
import { ROLES, createPlaces, encodeTowns } from '../public/countryside/town/places.js';
import { layout, stateOf } from '../public/countryside/town/plan.js';
import { cabbages, rootsOf } from '../public/countryside/town/regions.js';
import { atJunction, isFree, isWet, pavement } from '../scripts/lib/country/town-ground.mjs';
import { roadsRound } from '../scripts/lib/country/ground.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const data = JSON.parse(fs.readFileSync(new URL('../public/data/country/towns.json', import.meta.url)));
const places = createPlaces(data.towns);
const all = places.near(0, 0, 9e5);
const now = { day: 0, hour: 12, weekday: 3 };
const clock = Object.fromEntries(Object.keys(now).map(k => [k, { get: () => now[k], enumerable: true }]));
const envWith = async over => Object.defineProperties(await testEnv(over), clock);
const env = await envWith({});
const day = (month, d) => Math.round((Date.UTC(2026, month - 1, d) - Date.UTC(2026, 0, 1)) / 864e5);
const at = (d, hour = 12, weekday = 3, wind = false) => ({ day: d, hour, weekday, wind });

// ---- the list ----

const sample = [{ name: '충북|청주시 흥덕구|오송읍', places: [{ x: 5000, z: 90010, yaw: 6.28, role: 'march' }, { x: 5100, z: 89900, yaw: 1.5, role: 'notice' }] }];
const back = createPlaces(encodeTowns(sample)).near(5050, 90000, 200);
assert.deepEqual(back.map(p => [p.x, p.z, p.role, p.county, p.town]), [[5000, 90010, 'march', '청주시', '오송읍'], [5100, 89900, 'notice', '청주시', '오송읍']]);
assert(Math.cos(back[0].yaw - 6.28) > .999 && Math.abs(back[1].yaw - 1.5) < .02, 'a full turn does not spill into the role');
assert.equal(all.length, places.count);
for (const p of all) assert(places.near(p.x, p.z, 0).includes(p), 'a place far from the middle of its town is found');

// A shared cell is not a reason to decode a town. Exercise both sides
// of zero, including a rental yard whose edge reaches past its centre.
const outskirts = createPlaces(encodeTowns([
  {name:'충북|보은군|가면', places:[
    {x:-1204,z:-1,yaw:0,role:'notice'}, {x:-4,z:-1,yaw:0,role:'rental'},
  ]},
  {name:'충북|보은군|나면', places:[{x:1500,z:20,yaw:0,role:'rest'}]},
]));
assert.deepEqual(outskirts.near(4,-1,0), []);
assert.equal(outskirts.retained(), 0);
assert.deepEqual(outskirts.near(3.5,-1,0), []);
assert.deepEqual(outskirts.near(3.49,-1,0).map(p => p.role), ['rental']);
assert.equal(outskirts.retained(), 1);
outskirts.clear();
assert.deepEqual(outskirts.near(174,-1,170), []);
assert.equal(outskirts.retained(), 0);
assert.deepEqual(outskirts.near(173,-1,170).map(p => p.role), ['rental']);

// Compare the ordinary streaming radius against a full scan in grid order.
const travel = createPlaces(data.towns,32);
for (let i = 0; i < all.length; i += 37) {
  const x = all[i].x + 160, z = all[i].z - 25;
  const expected = all.filter(p => Math.hypot(p.x-x,p.z-z) < 170 + p.r);
  assert.deepEqual(travel.near(x,z,170), expected);
}
assert.ok(travel.retained() <= 32);

const names = new Set(all.map(p => [p.sido, p.county, p.town].join()));
assert(names.size > 1000, `${names.size} towns`);
const of = role => all.filter(p => p.role === role);
for (const p of all) {
  assert(Math.hypot(p.x, p.z) > 13000 && p.sido !== '서울');
  if (!['rental', 'memorial', 'march'].includes(p.role)) assert(/[읍면]$/.test(p.town), `${p.role} in ${p.town}`);
}
// known places: the machine rental of Okcheon and the monument of Jori in Paju lie where the bus stops of that name are
assert(of('rental').some(p => p.county === '옥천군') && of('march').some(p => p.county === '파주시'));
for (const [lat, lon, name] of [[37.4893, 127.4916, '양평읍'], [36.3064, 127.5713, '옥천읍'], [34.5733, 126.5993, '해남읍'], [35.5445, 128.4922, '창녕읍']]) {
  const near = places.near(...env.xz(lat, lon), 1500);
  assert(near.length >= 4 && near.some(p => p.town === name), `${name}: ${near.length}`);
}
const radius = Object.fromEntries(ROLES.map(r => [r.id, r.r]));
for (const p of all) for (const q of places.near(p.x, p.z, 10)) if (q !== p) assert(Math.hypot(p.x - q.x, p.z - q.z) > radius[p.role] + radius[q.role], `${p.role} in ${q.role} at ${p.x}, ${p.z}`);
for (const p of all.filter((_, i) => i % 60 === 0)) {
  assert(isFree(p.x, p.z, p.r) && !isWet(p.x, p.z), `taken ground at ${p.x}, ${p.z}`);
  const ahead = [...roadsRound(p.x + Math.sin(p.yaw) * (p.r + 2), p.z + Math.cos(p.yaw) * (p.r + 2), 6)];
  assert(ahead.length, 'the front looks at a road');
  if (p.role !== 'crossing') for (const q of roadsRound(p.x, p.z, 20)) if (q.d < 12 && q.c === 3) assert(q.d > p.r - .8, 'not on the road');
}
const crossings = of('crossing').filter((_, i) => i % 50 === 0);
assert(crossings.filter(p => atJunction(p.x, p.z, Math.sin(p.yaw), Math.cos(p.yaw), 20)).length > crossings.length * .9);
assert(pavement(3) > 2 * radius.crossing, 'the parasol leaves room on the pavement');

// ---- the year, the week and the day ----

assert(cal.parasolOpen(day(7, 20)) && !cal.parasolOpen(day(7, 20), true) && !cal.parasolOpen(day(12, 20)));
assert.equal(cal.squareShow(day(12, 20), true), 'lights');
assert.equal(cal.squareShow(day(12, 20), false), null);
assert(cal.squareShow(day(7, 1), true) === 'flowers' && cal.squareShow(day(2, 20), true) === null);
assert.notEqual(cal.greeting(day(12, 25)), cal.greeting(day(12, 26)));
assert.deepEqual([day(4, 1), day(7, 1), day(10, 15), day(1, 10)].map(cal.bedding), ['pansy', 'petunia', 'chrysanthemum', 'kale']);
assert(cal.away(day(6, 1)).transplanter && !cal.away(day(6, 1)).combine && cal.away(day(10, 10)).combine && !cal.away(day(1, 10)).tractor);
assert(cal.wreaths(day(6, 6), false) && !cal.wreaths(day(6, 6), true) && cal.wreaths(day(3, 1), true) && !cal.wreaths(day(3, 1), false));
const texts = d => new Set(Array.from({ length: 12 }, (_, seed) => cal.message(d, seed).text));
assert(texts(day(4, 10)).has('산불 조심 기간') && !texts(day(8, 1)).has('산불 조심 기간') && texts(day(8, 1)).has('한낮 야외작업 자제') && !texts(day(1, 10)).has('한낮 야외작업 자제'));

// a real year, day by day: how often each town buys rice and is visited by the bus
const START = 4; // 1 January 2026 was a Thursday
const year = Array.from({ length: 365 }, (_, d) => [d, (START + d) % 7]);
const buying = year.map(() => 0);
for (let seed = 0; seed < 300; seed++) {
  const days = year.filter(([d, w]) => cal.buysRice(d, w, seed));
  assert.equal(days.length, 3, `town ${seed} buys on ${days.length} days`);
  assert(days[0][0] >= day(10, 23) && days[2][0] <= day(12, 31) && days[2][0] - days[0][0] === 2);
  for (const [d] of days) buying[d]++;
  const visits = year.filter(([d, w]) => cal.busHere(d, 10, w, seed));
  assert(visits.length > 5 && visits.length < 32, `${visits.length} visits of the bus`);
  assert(visits.every(([, w]) => w > 0 && w < 6));
}
assert(Math.max(...buying) < 100, 'the towns take turns');
assert(cal.scooters(day(5, 6), 12, 3, 7) > 0 && cal.scooters(day(5, 6), 21, 3, 7) === 0 && cal.scooters(day(5, 6), 12, 0, 7) === 0);
assert.equal(cal.walkers(day(5, 6), 3, 7), 0);

// public holidays: 1 January 2027 is a Friday, 9 October 2026 too. The health post is shut, the day after is a plain Saturday
const kst = (y, m, d, h = 12) => Date.UTC(y, m - 1, d, h - 9);
assert.deepEqual(cal.dateOf({}, kst(2027, 1, 1)), { weekday: 5, holiday: true });
assert.deepEqual(cal.dateOf({}, kst(2027, 1, 1, 0) - 1), { weekday: 4, holiday: false });
assert.deepEqual(cal.dateOf({}, kst(2027, 1, 2)), { weekday: 6, holiday: false });
{
  const open = of('clinic').filter(p => { const s = stateOf(p, at(day(10, 9), 10, 5)); return s.scooters || s.bus; });
  assert(open.length > of('clinic').length / 2, 'an ordinary Friday');
  for (const p of open) assert.deepEqual(stateOf(p, { ...at(day(10, 9), 10, 5), holiday: true }), { scooters: 0, bus: false });
}

const trades = (county, d, hour = 12) => new Set(Array.from({ length: 200 }, (_, seed) => cal.trade(d, hour, 1, seed, { county })));
assert(trades('무안군', day(6, 20)).has('onion') && trades('의성군', day(6, 20)).has('garlic') && !trades('평창군', day(6, 20)).has('onion') && !trades('무안군', day(9, 1)).has('onion'));
assert(trades('평창군', day(8, 20)).has('cabbage') && !trades('해남군', day(8, 20)).has('cabbage') && trades('해남군', day(1, 20)).has('cabbage') && !trades('청양군', day(1, 20)).has('cabbage'));
assert(trades('청양군', day(11, 20)).has('cabbage') && !trades('청양군', day(11, 20), 22).has('cabbage'), 'nobody sells cabbage at night');
assert(trades('청양군', day(4, 25)).has('seedlings') && trades('청양군', day(3, 10)).has('fertiliser') && trades('청양군', day(3, 10)).has(null));
const counties = new Set(all.map(p => p.county));
for (const c of ['무안군', '신안군', '함평군', '함양군', '합천군', '의성군', '창녕군', '남해군', '고흥군', '서산시', '태안군', '단양군']) assert(counties.has(c) && rootsOf({ county: c }), c);
for (const c of ['평창군', '정선군', '강릉시', '해남군', '진도군']) assert(counties.has(c) && cabbages({ county: c }).join() !== cabbages({ county: '청양군' }).join(), c);

// ---- layouts: inside the circle, nothing in anything else ----

const DAYS = [day(1, 10), day(3, 1), day(4, 25), day(6, 6), day(6, 20), day(8, 20), day(10, 15), day(11, 11), day(11, 25), day(12, 20)];
const seen = new Set();
for (const p of all.filter((_, i) => i % 5 === 0)) {
  for (const d of DAYS) {
    const pieces = layout(p, stateOf(p, at(d)));
    pieces.forEach((a, i) => {
      seen.add(a.shape);
      assert(town.SHAPES[a.shape], `no shape ${a.shape}`);
      assert(Math.hypot(a.u, a.v) < p.r + .1, `${a.shape} outside of ${p.role}`);
      for (const b of pieces.slice(0, i)) assert(Math.hypot(a.u - b.u, a.v - b.v) > .8 * Math.min(a.r, b.r) + .4, `${p.role}: ${a.shape} and ${b.shape}`);
    });
  }
}
const helpers = ['layers'];
assert.deepEqual(Object.keys(town.SHAPES).filter(k => !seen.has(k) && !helpers.includes(k)), [], 'every shape is used somewhere');
const share = (role, pick) => of(role).filter(p => pick(stateOf(p, at(day(12, 20))))).length / of(role).length;
assert(share('square', s => s.show === 'lights') > .3 && share('square', s => s.show === 'lights') < .7);

// ---- the ground is looked at once ----

{
  const place = { x: 0, z: 90000, yaw: .7, r: 5, role: 'clinic' };
  let ours = false;
  const ground = { H: () => 20, free: (x, z) => !ours && Math.hypot(x, z - 90000) > 1.5 };
  const run = e => { const g = survey(place, e); let q; do q = g.next(); while (!q.done); return q.value; };
  const grid = run(ground);
  assert(!isOpen(grid, 0, 0, .3) && isOpen(grid, 3, 0, .8) && !isOpen(grid, 2, 0, 1.4), 'a tree in the middle');
  assert(!isOpen(grid, 9, 0, .5), 'outside the place');
  ours = true;
  assert.equal(run(ground), grid, 'things of the last hour do not take the ground from those of this one');
  const slope = { H: x => 20 + x * .3, free: () => true };
  const none = { far: { at: () => null }, near: { at: () => null } };
  assert.equal(hand(place, grid, { u: 3, v: 0, r: 1.4, turn: 0 }, slope, none), null, 'nothing large on a steep place');
  assert(hand(place, grid, { u: 3, v: 0, r: .4, turn: 0 }, slope, none).drop > .1, 'the feet of a small one reach down');
}
{
  const taken = await envWith({ free: () => false });
  const site = town.sites(createPlaces(data.towns), of('notice')[0].x, of('notice')[0].z, 5, taken)[0];
  assert.deepEqual(buildSite(town, site, taken).tris, [0, 0], 'taken ground stays empty');
}

// ---- sites change with the hour ----

{
  const p = of('clinic').find(q => cal.scooters(day(5, 6), 12, 3, Math.round(q.x) * 31 + Math.round(q.z)) > 0);
  const get = () => town.sites(places, p.x, p.z, 1, env).find(s => s.place === p);
  Object.assign(now, at(day(5, 6), 12));
  const noon = get();
  assert(get() === noon && noon.k.startsWith(town.follows), 'the same object while nothing changes');
  now.hour = 20;
  const night = get();
  assert(night.k !== noon.k && night.was === noon.k && night.pieces.length < noon.pieces.length);
}

// ---- sites: budget, height, circle ----

const flat = await envWith({ H: (x, z) => 20 + .4 * Math.sin(x / 60) + .3 * Math.cos(z / 70) });
const most = {};
const words = new Set();
for (const d of DAYS) {
  for (let weekday = 1; weekday < 6; weekday += 2) {
    Object.assign(now, at(d, 10, weekday));
    const count = {};
    for (const s of town.sites(places, 0, 0, 9e5, flat)) {
      const kind = s.place.role + ' ' + (s.state.trade || s.pieces.map(q => q.shape).join(' '));
      count[kind] = (count[kind] || 0) + 1;
      if (count[kind] > 3) continue;
      const a = checkSite(town, s, flat, { high: 5.2, deep: .8 });
      most[kind] = (most[kind] || [0, 0]).map((v, i) => Math.max(v, a.tris[i]));
      // the blades of seedlings are lit from above on both of their sides
      const least = s.state.trade === 'seedlings' ? .7 : .97;
      for (const g of a.shapes) assert(outward(g) >= least, `${kind}: ${outward(g)}`);
      for (const [str, x, z, nx, nz, , y] of a.texts) {
        words.add(str);
        assert(Math.abs(Math.hypot(nx, nz) - 1) < 1e-9 && y > flat.H(x, z) - .1 && Math.hypot(x - s.x, z - s.z) < s.r + 1.5);
      }
      if (s.pieces.length > 1) assert(a.steps >= s.pieces.length, 'work is cut into steps');
    }
  }
}
for (const w of ['무인택배함', '무더위쉼터', '한파쉼터', '메리 크리스마스', '이동 건강검진', '농기계임대사업소', '공공비축벼', '고추 모종']) assert(words.has(w), w);
assert(![...words].some(w => /[\d]{3}/.test(w)), 'no telephone numbers');
const top = i => Math.max(...Object.values(most).map(v => v[i]));
console.log(`[OK] countryside town: ${names.size} towns, ${all.length} places, at most ${top(0)} triangles far and ${top(1)} near`);
if (process.argv.includes('--list')) console.log(most);
