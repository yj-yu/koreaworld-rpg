// Ends of village bus lines and bus depots outside Seoul: which names count, that the chosen ground is free and beside a street, that the things on it keep to it and
// to themselves, how large the shapes are, when buses stand there, and that the bake gives the same files again
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import * as theme from '../public/countryside/termini/index.js';
import { busSpots, circleOf, piecesOf } from '../public/countryside/termini/plan.js';
import { stands } from '../public/countryside/termini/waiting.js';
import { THEMES } from '../public/countryside/index.js';
import { sculpt } from '../public/nature/kit.js';
import { hashSeed } from '../src/traffic/road-graph.js';
import { DIRS, knownBuses, parked } from '../scripts/bake-bus-termini.mjs';
import { REACH, SIZES } from '../scripts/bus-termini/choose.mjs';
import { depotSign, kindOf, placeName, places, villageOf } from '../scripts/bus-termini/names.mjs';
import { koreaStops } from '../scripts/lib/country-stops/stops.mjs';
import { roadsRound } from '../scripts/lib/country/ground.mjs';
import { isFree, isWet } from '../scripts/lib/country/town-ground.mjs';
import { inPoly } from '../scripts/lib/korea-cells.mjs';
import { buildings } from '../scripts/rural-works/land.mjs';
import { outward, testEnv } from './lib/countryside.mjs';

// ---- names ----

assert.deepEqual(['대곡리종점', '갈운4리종점.증안마을', '홍계회차지', '애곡(회차)', '고양공영차고지', '구미동차고지앞'].map(kindOf), ['terminus', 'terminus', 'terminus', 'terminus', 'depot', 'depot']);
for (const n of ['능암(종점방향)', '별천종점-중리방면(종점방면)', '부산역(종점)', '서남부터미널종점', '경운대종점', '탄천산업단지종점', '55번종점', '실버아파트종점', '진곡화물공영차고지', '대곡리']) assert.equal(kindOf(n), null, n);
assert.deepEqual(['대곡리종점', '갈운4리종점.증안마을', '연대농장입구.도곡리종점', '애곡(회차)', '홍계회차지'].map(placeName), ['대곡리', '갈운4리', '도곡리', '애곡', '홍계']);
assert.equal(villageOf([{ name: '대곡리종점' }], []), '대곡리');
assert.equal(villageOf([{ name: '홍계회차지' }], ['홍계리']), '홍계');
assert.equal(villageOf([{ name: '무안교통(종점)' }], ['무안교통']), '', 'a company is no village');
assert.equal(depotSign([{ name: '경기고속차고지' }]), '버스차고지', 'no company at the gate');
assert.equal(depotSign([{ name: '동호공영차고지건너' }]), '동호공영차고지');
{
  const s = (name, x) => ({ name, x, z: 0 });
  assert.deepEqual(places([s('가종점', 0), s('가종점', 60), s('나차고지', 900), s('나종점', 1000), s('다종점', 3000)]).map(p => [p.kind, p.stops.length]), [['depot', 1], ['terminus', 2], ['terminus', 1]]);
}

// ---- the ground, looked at with other code than the bake chose it with ----

const env = await testEnv();
const list = await theme.load(env);
const stops = koreaStops();
const known = knownBuses();
const count = {};
for (const p of list) count[p.kind] = (count[p.kind] || 0) + 1;
assert(count.terminus > 300 && count.depot > 20 && count.service > 20, JSON.stringify(count));
const at = p => { const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)]; return (u, v) => [p.x + c * u + s * v, p.z - s * u + c * v]; };
const own = stops.filter(s => kindOf(s.name));
for (const p of list) {
  const label = `${p.kind} ${p.sign} at ${p.x}, ${p.z}`;
  const put = at(p);
  assert(SIZES[p.kind].some(([w, d]) => w === p.w && d === p.d), label);
  const reach = Math.min(...own.filter(s => (kindOf(s.name) === 'terminus') === (p.kind === 'terminus')).map(s => Math.hypot(s.x - p.x, s.z - p.z)));
  assert(reach <= REACH[p.kind] + .1, `${label}: ${reach} m from its stop`);
  const [nu, nv] = [Math.ceil(p.w / 4), Math.ceil(p.d / 4)];
  for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) {
    const [x, z] = put((a / nu - .5) * p.w, (b / nv - .5) * p.d);
    assert(isFree(x, z, .8) && !isWet(x, z), `${label}: taken ground at ${x}, ${z}`);
  }
  // the way in ends at the edge of a street and goes through no house
  const [ex, ez] = put(0, p.d / 2 + p.way);
  assert([...roadsRound(ex, ez, 1)].some(r => Math.abs(r.d) < 1), `${label}: no street before it`);
  for (let v = p.d / 2; v < p.d / 2 + p.way; v++) for (const b of buildings(...put(0, v), 20)) assert(!inPoly(...put(0, v), b.P), `${label}: a house in the way`);
  if (p.kind === 'depot') assert(!own.some(s => Math.hypot(s.x - p.x, s.z - p.z) < 100 && known.some(b => Math.hypot(b[0] - s.x, b[1] - s.z) < 200)), `${label}: rows of buses are here already`);
}
const byX = [...list].sort((a, b) => a.x - b.x);
byX.forEach((a, i) => { for (let k = i + 1; k < byX.length && byX[k].x - a.x < 90; k++) assert(Math.hypot(a.x - byX[k].x, a.z - byX[k].z) > (Math.min(a.w, a.d) + Math.min(byX[k].w, byX[k].d)) / 2, `${a.x} in ${byX[k].x}`); });

// ---- the layout ----

const boxed = p => { const t = Math.abs(Math.sin(p.turn || 0)) > .5; const [w, d] = t ? [p.d, p.w] : [p.w, p.d]; return [p.u - w / 2, p.u + w / 2, p.v - d / 2, p.v + d / 2]; };
const LAID = new Set(['pad', 'yard', 'bays']);
const WANT = { terminus: ['pad', 'hut', 'bench', 'board', 'tap', 'tyres', 'mirror', 'stone'], depot: ['yard', 'bays', 'shed', 'wash', 'fuel', 'office', 'gate', 'fence'], service: ['yard', 'shed', 'wash', 'office', 'gate', 'fence'] };
for (const [kind, sizes] of Object.entries(SIZES)) for (const [w, d] of sizes) {
  const P = piecesOf({ kind, w, d, way: 4, sign: '대곡리' });
  const buses = busSpots({ kind, w, d }).map(q => ({ ...q, shape: 'bus' }));
  for (const s of WANT[kind]) assert(P.some(p => p.shape === s), `${kind} of ${w} m has ${s}`);
  assert.equal(buses.length > 0, kind === 'depot' || kind === 'terminus' && w >= 26);
  if (kind === 'terminus') { const c = circleOf({ w, d }); assert(c.r > 1.5 && c.v + c.r < d / 2, `a circle on ${w} m`); }
  const solid = [...P.filter(p => !LAID.has(p.shape)), ...buses];
  solid.forEach((p, i) => {
    const [a, b, c, e] = boxed(p);
    assert(a >= -w / 2 && b <= w / 2 && c >= -d / 2 && e <= d / 2, `${kind} ${w}: ${p.shape} outside`);
    for (const q of solid.slice(i + 1)) {
      if (p.shape === 'fence' && ['fence', 'gate'].includes(q.shape)) continue;
      const [a2, b2, c2, e2] = boxed(q);
      assert(a >= b2 - .01 || a2 >= b - .01 || c >= e2 - .01 || c2 >= e - .01, `${kind} ${w}: ${p.shape} in ${q.shape}`);
    }
  });
}

// ---- the shapes ----

function draw(site, e = env) {
  const out = { far: sculpt(), near: sculpt(), coll: [], solids: [], texts: [], text(...a) { out.texts.push(a); }, solid(...a) { out.solids.push(a); } };
  for (const _ of theme.build(site, e, out)) { /* in steps */ }
  return { ...out, tris: out.far.tris + out.near.tris, shapes: [out.far.done(site.x, site.z), out.near.done(site.x, site.z)] };
}
const most = {};
const seen = new Set();
const kinds = new Set();
for (const p of list) {
  const key = [p.kind, p.w, p.paved, !!p.sign].join();
  if (kinds.has(key)) continue;
  kinds.add(key);
  let total = 0;
  for (const s of theme.sites([p], p.x, p.z, 200)) {
    const a = draw(s);
    const { shape } = s.piece;
    const label = `${key} ${shape}`;
    seen.add(shape);
    total += a.tris;
    assert(a.tris > 0 && a.tris < 1500, `${label}: ${a.tris} triangles`);
    const again = draw(s);
    a.shapes.forEach((g, i) => {
      assert.deepEqual(g.p, again.shapes[i].p, `${label} differs when built again`);
      assert(!g.n || outward(g) > .99, `${label}: faces look inwards`);
      for (let q = 0; q < g.p.length; q += 3) {
        const [x, y, z] = g.p.subarray(q, q + 3);
        const h = y - env.H(s.x + x, s.z + z);
        assert(Number.isFinite(h) && h > -3 && h < 10, `${label}: ${h} m over the ground`);
        if (LAID.has(shape) && i === 0) assert(h > .02 && h < .2, `${label} lies ${h.toFixed(2)} m over the ground`);
        assert(Math.hypot(x, z) < s.r + 1.7, `${label} reaches out of its circle`);
      }
    });
    if (shape === 'stone') assert(a.texts.some(t => t[0] === p.sign), label);
  }
  most[p.kind] = Math.max(most[p.kind] || 0, total);
}
assert.deepEqual([...seen].sort(), Object.keys({ ...theme.THINGS, ...theme.LAID }).sort(), 'every shape is used');
assert(most.terminus < 2500 && most.depot < 7000 && most.service < 7000, JSON.stringify(most));
const pad = theme.sites([list.find(p => p.kind === 'terminus')], 0, 0, Infinity).find(s => s.piece.shape === 'hut');
assert.equal(draw(pad, Object.create(env, { free: { value: () => false } })).tris, 0, 'nothing on ground that is taken');
assert.equal(theme.sites(list, 0, 0, 260).length, 0, 'nothing in Seoul');
assert(THEMES.some(t => String(t).includes('./termini/index.js')));

// ---- the buses ----

const files = parked(list);
let buses = 0;
for (const [k, b] of files) { buses += b.readUInt32LE(4); for (let o = 8; o < b.length; o += 6) assert.equal(b[o + 5], 14, k); }
assert.equal(buses, list.reduce((n, p) => n + busSpots(p).length, 0));
const share = (dir, hour) => { let n = 0; for (let i = 0; i < 4000; i++) if (stands(dir, i * 37, i * 91, hour, hashSeed)) n++; return n / 4000; };
for (const [dir, hour, want] of [[DIRS.terminus, 12, .35], [DIRS.terminus, 2, .3], [DIRS.depot, 12, .25], [DIRS.depot, 26, .9]]) assert(Math.abs(share(dir, hour) - want) < .05, `${dir} at ${hour}: ${share(dir, hour)}`);
assert.equal(stands('turn-veh', 500, 900, 23, hashSeed), stands('turn-veh', 500, 900, 4, hashSeed), 'a bus of the night stays till morning');
const reader = fs.readFileSync('public/traffic-ext/parked-spots.js', 'utf8');
for (const dir of Object.values(DIRS)) assert(reader.includes(`'${dir}'`));

execFileSync('node', ['scripts/bake-bus-termini.mjs', '--check'], { stdio: 'pipe' });
assert(fs.statSync('public/data/country/termini.json').size < 80000);
// nothing else that the game draws lies on these grounds: pitches, playgrounds, landmarks, substations, works
{
  const { createTaken: createDrawn } = await import('../scripts/lib/grounds/pits/taken.mjs');
  const { pointsOf } = await import('../scripts/lib/country-stops/clear.mjs');
  const { readFileSync: readList } = await import('node:fs');
  const drawn = createDrawn();
  for (const p of JSON.parse(readList('public/data/country/termini.json', 'utf8')).termini) {
    if (pointsOf(p).some(q => drawn(...q))) throw new Error(`${p.kind} ${p.sign} at ${p.x}, ${p.z} stands on something drawn`);
  }
}
console.log(`[PASS] termini and depots: ${list.length} places ${JSON.stringify(count)}, ${buses} places for buses in ${files.size} tiles, most triangles in one ${JSON.stringify(most)}`);
