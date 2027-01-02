// The player's own car in a lane, 30 m ahead of a street car that is driving freely (src/traffic/index.js update).
//   never driven (as the game puts it on the centre line at the start): the street car drives through it, as before
//   the player aboard: the street car stops behind it or steers round it
//   the player got out and stands aside: the same, it must not be driven through any more
//   wrecked and left: not this rule's business (traffic-ext/wrecks.js closes the lane), so driven through here
// Same harness as tests/traffic-shapes.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createTrafficManager } from '../src/traffic/index.js';
import { sampleEdgeAt } from '../src/traffic/road-graph.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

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
globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3 }; // a fixed day: how many cars are out follows the day of the week
globalThis.__koopTrafficX = 1;

const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const HOME = [4377, 7606], car = { id: 'sedan_c', pos: new THREE.Vector3(HOME[0], -5000, HOME[1]), yaw: 0, speed: 0, wrecked: false };
const st = { pos: new THREE.Vector3(HOME[0], 0, HOME[1]), mode: 'walk', yaw: 0, vy: 0, onGround: true, car };
const traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: ws.busLines });
await traffic.readySignals;
const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) traffic.update(dt, st.pos, car.pos, []); };
step(900, 1 / 30);

const AHEAD = 30, _p = [0, 0, 0, 0, 0, 0];
// a street car with a free lane: 75 m of its road left, nobody within 55 m ahead in its lane, not changing lane, not standing.
// No ambulance on a call either: it steers round whatever stands in its lane, a wreck included.
function pick(skip) {
  let best = null;
  for (const a of traffic.agents) {
    const m = a.motion, e = a.edge;
    if (!a.active || !e || skip.has(a) || a.isBus || a.sr || !(m[1] > 7) || m[2] > 0 || a.swT > 0 || a.cv || e.ring || e.ly || !(e.L - m[0] > 75) || Math.abs(m[5]) > 1) continue;
    // A car signalling a lane change can leave this lane before reaching
    // the control 30 m ahead, even when there is nothing to avoid.
    if (a.sigT > 0 || a.shiftE === e) continue;
    if (Math.hypot(m[4] - HOME[0], m[6] - HOME[1]) > 320) continue;
    if (traffic.agents.some(b => b !== a && b.active && b.edge === e && b.lane === a.lane && b.motion[0] > m[0] && b.motion[0] < m[0] + 55)) continue;
    if (!best || m[1] > best.motion[1]) best = a;
  }
  return best;
}
// the car in that lane AHEAD metres on; the player aboard, or aside on foot
function put(a, how) {
  const m = a.motion, e = a.edge; _p[0] = m[0] + AHEAD; sampleEdgeAt(e, _p, _p);
  const tx = _p[2], tz = _p[3], x = _p[0] - tz * a.lo, z = _p[1] + tx * a.lo;
  car.pos.set(x, m[5], z); car.yaw = Math.atan2(-tx, -tz); car.speed = 0; car.wrecked = how === 'wrecked';
  if (how === 'never') st.mode = 'walk';
  else { st.mode = 'drive'; st.pos.copy(car.pos); step(1); if (how !== 'aboard') st.mode = 'walk'; }
  if (st.mode === 'walk') st.pos.set(x + tz * 16, m[5], z - tx * 16); // 16 m to the side: not what anybody brakes for
  return { tx, tz };
}
// how deep the street car's body got into the standing car's (m, 0: never touched), and how slow it went
function run(a, { tx, tz }, secs = 9) {
  let deep = 0, slow = 99, nearest = 99;
  for (let i = 0; i < secs * 60; i++) {
    step(1);
    if (!a.active) break;
    const m = a.motion, dx = m[4] - car.pos.x, dz = m[6] - car.pos.z, c = Math.abs(m[7] * tx + m[8] * tz), s = Math.abs(m[7] * tz - m[8] * tx);
    const al = Math.abs(dx * tx + dz * tz) - 2.4 - (a.len * c + a.wid * s) / 2, la = Math.abs(dx * tz - dz * tx) - 1 - (a.wid * c + a.len * s) / 2;
    if (al < 0 && la < 0) deep = Math.max(deep, Math.min(-al, -la));
    nearest = Math.min(nearest, Math.hypot(dx, dz)); if (Math.hypot(dx, dz) < 25) slow = Math.min(slow, m[1]);
  }
  return { deep, slow, nearest };
}

const used = new Set(), out = {};
for (const how of ['never', 'aboard', 'left', 'left', 'left', 'wrecked']) {
  const a = pick(used); assert.ok(a, `a free street car for "${how}"`); used.add(a);
  const r = run(a, put(a, how)); (out[how] ||= []).push(r);
  car.pos.y = -5000; st.mode = 'walk'; step(240); // the lane is free again
}
const f = r => `${r.deep.toFixed(2)} m deep, slowest ${r.slow.toFixed(1)} m/s, nearest ${r.nearest.toFixed(1)} m`;
assert.ok(out.never[0].deep > 0 && out.never[0].slow > 4, `the car nobody has driven is still driven through: ${f(out.never[0])}`);
assert.equal(out.aboard[0].deep, 0, `with the player aboard nobody touches it: ${f(out.aboard[0])}`);
for (const r of out.left) {
  assert.equal(r.deep, 0, `the car the player got out of is not driven through: ${f(r)}`);
  assert.ok(r.slow < 1 || r.nearest > 2.6, `the street car stops behind it or steers round it: ${f(r)}`);
}
assert.ok(out.wrecked[0].deep > .8, `a wreck is left to the tow scene: ${f(out.wrecked[0])}`);
console.log(`traffic-left-car: OK (never driven ${f(out.never[0])}; aboard ${f(out.aboard[0])}; left ${out.left.map(f).join(' | ')})`);
process.exit(0);
