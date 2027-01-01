// A citizen called to a taxi's door must not be left with that target when the taxi drops the hail (gives up, drives past,
// respawns or retires). The door point is on the carriageway beside the taxi; a citizen left with it walked out and stood at
// the outer lane edge for 10 s (gpu-a shots 1211, Gwanghwamun at night). Citizens here stand still (they never reach the door),
// so every hail ends with the taxi giving up after 12 s stopped, or with the teleport respawn at the end.
// Run: node tests/traffic-hail-release.mjs (offline)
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
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => B('public/models/traffic-pack.fmb') };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => B('public/data/seoul-signals.bin') };
  return { ok: false, status: 404 };
};
setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'night' } };
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
// every citizen counts as on the sidewalk (kind 4), the only kind a taxi stops for
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null });
await T.readySignals;
const [X, Z] = toXZ(37.5716, 126.9769);
st.pos.set(X, 0, Z); T.onTeleport(st.pos);
const npc = { active: [], crowd: [] }, byTaxi = new Map();
let hails = 0, maxStranded = 0, ended = 0, called = 0;
// a citizen with a door target from a taxi that is no longer hailing it
// (citizens here get a target only from a taxi, so any target counts)
const stranded = () => npc.crowd.filter(a => a.st && !a.ab && !T.agents.some(g => g.hl?.a === a)).length;
const step = () => {
  for (const g of T.agents) {
    if (!g.active || g.kind !== 'taxi' || !g.edge || g.hl) continue;
    const m = g.motion, e = g.edge, c = byTaxi.get(g);
    if (c && (c.st || Math.hypot(c.x - m[4], c.z - m[6]) < 60)) continue;
    // 25 m ahead, 1.5 m beyond the right curb of the taxi's road
    const off = (e.cr || e.w * 0.5) + 1.5, a = c || { isCrowd: true, y: 0 };
    a.x = m[4] + m[7] * 25 - m[8] * off; a.z = m[6] + m[8] * 25 + m[7] * off; a.st = 0; a.wt = 0;
    if (!c) { byTaxi.set(g, a); npc.crowd.push(a); }
  }
  const before = new Set(T.agents.filter(g => g.hl?.a).map(g => g.hl.a));
  T.update(1 / 30, st.pos, null, npc);
  const booked = T.agents.filter(g => g.active && g.hl?.a);
  const now = new Set(booked.map(g => g.hl.a));
  assert.equal(booked.length, now.size, 'two taxis answered the same passenger');
  for (const [i, taxi] of booked.entries()) for (let j=0; j<i; j++) {
    const other = booked[j];
    if (other.edge === taxi.edge) assert.ok(Math.abs(other.hl.s-taxi.hl.s)>=9, 'two taxis share a pickup space');
  }
  for (const a of now) if (!before.has(a)) hails++;
  for (const a of before) if (!now.has(a)) ended++;
  maxStranded = Math.max(maxStranded, stranded());
  called = Math.max(called, npc.crowd.filter(a => a.st).length);
};
// 1) at the first door call, teleport far away and back: every taxi respawns mid-hail and must release its citizen
let tp = null;
for (let k = 0; k < 30 * 90; k++) {
  step();
  const mid = T.agents.filter(g => g.hl?.a?.st).length;
  if (!tp && mid) {
    const [X2, Z2] = toXZ(37.6544, 127.0568);
    st.pos.set(X2, 0, Z2); T.onTeleport(st.pos);
    for (let j = 0; j < 10; j++) T.update(1 / 30, st.pos, null, npc);
    tp = { mid, left: stranded() };
    st.pos.set(X, 0, Z); T.onTeleport(st.pos);
  }
}
console.log(`[info] teleport with ${tp?.mid | 0} taxis mid-hail (citizen called to the door): stranded after ${tp?.left}`);
assert.ok(tp, 'a taxi was mid-hail when the teleport ran');
assert.equal(tp.left, 0, 'respawned taxis release their citizens');
console.log('[PASS] 1. respawn releases the citizen');
for (let k = 0; k < 30 * 90; k++) step();
console.log(`[info] Gwanghwamun 90 s: ${T.agents.filter(g => g.kind === 'taxi' && g.active).length} taxis, ${hails} hails, ${ended} ended, citizens called to a door at once up to ${called}, most stranded at once ${maxStranded}`);
assert.ok(called >= 1, 'taxis stopped and called citizens to the door');
assert.ok(hails >= 3 && ended >= 2, `taxis hailed and gave up (${hails} hails, ${ended} ended)`);
assert.equal(maxStranded, 0, 'no citizen keeps a taxi door target on the carriageway after the taxi drops the hail');
console.log('[PASS] 2. taxi giving up (90 s, cumulative counts) releases the citizen');
console.log('=== TRAFFIC HAIL RELEASE TESTS PASSED ===');
