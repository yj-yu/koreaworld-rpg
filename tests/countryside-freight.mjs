// Freight, storage and trading places outside Seoul: which names count, that no firm is on a sign, that the chosen walls and yards are free, that the things of a
// place keep clear of each other, seasons and market days, sizes of the shapes, and that the bake gives the same file again
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import * as theme from '../public/countryside/freight/index.js';
import { stateOf, stock } from '../public/countryside/freight/calendar.js';
import { piecesOf } from '../public/countryside/freight/plan.js';
import { outlines } from '../public/countryside/freight/yards.js';
import { outlines as outlinesOfWorks } from '../public/countryside/works/yards.js';
import { decodeWorks } from '../public/countryside/workshops/places.js';
import { goodsOf, kindOf, placesOf, signOf } from '../scripts/freight/names.mjs';
import { HALLS } from '../scripts/freight/wall.mjs';
import { YARDS, points } from '../scripts/bake-freight.mjs';
import { koreaStops } from '../scripts/lib/country-stops/stops.mjs';
import { roadsRound } from '../scripts/lib/country/ground.mjs';
import { isFree } from '../scripts/lib/country/town-ground.mjs';
import { createTaken } from '../scripts/lib/grounds/pits/taken.mjs';
import { inPoly, nearRail } from '../scripts/lib/korea-cells.mjs';
import { groundAt } from '../scripts/lib/korea-landcover.mjs';
import { toStops } from '../scripts/rural-works/choose.mjs';
import { buildings, toBuilding } from '../scripts/rural-works/land.mjs';
import { sculpt } from '../public/nature/kit.js';
import { outward, testEnv } from './lib/countryside.mjs';

// ---- names ----

assert.deepEqual(['동방물류센터', '가상리창고건너', '오미리 저온창고', '고령축산물공판장(건너)', '법원구터미널.우시장', '농협공판장', '양산폐차장', '화물차공영차고지입구', '초이동유통단지'].map(kindOf),
  ['logistics', 'store', 'cold', 'meat', 'cattle', 'auction', 'scrap', 'lorries', 'logistics']);
for (const n of ['구.우시장', '말바우시장(동)', '꿈바우시장앞', '원창고개', '서창고등학교', '관창고인돌공원', '산업용품유통센터', '국제화물청사', '화물공제조합', '축산항', '축산농협', '두척-한국거성화물앞', '물류와환경연구소']) assert.equal(kindOf(n), null, n);
assert.equal(signOf('store', '가상리창고건너'), '가상리창고');
assert.equal(signOf('store', '단구농협창고'), '창고');
assert.equal(signOf('auction', '성주군참외유통센터'), '참외유통센터');
assert.deepEqual(['목포수협공판장', '감귤유통센터', '농수산물유통센터입구'].map(goodsOf), ['fish', 'citrus', 'mixed']);

const stops = koreaStops();
const named = placesOf(stops);
assert.deepEqual(placesOf([...stops].reverse()).map(p => p.stops.length).sort(), named.map(p => p.stops.length).sort(), 'whatever the order of the stops');

const now = { day: 290, hour: 9, weekday: 2, dayMs: Date.UTC(2026, 9, 18) };
const env = Object.defineProperties(await testEnv(), Object.fromEntries(Object.keys(now).map(k => [k, { get: () => now[k] }])));
const places = await theme.load(env);
const count = {};
for (const p of places) count[p.kind] = (count[p.kind] || 0) + 1;
assert(places.length > 130 && places.length <= named.length, `${places.length} of ${named.length}`);
const PLAIN = /^(?:물류센터|물류단지|유통단지|창고|[가-힣]+(?:\d*리|마을)창고|저온창고|냉동창고|우시장|폐차장|화물터미널|화물차공영차고지|(?:농산물|농수산물|수산물|축산물|감귤|마늘|참외)?(?:공판장|유통센터))$/;
for (const p of places) assert(PLAIN.test(p.sign) && !/농협|수협/.test(p.sign), `${p.sign}: a plain word or the store of a village`);

// ---- the ground, looked at with other code than the bake chose it with ----

const at = p => { const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)]; return (u, v) => [p.x + c * u + s * v, p.z - s * u + c * v]; };
function* grid(put, { u, v, w, d }, step = 2.5) {
  const [n, m] = [Math.ceil(w / step), Math.ceil(d / step)];
  for (let a = 0; a <= n; a++) for (let b = 0; b <= m; b++) yield put(u + (a / n - .5) * w, v + (b / m - .5) * d);
}
const WET = new Set([10, 13, 255]);
for (const p of places) {
  const put = at(p);
  const label = `${p.kind} ${p.sign} at ${p.x}, ${p.z}`;
  const reach = p.kind === 'store' ? 60 + Math.hypot(p.w, p.d) / 2 : HALLS[p.kind]?.reach ? HALLS[p.kind].reach + 400 : YARDS[p.kind].reach;
  assert(named.some(q => toStops(q.stops, p.x, p.z) <= reach + 1), `${label} is by its stop`);
  const ground = p.yard ? p.yard.map(q => (q.side % 2 ? { ...q, w: q.d, d: q.w } : q)) : p.things ? [{ u: 0, v: p.d / 2 + 1.5, w: p.w - 1, d: p.d - 3 }, ...p.things] : [{ u: 0, v: 0, w: p.w, d: p.d }];
  for (const q of ground) {
    for (const [x, z] of grid(put, q)) {
      for (const r of roadsRound(x, z, 0)) assert.fail(`${label}: ${q.shape} on a road ${r.d}`);
      assert(!nearRail([[x, z]], 4), `${label}: ${q.shape} on the rails`);
      assert(!WET.has(groundAt(x, z)[0]), `${label}: ${q.shape} in the water`);
      for (const b of buildings(x, z, 60)) assert(toBuilding(x, z, b.P) > 0, `${label}: ${q.shape} in a building`);
      if (!p.yard && !p.things) assert(isFree(x, z, 1.2), `${label}: taken ground`);
    }
  }
  if (p.things) {
    // the doors are in the wall of one building of the map that is high enough
    const own = [...buildings(...put(0, -1), 300)].filter(b => inPoly(...put(0, -.6), b.P));
    assert(own.length > 0 && own.some(b => Math.abs(b.h - p.h) < .01), `${label}: a wall of the map`);
    for (const e of [-1, 1]) assert(own.some(b => toBuilding(...put(e * p.w * .48, 0), b.P) < .4), `${label}: the wall is as long as its doors`);
  }
  if (p.kind === 'store') assert.equal([...buildings(p.x, p.z, 120)].filter(b => inPoly(p.x, p.z, b.P)).length, 1, `${label} stands on one building`);
}
// no two places, and nothing of ../works or ../workshops, on the same ground
const read = f => JSON.parse(fs.readFileSync('public/data/country/' + f, 'utf8'));
const grounds = places.map(p => outlines([p]));
const others = [...outlinesOfWorks(read('works.json').works), ...decodeWorks(read('workshops.json').works).map(p => [p.x, p.z])];
const inside = (P, Q) => { for (let i = 0; i < P.length; i += 2) if (inPoly(P[i], P[i + 1], Q)) return true; return false; };
const drawn = createTaken();
grounds.forEach((own, i) => {
  for (const P of own) for (const [x, z] of points(P)) assert.equal(drawn(x, z), null, `${places[i].sign} at ${places[i].x}, ${places[i].z}: the game draws something else there`);
  for (const P of own) {
    for (const Q of others) if (Math.hypot(P[0] - Q[0], P[1] - Q[1]) < 200) assert(!inside(Q, P) && !(Q.length > 2 && inside(P, Q)), `${places[i].sign}: on the ground of a works`);
    grounds.forEach((more, j) => { if (j !== i && Math.hypot(places[i].x - places[j].x, places[i].z - places[j].z) < 400) for (const Q of more) assert(!inside(P, Q), `${places[i].sign} in ${places[j].sign}`); });
  }
});

// ---- the layout ----

const boxed = p => {
  const [s, c] = [Math.abs(Math.sin(p.turn)), Math.abs(Math.cos(p.turn))];
  const [a, b] = [(c * p.w + s * p.d) / 2, (s * p.w + c * p.d) / 2];
  return [p.u - a, p.u + a, p.v - b, p.v + b];
};
const OVER = new Set(['docks', 'stalls', 'board', 'shed', 'fence', 'gate']); // canopies and walls: others stand under or beside them
const STATES = [{ open: true, full: 3 }, { open: false, full: 0 }, { open: true, full: 1 }];
for (const p of places) {
  for (const state of STATES) {
    const P = piecesOf(p, state).filter(q => !OVER.has(q.shape));
    P.forEach((a, i) => {
      const A = boxed(a);
      if (YARDS[p.kind]) assert(A[0] >= -p.w / 2 && A[1] <= p.w / 2 && A[2] >= -p.d / 2 && A[3] <= p.d / 2, `${p.kind} ${p.w}: ${a.shape} outside the yard`);
      for (const b of P.slice(i + 1)) {
        const B = boxed(b);
        assert(A[0] >= B[1] - .05 || B[0] >= A[1] - .05 || A[2] >= B[3] - .05 || B[2] >= A[3] - .05, `${p.kind} ${p.w} by ${p.d}: ${a.shape} in ${b.shape}`);
      }
    });
  }
}

// ---- seasons, hours and market days ----

const say = (p, more) => stateOf(p, { ...now, ...more });
assert.equal(stock('garlic', 170), 3);
assert.equal(stock('garlic', 20), 0);
assert.equal(stock('citrus', 340), 3);
const market = places.find(p => p.kind === 'cattle' && p.days);
const day = n => Date.UTC(2026, 9, n);
const [on, off] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].reduce((a, n) => { a[market.days.includes(n % 10) ? 0 : 1] ||= n; return a; }, []);
assert.deepEqual(say(market, { dayMs: day(on), hour: 7 }), { open: true, full: 3 });
assert.deepEqual(say(market, { dayMs: day(off), hour: 7 }), { open: false, full: 0 });
assert.deepEqual(say(market, { dayMs: day(on), hour: 15 }), { open: false, full: 0 });
assert(say({ kind: 'auction', goods: 'mixed' }, { hour: 5 }).full > say({ kind: 'auction', goods: 'mixed' }, { hour: 15 }).full);

// ---- the shapes ----

const HEIGHT = { docks: 6, board: 6.5, stalls: 5.5, stack: 8.2, trailer: 4.2, lorry: 2.2, shed: 19, pens: 5.2, crane: 6.9, flood: 7.2, shells: 4.6 };
const MOST = { far: 540, near: 1500 };
function draw(site, e = env) {
  const out = { far: sculpt(), near: sculpt(), coll: [], texts: [], text(...a) { out.texts.push(a); } };
  let steps = 0;
  for (const _ of theme.build(site, e, out)) steps++;
  return { ...out, steps, tris: [out.far.tris, out.near.tris], shapes: [out.far.done(site.x, site.z), out.near.done(site.x, site.z)] };
}
let heaviest = 0;
const seen = new Set();
for (const p of places) {
  now.dayMs = day(p.days ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find(n => p.days.includes(n % 10)) : 20);
  let total = 0;
  for (const s of theme.sites([p], p.x, p.z, 200, env)) {
    const a = draw(s);
    const { shape } = s.piece;
    const label = `${p.kind} ${p.sign} ${shape}`;
    seen.add(shape);
    // details show only within FINE metres, here of somebody at the middle of the loading side
    total += a.tris[0] + (Math.hypot(s.x - p.x, s.z - p.z) < theme.FINE ? a.tris[1] : 0);
    assert(a.tris[0] + a.tris[1] > 0 || shape === 'pallets' || shape === 'boxes', `${label} is empty`);
    assert(a.tris[0] <= MOST.far && a.tris[1] <= MOST.near, `${label}: ${a.tris}`);
    const again = draw(s);
    a.shapes.forEach((g, i) => {
      assert.deepEqual(g.p, again.shapes[i].p, `${label} differs when built again`);
      assert(outward(g) > .97, `${label}: faces look inwards ${outward(g)}`);
      for (let q = 0; q < g.p.length; q += 3) {
        const [x, y, z] = g.p.subarray(q, q + 3);
        const h = y - env.H(s.x + x, s.z + z);
        assert(Number.isFinite(h) && h > -4 && h < (HEIGHT[shape] || 3) + 1.5, `${label}: ${h} m over the ground`);
        assert(Math.hypot(x, z) < s.r + 1.7, `${label} reaches out of its circle: ${Math.hypot(x, z) - s.r}`);
      }
    });
    for (const b of a.coll) assert(Number.isFinite(b.top) && b.x1 > b.x0 && Math.hypot((b.x0 + b.x1) / 2 - s.x, (b.z0 + b.z1) / 2 - s.z) <= s.r + .6, `${label}: solid outside`);
  }
  heaviest = Math.max(heaviest, total);
}
assert.deepEqual([...seen].sort(), Object.keys(theme.SHAPES).sort(), 'every shape is used somewhere');
assert(heaviest <= 10000, `${heaviest} triangles in one place: more than the shared mesh holds`);

// ---- what changes with the hour, and what the running game has there ----

{
  Object.assign(now, { dayMs: day(on), hour: 7 });
  const busy = theme.sites([market], market.x, market.z, 200, env);
  const cattle = list => list.filter(s => s.piece.shape === 'pens').reduce((n, s) => n + draw(s).tris[0], 0);
  const many = cattle(busy);
  now.hour = 15;
  const calm = theme.sites([market], market.x, market.z, 200, env);
  assert(cattle(calm) < many, 'the pens are empty after the market');
  assert(busy.some(s => s.piece.shape === 'fence' && calm.includes(s)), 'the fence stays as it is');
  assert(calm.filter(s => s.piece.shape === 'pens').every(s => busy.some(q => q.k === s.was)), 'and the full pens go when the empty ones are there');
  for (const s of busy) assert.equal(draw(s, Object.create(env, { free: { value: () => false } })).coll.length, 0, `${s.piece.shape} on taken ground`);
  assert.equal(theme.sites([market], market.x + 3000, market.z, 300, env).length, 0);
  assert.equal(market.sites, null, 'a place that is left behind is forgotten');
}

assert(places.every(p => outlines([p]).length === (p.yard ? p.yard.length : 1 + (p.things?.length || 0))));
execFileSync('node', ['scripts/bake-freight.mjs', '--check'], { stdio: 'pipe' });
assert(fs.statSync('public/data/country/freight.json').size < 64000);
console.log(`[PASS] freight: ${places.length} places ${JSON.stringify(count)} from ${named.length} names, at most ${heaviest} triangles in one`);
