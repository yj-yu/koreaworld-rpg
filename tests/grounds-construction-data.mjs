// The baked building sites: every row stands free of buildings, roads, rails and parked vehicles, keeps to the rules, and is found by the store; what is in view keeps
// to the shared mesh
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { KINDS, LINES, TALL, decode, footprint } from '../public/grounds/construction/format.js';
import { APART, CRANED, HOARDING, STOREY, craneHeight, standing } from '../public/grounds/construction/rules.js';
import { store } from '../public/grounds/construction/real.js';
import * as skyline from '../public/grounds/construction/skyline.js';
import * as theme from '../public/grounds/construction/theme.js';
import { TILE, decodeTile } from '../public/grounds/format.js';
import { createStore } from '../public/grounds/store.js';
import { onBuilding, onRail, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { readSites } from '../scripts/bake-grounds-construction.mjs';
import { gapTo } from '../scripts/lib/grounds/golf/outline.mjs';
import { inside, placer } from '../scripts/lib/grounds/shapes.mjs';
import { buildSite, checkSite, testEnv } from './lib/countryside.mjs';

const DIR = new URL('../public/data/grounds/', import.meta.url);
const all = [];
for (const name of readdirSync(DIR).filter(n => /^construction_.*bin$/.test(n)).sort()) {
  const [gx, gz] = name.match(/-?\d+/g).map(Number);
  for (const row of decodeTile(new Uint8Array(readFileSync(new URL(name, DIR))))) all.push(decode(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10));
}
const count = Object.fromEntries(KINDS.map(k => [k, 0]));
for (const s of all) count[s.kind]++;
assert(all.length > 20000 && KINDS.every(k => count[k] > 20), JSON.stringify(count));
assert.equal(new Set(all.map(s => s.k)).size, all.length, 'every thing has a key of its own');

// ---- places ----

/** Places of a thing that have to be free */
function places(s) {
  if (LINES.has(s.kind)) return s.points.flatMap((p, i) => (i ? [p, [(p[0] + s.points[i - 1][0]) / 2, (p[1] + s.points[i - 1][1]) / 2]] : [p]));
  const [long, wide] = footprint(s);
  const at = placer(s);
  const [n, m] = [long, wide].map(l => Math.max(2, Math.ceil(l / 14)));
  const out = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) out.push(at((i / n - .5) * long, (j / m - .5) * wide));
  return s.kind === 'crane' ? [[s.x, s.z]] : out;
}
let looked = 0;
for (const s of all) {
  for (const [x, z] of places(s)) {
    looked++;
    assert(!onRoad(x, z, 0) && !onBuilding(x, z) && !onRail(x, z, 1.5), `${s.k}: on a road, building or railway at ${x}, ${z}`);
  }
}

// ---- rules ----

const squares = new Map();
const key = (x, z) => Math.floor(x / 100) + ',' + Math.floor(z / 100);
for (const s of all) {
  if (LINES.has(s.kind)) continue;
  if (!squares.has(key(s.x, s.z))) squares.set(key(s.x, s.z), []);
  squares.get(key(s.x, s.z)).push(s);
}
const near = s => [-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => squares.get(key(s.x + 100 * i, s.z + 100 * j)) || [])).filter(o => o !== s);
/** Metres between two rectangles at least: along the four directions of their sides */
function gap(a, b) {
  let most = -Infinity;
  for (const yaw of [a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2]) {
    const [ux, uz] = [Math.cos(yaw), -Math.sin(yaw)];
    const half = s => {
      const [long, wide] = s.kind === 'crane' ? [2.2, 2.2] : footprint(s);
      return Math.abs(Math.cos(yaw - s.yaw)) * long / 2 + Math.abs(Math.sin(yaw - s.yaw)) * wide / 2;
    };
    most = Math.max(most, Math.abs((b.x - a.x) * ux + (b.z - a.z) * uz) - half(a) - half(b));
  }
  return most;
}
for (const s of all) {
  if (s.kind === 'hoarding' || s.kind === 'gate') assert([HOARDING.low, HOARDING.high].some(h => Math.abs(h - s.high) < .01), s.k);
  if (LINES.has(s.kind)) continue;
  const round = near(s);
  for (const o of round) assert(gap(s, o) > 0 || (s.kind === 'gate' || o.kind === 'gate'), `${s.k} stands in ${o.k}`);
  if (s.built && s.floors) assert(s.built <= s.floors && s.floors <= 30, s.k);
  if (s.kind === 'crane') {
    const works = round.filter(o => TALL.has(o.kind) && o.floors && gap(s, o) < 5);
    for (const o of works) assert(s.high >= craneHeight(standing(o)) - .1, `${s.k}: lower than its building`);
  }
}
const lit = all.filter(s => s.kind === 'tower');
for (const a of lit) {
  for (const b of near(a)) {
    if (b.kind !== 'tower') continue;
    const [s, c] = [Math.sin(a.yaw), Math.cos(a.yaw)];
    const [u, v] = [c * (b.x - a.x) - s * (b.z - a.z), s * (b.x - a.x) + c * (b.z - a.z)];
    if (Math.abs(a.yaw - b.yaw) < 1e-6 && Math.abs(u) < (a.long + b.long) / 2 - .5) assert(Math.abs(v) - (a.wide + b.wide) / 2 >= APART * Math.max(a.floors, b.floors) * STOREY.tower - .5, `${a.k} in the shade of ${b.k}`);
  }
}
const growing = all.filter(s => s.kind === 'tower' && s.built < s.floors && s.floors >= CRANED);
const served = growing.filter(s => near(s).some(o => o.kind === 'crane'));
assert(served.length > growing.length * .75, `${served.length} of ${growing.length} blocks have a crane near`);

// every thing lies in the outline of a mapped site. A hoarding beside a road may be moved by a metre, scripts/lib/grounds/barriers/clip.mjs
const { sites } = readSites();
const boxes = new Map();
for (const s of sites) {
  for (let i = Math.floor(s.box[0] / 1000); i <= Math.floor(s.box[1] / 1000); i++) {
    for (let j = Math.floor(s.box[2] / 1000); j <= Math.floor(s.box[3] / 1000); j++) boxes.set(i + ',' + j, [...boxes.get(i + ',' + j) || [], s.ring]);
  }
}
for (const s of all) {
  const [x, z] = LINES.has(s.kind) ? s.points[0] : [s.x, s.z];
  assert((boxes.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)) || []).some(P => inside(x, z, P) || gapTo(x, z, P) < 1), `${s.k} lies outside its site`);
}

// ---- a visit ----

const get = async name => {
  const bytes = readFileSync(new URL(name, DIR));
  return name.endsWith('.json') ? JSON.parse(bytes) : new Uint8Array(bytes);
};
assert.equal(theme.load(), store);
assert.equal(skyline.load(), store, 'both modules read a tile once');
const visit = createStore('construction', decode, { get });
const settle = () => new Promise(r => setTimeout(r, 25));
const [gate, busy] = [all.find(s => s.kind === 'gate'), lit[lit.length >> 1]];
for (const at of [gate, busy]) {
  visit.near(at.x, at.z, 200);
  await settle();
  visit.near(at.x, at.z, 200);
  await settle();
  const seen = visit.near(at.x, at.z, 200);
  assert(seen.some(s => s.k === at.k) && seen.every((s, i) => s === visit.near(at.x, at.z, 200)[i]), 'the same objects at every look');
}

// what is in view before a gate and under a block of flats, against the 10,000 triangles of the shared mesh (nearest first, the rest is left out)
const env = await testEnv({ H: () => 30, hour: 21 });
const costs = new Map();
const costOf = s => {
  if (!costs.has(s)) costs.set(s, buildSite({ build: (q, e, out) => (TALL.has(s.kind) ? skyline : theme).build(q, e, Object.assign(out, { coll: [] })) }, s, env).tris);
  return costs.get(s);
};
const gates = all.filter(s => s.kind === 'gate');
const views = [];
for (const g of [...gates.filter((_, i) => i % Math.ceil(gates.length / 40) === 0), ...lit.filter((_, i) => i % Math.ceil(lit.length / 20) === 0)]) {
  let tris = 0;
  for (const s of all) {
    const m = TALL.has(s.kind) ? skyline : theme;
    const d = Math.hypot(s.x - g.x, s.z - g.z) - s.r;
    if (d > m.R) continue;
    const [far, close] = costOf(s);
    tris += far + (d < m.FINE ? close : 0);
  }
  views.push(tris);
}
views.sort((a, b) => a - b);
assert(views[views.length >> 1] < 9500, `a usual view fits into the mesh: ${views}`);

// the largest and smallest of each kind as they are baked
for (const k of KINDS) {
  const own = all.filter(s => s.kind === k).sort((a, b) => a.r - b.r);
  const m = TALL.has(k) ? skyline : theme;
  for (const s of new Set([own[0], own[own.length >> 1], own.at(-1)])) checkSite({ ...m, build: (q, e, out) => m.build(q, e, Object.assign(out, { coll: [] })) }, s, env, { high: TALL.has(k) ? 170 : 9 });
}
console.log(`[PASS] construction data: ${all.length} things ${JSON.stringify(count)}; ${looked} places looked at; ${views[views.length >> 1]} triangles in a usual view, ${views.at(-1)} at most`);
