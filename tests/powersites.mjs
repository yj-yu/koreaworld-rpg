// Power stations outside Seoul (public/powersites, public/energy/demand.js): plans against the map, shapes, the load that moves them, and a run of the drawing without a browser
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from '../src/three-ns.js';
import { demandGw, solarGw, windGw, residualMw } from '../public/energy/demand.js';
import { plantsOf } from '../public/energy/plants-core.js';
import { STATIONS, onStation } from '../public/powersites/places.js';
import { commit, down, loads, resting, shares } from '../public/powersites/units.js';
import { install, TABLE } from '../public/powersites/kinds.js';
import { floodOf, moment } from '../public/powersites/index.js';
import { createIndustry } from '../public/industry/index.js';
import { PLACES } from '../public/industry/places.js';
import { sculptPiece, KINDS, AFLOAT } from '../public/industry/shapes.js';
import { read, choose, footOf } from '../public/industry/plant.js';
import { airOf, MOST, STEAM } from '../public/industry/air.js';
import { CAP, LOW } from '../public/industry/pool.js';
import { ground, STATIONS as SOURCE } from '../scripts/bake-powersites.mjs';
import { BUILT, WAY, RAIL, WATER } from '../scripts/industry/map.mjs';

install();
execFileSync(process.execPath, ['scripts/bake-powersites.mjs', '--check']);
const load = f => JSON.parse(readFileSync('public/data/' + f, 'utf8')),
  DATA = Object.fromEntries(STATIONS.map(([id]) => [id, load(`powersites/${id}.json`)])),
  doc = load('energy/power-plants.json');
assert.deepEqual(readdirSync('public/data/powersites').sort(), STATIONS.map(([id]) => id + '.json').sort());
const { sources } = JSON.parse(readFileSync('data/power/stations.json', 'utf8'));
for (const [id, x, z, r] of STATIONS) {
  assert(Math.hypot(x, z) - r > 32000, `${id} is far from Seoul`);
  assert(SOURCE[id].src.every(s => sources[s]) && SOURCE[id].year > 1990, `${id} names its source and year`);
  assert(onStation(x, z));
}
assert(!onStation(0, 0));

// Pieces against the map and against each other. What stands on purpose on a footprint is listed in own.
let total = 0;
for (const [id] of STATIONS) {
  const M = ground(id),
    P = read(DATA[id].p),
    own = new Set(DATA[id].own),
    taken = new Map();
  total += P.length;
  P.forEach((p, i) => {
    if (own.has(i)) return assert(['cover', 'tidewall'].includes(p.kind), `${id}: ${p.kind} on a footprint`);
    const s = Math.sin(p.yaw),
      c = Math.cos(p.yaw),
      w = p.w - 3,
      l = p.l - 3;
    if (AFLOAT.has(p.kind)) {
      assert(M.at(p.x, p.z) & WATER && M.at(p.x + (s * l) / 2, p.z + (c * l) / 2) & WATER, `${id}: ${p.kind} stands in the sea`);
      assert(!(M.at(p.x - s * l * 0.5, p.z - c * l * 0.5) & WATER), `${id}: ${p.kind} starts on land`);
      return;
    }
    const n = Math.max(1, Math.ceil(w / 3)),
      m = Math.max(1, Math.ceil(l / 3));
    for (let a = 0; a <= n; a++)
      for (let b = 0; b <= m; b++) {
        const u = (a / n - 0.5) * w,
          v = (b / m - 0.5) * l,
          x = p.x + c * u + s * v,
          z = p.z - s * u + c * v;
        assert(!(M.at(x, z) & (BUILT | WAY | RAIL)), `${id}: ${p.kind} ${p.x},${p.z} on the map's own things`);
        if (p.kind !== 'ship') assert(!(M.at(x, z) & WATER), `${id}: ${p.kind} ${p.x},${p.z} in the water`);
        const k = Math.floor(x / 2) * 1e6 + Math.floor(z / 2),
          o = taken.get(k);
        assert(o === undefined || o === i, `${id}: ${p.kind} on ${o !== undefined && P[o].kind}`);
        taken.set(k, i);
      }
  });
  // Every unit has its chimney, boiler numbers are those of the station
  const s = DATA[id].station;
  for (const p of P) if (p.kind === 'boiler' || p.kind === 'cover') assert(p.a[3] >= 1 && p.a[3] <= s.units, id);
  if (s.fuel === 'Coal') {
    const served = new Set(P.flatMap(p => (p.kind === 'flue' ? Array.from({ length: p.a[2] }, (_, i) => p.a[3] + i) : p.kind === 'pair' ? [p.a[2], p.a[2] + 1] : [])));
    assert.equal(served.size, s.units, `${id}: a flue for every unit`);
  }
  if (s.fuel === 'Nuclear') assert(P.every(p => p.kind === 'reactor') && P.length === s.units && new Set(P.map(p => p.a.join())).size === 1, `${id} is a skyline only`);
}
// A boiler drawn round a building of the map hides it whole: the building is found and lies inside
const { cellOf } = await import('../scripts/lib/korea-cells.mjs');
for (const p of read(DATA.yeongheung.p).filter(p => p.kind === 'cover')) {
  const c = cellOf(Math.floor(p.x / 500), Math.floor(p.z / 500)),
    i = c.b.findIndex(B => B.length === 8 && Math.hypot((B[0] + B[4]) / 2 - p.x, (B[1] + B[5]) / 2 - p.z) < 3);
  assert(i >= 0, 'a footprint under the cover');
  assert(c.bm[i][1] < p.h, 'the cover is taller');
  for (let k = 0; k < 8; k += 2) {
    const dx = c.b[i][k] - p.x, dz = c.b[i][k + 1] - p.z, s = Math.sin(p.yaw), q = Math.cos(p.yaw);
    assert(Math.abs(q * dx - s * dz) < p.w / 2 + 0.3 && Math.abs(s * dx + q * dz) < p.l / 2 + 0.3, 'its corners are inside');
  }
}
assert.equal(Object.values(DATA).filter(d => d.station.fuel === 'Nuclear').reduce((n, d) => n + d.station.units, 0), 26);
const has = (id, k, f) => read(DATA[id].p).some(p => p.kind === k && f(p.a));
assert(has('samcheonpo', 'flue', a => a[0] === 200 && a[2] === 4 && a[4] === 1) && has('samcheokgreen', 'pair', a => a[0] === 86));
assert(has('sihwa', 'tidewall', a => a[0] === 10 && a[2] === 61.1 && !a[3]) && has('sihwa', 'tidewall', a => a[0] === 8 && a[3] === 1));

// Shapes: finite, as high as they say, faces outward, few triangles
const size = new Map(),
  tri = (p, lod) => {
    const k = `${p.kind} ${p.a} ${lod}`;
    if (!size.has(k)) size.set(k, sculptPiece(p.kind, p.a, lod).n / 3);
    return size.get(k);
  };
for (const p of new Map(Object.values(DATA).flatMap(d => read(d.p)).filter(p => TABLE[p.kind]).map(p => [p.kind + p.a, p])).values())
  for (const lod of [0, 1, 2]) {
    const g = sculptPiece(p.kind, p.a, lod);
    let top = -1e9;
    for (let i = 0; i < g.p.length; i += 3) {
      top = Math.max(top, g.p[i + 1]);
      assert([0, 1, 2].every(j => Number.isFinite(g.p[i + j])), p.kind);
    }
    assert(Math.abs(top - KINDS[p.kind][1](p.a)) < 5 + top * 0.06, `${p.kind} ${p.a}: ${top} high`);
    assert(g.n / 3 <= [430, 1000, 1800][lod], `${p.kind} ${lod}: ${g.n / 3} triangles`);
    for (let i = 0; i < g.n; i += 3) {
      const v = j => [0, 1, 2].map(c => g.p[(i + j) * 3 + c]),
        [a, b, c] = [v(0), v(1), v(2)],
        u = b.map((q, j) => q - a[j]),
        w = c.map((q, j) => q - a[j]),
        n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if (Math.hypot(...n) > 0.05) assert(n[0] * g.v[i * 4] + n[1] * g.v[i * 4 + 1] + n[2] * g.v[i * 4 + 2] > 0, `${p.kind} ${lod}: a face looks the wrong way`);
    }
  }
// The foam of an outlet and the water of a bay are seen from above
for (const [id, x, z] of STATIONS) {
  const near = [...PLACES.map(p => [p, 'industry']), ...STATIONS.map(p => [p, 'powersites'])].filter(([p]) => Math.hypot(p[1] - x, p[2] - z) < p[3] + 9000).flatMap(([p, f]) => read(load(`${f}/${p[0]}.json`).p));
  for (const [px, pz] of [[x, z], [x + 700, z - 300], [x + 5000, z]])
    for (const cap of [CAP / 3, LOW / 3]) assert(choose(near, px, pz, cap, tri).tris <= cap, id);
}
assert.equal(footOf(read([['jetty', 0, 0, 0, 200, 200, 2]])[0], (x, z) => (x || z ? 30 : -1)), -1, 'a jetty stands on the sea, not on the bank');

// The load of the grid: near the published records, low at night and on Sundays, the sun takes its share
assert(Math.abs(demandGw(17, 2, 34) - 97.1) < 5 && Math.abs(demandGw(10, 5, -12) - 94.5) < 6, `${demandGw(17, 2, 34)} ${demandGw(10, 5, -12)}`);
assert(demandGw(3, 3, 15) < demandGw(17, 3, 15) * 0.8 && demandGw(11, 0, 15) < demandGw(11, 3, 15) * 0.85);
assert(Math.abs(demandGw(23.999, 3, 5) - demandGw(0.001, 3, 5)) < 0.05, 'no jump at midnight');
assert(Math.abs(solarGw(12.5, 5.2, 19.8) / demandGw(12.5, 2, 34) - 0.2) < 0.03 && solarGw(22, 5.2, 19.8) === 0 && solarGw(12, 5.2, 19.8, 'rain') < 5);
const farms = load('nature/wind-farms.json');
let mw = 0;
for (let i = 0; i < farms.at.length; i += 4) mw += farms.size[farms.at[i + 2]][0];
assert(Math.abs(windGw(10) - mw / 1000) < 0.15, `${mw} MW of wind on the map`);
assert(windGw(1) === 0 && windGw(30) === 0 && windGw(5) < windGw(8));

// Handing out: the mean over the units is the share that was asked for
for (const share of [0, 0.1, 0.33, 0.55, 0.8, 1]) {
  let sum = 0;
  for (let i = 0; i < 1000; i++) sum += commit(share, (i + 0.5) / 1000, 0.55);
  assert(Math.abs(sum / 1000 - share) < 0.002, `${share}`);
}
const q = (h, tempC, month = 1, dow = 2, mode = 'clear') => ({ h, dow, day: 20000, month, tempC, rise: 7.5, set: 17.6, mode, wind: 3 }),
  cold = shares(doc, q(10, -12)),
  mild = shares(doc, q(12, 16, 5, 0));
assert(cold.Coal === 1 && cold.Gas > 0.5 && mild.Gas === 0 && mild.Coal < cold.Coal && mild.Nuclear > 0.9, JSON.stringify([cold, mild]));
const run = shares(doc, q(19, 8, 11)),
  asked = residualMw(q(19, 8, 11)),
  given = plantsOf(doc).reduce((s, p) => s + p.mw * (1 - resting(p.fuel, 11)) * run[p.fuel], 0);
assert(Math.abs(given - asked) < asked * 0.002, 'the shares give what is asked');
let rest = 0;
for (let i = 0; i < 4000; i++) rest += down(i, 3, 20000, 0.2);
assert(rest > 680 && rest < 920);
let turns = 0;
for (let d = 1; d < 4000; d++) turns += down(5, 2, d, 0.2) !== down(5, 2, d - 1, 0.2);
assert(turns > 8 && turns < 60, `an overhaul lasts weeks: ${turns} changes in 11 years`);
const B = { fuel: 'Coal', units: 8, closed: [1, 2] },
  L = loads(B, 77, { Coal: 1 }, q(10, -12));
assert(L.length === 8 && L[0] === 0 && L[1] === 0 && L.some(v => v === 1), 'closed units stay cold');
const chp = loads({ fuel: 'Gas', units: 2, heat: true }, 6, { Gas: 0 }, q(3, -9)),
  dry = loads({ fuel: 'Gas', units: 2 }, 6, { Gas: 0 }, q(3, -9));
assert(chp.some(v => v > 0.9) && dry.every(v => v === 0), 'a heating station runs through a cold night');

// Air: plume follows the load, none over a cold flue; warm water smokes in frost
const st = (o = {}) => ({ work: 1, plume: 1, hours: 1, tempC: -8, load: [1, 0], ...o }),
  steam = (k, a, s, d = 500) => airOf(k, a, 5, s, d).filter(e => e[0] === STEAM);
assert(steam('flue', [150, 6, 2, 1, 0], st()).length > 5 && !steam('flue', [150, 6, 2, 1, 0], st({ load: [0, 0] })).length);
assert(steam('flue', [150, 6, 2, 1, 0], st({ load: [1, 1] })).length > steam('flue', [150, 6, 2, 1, 0], st({ load: [0.4, 0.4] })).length);
const mouth = o => steam('outfall', [150, 22, 1, 2], st(o));
assert(mouth().length > mouth({ tempC: 15 }).length && mouth({ tempC: 15 }).length && !mouth({ load: [0, 0] }).length, 'white water with the load, sea smoke in frost');
assert(!steam('hrsg', [60, 1], st({ plume: 0.2 })).length || steam('hrsg', [60, 1], st({ plume: 0.2 })).every(e => e[5] === 0));
assert(steam('tidewall', [10, 19, 61, 0], st({ flood: 0.8 })).every(e => e[3] > 0) && steam('tidewall', [8, 19, 44, 1], st({ ebb: 0.8 })).every(e => e[3] < 0), 'turbines empty into the lake, sluices into the sea');
assert(!airOf('reactor', [64, 42], 5, st()).length, 'nothing hangs over a nuclear skyline');
assert(floodOf(-3) === 0 && floodOf(5.4) === 1 && floodOf(2) > 0 && floodOf(2) < floodOf(4));

// A run without a browser: both meshes at Boryeong, coal machines and plume, everything gone afterwards
globalThis.fetch = async u => ({ ok: true, json: async () => JSON.parse(readFileSync(new URL(u), 'utf8')) });
const raf = [],
  scene = new THREE.Scene(),
  extra = [],
  files = [];
globalThis.requestAnimationFrame = f => raf.push(f);
globalThis.cancelAnimationFrame = () => {};
const W = { mode: 'clear', liveData: { windSpeedMs: 3, windDirDeg: 270, tempC: -9 }, rh: 60 };
globalThis.__game = { weather: W, clockH: () => 19, streamer: { collider: { extra, kindAt: () => 0, hits: () => false } } };
const I = createIndustry({ THREE, H: () => 5, low: false, json: async f => (files.push(f), load(f)) }, scene),
  sleep = ms => new Promise(r => setTimeout(r, ms));
const go = async (x, z, n) => {
  for (let i = 0; i < n; i++) {
    I.tick(x, z, () => true, new THREE.Color(0.01, 0.01, 0.02), 0.9);
    await sleep(4);
    for (let k = 0; k < 6000 && raf.length; k++) raf.shift()();
  }
};
await go(0, 0, 5);
assert(!files.length && !scene.children.length, 'nothing is read or drawn in Seoul');
const [, bx, bz] = STATIONS.find(s => s[0] === 'boryeong');
for (let i = 0; i < 40 && !(I.stats.tris > 0); i++) await go(bx, bz + 60, 5), await sleep(50);
await go(bx, bz + 60, 30);
assert.deepEqual(I.stats.failed, []);
const site = I.open.get('boryeong');
assert(site.run.load.length === 8 && site.run.load[0] === 0 && site.run.pace > 0.3, JSON.stringify(site.run));
assert(I.stats.tris > 5000 && I.stats.tris <= CAP / 3 && I.stats.air > 20 && I.stats.air <= MOST, JSON.stringify(I.stats));
assert.equal(scene.children.length, 2, 'no draw call of its own');
const before = site.clock;
I.mesh.onBeforeRender();
await sleep(60);
I.mesh.onBeforeRender();
assert(site.clock > before, 'the coal machines work');
assert(moment(globalThis.__game, Date.UTC(2026, 0, 1, 20), false, { rise: 7, set: 17 }).dow === 5, 'the date is that of Korea');
await go(0, 0, 3);
assert(!scene.children.length && !extra.length && I.stats.tris === 0, 'all gone');
I.dispose();
console.log(`[OK] ${STATIONS.length} stations, ${total} pieces, ${Object.keys(TABLE).length} new kinds`);
