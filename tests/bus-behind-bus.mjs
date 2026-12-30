// A bus that pulls in behind a bus at its stop (src/traffic/index.js aheadLimit).
// A bus steers to the kerb line of its stop from 40 m before it, and the test for the vehicle ahead compared lane centres. At the
// eastbound stop 180 m east of the Seoul Nat'l Univ. station junction the kerb lies 4.85 m beside the lane centre: the bus behind
// did not take the standing bus for the one ahead until it was 12 m away, stood within one step and sank into it. Seen from the
// junction in 15 minutes: three pairs of buses in each other, up to 3.4 m deep and 4.5 s long (at 30 steps a second one pair, 10 m
// deep for 12 s). Real road chunks and bus lines, as tests/traffic-natural.mjs sets them up.
// Run: node tests/bus-behind-bus.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createTrafficManager } from '../src/traffic/index.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const rd = f => fs.readFileSync(f), js = f => JSON.parse(rd(f)), ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const meta = js('public/data/traffic-meta.json'), ws = js('public/data/world-static.json'), base = js('public/chunks/manifest.json');
const tunnel = js('public/data/tunnel-roads.json'), links = js('public/data/road-links.json'), side = js('public/data/side-roads.json'), turn = js('public/data/turn-links.json');
const manifest = { ...base, mapRoads: base.mapRoads.concat(tunnel, links.roads, side.roads, turn.roads), mapOW: base.mapOW + '0'.repeat(tunnel.length) + links.ow + side.ow + turn.ow };
globalThis.postMessage = () => {}; globalThis.dispatchEvent = () => true;
// every file of the game is there to be fetched: the bus lines come in tiles
globalThis.fetch = async url => {
  const s = String(url).split('?')[0], f = s.startsWith('file:') ? new URL(s).pathname : /^https?:/.test(s) ? null : 'public/' + s.replace(/^\/+/, '');
  if (!f || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return { ok: false, status: 404, json: async () => null, arrayBuffer: async () => new ArrayBuffer(0), text: async () => '' };
  return new Response(ab(rd(f)), { status: 200 });
};
// the clock runs with the simulation, so a run is the same whatever the machine does: a Wednesday noon
let now = 1e6; const epoch = Date.UTC(2026, 11, 23, 3, 0, 0);
performance.now = () => (now += .002); Date.now = () => epoch + Math.floor(now - 1e6);
setTrafficMeta(meta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear' } };

// carriageway and pavement of the real chunks round the junction
const place = manifest.places.find(p => p.name === '서울대입구'), CELL = 20, grid = new Map(), segs = [], chunkOf = await createRealChunkReader();
for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
  const c = chunkOf(Math.floor(place.x / CHUNK_SIZE) + dx, Math.floor(place.z / CHUNK_SIZE) + dz);
  if (c) for (const r of c.roads) if (r.c <= 5) for (let i = 1; i < r.pts.length; i++) {
    const sg = [r.pts[i - 1][0], r.pts[i - 1][1], r.pts[i][0], r.pts[i][1], r.w * .5, r.bridge ? 0 : r.sidewalkRuns?.length ? 4 : 0, !!r.bridge], pad = sg[4] + sg[5], k0 = segs.push(sg) - 1;
    for (let gx = Math.floor((Math.min(sg[0], sg[2]) - pad) / CELL); gx <= Math.floor((Math.max(sg[0], sg[2]) + pad) / CELL); gx++)
      for (let gz = Math.floor((Math.min(sg[1], sg[3]) - pad) / CELL); gz <= Math.floor((Math.max(sg[1], sg[3]) + pad) / CELL); gz++) { const k = gx * 100003 + gz; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(k0); }
  }
}
function kindAt(x, z, br) {
  let walk = false;
  for (const k of grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)) || []) {
    const [ax, az, bx, bz, hw, sw, b] = segs[k], dx = bx - ax, dz = bz - az;
    if (b ? !br : br === 2) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d <= hw) return 1;
    if (d <= hw + sw) walk = true;
  }
  return walk ? 2 : 0;
}
assert.ok(segs.length > 500, `real road chunks round the junction: ${segs.length} pieces`);
const coll = { hasRoad: () => true, roadAt: (x, z) => (kindAt(x, z) ? 0 : -Infinity), sidewalkAt: (x, z) => (kindAt(x, z) === 2 ? .16 : -Infinity), kindAt, push: () => null };
// the player stands off every lane north-west of the junction: the stop is 215 m east of there, where street cars step ten times a second
const X = -2258.7, Z = 9489.1;
assert.ok(Math.hypot(X - place.x, Z - place.z) < 60 && kindAt(X, Z) !== 1, 'beside the junction, not on a carriageway');
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: ws.busLines, streamer: null });
await T.readySignals;
assert.ok(await T.readyBusStops > 0, 'the bus stops of Seoul are in');
T.onTeleport(st.pos);

const HZ = 60, DT = 1 / HZ, SECS = 900, tick = async () => { for (let j = 0; j < 4; j++) { await new Promise(r => setTimeout(r, 1)); await new Promise(r => setImmediate(r)); } };
// the modules outside the bundle and the bus tiles arrive first
for (let i = 0; i < 40; i++) { now += DT * 1e3; T.update(DT, st.pos, null, null); await tick(); }
const last = new Map(), into = new Map(); let calls = 0, seen = 0;
for (let i = 0; i < HZ * SECS; i++) {
  now += DT * 1e3; T.update(DT, st.pos, null, null);
  if (i % 60 === 0) await tick();
  const buses = [];
  for (const a of T.agents) {
    if (!a.active || !a.isBus || Math.hypot(a.motion[4] - X, a.motion[6] - Z) > 240) { last.delete(a); continue; }
    const m = a.motion, p = last.get(a); buses.push(a); seen++;
    if (p && p.edge === a.edge && p.dwell <= 0 && m[2] > 0 && a.doorAt != null) calls++;
    last.set(a, { dwell: m[2], edge: a.edge });
  }
  // two buses on one road, one behind the other, whose bodies are in each other
  for (let k = 0; k < buses.length; k++) for (let j = k + 1; j < buses.length; j++) {
    const A = buses[k], C = buses[j], a = A.motion, c = C.motion; if (A.edge !== C.edge || a[7] * c[7] + a[8] * c[8] < .8) continue;
    const dx = c[4] - a[4], dz = c[6] - a[6], deep = (A.len + C.len) / 2 - Math.abs(dx * a[7] + dz * a[8]);
    if (deep > .3 && Math.abs(-dx * a[8] + dz * a[7]) < (A.wid + C.wid) / 2 - .3) { const key = A.slot + ':' + C.slot, o = into.get(key) || { deep: 0, secs: 0, edge: A.edge.id, at: i / HZ }; o.deep = Math.max(o.deep, deep); o.secs += DT; into.set(key, o); }
  }
}
const sunk = [...into.values()].filter(o => o.secs > .5);
assert.ok(calls >= 40 && seen > HZ * 60, `buses run and call here: ${calls} calls`);
assert.equal(sunk.length, 0, `no bus stands in the bus ahead: ${sunk.map(o => `${o.deep.toFixed(1)} m deep for ${o.secs.toFixed(1)} s on road ${o.edge} at ${o.at.toFixed(0)} s`)}`);
console.log(`bus-behind-bus: OK (${calls} calls in ${SECS} s at the Seoul Nat'l Univ. station junction, no two buses in each other)`);
process.exit(0);
