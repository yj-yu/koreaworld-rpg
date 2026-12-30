// Quays of fishing villages: which place holds what in which season, that nothing stands in the sea or in each other, sizes, budget
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as harbour from '../public/countryside/harbour/index.js';
import { footing } from '../public/countryside/harbour/footing.js';
import { createPen } from '../public/countryside/harbour/pen.js';
import { RADIUS, SIDE, kindOf, layout } from '../public/countryside/harbour/plan.js';
import { coastOf, potsOf } from '../public/countryside/harbour/regions.js';
import { ashore, shellHeap, workAt } from '../public/countryside/harbour/seasons.js';
import { createSpots, encodeSpots } from '../public/countryside/harbour/spots.js';
import { pointIndex } from '../public/countryside/compact.js';
import { fishingWaters, fishingShores } from '../scripts/lib/country/fishing-shores.mjs';
import { sculpt } from '../public/nature/kit.js';
import { landAt } from '../scripts/bake-salt-pans.mjs';
import { clear } from '../scripts/lib/country/ground.mjs';
import { checkSite, outward, testEnv } from './lib/countryside.mjs';

const data = JSON.parse(fs.readFileSync(new URL('../public/data/country/harbours.json', import.meta.url)));
const spots = createSpots(data);
const all = spots.near(0, 0, 9e5);
const env = await testEnv();
const at = (lat, lon) => env.xz(lat, lon);
const day = (month, d) => Math.round((Date.UTC(2026, month - 1, d) - Date.UTC(2026, 0, 1)) / 864e5);

// ---- list of places ----

assert.equal(all.length, spots.count);
const sample = [{ x: -5000, z: 90000, yaw: 6.27, flags: 5, county: 'b' }, { x: 12, z: -7, yaw: 1.5, flags: 2, county: 'a' }];
const [back] = createSpots(encodeSpots(sample)).near(12, -7, 1);
assert(back.county === 'a' && back.open && !back.port && !back.mole && Math.abs(back.yaw - 1.5) < .02);
const wrap = createSpots(encodeSpots(sample)).near(-5000, 90000, 1)[0];
assert(wrap.port && wrap.mole && wrap.county === 'b', 'a full turn does not spill into the flags');
for (const [name, lat, lon, county] of [['Jeodong', 37.497, 130.912, '경북 울릉군'], ['Daebyeon', 35.225, 129.228, '부산 기장군'], ['Mijo', 34.712, 128.045, '경남 남해군'], ['Ganggu', 36.36, 129.39, '경북 영덕군'], ['Hado', 33.52, 126.89, '제주 제주시']]) {
  const near = spots.near(...at(lat, lon), 1500);
  assert(near.length >= 5 && near.every(s => s.county === county), name);
}
for (const s of all) {
  assert(Math.hypot(s.x, s.z) > 13000);
  assert(spots.near(s.x, s.z, 44).length === 1, `two places in one at ${s.x}, ${s.z}`);
}
for (const s of all.filter((_, i) => i % 40 === 0)) {
  assert(!landAt(s.x, s.z).sea && clear(s.x, s.z, 4), 'on dry and free ground');
  const ahead = [20, 40, 60, 75].some(d => landAt(s.x + d * Math.sin(s.yaw), s.z + d * Math.cos(s.yaw))?.sea);
  assert(ahead, `no sea before ${s.x}, ${s.z}`);
}

// The final link of a crowded cell cannot wrap to the zero sentinel.
for (const count of [65535, 65536]) {
  const origin = () => 0;
  const chain = pointIndex(count, 1, origin, origin, i => i, 1);
  assert.equal(chain.first(0, 0), 0);
  assert.equal(chain.next(count - 2), count - 1);
  assert.equal(chain.next(count - 1), -1);
  assert.equal(chain.get(count - 1), count - 1);
}

// ---- fishing shore survey ----

const survey = [...fishingWaters()];
assert.throws(() => [...fishingWaters({ 15147449: [[35, 126, '']], 15148635: [] })], /coordinate/);
for (const [x, z, source, county] of [
  [45068, 342021, '15147449', '전남 고흥군'],
  [-88366, 321577, '15148635', '전남 신안군'],
]) {
  const anchor = survey.find(p => Math.hypot(x - p.x, z - p.z) < 1);
  assert.equal(anchor.source, source);
  assert.equal(anchor.county, county);
  const here = spots.near(x, z, 150);
  assert.equal(here.length, 1);
  assert.equal(here[0].county, county);
  assert(!here[0].port, 'a survey record alone cannot imply a moored fishing boat');
  assert(kindOf(here[0], 0));
}

const water = { x: 45068, z: 342021, county: '전남 고흥군' };
const ground = { x: 45140.25, z: 341940.1, flags: 0, yaw: 0 };
const select = (overrides = {}) => {
  const empty = () => ({ near: () => false, add() {} });
  const town = () => '전남|고흥군|동일면';
  return [...fishingShores({
    waters: [water], occupied: empty(), fleet: empty(), chosen: empty(),
    candidates: () => [ground, ground], free: (x, z) => x === 45140 && z === 341940,
    towns: { at: town }, locate: town, ...overrides,
  })];
};
assert.equal(select().length, 1, 'one site per harbour after rounding');
assert.equal(select({ locate: () => null }).length, 0);
assert.equal(select({ locate: () => '전남|신안군|도초면' }).length, 0);
assert.equal(select({ waters: [{ ...water, county: '전남 신안군' }] }).length, 0);
assert.equal(select({ free: () => false }).length, 0);
assert.equal(select({ waters: [{ ...water, z: water.z + 151 }] }).length, 0);
for (const key of ['occupied', 'fleet', 'chosen']) {
  assert.equal(select({ [key]: { near: () => true }, candidates: () => assert.fail(key) }).length, 0);
}

// ---- coasts and seasons ----

const coasts = { east: [[38.2, 128.6], [36.36, 129.4], [35.22, 129.22], [37.5, 130.91]], south: [[34.84, 128.43], [34.73, 127.74], [34.31, 126.75], [35.05, 128.97]], west: [[36.13, 126.5], [34.79, 126.38], [37.5, 126.5], [34.69, 125.2]], jeju: [[33.52, 126.89], [33.22, 126.25], [33.96, 126.3]] };
for (const [coast, list] of Object.entries(coasts)) for (const p of list) assert.equal(coastOf(...at(...p)), coast, p.join());

const works = (county, when) => new Set(Array.from({ length: 200 }, (_, i) => workAt(county, when, i / 200)?.id));
assert(works('경북 울릉군', day(10, 15)).has('squid') && !works('경북 울릉군', day(4, 1)).has('squid'));
assert(works('경북 울릉군', day(1, 5)).has('squid'), 'the season runs over the turn of the year');
assert(!works('제주 제주시', day(10, 15)).has('squid') && !works('전남 완도군', day(10, 15)).has('squid'));
assert(works('충남 서천군', day(1, 20)).has('laver') && !works('충남 서천군', day(8, 1)).has('laver') && !works('경북 영덕군', day(1, 20)).has('laver'));
assert(works('경남 남해군', day(8, 1)).has('anchovy') && !works('경남 고성군', day(1, 20)).has('anchovy') && !works('강원 고성군', day(8, 1)).has('anchovy'), 'Goseong of the south, not of the east');
assert(works('부산 기장군', day(4, 10)).has('mustard') && works('전남 완도군', day(6, 15)).has('kelp') && works('전남 영광군', day(1, 20)).has('croaker'));
assert(potsOf('경북 영덕군').includes('crab') && potsOf('충남 서천군').join() === 'shells' && potsOf('경남 고성군').includes('tubes') && !potsOf('강원 고성군').includes('tubes'));
assert(ashore('crab', day(8, 1)) > 2 * ashore('crab', day(1, 20)), 'crab pots are ashore while fishing is closed');
assert(shellHeap(day(5, 20)) > shellHeap(day(12, 1)) && shellHeap(day(5, 20)) > shellHeap(day(9, 20)));
for (let d = 1; d < 365; d++) assert(Math.abs(shellHeap(d) - shellHeap(d - 1)) < .01, 'the heap does not jump');

const kinds = {};
for (const s of all) {
  const kind = kindOf(s, day(1, 20)) || 'nothing';
  const coast = coastOf(s.x, s.z);
  (kinds[coast] ||= {})[kind] = (kinds[coast][kind] || 0) + 1;
  if (kind === 'bulteok') assert.equal(coast, 'jeju');
  if (kind === 'landing') assert(s.port);
  if (kind === 'armour') assert(s.open && !s.port);
}
for (const coast of Object.keys(coasts)) assert(Object.keys(kinds[coast]).length >= 4 && kinds[coast].nothing > 0, coast);
assert(kinds.south.oysters > 100 && !kinds.east.oysters && !kinds.west.oysters && kinds.jeju.bulteok > 100);

// ---- plans: nothing stands in anything else ----

const DAYS = [day(1, 20), day(4, 15), day(6, 20), day(8, 1), day(10, 20)];
for (const s of all.filter((_, i) => i % 7 === 0)) {
  for (const when of DAYS) {
    const kind = kindOf(s, when);
    if (!kind) continue;
    const P = layout(s, kind, when, 12);
    assert(P.length >= 3);
    P.forEach((p, i) => {
      assert(harbour.SHAPES[p.shape], `no shape ${p.shape}`);
      assert(Math.abs(p.u) + p.r < SIDE + .1, `${p.shape} at ${p.u}`);
      if (p.v === undefined) return;
      assert(p.v + p.r < 0 || p.shape === 'beacon', `${p.shape} over the edge`);
      for (const o of P.slice(0, i)) if (o.v !== undefined) assert(Math.hypot(o.u - p.u, o.v - p.v) > o.r + p.r - .3, `${kind}: ${o.shape} and ${p.shape}`);
    });
  }
}

// ---- the quay is found where the ground is drawn ----

const SPOT = { x: 0, z: 400000, yaw: 0, port: false, open: true, mole: false, county: '경남 통영시' };
/** Level ground, then a slope into the sea at z = shore */
const quay = (shore, top = 2.6, slope = .26) => {
  const H = (x, z) => Math.max(-.5, Math.min(top, (SPOT.z + shore - z) * slope));
  return { H, cover: (x, z) => (H(x, z) < .8 ? 3 : 8), free: (x, z) => H(x, z) >= .8 };
};
for (const shore of [4, 12, 22, 60]) {
  const ground = quay(shore);
  const foot = footing(SPOT, ground);
  const [, z] = foot.at(0, 0);
  assert(ground.H(0, z) > 2.2 && Math.abs(z - SPOT.z) <= 14, `shore ${shore}`);
  const brink = foot.brink(0);
  if (shore < 30) assert(Math.abs(ground.H(...foot.at(0, brink))) < .3);
  else assert.equal(brink, null);
}
assert.equal(footing(SPOT, quay(200)), null, 'no sea in sight');
assert.equal(footing(SPOT, quay(-40)), null, 'in the sea');
assert.equal(footing(SPOT, quay(6, 30, 1.2)), null, 'a cliff');
assert.equal(footing(SPOT, { ...quay(12), H: (x, z) => (SPOT.z + 12 - z) * .2 }), null, 'a slope without level ground');

// ---- sites ----

const most = {};
const seen = new Set();
const places = Object.entries({ '경북 울릉군': [37.5, 130.9], '경북 영덕군': [36.4, 129.4], '경남 통영시': [34.84, 128.4], '충남 서천군': [36.1, 126.5], '전남 완도군': [34.3, 126.7], '부산 기장군': [35.2, 129.2], '전남 영광군': [35.3, 126.4], '제주 제주시': [33.5, 126.8] });
for (const [county, p] of places) {
  const [x, z] = at(...p).map(Math.round);
  for (const when of DAYS) {
    for (let i = 0; i < 24; i++) {
      const spot = { x: x + i * 50, z, yaw: i * .7, port: i % 3 === 0, open: i % 2 === 1, mole: false, county };
      const level = (px, pz) => 12 - (px - spot.x) * Math.sin(spot.yaw) - (pz - spot.z) * Math.cos(spot.yaw);
      const H = (px, pz) => Math.max(-.4, Math.min(2.6, level(px, pz) * .26));
      const world = await testEnv({ H, cover: (px, pz) => (H(px, pz) < .8 ? 3 : 8), free: (px, pz) => H(px, pz) >= .8, day: when, hour: i % 5 ? 12 : 22 });
      const [site] = harbour.sites(createSpots(encodeSpots([{ ...spot, flags: spot.port + 2 * spot.open }])), spot.x, spot.z, 100, world);
      if (!site) continue;
      const g = checkSite(harbour, site, world);
      const m = most[site.kind] ||= [0, 0];
      most[site.kind] = m.map((v, j) => Math.max(v, g.tris[j]));
      assert(g.tris[0] > 60, `${site.k}: an empty place`);
      for (const p2 of layout(site.spot, site.kind, when, 12)) seen.add(p2.shape);
      for (const [sx, sz, , top] of g.solids) if (H(sx, sz) > 1) assert(top > H(sx, sz), 'a solid under the ground');
    }
  }
}
assert.deepEqual(Object.keys(harbour.SHAPES).filter(s => !seen.has(s)), [], 'shapes nobody uses');

// nothing is drawn where nothing can stand
const none = await testEnv({ ...quay(12), free: () => false, day: 20, hour: 12 });
for (const kind of ['gear', 'landing', 'oysters', 'bulteok']) {
  const site = { k: kind, x: SPOT.x, z: SPOT.z, r: RADIUS, spot: SPOT, kind };
  assert.deepEqual(checkSite(harbour, site, none).tris, [0, 0], kind);
}

// day and night versions of work that is taken in name each other
const wando = all.find(s => s.county === '전남 완도군' && kindOf(s, day(1, 20)) === 'drying');
const look = async hour => harbour.sites(spots, wando.x, wando.z, 1, await testEnv({ day: day(1, 20), hour })).find(s => s.spot === wando);
const [noon, night] = [await look(12), await look(23)];
assert(noon.k === night.was && night.k === noon.was && noon.k !== night.k);

// ---- shapes: size in metres, closed, on the ground ----

const SIZES = { crab: [.6, 2], tubes: [.5, 1.1], jars: [.4, .7], shells: [.4, .9], heap: [.5, 1.1], hung: [1.6, 1.9], coil: [.25, .4], anchor: [.7, 1.1], floats: [.3, .8], drums: [1, 1.2], flags: [2.2, 3.3],
  crates: [.4, 1.4], boxes: [.6, 1.5], tub: [.3, .5], vat: [.7, 1], cart: [.9, 1.2], pallets: [.25, 1], beacon: [2.2, 2.5], warning: [1.6, 1.9], squid: [1.8, 2.1], croaker: [2.4, 2.8],
  laver: [1.6, 2.3], mustard: [.7, .9], fish: [.7, .9], anchovy: [.05, .4], kelp: [.05, .5], stove: [1.8, 2.2], mound: [.8, 2.2], strings: [1.5, 1.8], bulteok: [1.1, 2], tewak: [.2, .4], tetrapod: [1.1, 2.2] };
const plainEnv = await testEnv({ H: () => 5 });
for (const [name, shape] of Object.entries(harbour.SHAPES)) {
  for (let n = 1; n < 9000; n += 1231) {
    const out = { far: sculpt(), near: sculpt(), solid() {}, text() {} };
    const pen = createPen(plainEnv, out, 0, 0, .4);
    if (name === 'tetrapod') pen.sink(5);
    shape(pen, { n, busy: true, full: .8 });
    const [far, near] = [out.far.done(), out.near.done()];
    for (const g of [far, near]) assert(outward(g) >= .97, `${name}: faces turned in`);
    const heights = [...far.p, ...near.p].filter((_, i) => i % 3 === 1).map(y => y - 5);
    const [low, high] = [heights.reduce((a, b) => Math.min(a, b)), heights.reduce((a, b) => Math.max(a, b))];
    assert(low < .13 && low > -.75, `${name}: foot at ${low}`);
    assert(high >= SIZES[name][0] && high <= SIZES[name][1], `${name}: ${high.toFixed(2)} m high`);
  }
}
console.log(`[OK] ${all.length} places at the water side; most triangles far and near: ${Object.entries(most).map(([k, v]) => k + ' ' + v.join('/')).join(', ')}`);
