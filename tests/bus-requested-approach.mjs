// A rider requests the next stop or a pedestrian calls this bus there.
// Straight, one-way synthetic links with the normal city bus, door and stop code.
// A is 80 m before the junction. B is at the minimum 18 m on the next link.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { onBus, gateZ } from '../public/traffic-ext/bus-doors.js';

const read = name => JSON.parse(readFileSync('public/' + name, 'utf8'));
const meta = read('data/traffic-meta.json');
meta.agentSpec = meta.agentSpec.filter(([kind]) => kind === 'blueBus');
meta.agentSpec[0][3] = 1;
setTrafficMeta(meta);
globalThis.fetch = async file => {
  if (file !== 'models/traffic-pack.fmb') return { ok: false, status: 404 };
  const b = readFileSync('public/' + file);
  return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) };
};
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear' } };
// Only the display elements are inert. The manager owns its real boarding controller.
const el = () => ({ style: {}, setAttribute() {}, addEventListener() {}, replaceChildren() {}, remove() {}, blur() {},
  append(...items) { for (const item of items) if (item && typeof item === 'object') item.parentNode = this; } });
globalThis.document = { head: el(), body: el(), getElementById: () => null,
  createElement: tag => tag === 'canvas' ? { getContext: () => null } : el() };
const X = 5000, Z = 5000, cuts = [-1200, -560, -320, 0, 140, 300, 720, 1300], dt = 1 / 30;
const mapRoads = cuts.slice(1).map((x, i) => [2, 11, X + cuts[i], Z, X + x, Z]);
const manifest = { origin: read('chunks/manifest.json').origin, mapRoads, mapOW: mapRoads.map(() => '1'), places: [], zones: [] };
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };

async function run(ride) {
  const st = { pos: new THREE.Vector3(X - 98, 0, Z + 6), mode: 'walk', yaw: 0, vy: 0, camYaw: 0,
    camDist: 7, camPitch: .1, walkPhase: 0, onGround: true };
  const T = createTrafficManager({ scene: new THREE.Scene(), st, coll, manifest, heightAt: () => 0, coverAt: () => 0 });
  await Promise.all([T.readySignals, T.readyBusStops, import('../public/traffic-ext/bus-boarding.js')]);
  const B = T.boarding, edges = T.graph.edges;
  const A = edges.find(e => e.pts[0] === X - 320), target = edges.find(e => e.pts[0] === X);
  A.stopS = A.L - 80; A.sn = 'A';
  target.stopS = 18; target.sn = 'B';
  T.onTeleport(st.pos);
  const a = T.cityBuses[0], m = a.motion;
  assert.ok(B && a.active && a.edge.v === A.u);
  st.pos.set(ride ? X - 80 : X + 18, 0, Z + 8);
  const speeds = [];
  let spawn, boarded, requested, departed, arrived, walked, closed, peak = 0;
  for (let k = 0; k < 90 * 30; k++) {
    T.update(dt, st.pos, null, null);
    if (st.seat) st.seat(dt);
    if (ride && !boarded && a.edge === A && B.open(a) > .9) {
      assert.ok(B.seat(a)); // same rider registration, skip walking to A
      boarded = true;
    }
    if (a.edge === A && m[2] > 0 && m[2] < .3 && !requested) {
      if (ride) {
        assert.ok(B.press() && T.busTrip.bell, 'ring as the doors finish closing');
      } else {
        assert.ok(B.call?.bus === a && B.call.e === target && a.way?.get(A) === target);
      }
      spawn = a.spawnN;
      requested = true;
    }
    if (!requested) continue;
    assert.equal(a.spawnN, spawn);
    if (!departed && m[2] === 0) {
      assert.ok(m[3] > 10 && B.open(a) === 0);
      departed = true;
    }
    if (!departed) continue;
    if (!arrived) {
      if (speeds.length === 9) peak = Math.max(peak, (speeds.shift() - m[1]) / (9 * dt));
      speeds.push(m[1]);
    }
    if (!arrived && a.edge === target && B.open(a) > .55) {
      assert.ok(m[1] === 0 && Math.abs(m[0] - target.stopS) < 1.8);
      if (ride) {
        assert.ok(T.busTrip.stops === 1 && T.busTrip.bell == null);
        assert.ok(T.leaveBus(1) && st.seat, 'start walking out the rear door');
      }
      arrived = true;
    }
    if (arrived && ride && !walked && !st.seat && !T.busTrip && st.onGround) {
      const [out, along] = onBus(a, st.pos.x, st.pos.z);
      assert.ok(m[1] === 0 && B.open(a) > .5 && out > 2.2 && Math.abs(along - gateZ(a, 1)) < .1);
      walked = true;
    }
    if (arrived && !m[2]) {
      assert.ok(!B.call && !a.way && B.open(a) === 0);
      closed = true;
      break;
    }
  }
  assert.ok(arrived && closed && (!ride || walked), 'complete the next call and close the doors');
  T.dispose();
  return peak;
}
const ring = await run(true), call = await run(false);
console.log('requested stop, peak 0.30 s brake (m/s²): bell ' + ring.toFixed(2) + ', call ' + call.toFixed(2));
assert.ok(ring <= 3.5 && call <= 3.5, 'brake before the next link for a requested stop');
