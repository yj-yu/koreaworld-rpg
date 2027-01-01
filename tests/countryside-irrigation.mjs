// Canals, stations and gates of the paddy plains: places clear of roads and houses, water that runs downhill, gates and water by season and region, ways over the
// canals, budget of every kind, room left for the other things of the fields, and that the file is what the rules give
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as theme from '../public/countryside/irrigation/index.js';
import { bankLift, checkLift, outletLift, waterOn } from '../public/countryside/irrigation/calendar.js';
import { crossings, lay } from '../public/countryside/irrigation/canal-line.js';
import { TILE, bankOf, canalsOf, encode } from '../public/countryside/irrigation/format.js';
import { createKeepOff, seasonalNear } from '../public/countryside/irrigation/keep-off.js';
import { profile, rimAt } from '../public/countryside/irrigation/profile.js';
import { LOW_PLAINS, PLAINS } from '../public/countryside/irrigation/regions.js';
import { LATERAL, RAISED, VERGE, sectionOf } from '../public/countryside/irrigation/sections.js';
import { createPlan } from '../public/countryside/field/plan.js';
import { irrigated } from '../public/countryside/field/calendar.js';
import { bankAt } from '../public/countryside/stream/bank.js';
import { landAt } from '../scripts/bake-salt-pans.mjs';
import { builtOn, roadsRound } from '../scripts/lib/country/ground.mjs';
import { straights } from '../scripts/lib/country/irrigation-canals.mjs';
import { countyAt } from '../scripts/lib/country/irrigation-land.mjs';
import { kindOf, signOf, stationsOf } from '../scripts/lib/country/irrigation-names.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const day = (month, d) => Math.round((Date.UTC(2026, month - 1, d) - Date.UTC(2026, 0, 1)) / 864e5);
const run = gen => { for (;;) { const { done, value } = gen.next(); if (done) return value; } };

// ---- names ----

assert.deepEqual(['봉림양수장', '학성배수장앞', '식만배수펌프장', '신림빗물펌프장', '금파취수장', '수문리'].map(kindOf), ['lift', 'drain', 'drain', null, null, null]);
assert.deepEqual(['은대1리.양수장입구', '학성배수장앞', '성남양수장건너', '양수장(구전방면)', '양수장 건너(월곡방면)'].map(signOf), ['양수장', '학성배수장', '성남양수장', '양수장', '양수장']);
assert.equal(stationsOf([{ name: '이곡양수장앞', x: 0, z: 0 }, { name: '이곡양수장건너', x: 15, z: 9 }, { name: '봉림양수장', x: 5000, z: 0 }]).length, 2, 'both sides of a road are one station');

// ---- the file ----

const file = new URL('../public/data/country/irrigation.json', import.meta.url);
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
assert(fs.statSync(file).size < 2e5, 'the file stays small');
const canals = Object.entries(data.canals).flatMap(([key, list]) => canalsOf(key, list));
const banks = data.banks.map(bankOf);
assert.deepEqual(encode({ canals, banks }), { canals: data.canals, banks: data.banks }, 'reads back what was written');
assert(canals.length > 3000 && banks.filter(b => b.kind === 'drain').length > 30);
for (const c of canals) assert(Math.hypot(c.x, c.z) > 13000 && c.length >= 26 && c.length <= 64);
for (const b of banks) {
  assert(Math.hypot(b.x, b.z) > 13000);
  if (b.kind === 'drain' && !b.name) assert(LOW_PLAINS.has(countyAt(b.x, b.z)), `drainage station in ${countyAt(b.x, b.z)}`);
}
for (const county of ['김제시', '부안군', '김해시', '당진시', '익산시', '나주시']) assert(banks.some(b => b.kind === 'drain' && countyAt(b.x, b.z) === county), `no drainage station in ${county}`);

// a sample of canals, looked at with code the bake did not choose them with
const parallel = (c, q) => Math.abs(Math.sin(Math.atan2(q.az - q.bz, q.bx - q.ax) - c.yaw)) < .06;
for (let i = 0; i < canals.length; i += 23) {
  const c = canals[i];
  const { half } = sectionOf(c.raised);
  const at = (t, v) => [c.x + Math.cos(c.yaw) * t + Math.sin(c.yaw) * v, c.z - Math.sin(c.yaw) * t + Math.cos(c.yaw) * v];
  for (const t of [-c.length / 2, 0, c.length / 2]) {
    const [x, z] = at(t, 0);
    assert.equal(landAt(x, z).cover, 11, 'on farmland');
    assert(!builtOn(x, z, half + .5), 'clear of buildings');
    assert(!seasonalNear(x, z, half));
  }
  for (const q of roadsRound(...at(0, 0), half)) assert(!parallel(c, q), 'the canal does not lie in its road');
  const [x, z] = at(0, -(half + VERGE));
  const road = [...roadsRound(x, z, 1.2)].filter(q => parallel(c, q));
  assert(road.length, `no farm road on the near side of the canal at ${c.x}, ${c.z}`);
}
assert.deepEqual([...straights([0, 0, 10, 0, 20, .1, 30, 0, 30, 40])].map(q => q.l), [30, 40], 'a bend ends a stretch');

// ---- the seasonal ground of the fields, against the fields themselves ----

{
  const kinds = new Set();
  for (const when of [day(3, 1), day(6, 2), day(9, 20), day(10, 14), day(10, 28)]) {
    const env = await testEnv({ day: when, H: () => 6 });
    const [x, z] = env.xz(35.80, 126.87);
    const plan = createPlan();
    let list;
    for (let k = 0; k < 80; k++) list = plan.near(x, z, 700, env);
    for (const s of list) {
      if (!['planting', 'harvest', 'scarecrows', 'sheaves', 'manure'].includes(s.kind)) continue;
      kinds.add(s.kind);
      assert(seasonalNear(s.x, s.z, .5), `${s.kind} at ${s.x}, ${s.z} is not kept free`);
    }
  }
  assert(kinds.size >= 3, [...kinds].join());
}

// ---- seasons and regions ----

const [NORTH, SOUTH] = [38.2, 35.2];
for (let d = 0; d < 365; d++) {
  for (const lat of [NORTH, 36.5, SOUTH]) assert.equal(waterOn(d, lat) !== 'dry', irrigated(d), 'water on the same days as in the small canals of the fields');
}
assert.equal(waterOn(day(1, 15), 36), 'dry');
assert.deepEqual([waterOn(day(5, 1), NORTH), waterOn(day(5, 1), SOUTH)], ['full', 'low'], 'the north is planted first');
assert.deepEqual([waterOn(day(6, 10), NORTH), waterOn(day(6, 10), SOUTH)], ['full', 'full']);
assert.deepEqual([waterOn(day(9, 16), NORTH), waterOn(day(9, 16), SOUTH)], ['low', 'full'], 'the north is drained first');
const seeds = Array.from({ length: 200 }, (_, k) => k * 31);
assert(seeds.every(s => checkLift('dry', s) === 1 && outletLift('dry', s, 1) === 0 && outletLift('low', s, 1) === 0));
assert(seeds.some(s => outletLift('full', s, 1) > 0) && seeds.some(s => outletLift('full', s, 1) === 0));
assert(seeds.every(s => bankLift(day(4, 1), s) === 1) && seeds.some(s => bankLift(day(7, 20), s) === 0));

// ---- the line of a canal ----

for (const slope of [0, .004, -.008, .03, -.045]) {
  const ground = (t, v) => 10 + slope * t + .06 * Math.sin(t / 3) + .02 * v;
  for (const sec of [LATERAL, RAISED]) {
    const { down, pieces } = profile(ground, -30, 30, sec);
    const water = down > 0 ? pieces.flatMap(p => [p.ya, p.yb]) : pieces.toReversed().flatMap(p => [p.yb, p.ya]);
    for (let i = 1; i < water.length; i++) assert(water[i] <= water[i - 1] + 1e-9, `water runs uphill at slope ${slope}`);
    if (Math.abs(slope) > .01) assert.equal(down, slope < 0 ? 1 : -1);
    assert.equal(pieces.some((p, k) => k && Math.abs(p.ya - pieces[k - 1].yb) > .02), Math.abs(slope) > .012, 'drops on steep ground only');
    for (let t = -30; t <= 30; t += .5) for (const v of [-sec.half, 0, sec.half]) assert(rimAt(pieces, t) - sec.deep > ground(t, v), 'the ground comes through the floor');
  }
}
assert.equal(profile((t, v) => 10 + (t > 0 ? 2 : 0) + 0 * v, -30, 30, LATERAL), null, 'no canal over a step');
{
  const road = t => t > 4 && t < 10;
  const both = run(lay(60, t => !road(t), road));
  assert(both.culvert && both.runs.length === 2 && both.runs[0][1] <= 4 && both.runs[1][0] >= 10, 'a culvert under a road');
  const wall = run(lay(60, t => !road(t), () => false));
  assert(!wall.culvert && wall.runs.length === 1, 'and none under a shed');
  assert.equal(run(lay(60, t => Math.abs(t) % 12 > 3, () => false)), null, 'no bits and pieces');
}
for (const l of [14, 30, 64]) {
  const list = crossings([0, l]);
  assert(list[0] <= 11.3 && l - list.at(-1) <= 11.3 && list.every((t, k) => !k || t - list[k - 1] < 23));
}

// ---- canals on the ground ----

const most = {};
const note = (site, [far, near]) => {
  const kind = site.kind === 'canal' ? (site.raised ? 'raised' : 'canal') : site.kind;
  const m = most[kind] ||= [0, 0];
  m[0] = Math.max(m[0], far);
  m[1] = Math.max(m[1], near);
};
const PLACE = { x: -20000.5, z: 190000 };
const canalAt = (over = {}) => ({ kind: 'canal', k: 'c', ...PLACE, yaw: .7, length: 64, raised: false, r: 34, seed: 5, ...over });
const colours = g => new Set(Array.from({ length: g.n }, (_, i) => g.c.subarray(i * 4, i * 4 + 3).join()));

for (const raised of [false, true]) {
  for (const tilt of [0, .006, .035]) {
    for (const when of [day(1, 10), day(4, 26), day(6, 10), day(11, 20)]) {
      for (const seed of [5, 77, 4242]) {
        const env = await testEnv({ day: when, hour: 12, H: (x, z) => 12 + tilt * (x - PLACE.x) + .05 * Math.sin(z / 9) });
        const site = canalAt({ raised, seed, yaw: seed / 3 });
        const a = checkSite(theme, site, env, { far: 450, near: 900, high: 3.2 });
        assert(a.tris[0] > 80);
        note(site, a.tris);
        for (const g of a.shapes) assert(outward(g) >= .97, `${outward(g)}`);
        // people get over it: at each way the solids leave a gap as wide as a person
        assert(a.ways.length >= 3);
        for (const [x, z, y, , line] of a.ways) {
          assert(a.solids.every(([sx, sz, r]) => Math.max(Math.abs(sx - x), Math.abs(sz - z)) - r > .35), 'a solid on the slab');
          assert(line.every(([t], k) => !k || t > line[k - 1][0]), 'the way runs from side to side');
          const c = Math.cos(a.ways[0][3]);
          const s = -Math.sin(a.ways[0][3]);
          for (const [t, h] of [line[0], line.at(-1)]) {
            assert(Math.abs(y + h - env.H(x + c * t, z + s * t)) < .12, 'the way ends on the ground');
            assert(Math.abs(t) < sectionOf(raised).half + VERGE + .05, 'its steps keep off the road');
          }
        }
        for (const [, , , top] of a.solids) assert(top - 12 < 4.5);
      }
    }
  }
}
{
  // the gap in the solids is met by the slab, and the rest of the wall is closed
  const env = await testEnv({ day: day(6, 10), hour: 12, H: () => 12 });
  const a = buildSite(theme, canalAt({ yaw: 0 }), env);
  const xs = a.solids.map(([x, , r]) => [x - r, x + r]).sort((p, q) => p[0] - q[0]);
  const gaps = xs.slice(1).filter((p, k) => p[0] - xs[k][1] > .9);
  assert.equal(gaps.length, a.ways.length);
  assert.equal(a.texts.length, 3);
  for (const [, x, z, nx, nz] of a.texts) assert(Math.abs(nx) < 1e-6 && nz < -.99 && z < PLACE.z - LATERAL.half && Math.abs(x - PLACE.x) < 32, 'the board looks at the road');
  // wet in June, silt and ice in January
  const winter = buildSite(theme, canalAt({ yaw: 0 }), await testEnv({ day: day(1, 10), hour: 12, H: () => 12 }));
  const [w, s] = [colours(winter.shapes[0]), colours(a.shapes[0])];
  assert([...s].some(c => !w.has(c)) && [...w].some(c => !s.has(c)));
  // a road across it: nothing over the road
  const crossed = buildSite(theme, canalAt({ yaw: 0 }), await testEnv({
    day: day(6, 10), hour: 12, H: () => 12, free: (x, z, r) => Math.abs(x - PLACE.x - 6) > 2 + r, road: (x, z, r) => (Math.abs(x - PLACE.x - 6) < 2 + r ? { way: { pts: [], w: 4 }, d: 0 } : null),
  }));
  assert(crossed.tris[0] > 150);
  for (const g of crossed.shapes) for (let i = 0; i < g.p.length; i += 3) assert(Math.abs(g.p[i] - PLACE.x - 6) > 1.9, 'something stands on the road');
  for (const [x, , r] of crossed.solids) assert(Math.abs(x - PLACE.x - 6) - r > 1.9);
  assert.equal(buildSite(theme, canalAt(), await testEnv({ free: () => false })).tris[0], 0);
  // the game gives a farm road a pavement that the map does not have: the canal lies on its far side, not on it and not missing
  for (const pavement of [.4, 1.3, 2.9]) {
    const s = canalAt();
    const field = (x, z) => (x - s.x) * Math.sin(s.yaw) + (z - s.z) * Math.cos(s.yaw); // metres from the line of the file towards the field
    const built = buildSite(theme, s, await testEnv({ day: day(6, 10), hour: 12, H: () => 12, road: () => null, free: (x, z, r) => field(x, z) - r > -1 + pavement }));
    assert(built.tris[0] > 200, `${built.tris} triangles beside a pavement of ${pavement} m`);
    for (const c of built.solids) assert(field(c[0], c[1]) > pavement - 1, 'on the pavement');
  }
}

// ---- banks ----

/** A river along x in ground as the game lays it: points 10 m apart, the bed 3 m under its banks */
function river({ width = 60, level = 5, rise = 2.75, behind = 11 } = {}) {
  const z0 = PLACE.z;
  const wet = z => z >= z0 && z <= z0 + width;
  const node = z => level + (wet(z) ? -.25 : rise);
  const H = (x, z) => { const j = Math.floor(z / 10); const q = z / 10 - j; return node(j * 10) * (1 - q) + node(j * 10 + 10) * q; };
  const cover = (x, z) => (wet(Math.round(z / 10) * 10) ? 3 : behind);
  return { H, cover, free: (x, z) => cover(x, z) !== 3 };
}

const inFile = kind => ({ canals: {}, banks: [[['drain', 'lift', 'sluice'].indexOf(kind), Math.round(PLACE.x), PLACE.z - 8, kind === 'lift' ? '봉림양수장' : 0]] });
for (const kind of ['drain', 'lift', 'sluice']) {
  for (const shape of [{}, { rise: 1.6 }, { rise: 4.5, width: 200 }]) {
    for (const [when, hour] of [[day(1, 10), 22], [day(7, 20), 12]]) {
      const env = await testEnv({ ...river(shape), day: when, hour });
      const sites = theme.createIrrigation(inFile(kind));
      let list;
      for (let k = 0; k < 8; k++) list = sites(PLACE.x, PLACE.z - 60, 200, env);
      if (!list.length) continue; // the bank belongs to a pumping station or a pier here
      const [site] = list;
      assert.equal(site.kind, kind);
      const a = checkSite(theme, site, env, { far: 450, near: 900, high: 13, deep: 7 });
      if (kind === 'sluice' && site.bank.rise < 1.2) {
        assert.equal(a.tris[0] + a.tris[1], 0, 'no gate in the flat shore of a lake');
        continue;
      }
      assert(a.tris[0] > 100, `${kind} is built`);
      note(site, a.tris);
      for (const g of a.shapes) assert(outward(g) >= .97, `${kind} ${outward(g)}`);
      assert(a.solids.length > 1 && a.texts.length >= 3);
      if (kind === 'lift') assert(a.texts.some(([str]) => str === '봉림양수장'));
      if (kind === 'drain') assert(a.texts.some(([str]) => str === '배수장'));
      if (kind !== 'sluice') {
        const [, , z] = a.texts.find(([str]) => /양수장|배수장/.test(str));
        assert(z < site.bank.z + site.bank.crest, 'the hall stands behind the bank');
      }
      // something reaches the water
      assert(a.shapes.some(g => { for (let i = 2; i < g.p.length; i += 3) if (g.p[i] > site.bank.z + .3) return true; return false; }), `${kind} reaches the river`);
    }
  }
  assert(most[kind], `${kind} was never built`);
}
{
  const env = await testEnv({ ...river(), day: day(7, 20), hour: 12 });
  const bank = bankAt(env, PLACE.x, PLACE.z - 8);
  const of = seed => buildSite(theme, { kind: 'sluice', k: 's', ...PLACE, r: 12, seed, bank, name: '' }, env);
  const shut = seeds.find(s => bankLift(env.day, s) === 0);
  const july = of(shut);
  const april = buildSite(theme, { kind: 'sluice', k: 's', ...PLACE, r: 12, seed: shut, bank, name: '' }, await testEnv({ ...river(), day: day(4, 1), hour: 12 }));
  assert.notDeepEqual(july.shapes[0].p, april.shapes[0].p, 'a gate that is shut in the floods is open in spring');
}

// ---- wiring ----

{
  const flat = { H: () => 6, cover: () => 11, hour: 12 };
  const start = canals.find(c => countyAt(c.x, c.z) === '김제시');
  const count = async when => {
    const env = await testEnv({ ...flat, day: when });
    const own = await theme.load(env);
    assert.equal(theme.sites(own, start.x, start.z, 1500, env).length, 0, 'nothing before the fields are known');
    let list;
    for (let k = 0; k < 6; k++) list = theme.sites(own, start.x, start.z, 1500, env);
    return { list, own, env };
  };
  const { list, own, env } = await count(day(6, 10));
  assert(list.length > 2, `${list.length} canals`);
  assert.equal(new Set(list.map(s => s.k)).size, list.length);
  assert.deepEqual(theme.sites(own, start.x, start.z, 1500, env).map(s => s.k), list.map(s => s.k), 'the same at the next look');
  const january = await count(day(1, 10));
  assert.deepEqual(january.list.map(s => s.k), list.map(s => s.k), 'a site keeps its key');
  assert(january.list.every((s, k) => s.version !== list[k].version), 'and is built anew when the water comes');
  assert.deepEqual(january.list.map(s => [s.x, s.z]), list.map(s => [s.x, s.z]), 'no canal comes or goes with the season');
  // nothing on ground that the fields use all year
  const still = Object.create(env, { day: { value: 10 } });
  const plan = createPlan();
  for (const s of list) {
    let others;
    for (let k = 0; k < 20; k++) others = plan.near(s.x, s.z, s.r, still);
    for (const o of others) assert(Math.hypot(o.x - s.x, o.z - s.z) >= o.r + s.r - 1.01, `${o.kind} on a canal`);
  }
  const wait = createKeepOff();
  assert.equal(wait({ ...list[0], settled: undefined, looks: 0 }, Object.create(env, { countyReady: { value: false } })), undefined);
}
assert(theme.R <= 260 && theme.FINE >= 30 && theme.FINE <= 70 && TILE > 0 && PLAINS.size > LOW_PLAINS.size);
console.log('[OK] irrigation', canals.length, 'canals', banks.length, 'banks; most triangles', JSON.stringify(most));
