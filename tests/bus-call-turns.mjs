// Two visits to the same Wangsimni stop. Exercise a late call after a bus
// has already chosen an exit, including the exit on a short connecting link.
// Real Seoul roads, stop points and signals. Isolate the regular city buses.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createTrafficManager, setFleetSpecs } from '../src/traffic/index.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { setTrafficMeta } from '../src/props/streetlights.js';

import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const read = name => JSON.parse(readFileSync('public/' + name, 'utf8'));
const meta = read('data/traffic-meta.json'), { busLines, fleetSpecs } = read('data/world-static.json');
setFleetSpecs(fleetSpecs);
meta.agentSpec = meta.agentSpec.filter(row => row[4]);
setTrafficMeta(meta);
const files = ['models/traffic-pack.fmb', 'data/seoul-transit-points.bin', 'data/seoul-signals.bin'];
globalThis.fetch = async url => {
  const file = files.find(name => String(url).endsWith(name));
  if (!file) return { ok: false, status: 404 };
  const b = readFileSync('public/' + file);
  return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) };
};
await loadTrafficPack(files[0]);
let payments = 0;
globalThis.__game = { hour: 12, weekday: 3, env: { tod: 'noon' }, weather: { mode: 'clear' },
  surfaceAt: () => .1, interact: { async busEnter() { payments++; return true; } } };
// Only the display is inert. Use the manager's own boarding controller.
const el = () => ({ style: {}, setAttribute() {}, addEventListener() {}, replaceChildren() {}, remove() {}, blur() {},
  append(...items) { for (const item of items) if (item && typeof item === 'object') item.parentNode = this; } });
globalThis.document = { head: el(), body: el(), getElementById: () => null,
  createElement: tag => tag === 'canvas' ? { getContext: () => null } : el() };
const manifest = read('chunks/manifest.json');
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, camYaw: 0, camPitch: .1, camDist: 7, walkPhase: 0, onGround: true };
const T = createTrafficManager({ scene: new THREE.Scene(), st, coll, manifest, busLines, heightAt: () => 0, coverAt: () => 0 });
await Promise.all([T.readySignals, T.readyBusStops, import('../public/traffic-ext/bus-boarding.js')]);
const B = T.boarding, dt = 1 / 30;
const step = () => T.update(dt, st.pos, null, null);

for (let visit = 1; visit <= 2; visit++) {
  st.mode = 'walk';
  st.camYaw = 0;
  st.pos.set(5137.92, 0, 724.99);
  T.onTeleport(st.pos);
  let pressed = false, first, spawn, stop, left = false, paidAt, x, z, maxStep = 0;
  for (let frame = 0; frame < 90 * 30; frame++) {
    if (st.seat) { st.seat(dt); await Promise.resolve(); }
    step();
    if (!pressed && B.stop) {
      stop = B.stop;
      assert.equal(stop.sn, '왕십리역');
      B.press();
      assert.ok(B.armed);
      pressed = true;
    }
    if (!first && B.call) {
      assert.equal(B.call.e, stop);
      first = B.call.bus;
      spawn = first.spawnN;
    }
    if (!first) continue;
    const m = first.motion;
    assert.equal(first.spawnN, spawn, 'assigned bus recycled before boarding');
    if (x != null) maxStep = Math.max(maxStep, Math.hypot(m[4] - x, m[6] - z));
    x = m[4]; z = m[6];
    if (B.call) assert.ok(B.call.bus === first, 'the assigned bus missed its turn');
    if (!paidAt && T.busTrip) {
      assert.ok(T.busTrip.bus === first && first.edge === stop && m[1] === 0);
      assert.equal(payments, visit);
      paidAt = frame / 30;
    }
    if (paidAt && !left && B.open(first) > .55) {
      assert.ok(T.leaveBus(1));
      left = true;
    }
    if (left && !st.seat && !T.busTrip) break;
  }
  assert.ok(pressed && paidAt && left && !st.seat && !T.busTrip);
  assert.ok(maxStep < .75, 'bus position jumped ' + maxStep + ' m in one frame');
  console.log('Wangsimni visit', visit, 'boarded in', paidAt.toFixed(2), 's, largest frame step', maxStep.toFixed(3), 'm');
  st.mode = 'fly';
  st.pos.set(5226, 2, 798);
  for (let n = 0; n < 18; n++) step();
}
T.dispose();
