// The roadside of the country (public/countryside/roadside): geometry of the road, what stands where, seasons and counties, shapes, budget
import assert from 'node:assert/strict';
import { sculpt } from '../public/nature/kit.js';
import { cellOf } from '../scripts/lib/korea-cells.mjs';
import { clear, roadsRound } from '../scripts/lib/country/ground.mjs';
import * as roadside from '../public/countryside/roadside/index.js';
import { along, bendAt, beside, local, nearest, stations, towards } from '../public/countryside/roadside/lines.js';
import { date, flowering, noticesOn, openHour, snowSeason, within } from '../public/countryside/roadside/calendar.js';
import { CROPS, boardOf, cropsOf, onSale } from '../public/countryside/roadside/crops.js';
import { regionOf, snowy, warm } from '../public/countryside/roadside/regions.js';
import { CELL, junctions, sharpest, survey } from '../public/countryside/roadside/survey.js';
import { KINDS, choose, createPlaces } from '../public/countryside/roadside/places.js';
import { beam } from '../public/countryside/roadside/beams.js';
import { face, oblong, plate, polygon } from '../public/countryside/roadside/signs.js';
import { PICTURES, chevron } from '../public/countryside/roadside/pictures.js';
import { bedOf } from '../public/countryside/roadside/flowers.js';
import { rowsOf } from '../public/countryside/roadside/notices.js';
import { spacing } from '../public/countryside/roadside/bend.js';
import { buildSite, checkSite, outward, testEnv, villagesAt } from './lib/countryside.mjs';

const close = (a, b, e = 1e-6) => Math.abs(a - b) < e;

// ---- a road of the test's own ----

const segment = (x, z, [ax, az], [bx, bz]) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
};
const edge = (w, x, z) => Math.min(...w.pts.slice(1).map((p, i) => segment(x, z, w.pts[i], p))) - w.w / 2;
const roadOf = ways => (x, z, r) => {
  let best = null;
  for (const way of ways) {
    const d = edge(way, x, z);
    if (d < (best ? best.d : r)) best = { way, d };
  }
  return best;
};
/** An env in which only the given ways are not free */
const land = (ways, over = {}) => {
  const road = roadOf(ways);
  return testEnv({ road, free: (x, z, r) => !road(x, z, r), H: () => 30, day: 210, hour: 12, ...over });
};
const arc = (R, turn = 1) => Array.from({ length: 41 }, (_, i) => { const t = (i - 20) * 5 / R; return [80 + R * Math.sin(t), 80 + turn * R * (1 - Math.cos(t))]; });
const main = (pts, more) => ({ pts, w: 7, c: 3, bridge: 0, ...more });
const straight = main([[-900, 80], [900, 80]]);

// ---- geometry ----

{
  const S = stations([[0, 0], [50, 0], [50, 70]]);
  assert.equal(S.length, 21);
  S.slice(1).forEach((p, i) => assert(Math.hypot(p.x - S[i].x, p.z - S[i].z) <= 6 + 1e-9));
  assert.equal(nearest(S, 51, 40).d < 3.5, true);

  for (const R of [40, 90, 200]) {
    for (const turn of [1, -1]) {
      const A = stations(arc(R, turn));
      const b = bendAt(A, A.length >> 1);
      assert(Math.abs(b.radius - R) < R * .06, `radius ${R}: ${b.radius}`);
      assert.equal(b.turn, turn, 'z grows to the south, so a line that goes east and curves to +z turns right');
    }
  }
  assert.equal(bendAt(S, 1), null);

  const east = { x: 0, z: 0, ux: 1, uz: 0 };
  const right = beside(east, 5, 1);
  assert.deepEqual([right.x, right.z], [0, 5]);
  const [fx, fz] = local(right.x, right.z, right.yaw, 0, 5);
  assert(close(fx, 0) && close(fz, 0), 'the front looks at the road');
  const [sx] = local(0, 0, towards(east, 1), 0, 1);
  assert(close(sx, -1), 'a sign looks at who comes');
  const mid = along(stations([[0, 0], [36, 0]]), 4);
  assert(close(mid.x, 22), `${mid.x}`);
}

// ---- seasons ----

assert(within(5, date(11, 15), date(3, 15)) && within(340, date(11, 15), date(3, 15)) && !within(180, date(11, 15), date(3, 15)));
assert(snowSeason(date(1, 20)) && snowSeason(date(11, 15)) && !snowSeason(date(11, 14)) && !snowSeason(date(7, 1)));
assert(openHour(12) && !openHour(23) && !openHour(5));
assert.equal(flowering('cosmos', date(10, 5)).bloom, 1);
assert.equal(flowering('cosmos', date(8, 1)).bloom, 0);
assert(flowering('cosmos', date(8, 1)).h > .3, 'the plants are there before they flower');
assert.equal(flowering('tickseed', date(6, 10)).bloom, 1);
for (let day = 0; day < 366; day++) {
  for (const kind of ['cosmos', 'tickseed', 'rape']) {
    const { h, bloom } = flowering(kind, day);
    assert(h >= 0 && h <= 1 && bloom >= 0 && bloom <= 1 && (h > 0 || !bloom), `${kind} on day ${day}`);
  }
  assert(noticesOn(day).length >= 4);
  for (const pick of [0, .3, .99]) {
    const texts = rowsOf(day, pick).map(r => r.text);
    assert(texts.length >= 3 && new Set(texts).size === texts.length, `the same notice twice on day ${day}`);
  }
}
assert(noticesOn(date(4, 1))[0].startsWith('산불') && noticesOn(date(7, 20)).every(t => !t.startsWith('산불')));
assert(!noticesOn(date(7, 20)).some(t => t.includes('빙판')));
assert.equal(bedOf({ sido: '강원', county: '평창군' }, date(1, 10), .5), null, 'no flowers in January');
assert.equal(bedOf({ sido: '제주', county: '서귀포시' }, date(4, 10), .5).kind, 'rape');
assert.notEqual(bedOf({ sido: '강원', county: '평창군' }, date(4, 25), .5)?.kind, 'rape');
assert.equal(bedOf(null, date(10, 1), .9).kind, 'cosmos');

// ---- counties ----

{
  const at = (sido, county) => ({ sido, county });
  assert.equal(onSale(at('경북', '성주군'), date(5, 10)), 'chamoe');
  assert.equal(onSale(at('경북', '성주군'), date(11, 10)), null);
  assert.equal(onSale(at('경북', '청송군'), date(10, 10)), 'apple');
  assert.equal(onSale(at('제주', '제주시'), date(1, 5)), 'tangerine', 'a season that runs over the new year');
  assert.equal(onSale(at('경남', '고성군'), date(7, 20)), 'corn');
  assert.deepEqual(cropsOf(at('강원', '고성군')), [], 'the other Goseong');
  assert.equal(boardOf(at('경남', '고성군'), 'corn'), '고성 찰옥수수');
  assert.equal(boardOf(at('전남', '나주시'), 'pear'), '나주 배');
  assert.deepEqual(cropsOf(null), []);
  assert(snowy(at('강원', '평창군'), 50) && !snowy(at('경남', '남해군'), 50) && snowy(at('경남', '남해군'), 500));
  assert(warm(at('제주', '제주시')) && !warm(at('강원', '강릉시')));
  const env = await testEnv();
  await villagesAt(env, 35.92, 128.28);
  assert.equal(regionOf(env, ...env.xz(35.92, 128.28)).county, '성주군');
}

// ---- which roads count ----

{
  const cell = async way => survey(await land([way]), 0, 0);
  assert(await cell(straight));
  assert.equal(await cell({ ...straight, c: 0 }), null, 'no motorway');
  assert.equal(await cell({ ...straight, c: 4 }), null, 'no lane');
  assert.equal(await cell({ ...straight, bridge: 1 }), null);
  assert.equal(await cell({ ...straight, w: 3.4 }), null);
  const lane = { pts: [[80, 80], [82, 160]], w: 3.4, c: 4, bridge: 0 };
  const s = survey(await land([straight, lane]), 0, 0);
  const [j] = junctions(s);
  assert.equal(j.side, 1, 'the lane comes from the south, the right of a road to the east');
  const onward = { pts: [[900, 80], [1200, 85]], w: 7, c: 3, bridge: 0 };
  assert.equal(junctions(survey(await land([straight, onward]), 5, 0)).length, 0, 'the same road going on is no junction');
  assert.equal(choose(0, 0, await land([straight], { cover: () => 0 })), null, 'nothing in a town');
}

// ---- what a place gets ----

const seen = new Map(); // kind -> { site, env } for the shapes below
const keep = (site, env) => { if (site && !seen.has(site.kind)) seen.set(site.kind, { site, env }); return site; };

for (const turn of [1, -1]) {
  const env = await land([main(arc(60, turn))], { H: (x, z) => 30 - Math.max(0, Math.hypot(x - 80, z - 80 - turn * 60) - 65) * .5 }); // the ground falls away outside the bend
  const site = choose(0, 0, env);
  assert.equal(site?.kind, 'bend');
  assert.equal(site.side, -turn, 'boards stand outside');
  assert(site.rail && site.marks === 'boards');
  const { shapes } = checkSite(roadside, site, env, { deep: 3 });
  assert(shapes[0].n > 300 && outward(shapes[0]) >= .97 && outward(shapes[1]) >= .97);
  keep(site, env);
}
assert.deepEqual([40, 60, 100, 150, 300].map(spacing), [8, 12, 15, 12.5, 17.5]);
{
  const gentle = await land([main(arc(220))]);
  assert(close(sharpest(survey(gentle, 0, 0)).radius, 220, 14));
  const posts = KINDS.bend.find(gentle, survey(gentle, 0, 0), null, () => 0);
  assert(posts.marks === 'posts' && !posts.rail);
  assert.equal(KINDS.bend.find(gentle, survey(gentle, 0, 0), null, () => .9), null, 'not every gentle bend has posts');

  // rock above the road on its left
  const cut = await land([straight], { H: (x, z) => 30 + Math.max(0, 74 - z) * .8 });
  const site = keep(choose(0, 0, cut), cut);
  assert.equal(site?.kind, 'rockfall');
  assert.equal(site.side, -1);
  const { solids, texts } = checkSite(roadside, site, cut, { high: 14, deep: 1.6 });
  assert(solids.every(([, z]) => z < 80 - 3.5), 'the fence stands on the side of the rock');
  assert(texts.some(([t]) => t === '낙석 주의'));
}

// a cell of its own for every draw: count what stands along a straight road through a county and a day
const walk = (env, n = 400) => Array.from({ length: n }, (_, i) => choose(i - n / 2, 0, env)).filter(Boolean);
const long = main([[-40000, 80], [40000, 80]]);
const plain = { villages: { near: () => [], town: () => null, stats: { tiles: 1, villages: 1 } } };
const inCounty = (county, over) => land([long], { ...plain, county: () => ({ name: county }), ...over });
{
  const kinds = sites => new Set(sites.map(s => s.kind));
  const summer = await inCounty('성주군', { day: date(5, 20) });
  const sites = walk(summer);
  assert(sites.length > 120 && sites.length < 320, `${sites.length} of 400 cells`);
  assert(kinds(sites).has('stand') && kinds(sites).has('flowers') && kinds(sites).has('warning') && !kinds(sites).has('grit'));
  for (const s of sites) {
    keep(s, summer);
    if (s.kind === 'stand') assert.equal(s.sold, 'chamoe');
    if (s.kind === 'warning') assert.equal(s.sign, 'tractor', 'fields on both sides');
    assert.equal(s.x > Math.floor(s.x / CELL) * CELL + 10, true);
  }
  assert.deepEqual(walk(summer).map(s => s.k), sites.map(s => s.k), 'the same again');
  sites.slice(1).forEach((s, i) => assert(Math.hypot(s.x - sites[i].x, s.z - sites[i].z) > 30, `${s.k} next to ${sites[i].k}`));

  const winter = walk(await inCounty('성주군', { day: date(1, 20) }));
  assert(!kinds(winter).has('flowers'));
  const huts = winter.filter(s => s.kind === 'stand');
  assert(huts.length && huts.every(s => s.hut && !s.sold), 'only the huts stay in winter');
  assert(huts.length < sites.filter(s => s.kind === 'stand').length);
  assert(!kinds(walk(await inCounty('양구군', { county: () => ({ name: '군포시' }) }))).has('stand'), 'a county without a crop');

  const hill = { H: x => 60 + 12 * Math.sin(x / 90), cover: () => 1 };
  const snow = await inCounty('봉화군', { day: date(1, 20), ...hill });
  const boxes = walk(snow).filter(s => s.kind === 'grit');
  assert(boxes.length > 10, `${boxes.length} boxes`);
  keep(boxes[0], snow);
  assert(!kinds(walk(await inCounty('봉화군', { day: date(6, 20), ...hill }))).has('grit'));
  assert(!kinds(walk(await inCounty('남해군', { day: date(1, 20), ...hill }))).has('grit'));
  assert(walk(snow).filter(s => s.kind === 'warning').every(s => s.sign === 'deer'), 'woods on both sides');
}

{ // junctions: the mirror stands opposite the mouth and looks into it
  const lanes = Array.from({ length: 60 }, (_, i) => ({ pts: [[i * CELL + 80, 80], [i * CELL + 82, 170]], w: 3.4, c: 4, bridge: 0 }));
  const env = await land([long, ...lanes], plain);
  const mirrors = Array.from({ length: 60 }, (_, i) => choose(i, 0, env)).filter(s => s?.kind === 'mirror');
  assert(mirrors.length > 8 && mirrors.length < 40, `${mirrors.length}`);
  for (const m of mirrors) {
    assert(m.z < 80 - 3.5);
    const [, z] = local(m.x, m.z, m.yaw, 0, 1);
    assert(z > m.z + .99);
  }
  keep(mirrors[0], env);
}

{ // a village: the board for the elderly faces those who drive in; notices hang nearby
  const v = { x: 80 + 95, z: 80 + 60, r: 60, houses: 40, town: 0, key: 'v', yards: [], gate: { x: 175, z: 100, yaw: 0, half: 2 } };
  const env = await land([long], { villages: { near: (x, z, r) => (Math.hypot(v.x - x, v.z - z) < r + v.r ? [v] : []), town: () => ({ sido: '경북', county: '성주군', town: '선남면' }) } });
  const s = survey(env, 0, 0);
  const site = KINDS.silver.find(env, s, null, () => 0);
  assert(site.z > 83.5, 'right of the road to the east');
  assert(local(site.x, site.z, site.yaw, 0, 1)[0] < site.x - .99);
  keep({ kind: 'silver', k: 'silver', ...site }, env);
  const notice = KINDS.notices.find(env, s, null, () => .3);
  keep({ kind: 'notices', k: 'notices', ...notice }, env);
}

{ // two counties: every driver reads the name of the one that begins
  const [a, b] = [[-120, '성주군'], [300, '고령군']].map(([x, county], i) => ({ x, z: 60, r: 40, houses: 9, town: i, county, yards: [], gate: { x, z: 60 } }));
  const env = await land([long], { villages: { near: (x, z, r) => [a, b].filter(v => Math.hypot(v.x - x, v.z - z) < r + v.r), town: v => ({ sido: '경북', county: v.county, town: '' }) } });
  const site = choose(0, 0, env);
  assert.equal(site?.kind, 'border');
  assert(Math.abs(site.x - 90) < 8, `${site.x}`);
  const eastward = site.signs.find(q => q.z > 80);
  const westward = site.signs.find(q => q.z < 80);
  assert.equal(eastward.name, '고령군');
  assert.equal(westward.name, '성주군');
  assert(local(0, 0, eastward.yaw, 0, 1)[0] < -.99 && local(0, 0, westward.yaw, 0, 1)[0] > .99);
  keep(site, env);
  const city = await land([long], { villages: { near: env.villages.near, town: v => ({ sido: '충북', county: v === a ? '청주시 상당구' : '청주시 서원구', town: '' }) } });
  assert.notEqual(choose(0, 0, city)?.kind, 'border', 'districts of one city have no border sign');
}

// ---- shapes ----

const volume = g => {
  let v = 0;
  for (let i = 0; i < g.p.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = g.p.subarray(i, i + 9);
    v += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  }
  return v / 6;
};
for (const [a, b] of [[[0, 0, 0], [4, 1, 0]], [[2, 0, 3], [-1, 0, -1]]]) {
  const g = beam(sculpt(), a, b, { low: 0, high: 2, thick: .5 }, [1, 1, 1]).done();
  assert(close(volume(g), Math.hypot(b[0] - a[0], b[2] - a[2]), 1e-4), 'closed, with its faces outside');
}
{
  const looks = g => { let n = 0; for (let i = 0; i < g.n; i++) n += Math.sign(g.v[i * 4 + 2]); return n / g.n; };
  for (const L of [polygon(3, 1), oblong(2, 1), oblong(2, 1).reverse()]) {
    assert.equal(looks(face(sculpt(), L, 0, [1, 1, 1]).done()), 1);
    assert.equal(looks(face(sculpt(), L, 0, [1, 1, 1], false).done()), -1);
  }
  for (const [name, shapes] of Object.entries({ ...PICTURES, left: chevron(-1), right: chevron(1) })) {
    for (const L of shapes) {
      assert(L.every(p => p.every(q => Math.abs(q) <= .56)), `${name} leaves its box`);
      const turns = L.map((p, i) => { const [q, r] = [L[(i + 1) % L.length], L[(i + 2) % L.length]]; return Math.sign((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0])); });
      assert(turns.every(t => t === turns[0]), `${name} has a piece that is not convex`);
    }
  }
  const [tip] = chevron(1).flat().sort((a, b) => b[0] - a[0]);
  assert(close(tip[1], 0) && tip[0] > .2, 'the arrow of a turn to the right points right');
  const g = plate(sculpt(), oblong(1, 1), 0, [1, 1, 0], { border: [1, 0, 0] }).done();
  const red = Array.from({ length: g.n }, (_, i) => g.c[i * 4 + 1]).filter(c => !c).length;
  assert.equal(red, 24, 'four sides of a border');
}

assert.deepEqual([...seen.keys()].sort(), Object.keys(KINDS).sort(), 'every kind is built below');
for (const [kind, { site, env }] of seen) {
  const built = checkSite(roadside, site, env, { deep: 3 });
  assert(built.tris[0] > 0, `${kind} is empty`);
  assert(outward(built.shapes[0]) >= .97, `${kind} ${outward(built.shapes[0])}`);
  for (const [x, z, r] of built.solids) assert(env.free(x, z, Math.min(r, .3)), `${kind} stands on the road`);
  for (const t of built.texts) assert(/^[가-힣0-9 ]+$/.test(t[0]) && t[5] > .1 && t[7] > .1, t[0]);
  const blocked = Object.create(env, { free: { value: () => false } });
  assert.equal(buildSite(roadside, site, blocked).solids.length, 0, `${kind} stands where the ground is taken`);
}

{ // every crop in both kinds of stand, by day, by night and out of season
  const env = await inCounty('성주군');
  const q = beside({ x: 0, z: 80, ux: 1, uz: 0 }, 6.9, 1);
  for (const crop of Object.keys(CROPS)) {
    for (const hut of [true, false]) {
      const site = { kind: 'stand', k: crop, x: q.x, z: q.z, yaw: q.yaw, r: 9.8, hut, sold: crop, crop, name: boardOf({ sido: '경북', county: '성주군' }, crop), board: { x: -8, z: 84.7, yaw: 0 }, seed: 6 };
      const day = checkSite(roadside, site, env);
      const night = checkSite(roadside, site, Object.create(env, { hour: { value: 23 } }));
      const shut = checkSite(roadside, { ...site, sold: null }, env);
      assert(day.tris[1] > night.tris[1] + 60, `${crop}: the wares are gone at night`);
      assert(shut.tris[0] < night.tris[0], `${crop}: nothing under a cover out of season`);
      assert(outward(day.shapes[1]) >= .97, `${crop}: ${outward(day.shapes[1])}`);
    }
  }
}

// ---- real roads ----

{
  const ways = new Map();
  const waysOf = (i, j) => {
    const k = i + ',' + j;
    if (!ways.has(k)) ways.set(k, cellOf(i, j).r.map(([half, P, c, bridge]) => ({ pts: Array.from({ length: P.length / 2 }, (_, n) => [P[n * 2], P[n * 2 + 1]]), w: half * 2, c, bridge })));
    return ways.get(k);
  };
  const road = (x, z, r) => {
    const list = [];
    for (let i = Math.floor((x - r - 20) / 500); i <= Math.floor((x + r + 20) / 500); i++) for (let j = Math.floor((z - r - 20) / 500); j <= Math.floor((z + r + 20) / 500); j++) list.push(...waysOf(i, j));
    return roadOf(list)(x, z, r);
  };
  const env = await testEnv({ road, free: clear, H: (x, z) => 90 + 16 * Math.sin(x / 80) + 12 * Math.cos(z / 70), day: date(7, 20), hour: 11 });
  let sites = 0;
  for (const [lat, lon] of [[35.92, 128.28], [37.55, 128.45]]) {
    const [x, z] = env.xz(lat, lon);
    await villagesAt(env, lat, lon);
    const [ci, cj] = [Math.floor(x / CELL), Math.floor(z / CELL)];
    for (let i = -6; i < 6; i++) {
      for (let j = -6; j < 6; j++) {
        const site = choose(ci + i, cj + j, env);
        if (!site) continue;
        sites++;
        const { solids } = checkSite(roadside, site, env, { deep: 3 });
        for (const [sx, sz] of solids) for (const e of roadsRound(sx, sz, 1)) assert(e.d > 0, `${site.k} blocks the road`);
      }
    }
  }
  assert(sites > 25 && sites < 160, `${sites} sites in 288 cells`);
}

// ---- looking round while the game runs ----

{
  let loaded = false;
  let looks = 0;
  const env = await inCounty('성주군', { day: date(5, 20) });
  const counted = Object.create(env, { road: { value: (...a) => { looks++; return env.road(...a); } } });
  const sites = roadside.createRoadside(() => loaded);
  for (let i = 0; i < 10; i++) assert.deepEqual(sites(null, 0, 80, roadside.R, counted), []);
  assert.equal(looks, 0, 'no cell is judged before its roads are loaded');
  loaded = true;
  let list = [];
  let most = 0;
  for (let i = 0; i < 12; i++) {
    const before = looks;
    list = sites(null, 0, 80, roadside.R, counted);
    most = Math.max(most, looks - before);
  }
  assert(most <= 3 * 25, `${most} looks at roads in one call`);
  const settled = looks;
  assert.deepEqual(sites(null, 0, 80, roadside.R, counted).map(s => s.k), list.map(s => s.k));
  assert.equal(looks, settled, 'known cells are not looked at again');
  const other = createPlaces(() => true);
  for (let i = 0; i < 12; i++) other.near(40, 80, roadside.R, env);
  for (const s of list) assert.deepEqual(other.near(0, 80, roadside.R, env).find(q => q.k === s.k), s, 'the way one comes does not matter');
}

// Drive the same stationary view across seasons. Empty cells must come
// back to life and cached survey results must not change under old jobs.
{
  const spring = date(5, 20), winter = date(1, 20);
  const env = await inCounty('성주군', { day: spring, villages: { ...plain.villages,
    near: (x, z, r) => r === 700 ? [{ gate: { x, z: z + 550 } }] : [],
  } });
  let probes = 0;
  const road = env.road;
  env.road = (...a) => { probes++; return road(...a); };
  const plots = walk(env);
  function view(data, x) {
    let out;
    for (let n = 0; n < 14; n++) {
      const before = probes;
      out = roadside.sites(data, x, 80, roadside.R, env);
      assert(probes - before <= 75);
    }
    return out;
  }
  const cache = createPlaces(() => true);
  for (let x = 0; x < 60000; x += 160) {
    for (let n = 0; n < 6; n++) cache.near(x, 80, roadside.R, env);
    assert(cache.known.size <= 144);
  }
  let loaded = false;
  const late = createPlaces(() => loaded);
  for (let n = 0; n < 12; n++) late.near(0, 80, roadside.R, env);
  assert.equal(late.known.size, 0);
  loaded = true;
  const fill = () => late.near(0, 80, roadside.R, env);
  for (let n = 0; n < 14; n++) fill();
  assert(late.known.size > 3);
  const expected = fill();
  fill().push({ k: 'external' });
  assert.deepEqual(fill(), expected);
  const scan = roadside.load(), reference = roadside.load();
  const shop = plots.find(s => s.kind === 'stand' && !s.hut);
  const shopAt = data => view(data, shop.x).find(s => s.x === shop.x && s.kind === 'stand');
  env.hour = 8;
  const open = shopAt(scan);
  const before = probes;
  env.hour = 19.5;
  const shut = shopAt(scan);
  assert.equal(shut.was, open.k);
  assert.notEqual(shut.k, open.k);
  assert.equal(probes, before, 'closing time changes wares without a new road survey');
  env.day = winter;
  assert.equal(shopAt(scan), undefined);
  assert.equal(shopAt(reference), undefined);
  env.day = spring;
  env.hour = 8;
  assert.deepEqual(shopAt(scan), open);
  assert.deepEqual(shopAt(reference), open);
  const keys = (owner, x) => view(owner, x).map(s => s.k);
  for (const kind of ['notices', 'flowers', 'warning']) {
    const site = plots.find(s => s.kind === kind);
    const from = keys(scan, site.x);
    env.day = winter;
    const to = keys(scan, site.x);
    assert.deepEqual(to, keys(roadside.load(), site.x));
    if (kind === 'warning') assert(to.includes(site.k));
    else assert.notDeepEqual(to, from);
    env.day = spring;
    assert.deepEqual(keys(scan, site.x), from);
  }
  const hill = await inCounty('봉화군', { day: winter, H: x => 60 + 12 * Math.sin(x / 90), cover: () => 1 });
  const grit = walk(hill).find(s => s.kind === 'grit');
  const snow = roadside.load();
  const boxes = () => {
    let out;
    for (let n = 0; n < 14; n++) out = roadside.sites(snow, grit.x, 80, roadside.R, hill);
    return out.filter(s => s.kind === 'grit');
  };
  const full = boxes();
  assert(full.length && full.every(s => s.k.startsWith(roadside.follows)));
  hill.day = spring;
  assert.deepEqual(boxes(), []);
  hill.day = winter;
  assert.deepEqual(boxes(), full);
  roadside.away(scan);
  assert.equal(scan.scan, null);
  assert(reference.scan);
}

console.log('countryside roadside ok');
