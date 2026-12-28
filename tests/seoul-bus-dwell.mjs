// 서울 시내버스 정류장 정차(src/traffic/index.js, public/traffic-ext/regional.js busDwell, busDoors):
//  예전에는 서울 버스가 정류장에서 3초만 서서 아무도 탈 수 없었다(한 사람 타는 데 약 2.6초, 내리는 데 1.4초: 성명언 외 2014,
//  대한교통학회지 32(2)). 이제 지방과 같은 8~14초(추정) 서고, 서 있는 동안 오른쪽 앞, 가운데 문이 열린다.
// Run: node tests/seoul-bus-dwell.mjs
import assert from 'node:assert/strict';
import { sampled } from './helpers/coverage.mjs';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const B = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('seoul-transit-points.bin')) return new Response(B('public/data/seoul-transit-points.bin'));
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => B('public/models/traffic-pack.fmb') };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => B('public/data/seoul-signals.bin') };
  return { ok: false, status: 404 };
};
setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear' } };
globalThis.dispatchEvent = () => true;
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const scene = new THREE.Scene();
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null });
await T.readySignals;
assert.ok(await T.readyBusStops > 0, 'load Seoul transit stops before spawning');
const [X, Z] = toXZ(37.5700, 126.9900); // 종로
st.pos.set(X, 0, Z); T.onTeleport(st.pos);
const calls = new Map(); let doors = 0, frames = 0;
// 420초: 정류장 셋을 지나는지는 버스가 고르는 길에 달려 있어, 곡선과 앞차를 미리 보고 줄이게 된 뒤(traffic-natural) 240초로는 두 번에 그칠 때가 있다.
for (let i = 0; i < 30 * 420; i++) {
  T.update(1 / 30, st.pos, null, null); frames++;
  for (const a of T.agents) if (a.isBus && a.active && !a.edge?.kr && a.motion[2] > 0 && a.doorAt != null && !calls.has(a.slot + ':' + a.doorAt)) calls.set(a.slot + ':' + a.doorAt, a._dw);
  const im = scene.getObjectByName('regional-bus-doors'); if (im?.count > 0) doors++;
  if (sampled && calls.size >= 3 && doors > 0) break;
}
const dw = [...calls.values()];
console.log('[info]', JSON.stringify({ calls: dw.length, dwell: dw.slice(0, 12), doorFrames: doors, frames }));
assert.ok(dw.length >= 3, 'Seoul buses call at stops: ' + dw.length);
assert.ok(dw.every(d => d >= 5 && d <= 14), 'each call stands 5 to 14 s: ' + dw);
assert.ok(doors > 0, 'doors open on Seoul buses at a stop');

// The doors shut, but the kerb lane stays blocked longer than the
// 28 second cooldown. This must not consume a next-stop request.
// Which bus is the first to stand shifts with a second of timing, and this world has none of the link roads: a route can end on
// a road with no way on, where the cars stand for good (the one off Jongno 3-ga does). So the next bus to stand is tried, at
// most three, until one comes to another stop. Every other check holds for each bus that is boarded.
let ride, bus, left, spawn;
for (let skip = 0; skip < 3; skip++) {
  ride = createTrafficManager({ scene:new THREE.Scene(), manifest, heightAt:() => 0, coverAt:() => 0, coll, st, streamer:null });
  await ride.readySignals;
  assert.ok(await ride.readyBusStops > 0, 'load Seoul transit stops before spawning');
  st.pos.set(X, 0, Z); ride.onTeleport(st.pos);
  const step = () => ride.update(1 / 30, st.pos, null, null), stood = new Set();
  bus = undefined;
  for (let i = 0; i < 30 * 240 && !bus; i++) {
    step();
    for (const a of ride.agents) if (a.isBus && a.active && a.doorAt != null && a.motion[2] > 0 && !stood.has(a)) { stood.add(a); if (stood.size > skip) { bus = a; break; } }
  }
  assert.ok(bus);
  const m = bus.motion, at = m[0], first = bus.edge;
  spawn = bus.spawnN;
  st.pos.set(m[4] - m[8] * 3, m[5], m[6] + m[7] * 3);
  assert.ok(ride.toggleBusRide());
  assert.equal(ride.busTrip.bus, bus);
  for (let i = 0; i < 30 * 40; i++) {
    m[0] = at; m[1] = 0;
    step();
  }
  assert.equal(bus.edge, first);
  assert.equal(ride.busTrip.stops, 0, 'no second call while blocked at the kerb');
  assert.equal(bus.doorAt, null);
  left = false;
  for (let i = 0; i < 30 * 300 && !ride.busTrip.stops; i++) {
    step();
    if (bus.edge !== first) left = true;
  }
  if (ride.busTrip.stops) break;
}
assert.ok(left && bus.spawnN === spawn && ride.busTrip.stops === 1 && bus.doorAt != null,
  'the same vehicle can call again after leaving the road, including on a loop');
console.log('[PASS] seoul-bus-dwell');
