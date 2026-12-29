// Water works, sewage works, concrete plants and rice mills outside Seoul: which names count, which stops are one site, that the chosen ground is free, that the
// things of a yard keep to it and to themselves, sizes, seasons, and that the bake gives the same file again
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import * as theme from '../public/countryside/works/index.js';
import { milling, season } from '../public/countryside/works/calendar.js';
import { harvestDays, latitude } from '../public/countryside/field/calendar.js';
import { mixerSpots, piecesOf, tanksIn } from '../public/countryside/works/plan.js';
import { LOW } from '../public/countryside/works/tank.js';
import { sculpt } from '../public/nature/kit.js';
import { mixers, readStops } from '../scripts/bake-rural-works.mjs';
import { clear, roadsRound } from '../scripts/lib/country/ground.mjs';
import { isFree } from '../scripts/lib/country/town-ground.mjs';
import { inPoly, nearRail } from '../scripts/lib/korea-cells.mjs';
import { groundAt } from '../scripts/lib/korea-landcover.mjs';
import { REACH, SIZES, area, rounds, toStops } from '../scripts/rural-works/choose.mjs';
import { buildings, toBuilding } from '../scripts/rural-works/land.mjs';
import { outlines } from '../public/countryside/works/yards.js';
import { cluster, kindOf, signOf } from '../scripts/rural-works/names.mjs';
import { satelliteAt } from '../scripts/rural-works/satellite.mjs';
import { Tiles } from '../scripts/small-stations/tiles.mjs';
import { outward, testEnv } from './lib/countryside.mjs';

// ---- names and stops ----

assert.deepEqual(['몽탄정수장', '매곡정수사업소건너', '4공단하수종말처리장', '하수처리과종점', '구미레미콘건너', '대산미곡처리장', '갑산1리정미소', '방앗간앞'].map(kindOf),
  ['water', 'water', 'sewage', 'sewage', 'concrete', 'rpc', 'mill', 'mill']);
for (const n of ['구)공도정류장', '은하수공원', '미곡2리', '하수처리과사택', '도청배수지', '남해하수펌프장', '구정미소', '제일미곡상회', '삼부콘크리트']) assert.equal(kindOf(n), null, n);
assert.equal(signOf('concrete', '유진레미콘', []), '레미콘', 'no company on a sign');
assert.equal(signOf('mill', '갑산1리정미소', []), '갑산1리정미소');
assert.equal(signOf('mill', '부곡정미소', ['부곡리']), '부곡정미소', 'a mill called after its village');
assert.equal(signOf('mill', '부곡정미소', ['부곡정미소']), '정미소', 'the mill is no witness for itself');
assert.equal(signOf('mill', '노동하리.우리정미소', []), '정미소');
assert.equal(signOf('mill', '반곡1리.왕산방앗간', []), '방앗간');
assert.equal(signOf('rpc', '대야농협미곡처리장', ['대야농협']), '미곡처리장');
assert.equal(signOf('water', '화명정수장입구', []), '화명정수장');
assert.equal(signOf('sewage', '문형2통.오포하수처리장', []), '오포하수처리장');
{
  const stop = (name, x, z = 0) => ({ name, x, z });
  const list = [stop('가레미콘', 0), stop('가레미콘건너', 40, 20), stop('가레미콘앞', 250), stop('나레미콘', 900), stop('가정미소', 20), stop('가마을', 10)];
  const sites = cluster(list);
  assert.deepEqual(sites.map(s => [s.kind, s.stops.length]), [['concrete', 3], ['mill', 1], ['concrete', 1]], 'both sides of the road and a chain of stops are one site');
  assert.deepEqual(cluster([...list].reverse()), sites, 'whatever the order of the stops');
}

// ---- the list ----

const works = await theme.load(await testEnv());
const stops = readStops();
const clusters = cluster(stops.filter(s => kindOf(s.name) && Math.hypot(s.x, s.z) > 13000));
const count = {};
for (const w of works) count[w.kind] = (count[w.kind] || 0) + 1;
assert(works.length > 110 && works.length <= clusters.length, `${works.length} sites of ${clusters.length}`);
for (const k of ['water', 'sewage', 'concrete', 'rpc', 'mill']) assert(count[k] >= 12 && count[k] <= clusters.filter(c => c.kind === k).length, `${k}: ${count[k]}`);
const at = w => { const [s, c] = [Math.sin(w.yaw), Math.cos(w.yaw)]; return (u, v) => [w.x + c * u + s * v, w.z - s * u + c * v]; };
const names = new Set(stops.map(s => s.name.replace(/\s+/g, '')));
for (const w of works) {
  if (w.kind === 'concrete') assert.equal(w.sign, '레미콘');
  else assert([...names].some(n => n.includes(w.sign)) || /^(정미소|방앗간|미곡처리장|하수처리장)$/.test(w.sign), `${w.sign} is the name of a stop`);
  assert(!/농협|건너|앞$|입구/.test(w.sign), w.sign);
}

// ---- nothing on roads, rails, water or other buildings. Looked at with other code than the bake chose it with ----

/** Points of a rectangle of a frame, at most `step` apart */
function* grid(put, u, v, w, d, step) {
  const [nu, nv] = [Math.ceil(w / step), Math.ceil(d / step)];
  for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) yield put(u + (a / nu - .5) * w, v + (b / nv - .5) * d);
}
const WET = new Set([10, 13, 255]);
const nearest = (w, kind) => Math.min(...clusters.filter(c => c.kind === kind).map(c => toStops(c.stops, w.x, w.z)));
let yards = 0;
for (const w of works) {
  const put = at(w);
  const label = `${w.kind} ${w.sign} at ${w.x}, ${w.z}`;
  if (w.tanks) continue;
  if (w.yard) {
    assert(nearest(w, w.kind) < REACH[w.kind] + Math.hypot(w.w, w.d) / 2 + 1, `${label} is by its stop`);
    // the shell stands on one building of the map, and fills it
    const own = [...buildings(w.x, w.z, 120)].filter(b => inPoly(w.x, w.z, b.P));
    assert.equal(own.length, 1, `${label} stands on one building`);
    assert([3, 6].includes(own[0].kind) && Math.abs(own[0].h - w.h) < .01, label);
    assert(area(own[0].P) / (w.w * w.d) > .85, `${label} has the outline of its building`);
    for (const q of w.yard) {
      for (const [x, z] of grid(put, q.u, q.v, q.side % 2 ? q.d : q.w, q.side % 2 ? q.w : q.d, 2)) {
        for (const r of roadsRound(x, z, 0)) assert.fail(`${label}: ${q.shape} on a road ${r.d}`);
        assert(!nearRail([[x, z]], 5), `${label}: ${q.shape} on the rails`);
        assert(!WET.has(groundAt(x, z)[0]), `${label}: ${q.shape} in the water`);
        for (const b of buildings(x, z, 60)) assert(toBuilding(x, z, b.P) > 0, `${label}: ${q.shape} in a building`);
      }
    }
    continue;
  }
  yards++;
  assert(SIZES[w.kind].some(([a, b]) => a === w.w && b === w.d), label);
  assert(nearest(w, w.kind) <= REACH[w.kind], `${label} is by its stop`);
  let hard = 0;
  let n = 0;
  for (const [x, z] of grid(put, 0, 0, w.w, w.d, 4)) {
    assert(isFree(x, z, 1.2), `${label}: taken ground at ${x}, ${z}`);
    assert(![1, 2, 5, 7].includes(satelliteAt(x, z)) && satelliteAt(x, z) < 20, `${label}: a school yard, pitch, plaza or car park at ${x}, ${z}`);
    const cover = groundAt(x, z);
    assert(!cover.some(c => WET.has(c)) || !WET.has(cover[0]), `${label} in the water`);
    n++;
    if (cover[0] === 0 || cover[0] === 12) hard++;
  }
  assert(hard / n > .45, `${label}: a yard, not a field (${(hard / n).toFixed(2)})`);
  assert(clear(w.x, w.z, Math.min(w.w, w.d) / 2), label);
}
assert(yards > 60);
for (const a of works) for (const b of works) if (a !== b && a.w && b.w) assert(Math.hypot(a.x - b.x, a.z - b.z) > (Math.min(a.w, a.d) + Math.min(b.w, b.d)) / 2, `${a.sign} in ${b.sign}`);

// ---- settling tanks that the map has ----

const tiles = new Tiles('public/korea');
const withTanks = works.filter(w => w.tanks);
assert(withTanks.length > 0);
for (const w of withTanks) {
  const found = rounds(clusters.filter(c => c.kind === 'sewage').sort((a, b) => toStops(a.stops, w.x, w.z) - toStops(b.stops, w.x, w.z))[0].stops);
  assert.equal(found.length, w.tanks.length);
  for (const [u, v, r] of w.tanks) {
    const [x, z] = [w.x + u, w.z + v];
    const b = tiles.buildings(Math.floor(x / 500), Math.floor(z / 500)).concat(...[-1, 1].map(k => tiles.buildings(Math.floor(x / 500) + k, Math.floor(z / 500)))).find(q => inPoly(x, z, q.P));
    assert.equal(b.h, LOW, 'a settling tank stands low');
    for (let k = 0; k < 24; k++) assert(inPoly(x + (r - .1) * Math.cos(k), z + (r - .1) * Math.sin(k), b.P), 'what is drawn on a tank stays on it');
  }
}

// ---- the layout: inside the yard, nothing in anything else ----

const corners = p => {
  const [s, c] = [Math.sin(p.turn || 0), Math.cos(p.turn || 0)];
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const [a, b] = [i * p.w / 2, j * p.d / 2]; return [p.u + c * a + s * b, p.v - s * a + c * b]; });
};
const boxed = p => { const P = corners(p); const [U, V] = [0, 1].map(i => P.map(q => q[i])); return [Math.min(...U), Math.max(...U), Math.min(...V), Math.max(...V)]; };
const WANT = { water: ['basin', 'filters', 'clearwater', 'chemicals'], sewage: ['aeration', 'clarifier', 'sludge'], concrete: ['bays', 'conveyor', 'tower', 'silos', 'pit', 'office'] };
for (const [kind, sizes] of Object.entries(SIZES)) {
  for (const [w, d] of sizes) {
    const P = piecesOf({ kind, w, d, sign: '정수장' });
    for (const shape of [...WANT[kind], 'fence', 'gate']) assert(P.some(p => p.shape === shape), `${kind} of ${w} m has ${shape}`);
    P.forEach((p, i) => {
      const [a, b, c, e] = boxed(p);
      assert(a >= -w / 2 && b <= w / 2 && c >= -d / 2 && e <= d / 2, `${kind} ${w}: ${p.shape} outside the yard`);
      assert(p.w > 0 && p.d > 0);
      for (const q of P.slice(i + 1)) {
        if (p.shape === 'fence' && q.shape === 'fence' || q.shape === 'gate') continue;
        const [a2, b2, c2, e2] = boxed(q);
        assert(a >= b2 - .01 || a2 >= b - .01 || c >= e2 - .01 || c2 >= e - .01, `${kind} ${w}: ${p.shape} in ${q.shape}`);
      }
    });
  }
}
// the mixers: one in the lane under the tower, the others clear of everything
for (const [w, d] of SIZES.concrete) {
  const [first, ...row] = mixerSpots({ w, d });
  const P = piecesOf({ kind: 'concrete', w, d, sign: '레미콘' });
  const tower = P.find(p => p.shape === 'tower');
  assert(first.u === tower.u && first.v === tower.v && row.length >= 2);
  const all = [...P.filter(p => p.shape !== 'conveyor'), ...row];
  for (const p of row) for (const q of all) {
    if (p === q) continue;
    const [a, b, c, e] = boxed(p);
    const [a2, b2, c2, e2] = boxed(q);
    assert(a >= b2 || a2 >= b || c >= e2 || c2 >= e, `mixer in ${q.shape || 'mixer'} (${w} m)`);
  }
}
const parked = mixers(works);
const bytes = [...parked.values()].reduce((s, b) => s + b.length, 0);
assert(bytes < 2000 && [...parked.values()].reduce((s, b) => s + b.readUInt32LE(4), 0) >= count.concrete * 3);
assert(fs.readFileSync('public/traffic-ext/parked-spots.js', 'utf8').includes("'works-veh'"));
{
  const plants = works.filter(w => w.kind === 'concrete');
  for (const [k, b] of parked) {
    const [i, j] = /p_(-?\d+)_(-?\d+)/.exec(k).slice(1).map(Number);
    for (let o = 8; o < b.length; o += 6) {
      const [x, z] = [i * 6000 + b.readUInt16LE(o) * .15, j * 6000 + b.readUInt16LE(o + 2) * .15];
      assert(isFree(x, z, 1.5) && plants.some(w => Math.hypot(w.x - x, w.z - z) < w.w / 2) && b[o + 5] === 12);
    }
  }
}
// other layers keep their car parks off these grounds
const grounds = outlines(works);
for (const w of works) if (w.w && !w.yard) assert(grounds.some(P => inPoly(w.x, w.z, P) && Math.abs(area(P) - w.w * w.d) < 1), w.sign);
for (const w of works) for (const q of w.yard || []) assert(grounds.some(P => inPoly(...at(w)(q.u, q.v), P) && Math.abs(area(P) - q.w * q.d) < .5), w.sign);
assert(/loadYards/.test(fs.readFileSync('public/props/block-yards.js', 'utf8')));

assert(tanksIn(40, 45).nu * tanksIn(40, 45).nv >= 2 && tanksIn(17, 15).r > 5);
for (const w of works.filter(q => q.yard)) {
  const P = piecesOf(w);
  P.forEach((p, i) => { for (const q of P.slice(i + 1)) assert(Math.hypot(p.u - q.u, p.v - q.v) > Math.min(p.w, p.d, q.w, q.d) / 2, `${w.sign}: ${p.shape} in ${q.shape}`); });
}

// ---- the shapes ----

const HEIGHT = { basin: 3, filters: 9, clearwater: 3, chemicals: 9.5, clarifier: 4, aeration: 3, digester: 13, sludge: 9.5, tower: 19, silos: 17.5, bays: 5, conveyor: 17, pit: 2, office: 6.5, hall: 27, husk: 7, bins: 14, scales: 3, lorry: 3, fence: 3, gate: 3 };
/** Most triangles of one thing: outline, small parts */
const MOST = { far: 480, near: 1500 };
const now = { day: 290, hour: 22 };
const env = Object.defineProperties(await testEnv(), { day: { get: () => now.day }, hour: { get: () => now.hour } });
function draw(site, e = env) {
  const out = { far: sculpt(), near: sculpt(), coll: [], texts: [], text(...a) { out.texts.push(a); } };
  for (const _ of theme.build(site, e, out)) { /* in steps */ }
  return { ...out, tris: [out.far.tris, out.near.tris], shapes: [out.far.done(site.x, site.z), out.near.done(site.x, site.z)] };
}
let heaviest = 0;
const seen = new Set();
for (const w of works) {
  const near = theme.sites([w], w.x, w.z, 200);
  let total = 0;
  for (const s of near) {
    const a = draw(s);
    const { shape } = s.piece;
    seen.add(shape);
    total += a.tris[0] + a.tris[1];
    const label = `${w.sign} ${shape}`;
    assert(a.tris[0] > 0 && a.tris[0] <= MOST.far && a.tris[1] <= MOST.near, `${label}: ${a.tris}`);
    const again = draw(s);
    a.shapes.forEach((g, i) => {
      assert.deepEqual(g.p, again.shapes[i].p, `${label} differs when built again`);
      assert(outward(g) > .99, `${label}: faces look inwards`);
      for (let q = 0; q < g.p.length; q += 3) {
        const [x, y, z] = g.p.subarray(q, q + 3);
        const h = y - env.H(s.x + x, s.z + z);
        assert(Number.isFinite(h) && h > -4 && h < HEIGHT[shape] + 3.5, `${label}: ${h.toFixed(1)} m over the ground`);
        assert(Math.hypot(x, z) < s.r + 1.6, `${label} reaches out of its circle`);
      }
    });
    for (const b of a.coll) assert(b.pts.length === 8 && b.x1 > b.x0 && Number.isFinite(b.top) && Math.hypot((b.x0 + b.x1) / 2 - s.x, (b.z0 + b.z1) / 2 - s.z) <= s.r + .5, `${label}: solid outside`);
  }
  heaviest = Math.max(heaviest, total);
}
assert.deepEqual([...seen].sort(), Object.keys(theme.SHAPES).sort(), 'every shape is used somewhere');
assert(heaviest <= 10000, `${heaviest} triangles in one works: more than the shared mesh holds`);

// a sign, and only the words of the list
for (const w of works.filter(q => !q.tanks).filter((_, i) => i % 9 === 0)) assert(theme.sites([w], w.x, w.z, 200).flatMap(s => draw(s).texts).some(t => t[0] === w.sign), w.sign);

// ---- what the running game has there comes first ----

const plant = works.find(w => w.kind === 'water');
const basin = theme.sites([plant], plant.x, plant.z, 200).find(s => s.piece.shape === 'basin');
assert.equal(draw(basin, Object.create(env, { free: { value: () => false } })).tris[0], 0, 'nothing on ground that is taken');
assert.equal(draw(basin, Object.create(env, { H: { value: x => x / 4 } })).tris[0], 0, 'nothing on a steep slope');
assert.equal(theme.sites(works, plant.x + 2000, plant.z + 2000, 300).filter(s => s.work === plant).length, 0);

// ---- the year and the day ----

const z = 1e5;
const [from, to] = harvestDays(latitude(z));
assert(season({ day: Math.ceil(from) + 1 }, z) && season({ day: Math.floor(to) + 10 }, z) && !season({ day: 180 }, z) && !season({ day: 20 }, z));
assert(milling({ day: 290, hour: 19 }, z) && !milling({ day: 100, hour: 19 }, z) && !milling({ day: 290, hour: 3 }, z));
const mill = works.find(w => w.yard?.some(q => q.shape === 'scales'));
const scales = theme.sites([mill], mill.x, mill.z, 200).find(s => s.piece.shape === 'scales');
// A parked player crosses opening, closing and harvest boundaries without unloading the yard.
for (const w of works.filter(w => w.kind === 'mill' || w.kind === 'rpc')) {
  const scan = (day, hour) => theme.sites([w], w.x, w.z, 200, { day, hour });
  const [start] = harvestDays(latitude(w.z));
  const dawn = scan(120, 7.99), open = scan(120, 8), noon = scan(120, 12), shut = scan(120, 18);
  const peak = scan(start + 3, 18), night = scan(start + 3, 20), back = scan(120, 7);
  for (const [i, site] of dawn.entries()) {
    const shape = site.piece.shape;
    for (const set of [open, noon, shut, peak, night, back]) assert.equal(set[i].k, site.k);
    assert.equal(site.version, back[i].version);
    assert.equal(open[i].version, noon[i].version);
    if (shape === 'hall') {
      assert.notEqual(site.version, open[i].version);
      assert.equal(site.version, shut[i].version);
      assert.notEqual(peak[i].version, night[i].version);
    } else if (shape === 'lorry') {
      assert.equal(draw(site).tris[0], 0);
      assert(draw(night[i]).tris[0] > 0);
      assert.equal(open[i].version, shut[i].version);
    } else if (shape === 'scales' || shape === 'husk') {
      assert.equal(site.version, open[i].version);
      assert.notEqual(site.version, peak[i].version);
      assert.equal(peak[i].version, night[i].version);
    } else assert.equal(site, peak[i]);
  }
}
const busy = draw(scales).tris[0];
const captured = theme.sites([mill], mill.x, mill.z, 200, env).find(s => s.k === scales.k);
now.day = 120;
assert.equal(draw(captured).tris[0], busy, 'a queued build retains the harvest it was keyed for');
assert(draw(scales).tris[0] < busy, 'more sacks in the harvest');

// ---- the bake gives the same file and leaves no tank to lower ----

execFileSync('node', ['scripts/bake-rural-works.mjs', '--check'], { stdio: 'pipe' });
assert(fs.statSync('public/data/country/works.json').size < 40000);
console.log(`[PASS] works of the country: ${works.length} sites ${JSON.stringify(count)} from ${clusters.length} names, at most ${heaviest} triangles in one`);
