// The avenue ahead of the camera stays about as full as the roads behind it (public/traffic-ext/ahead.js), the number of cars follows the
// surveyed mean speed, and the surveyed left turn connectors count as left turns (src/traffic/road-graph.js turnOf).
// Before 2026-12-27 cars could only appear outside the picture: with 157 cars round Gangnam Station about 18 of them were ahead within 420 m.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createTrafficManager, turnOf } from '../src/traffic/index.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createAhead } from '../public/traffic-ext/ahead.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

// 1) The share of extra cars: full while traffic flows, fewer when it crawls, never under `least`.
{
  const cam = new THREE.PerspectiveCamera(60, 1.6, .1, 3000); cam.updateMatrixWorld();
  const cars = Array.from({ length: 40 }, (_, i) => ({ active: true, edge: {}, motion: [0, 10, 0, 0, i, 0, -i * 5] }));
  const road = { L: 900, w: 30, c: 1, mx: 0, mz: -300 };
  globalThis.innerHeight = 900;
  const A = createAhead({ agents: cars, near: (x, z, r, f) => f(road), laneCount: () => 4, pose: (e, q, o) => { const s = q[0]; o[0] = 0; o[1] = -s; o[2] = 0; o[3] = 1; }, seed: (a, b) => (a * .37 + b * .11) % 1, roomy: () => true, shown: () => false, coverAt: null, least: .55 });
  const run = (v, s) => { for (const c of cars) c.motion[1] = v; for (let i = 0; i < s * 10; i++) A.frame(.1, 0, 0, cam); return A.fill; };
  assert.equal(run(8, 60), 1, 'free traffic keeps every extra car');
  assert.ok(run(3.5, 300) < .9, 'slow traffic sends extra cars away');
  assert.equal(run(1, 900), .55, 'never fewer cars than before');
  assert.equal(run(8, 1200), 1, 'they come back when it flows');
  const { D } = A.stats();
  for (const q of [0, 1, 2, 3, 4]) { const s = A.place(road, q); assert.ok(s < 0 || s > D && s < D + 140, 'a car appears only where it is a few pixels high'); }
  assert.ok(!A.gone(D * D) && A.gone((D + 200) ** 2), 'a car leaves the picture only beyond that');
  // In Gangnam a distant patrol went through the rear of the camera
  // footprint on the way to the scene. Its driver still owned the trip.
  const outside = (D + 212) ** 2;
  for (const kind of ['police','ambulance','firetruck']) {
    const a = {kind, run:{}, em:{}, sr:false};
    assert.equal(A.gone(outside,a),false,'dispatch continues even without a siren');
    a.em = null; a.home = {};
    assert.equal(A.gone(outside,a),false,'the return to base continues');
    a.home = null;
    assert.ok(A.gone(outside,a),'the same slot is reusable after the trip ends');
  }
  cam.fov = 12; cam.updateProjectionMatrix(); A.frame(1, 0, 0, cam);
  assert.ok(!A.gone(700 ** 2) && A.pick(1) === null, 'zoomed in, nothing appears or leaves in the picture');
}

// The end of an overlong queue behind the camera goes to an emptier road, above all to one that leads into the view. Neither end of the move is in the picture.
{
  const cam = new THREE.PerspectiveCamera(60, 1.6, .1, 3000); cam.position.y = 1.7; cam.updateMatrixWorld(); // looks to -z
  const line = (id, x0, z0, dx, dz, L, el = -1, more = {}) => ({ id, L, w: 14, c: 1, el, mx: x0 + dx * L / 2, mz: z0 + dz * L / 2, x0, z0, dx, dz, ...more });
  const jam = line(1, -200, 250, 1, 0, 200, 5), feed = line(2, 5, 400, 0, -1, 300), front = line(3, 5, 0, 0, -1, 300), side = line(4, 100, 200, 0, 1, 200), roads = [jam, feed, front, side];
  const on = (e, s, v) => ({ active: true, edge: e, len: 4.5, motion: [s, v, 0, 0, e.x0 + e.dx * s, 0, e.z0 + e.dz * s] });
  const cars = Array.from({ length: 60 }, (_, i) => on(jam, 195 - (i >> 1) * 6.5, 0)), seen = a => { const x = a.motion[4], z = a.motion[6]; return -z > .5 * Math.hypot(x, z); };
  const make = list => createAhead({ agents: cars, near: (x, z, r, f) => list.forEach(f), laneCount: () => 2, pose: (e, q, o) => { const s = q[0]; o[0] = e.x0 + e.dx * s; o[1] = e.z0 + e.dz * s; o[2] = e.dx; o[3] = e.dz; }, seed: (a, b) => (a * .37 + b * .11) % 1, roomy: a => !seen(a), shown: seen, coverAt: null, least: .3 });
  const A = make(roads); A.frame(1, 0, 0, cam);
  const last = Math.min(...cars.map(a => a.motion[0])), a = A.recall();
  assert.equal(a?.motion[0], last, 'the last car of the queue is the one that goes');
  for (const key of ['em', 'home']) {
    const before = make(roads);
    before.frame(1, 0, 0, cam);
    a[key] = {};
    assert.notEqual(before.recall(), a, 'dispatch between sampling and recall: ' + key);
    for (const car of cars) car[key] = {};
    const assigned = make(roads);
    assigned.frame(1, 0, 0, cam);
    assert.equal(assigned.recall(), null, 'no assigned car goes to fill a road: ' + key);
    for (const car of cars) delete car[key];
  }
  const got = { 1: 0, 2: 0, 4: 0 }; let none = 0;
  for (let i = 0; i < 400; i++) {
    const e = A.pick(i); if (!e) { none++; continue; }
    const s = A.place(e, i), x = e.x0 + e.dx * s, z = e.z0 + e.dz * s;
    assert.ok(s > 0 && s < e.L && A.fits(x, z) && !(-z > .5 * Math.hypot(x, z)) && Math.hypot(x, z) > 60, 'the new place is out of the picture and not beside the player');
    got[e.id]++;
  }
  assert.ok(got[2] > got[4] * 1.5 && got[4] > 0 && got[1] < got[4], `most go to the road into the view: ${JSON.stringify(got)}`);
  assert.ok(none > 40, 'the alleys keep their share of the new starts');
  const B = make(roads.map(e => ({ ...e, kr: 1 }))); B.frame(1, 0, 0, cam);
  assert.ok(!B.recall() && B.pick(1) === null, 'outside Seoul the queues stay as they were');
}

// 2) The real roads.
const rd = f => fs.readFileSync(f), js = f => JSON.parse(rd(f));
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const meta = js('public/data/traffic-meta.json'), ws = js('public/data/world-static.json'), base = js('public/chunks/manifest.json');
const extra = ['tunnel-roads', 'road-links', 'side-roads', 'turn-links'].map(n => js(`public/data/${n}.json`));
const roads = [extra[0], ...extra.slice(1).map(x => x.roads)].flat(), ow = '0'.repeat(extra[0].length) + extra.slice(1).map(x => x.ow).join('');
const manifest = { ...base, mapRoads: base.mapRoads.concat(roads), mapOW: base.mapOW + ow };
const files = { 'traffic-pack.fmb': 'public/models/traffic-pack.fmb', 'seoul-signal.glb': 'public/models/seoul-signal.glb', 'seoul-signals.bin': 'public/data/seoul-signals.bin' };
globalThis.fetch = async url => {
  const s = String(url);
  if (s.startsWith('file:') && s.includes('/data/hd/')) { const f = new URL(s.split('?')[0]); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = rd(f); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; }
  for (const k in files) if (s.includes(k)) { const b = rd(files[k]); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.includes('traffic-meta.json')) return { ok: true, json: async () => meta };
  return { ok: false, status: 404 };
};
globalThis.postMessage = () => {};
setTrafficMeta(meta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__koopTrafficX = 1;
const scene = new THREE.Scene(), x = 4377, z = 7606, cam = new THREE.PerspectiveCamera(60, 1.6, .1, 3000);
cam.position.set(x, 1.7, z); cam.updateMatrixWorld();
globalThis.__game = { env: { tod: 'noon' }, weekday: 3, month: 12, camera: cam };
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const st = { pos: new THREE.Vector3(x, 0, z), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: ws.busLines });
await T.readySignals;

// A connector whose far end points left of the way in is a left turn, however straight it starts.
const E = T.graph.edges, N = T.graph.nodes; let left = 0, wrong = 0;
for (const e of E) if (!e.dead && !e.kr && !e.ys && !e.ring) for (const id of N[e.v][3]) {
  const n = E[id];
  if (!(n.ow || n.sep) || n.w > 3.5 || n.L >= 80 || n.ys || n.v === e.u || e.slipRight === n.id) continue;
  if (n.dx1 * -e.dz1 + n.dz1 * e.dx1 < -.8) { left++; wrong += turnOf(e, n) !== 1; }
}
console.log(`[traffic-ahead] ${left} ways into a left turn connector, ${wrong} not read as left`);
assert.ok(left > 100, `connectors found (${left})`);
assert.equal(wrong, 0, 'every one is a left turn');

// A piece of road inside a junction that leads nowhere is never the way on when there is another (Yeongdeungpo: cars turned onto one and shut the avenue).
{
  const no = e => !N[e.v][3].length; let met = 0;
  for (const e of E) if (!e.dead && !e.kr && !e.ys && N[e.v]?.[3].length > 1 && N[e.v][3].some(id => no(E[id])) && !N[e.v][3].every(id => no(E[id]) || E[id].v === e.u)) for (let slot = 0; slot < 12; slot++) {
    const n = T.nextEdge?.({ slot, motion: new Float64Array(12), _u: true, lane: 0 }, e); if (!n) continue;
    met++; assert.ok(!no(n), `road ${e.id} goes on to ${n.id}, which leads nowhere`);
  }
  console.log(`[traffic-ahead] ${met} choices beside a road that leads nowhere`);
  assert.ok(met > 100);
}

const dt = 1 / 30, old = new Map(); let ahead = 0, all = 0, k = 0, popped = 0;
for (let i = 0; i < 100 * 30; i++) {
  if (i < 90) await new Promise(r => setTimeout(r, 5)); // the module loads by itself
  T.update(dt, st.pos, null, []);
  scene.onBeforeRender({ getRenderTarget: () => null, info: { render: {} }, shadowMap: {} }, scene, cam);
  for (const a of T.agents) {
    if (!a.active || a.isBus) continue; // buses have their own rules
    const m = a.motion, dx = m[4] - x, dz = m[6] - z, d = Math.hypot(dx, dz), front = -dz > .8 * d;
    if (i > 300 && old.get(a) !== a.spawnN && front && d < 370) popped++;
    old.set(a, a.spawnN);
    if (i > 1500 && i % 30 === 0) { all++; ahead += -dz > .7 * d && d < 420; }
  }
  if (i > 1500 && i % 30 === 0) k++;
}
console.log(`[traffic-ahead] Gangnam Station: ${(all / k).toFixed(0)} cars without the buses, ${(ahead / k).toFixed(1)} ahead within 420 m, ${popped} appeared closer than 370 m in the picture`);
assert.ok(T.ahead, 'the module runs');
assert.ok(ahead / k > 27, `${(ahead / k).toFixed(1)} cars ahead`);
assert.equal(popped, 0, 'no car appears where it can be seen');
process.exit(0);
