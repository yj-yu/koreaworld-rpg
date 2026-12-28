// How a Seoul bus arrives at its stop (src/traffic/index.js advanceAgentSpeed).
// It was held at 2.5 m/s (9 km/h) until 1.8 m short of the stop and then stood within one frame: 33 of 35 calls in five minutes
// at Jongno lost more than 1 m/s in that frame, the median 2.5, the most 4. Now it rolls out over the last two metres and
// stands from walking pace. Where it stands is unchanged: just inside 1.8 m short of the stop.
// Setup of tests/seoul-bus-dwell.mjs. Run: node tests/bus-rolls-to-stop.mjs
import assert from 'node:assert/strict';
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
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null });
await T.readySignals;
assert.ok(await T.readyBusStops > 0, 'load Seoul transit stops before spawning');
const [X, Z] = toXZ(37.5700, 126.9900); // Jongno
st.pos.set(X, 0, Z); T.onTeleport(st.pos);

const HZ = 30, DT = 1 / HZ, WANT = 12, last = new Map(), calls = [], halts = [];
for (let i = 0; i < HZ * 300 && calls.length < WANT; i++) {
  T.update(DT, st.pos, null, null);
  if (i % 300 === 0) await new Promise(r => setTimeout(r, 0)); // lets the modules outside the bundle arrive (traffic-ext/driving.js)
  for (const a of T.agents) {
    if (!a.active || !a.isBus || a.edge?.kr) continue;
    const m = a.motion, e = a.edge, p = last.get(a), same = p && p.edge === e, s = e.stopS - m[0];
    const call = same && p.dwell <= 0 && m[2] > 0 && a.doorAt != null;
    if (call) calls.push({ v: p.v, short: s, near: p.near });
    else if (same && p.v > 1 && m[1] < .05) halts.push(p.v);
    // the speed one metre before the place where it will stand (2.8 m short of the stop)
    last.set(a, { v: m[1], dwell: m[2], edge: e, near: same && p.near != null ? p.near : s < 2.8 && s > 1.8 && !a.servedStop && m[3] <= 0 ? m[1] : null });
  }
}
const f = x => x.toFixed(2), V = calls.map(c => c.v), N = calls.map(c => c.near).filter(v => v != null);
assert.ok(calls.length >= WANT, `Seoul buses still call at their stops: ${calls.length}`);
assert.ok(V.every(v => v <= .6), `a bus stands from walking pace, not from 9 km/h: ${V.map(f)}`);
assert.ok(calls.every(c => c.short >= 0 && c.short < 1.8), `it stands where it stood, within 1.8 m short of the stop: ${calls.map(c => f(c.short))}`);
assert.ok(N.length >= WANT / 2 && N.every(v => v <= 2.1), `a metre before that it is already slower than the 2.5 m/s it was held at: ${N.map(f)}`);
assert.equal(halts.length, 0, `no bus stands within one frame anywhere else: ${halts.map(f)}`);
console.log(`bus-rolls-to-stop: OK (${calls.length} calls, speed in the frame before standing ${f(Math.min(...V))} to ${f(Math.max(...V))} m/s, ${f(Math.min(...calls.map(c => c.short)))} to ${f(Math.max(...calls.map(c => c.short)))} m short of the stop)`);
process.exit(0);
