// A car at the end of a divided road whose only way on is the other carriageway (src/traffic/index.js, the U-turn curve).
// The curve was built only when the way back was this road's own reverse edge. The two halves of a divided road end at one node
// and go on to different ones: 29 road ends in Seoul, 연세로 90 m north of the Sinchon rotary among them. There a car was set
// 12.3 m to the side and turned 178 degrees in one frame, five times in ten minutes (ten times at 30 steps a second).
// Real road chunks and bus lines, as tests/traffic-natural.mjs sets them up. Run: node tests/uturn-divided-road-end.mjs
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

// carriageway and pavement of the real chunks round the road end
const O = manifest.origin, END = [(126.93696 - O.lon) * O.kx, -(37.55426 - O.lat) * O.kz], CELL = 20, grid = new Map(), segs = [], chunkOf = await createRealChunkReader();
for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
  const c = chunkOf(Math.floor(END[0] / CHUNK_SIZE) + dx, Math.floor(END[1] / CHUNK_SIZE) + dz);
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
assert.ok(segs.length > 500, `real road chunks round the road end: ${segs.length} pieces`);
const coll = { hasRoad: () => true, roadAt: (x, z) => (kindAt(x, z) ? 0 : -Infinity), sidewalkAt: (x, z) => (kindAt(x, z) === 2 ? .16 : -Infinity), kindAt, push: () => null };
// the player stands 15 m beside the road end, off every lane: cars within 140 m step every frame
const X = -3634.3, Z = 1365.5;
assert.ok(Math.hypot(X - END[0], Z - END[1]) < 20 && kindAt(X, Z) !== 1, 'beside the road end, not on a carriageway');
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: ws.busLines, streamer: null });
await T.readySignals; await T.readyBusStops;
T.onTeleport(st.pos);
// the place itself: a road that ends here with one way on, which points back and is not its own reverse
const E = T.graph.edges, N = T.graph.nodes, back = (e, n) => e.dx1 * n.dx0 + e.dz1 * n.dz0 < -.9;
const ends = E.filter(e => e && !e.dead && Math.hypot(N[e.v][0] - END[0], N[e.v][1] - END[1]) < 40 && (N[e.v][3] || []).map(id => E[id]).filter(n => n && !n.dead && n !== e).some(n => back(e, n) && !(n.v === e.u && n.u === e.v)));
assert.ok(ends.length >= 1, 'the divided road still ends here with the other carriageway as the way back');

const HZ = 60, DT = 1 / HZ, SECS = 600, tick = async () => { for (let j = 0; j < 4; j++) { await new Promise(r => setTimeout(r, 1)); await new Promise(r => setImmediate(r)); } };
for (let i = 0; i < 40; i++) { now += DT * 1e3; T.update(DT, st.pos, null, null); await tick(); }
const last = new Map(), bad = []; let round = 0;
for (let i = 0; i < HZ * SECS; i++) {
  now += DT * 1e3; T.update(DT, st.pos, null, null);
  if (i % 60 === 0) await tick();
  for (const a of T.agents) {
    if (!a.active || !a.edge || Math.hypot(a.motion[4] - X, a.motion[6] - Z) > 140) { last.delete(a); continue; }
    const m = a.motion, p = last.get(a);
    // from one road onto one that points back: the car has driven the U before it changes roads, so that frame is like any other
    if (p && p.edge !== a.edge && back(p.edge, a.edge)) {
      const moved = Math.hypot(m[4] - p.x, m[6] - p.z); let turn = Math.abs(m[9] - p.yaw) % (2 * Math.PI); if (turn > Math.PI) turn = 2 * Math.PI - turn;
      if (moved < 20) { round++; if (moved > Math.max(p.v, m[1]) * DT + 1 || turn > .5) bad.push(`${moved.toFixed(1)} m and ${Math.round(turn * 57.3)} degrees from road ${p.edge.id} to ${a.edge.id} at ${(i / HZ).toFixed(0)} s`); } // further: taken to another place out of sight
    }
    last.set(a, { x: m[4], z: m[6], yaw: m[9], v: m[1], edge: a.edge });
  }
}
assert.ok(round >= 3, `cars turn round here: ${round}`);
assert.equal(bad.length, 0, `no car is set down on the other carriageway in one frame: ${bad.slice(0, 4).join('; ')}`);
console.log(`uturn-divided-road-end: OK (${round} cars turned round at the end of 연세로 in ${SECS} s, none in one frame)`);
process.exit(0);
