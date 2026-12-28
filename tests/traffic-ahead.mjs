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
