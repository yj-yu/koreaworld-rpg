// Shipyards, refineries and steel works outside Seoul (public/industry): the plans against the map, the shapes, the working rules and a run of the drawing without a browser
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from '../src/three-ns.js'; // the names that the game itself hands out
import { PLACES, AREAS, inPlace } from '../public/industry/places.js';
import { KINDS, OPEN, sculptPiece } from '../public/industry/shapes.js';
import { SILL } from '../public/industry/crane.js';
import { read, choose, solids, footOf, clash } from '../public/industry/plant.js';
import { MOVERS, moves, shuttle } from '../public/industry/motion.js';
import { yardWork, cranes, GALE, plume, flame, quenching, dark } from '../public/industry/rules.js';
import { airOf, MOST, STEAM, FIRE, ARC, WHITE } from '../public/industry/air.js';
import { CAP, LOW, SLOTS } from '../public/industry/pool.js';
import { rings, TALL } from '../public/industry/stack.js';
import { createIndustry } from '../public/industry/index.js';
import { ground, SITES } from '../scripts/bake-industry.mjs';
import { BUILT, WAY, RAIL, WATER, parked } from '../scripts/industry/map.mjs';

execFileSync(process.execPath, ['scripts/bake-industry.mjs', '--check']);
const file = id => JSON.parse(readFileSync(`public/data/industry/${id}.json`, 'utf8')),
  DATA = Object.fromEntries(PLACES.map(([id]) => [id, file(id)]));
assert.deepEqual(readdirSync('public/data/industry').sort(), PLACES.map(([id]) => id + '.json').sort());
assert.deepEqual(Object.keys(SITES).sort(), PLACES.map(p => p[0]).sort());
for (const [id, x, z, r] of PLACES) assert(Math.hypot(x, z) - r > 32000, `${id} is far from Seoul`);
assert(inPlace(217100, 227300) && !inPlace(0, 0));

// Every piece against buildings, roads, rails and water of the map, sampled more finely than the planner's own cells; and against each other
const span = (q, step, f) => {
  const s = Math.sin(q.yaw),
    c = Math.cos(q.yaw),
    n = Math.max(1, Math.ceil(q.w / step)),
    m = Math.max(1, Math.ceil(q.l / step));
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const a = (i / n - 0.5) * q.w,
        b = (j / m - 0.5) * q.l;
      f(q.x + c * a + s * b, q.z - s * a + c * b);
    }
};
let total = 0;
const count = {};
for (const [id] of PLACES) {
  const M = ground(id),
    P = read(DATA[id].p),
    own = new Set(DATA[id].own),
    owner = new Map();
  total += P.length;
  P.forEach((p, i) => {
    count[p.kind] = (count[p.kind] || 0) + 1;
    assert(p.w > 0 && p.l > 0 && p.h > 0 && p.a.every(Number.isFinite), `${id} ${p.kind}`);
    if (own.has(i)) {
      assert.equal(p.kind, 'torpedo', 'only trains stand on rails');
      return;
    }
    const afloat = p.kind === 'ship' && p.a[4] === 4,
      inDock = p.kind === 'ship' && !afloat,
      parts =
        p.kind === 'goliath'
          ? [-1, 1].map(e => ({
              ...p,
              x: p.x + Math.cos(p.yaw) * e * (p.a[0] / 2 + 2.5),
              z: p.z - Math.sin(p.yaw) * e * (p.a[0] / 2 + 2.5),
              w: 3,
              l: p.a[1] * SILL * 2 + 6,
            }))
          : [{ ...p, w: Math.max(1, p.w - 2), l: Math.max(1, p.l - 2) }]; // the map's cells are 2 m and hold 1.5 m of air round every building and road
    for (const q of parts)
      span(q, 3, (x, z) => {
        const g = M.at(x, z);
        assert(!(g & (BUILT | WAY | RAIL)), `${id}: ${p.kind} ${p.x},${p.z} on ${g}`);
        if (!afloat && !inDock && p.kind !== 'dock') assert(!(g & WATER), `${id}: ${p.kind} ${p.x},${p.z} in the water`);
      });
    if (afloat) assert(M.at(p.x, p.z) & WATER, 'a ship at the quay floats');
    if (inDock) {
      assert(
        P.some(d => d.kind === 'dock' && Math.hypot(d.x - p.x, d.z - p.z) + p.l / 2 < d.a[0] / 2 + 14 && p.a[2] < d.a[1]),
        `${id}: a hull of ${p.a[1]} m lies inside a dock`,
      );
      return;
    }
    for (const q of parts)
      span({ ...q, w: q.w - 3, l: q.l - 3 }, 4, (x, z) => {
        const k = Math.floor(x / 2) * 1e6 + Math.floor(z / 2),
          o = owner.get(k);
        assert(o === undefined || o === i, `${id}: ${p.kind} ${p.x},${p.z} on ${o !== undefined && P[o].kind}`);
        owner.set(k, i);
      });
  });
}
// No machine on a parked car of the game, and the game marks no car park of its own guess on the ground of a plant
for (const [id, x, z, r] of PLACES) {
  const cars = parked(x, z, r);
  for (const p of read(DATA[id].p)) {
    if (p.kind === 'goliath') continue;
    const s = Math.sin(p.yaw),
      c = Math.cos(p.yaw);
    for (const [a, b] of cars) {
      const u = c * (a - p.x) - s * (b - p.z),
        v = s * (a - p.x) + c * (b - p.z);
      assert(Math.abs(u) > p.w / 2 + 1 || Math.abs(v) > p.l / 2 + 1 || p.kind === 'torpedo', `${id}: ${p.kind} ${p.x},${p.z} on a parked car`);
    }
  }
}
const props = { createStreetProps: () => ({}), pip: () => false, isBldg: () => false, run: g => g, warm() {}, THREE, mergeParts: () => null },
  { EX_POLYS } = (await import('../public/props/block-yards.js')).make(props);
for (const P of Object.values(AREAS).flat()) assert(EX_POLYS.includes(P), 'marked car parks stay off the ground of the plants');
for (const [id, s] of Object.entries(SITES))
  if (s.kind !== 'steel')
    for (const p of read(DATA[id].p))
      if (!['ship', 'dock', 'goliath', 'stack', 'flare'].includes(p.kind))
        assert(inPlace(p.x, p.z) || p.kind === 'jib', `${id}: ${p.kind} ${p.x},${p.z} outside its ground`);
const ball = sculptPiece('sphere', [18], 0),
  feet = new Set();
for (let i = 0; i < ball.p.length; i += 3) if (ball.p[i + 1] < 0) feet.add(Math.round((Math.atan2(ball.p[i], ball.p[i + 2]) * 2) / Math.PI));
assert(feet.size >= 4, 'a sphere stands on legs even in outline');
assert(total > 8000 && count.goliath >= 19 && count.blast === 12, JSON.stringify(count));
// Documented numbers
const of = (id, k) => read(DATA[id].p).filter(p => p.kind === k),
  dock = (id, l, w) => of(id, 'dock').some(d => d.a[0] === l && d.a[1] === w);
assert(
  dock('ulsan-yard', 640, 92) &&
    dock('ulsan-yard', 390, 80) &&
    dock('ulsan-yard', 500, 80) &&
    dock('gohyeon-yard', 640, 97.5) &&
    dock('gohyeon-yard', 390, 65) &&
    dock('gohyeon-yard', 283, 46),
);
assert(of('ulsan-yard', 'goliath').some(g => g.a[2] === 1600 && g.a[1] === 128));
assert.equal(of('okpo-yard', 'goliath').filter(g => g.a[2] === 900 && g.a[3] === 1).length, 4, 'four yellow cranes of 900 t');
assert(of('gunsan-yard', 'goliath').some(g => g.a[2] === 1650));
assert.deepEqual(
  [4, 5, 3],
  ['pohang-steel', 'gwangyang-steel', 'dangjin-steel'].map(id => of(id, 'blast').length),
);
assert(of('gwangyang-steel', 'blast').some(b => b.a[1] === 6000));
assert.deepEqual(
  of('dangjin-steel', 'dome')
    .map(d => d.a[0])
    .sort(),
  [120, 120, 120, 130, 130],
);
assert(of('ulsan-petro', 'stack').some(s => s.a[0] === 153.5));
for (const [id, s] of Object.entries(DATA))
  for (const [doc, drawn] of s.short) assert(drawn < doc && SITES[id].docks.some(d => d.size[0] === doc), 'a shortened dock is on record');

// Shapes: finite, as high as the table says, few triangles, every face looks outward on the round and boxed ones
const SEEN = new Map();
for (const s of Object.values(DATA)) for (const [k, , , , ...a] of s.p) if (!SEEN.has(k + a)) SEEN.set(k + a, [k, a]);
const worst = {};
for (const [k, a] of SEEN.values())
  for (const lod of [0, 1, 2]) {
    const g = sculptPiece(k, a, lod);
    assert(g.n && g.n % 3 === 0 && g.p.every(Number.isFinite), k);
    let top = -1e9;
    for (let i = 1; i < g.p.length; i += 3) top = Math.max(top, g.p[i]);
    assert(Math.abs(top - KINDS[k][1](a)) < 9 + top * 0.06, `${k} ${a}: ${top} high`);
    (worst[k] ||= [0, 0, 0])[lod] = Math.max(worst[k][lod], g.n / 3);
    if (MOVERS[k] && lod) assert(g.runs.length >= MOVERS[k] && g.runs.every(([p, q, m]) => q > p && q <= g.n && m <= MOVERS[k]), `${k} moves`);
    for (let i = 0; i < g.n; i += 3) {
      const v = j => [0, 1, 2].map(c => g.p[(i + j) * 3 + c]),
        [p, q, r] = [v(0), v(1), v(2)],
        u = q.map((c, j) => c - p[j]),
        w = r.map((c, j) => c - p[j]),
        n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if (Math.hypot(...n) > 0.05)
        assert(n[0] * g.v[i * 4] + n[1] * g.v[i * 4 + 1] + n[2] * g.v[i * 4 + 2] > 0, `${k} ${lod}: face ${i / 3} looks the wrong way`);
    }
  }
for (const [k, n] of Object.entries(worst)) assert(n[0] <= 480 && n[2] <= 3000, `${k} ${n}`);

// The budget holds wherever a player stands: next to a piece of each kind, and out at sea
const size = (p, lod) => {
    const k = `${p.kind} ${p.a} ${lod}`;
    let n = TRI.get(k);
    if (!n) TRI.set(k, (n = sculptPiece(p.kind, p.a, lod).n / 3));
    return n;
  },
  TRI = new Map();
for (const [id, x, z] of PLACES) {
  const near = PLACES.filter(p => Math.hypot(p[1] - x, p[2] - z) < 11000).flatMap(p => read(DATA[p[0]].p));
  for (const [px, pz] of [[x, z], [x + 900, z - 300], [x + 4000, z], ...near.filter((_, i) => i % 211 === 0).map(p => [p.x + 25, p.z])])
    for (const cap of [CAP / 3, LOW / 3]) {
      const { list, tris } = choose(near, px, pz, cap, size);
      assert(tris <= cap && tris === list.reduce((s, e) => s + e.n, 0) && list.length, id);
    }
}
const far = choose(read(DATA['ulsan-yard'].p), 217100 + 7000, 227300, CAP / 3, size).list;
assert(far.some(e => e.p.kind === 'goliath') && far.every(e => e.lod === 0), 'the cranes are seen from 7 km, in outline');

// Rules
assert.equal(yardWork(10, 3, 1014), 1);
assert(
  yardWork(10, 0, 1014) < 0.2 &&
    yardWork(12.5, 3, 1014) < 0.2 &&
    yardWork(18, 3, 1014) === 0.5 &&
    yardWork(2, 3, 1014) < 0.2 &&
    yardWork(10, 3, 804) < 0.05 &&
    yardWork(10, 3, 1014, true) < 0.05,
);
assert.equal(cranes(1, GALE), 0);
assert.equal(cranes(0.5, 4), 0.5);
assert(plume(-8, 70) === 1 && plume(33, 60) === 0.15 && plume(5) > plume(20));
assert(dark(12, 7.6, 17.2) === 0 && dark(22, 7.6, 17.2) === 1 && dark(3, 7.6, 17.2) === 1 && dark(17.2, 7.6, 17.2) > 0.3);
let big = 0;
for (let h = 0; h < 4000; h++) {
  const f = flame(77, h);
  assert(f >= 0.1 && f <= 1);
  if (f > 0.5) big++;
}
assert(big > 80 && big < 400, `${big} hours of burning off`);
assert(Math.abs(flame(77, 9.999) - flame(77, 10.001)) < 0.01);
let on = 0;
for (let s = 0; s < 6600; s++) on += quenching(5, s) > 0;
assert(on > 460 && on < 520);
for (let s = -50; s < 900; s += 0.5)
  assert(Math.abs(shuttle(s, 40, 1.1, 20)) <= 40 && Math.abs(shuttle(s + 0.5, 40, 1.1, 20) - shuttle(s, 40, 1.1, 20)) < 0.56);
for (const k in MOVERS)
  for (let i = 0; i < MOVERS[k]; i++) {
    const a = [100, 100, 100, 90],
      m = moves(k, a, 5, 77, i);
    assert(m.length === 6 && m.every(Number.isFinite));
    assert(k === 'goliath' || [0, 137, 700].some(t => String(moves(k, a, 5, t, i)) !== String(m)), `${k} moves`);
  }
for (let t = 0; t < 4000; t += 30) {
  const [a, b] = [0, 1].map(k => moves('goliath', [165, 128, 1600, 0], 9, t, k));
  assert(-0.16 * 165 + a[0] < 165 / 2 - 5 && Math.abs(0.2 * 165 + b[0]) < 165 / 2);
}
const st = { work: 1, plume: 0.8, hours: 500000 },
  types = (...a) => airOf(...a).map(e => e[0]);
assert(types('stack', [153.5, 2.8], 3, st).includes(WHITE) && !types('stack', [120, 3], 3, st).includes(WHITE) && TALL === 150);
assert(rings(153.5).length === 2 && rings(153.5)[0] === 151);
assert(types('flare', [100], 4, st).includes(FIRE));
assert(types('quench', [42], 4, st, 0, 1).includes(STEAM) && !types('quench', [42], 4, st, 0, 0).length);
assert(
  types('ship', [0, 295, 46, 26, 1, 12], 4, st).includes(ARC) &&
    !types('ship', [0, 295, 46, 26, 1, 12], 4, { ...st, work: 0.03 }).length &&
    !types('ship', [0, 295, 46, 26, 4, 9], 4, st).length,
  'no welding on a holiday or on a finished ship',
);
const tank = read([['tank', 100, 200, 30, 40, 16, 1]])[0];
tank.y = 5;
assert.equal(solids(tank)[0].top, 21);
assert(clash(tank, (x, z) => Math.hypot(x - 100, z - 200) < 3) && !clash(tank, () => false));
assert(!clash(read([['stack', 0, 0, 0, 90, 4]])[0], () => true), 'chimneys stay');
assert.equal(
  footOf(read([['ship', 0, 0, 0, 0, 295, 46, 26, 4, 9]])[0], () => -1),
  -1,
);
assert([...OPEN].every(k => KINDS[k]));

// A run without a browser: nothing in Seoul, both meshes at Ulsan with ground, moving parts and solids, all gone afterwards
const raf = [];
globalThis.requestAnimationFrame = f => raf.push(f);
globalThis.cancelAnimationFrame = () => {};
const scene = new THREE.Scene(),
  extra = [],
  asked = [];
globalThis.__game = {
  weather: { mode: 'clear', liveData: { windSpeedMs: 3, windDirDeg: 90, tempC: 2 }, rh: 60 },
  clockH: () => 10,
  streamer: { collider: { extra, kindAt: () => 0, hits: () => false } },
};
const I = createIndustry(
    {
      THREE,
      H: () => 6,
      low: false,
      json: async f => {
        asked.push(f);
        return JSON.parse(readFileSync('public/data/' + f, 'utf8'));
      },
    },
    scene,
  ),
  sleep = ms => new Promise(r => setTimeout(r, ms));
const go = async (x, z, n = 12) => {
  for (let i = 0; i < n; i++) {
    I.tick(x, z, () => true, new THREE.Color(0.01, 0.01, 0.02), 0.9);
    await sleep(4);
    for (let k = 0; k < 4000 && raf.length; k++) raf.shift()();
  }
};
await go(0, 0);
assert(!asked.length && !scene.children.length, 'nothing is read or drawn in Seoul');
await sleep(200);
await go(217300, 227900, 40);
assert.deepEqual(I.stats.failed, []);
assert(I.stats.tris > 8000 && I.stats.tris <= 19500 && I.stats.air > 20 && I.stats.air <= MOST, JSON.stringify(I.stats));
assert.deepEqual(
  scene.children.map(c => c.name),
  ['industry-plants', 'industry-air'],
);
assert(extra.length > 5);
const pos = I.mesh.geometry.attributes.position,
  ind = I.mesh.geometry.attributes.aInd,
  n = I.mesh.geometry.drawRange.count;
assert.equal(n, I.stats.tris * 3);
let slot = 0;
for (let i = 0; i < n; i++) {
  slot = Math.max(slot, ind.array[i * 4 + 2]);
  assert(Math.abs(pos.array[i * 3]) < 12000);
}
assert(slot > 0 && slot <= SLOTS, `${slot} moving parts`);
const kB = Object.values(I.mesh.geometry.attributes)
  .concat(Object.values(I.air.geometry.attributes))
  .reduce((s, a) => s + a.array.byteLength, 0);
assert(kB < 1.6 * 2 ** 20, `${kB} bytes on the graphics card`);
await go(120000, 100000, 3);
assert(!scene.children.length && !extra.length, 'all gone');
I.dispose();
console.log(
  `[OK] ${PLACES.length} complexes, ${total} pieces of ${Object.keys(count).length} kinds, ${SEEN.size} shapes, ${(kB / 2 ** 20).toFixed(2)} MB of buffers`,
);
