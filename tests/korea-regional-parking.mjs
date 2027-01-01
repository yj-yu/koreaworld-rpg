// Regional roadside parking (public/data/parking-kr, c3/c4 shoulders) against regional traffic on real Daegu Banwoldang chunks:
// 1. the tiles load at all (refreshParked wanted first byte 80, but tiles start with 'ALPK', first byte 65: every alley, regional and
//    site vehicle tile was dropped);
// 2. moving cars never overlap a parked car (2D boxes, 0.2 m / 0.1 m shrink), over 90 s with the camera circling 150 m around;
// 3. parked cars keep 10 m from junctions: cars turning onto a road swing wide over the shoulder there.
// Run: node tests/korea-regional-parking.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};

// Seomyeon, Busan (the browser shot that had 0 cars 5 s after arrival)
// Daegu Banwoldang (the one overlap found before the junction setback)
const LAT = 35.8580, LON = 128.5930, X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  // streamer roadSegs shape: { c, w, o, pts: [[x, z], ...] }
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
const nRoads = [...full.values()].reduce((s, a) => s + a.filter(r => r.c <= 4).length, 0);
const order = [...full.keys()].sort((a, b) => { const d = k => { const [x, z] = k.split(',').map(Number); return (x - ctx) ** 2 + (z - ctz) ** 2; }; return d(a) - d(b); });

const loaded = new Map();
let cc = 1;
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* loaded.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const trafficMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(trafficMeta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' } };
const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true };
// regional stops as public/props-ext/korea-stops.js hands them over (scene.userData.xs within 1.5 km, real public/korea/bs_*.json tiles)
const scene = new THREE.Scene(), xs = [];
for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) {
  const [gx, gz] = f.slice(3, -5).split('_').map(Number);
  if (Math.abs(gx * 16000 + 8000 - X) > 10000 || Math.abs(gz * 16000 + 8000 - Z) > 10000) continue;
  for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/korea', f), 'utf8'))) { const x = s[0] / 10, z = s[1] / 10; if (Math.hypot(x - X, z - Z) < 1500) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
}
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);
const seoulBusCol = T.agents.filter(a => a.isBus).map(a => a.im.getColorAt(a.slot, new THREE.Color()).getHex()), seoulLines = T.agents.filter(a => a.isBus).map(a => a.l0?.no);

// cars a player at (X, Z) sees: active, within 220 m, inside the camera's forward cone (the rule the respawn path keeps clear)
const inView = () => {
  const ca = (st.camYaw ?? st.yaw - Math.PI) + Math.PI;
  return T.agents.filter(a => { if (!a.active) return false; const dx = a.motion[4] - X, dz = a.motion[6] - Z, d = Math.hypot(dx, dz); return d < 220 && dx * Math.sin(ca) + dz * Math.cos(ca) > 0.35 * d; }).length;
};
const frame = () => { const t0 = performance.now(); T.update(1 / 30, st.pos, null, null); return performance.now() - t0; };

// obb overlap (2D SAT) between a moving car and a parked car, with a shrink margin
const corners = (x, z, sx, sz, len, wid) => { const fx = sx, fz = sz, rx = sz, rz = -sx, a = len / 2, b = wid / 2; return [[x + fx * a + rx * b, z + fz * a + rz * b], [x + fx * a - rx * b, z + fz * a - rz * b], [x - fx * a - rx * b, z - fz * a - rz * b], [x - fx * a + rx * b, z - fz * a + rz * b]]; };
const sep = (A, B) => { for (const P of [A, B]) for (let i = 0; i < 4; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % 4], nx = bz - az, nz = ax - bx; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [x, z] of A) { const d = x * nx + z * nz; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const [x, z] of B) { const d = x * nx + z * nz; b0 = Math.min(b0, d); b1 = Math.max(b1, d); } if (a1 < b0 || b1 < a0) return true; } return false; };
st.pos.set(X, 0, Z); T.onTeleport(st.pos);
loaded.clear(); for (const [k, v] of full) loaded.set(k, v); cc++;
const hits = new Map(), near = new Set(), seenP = new Set(); let frames = 0, maxP = 0;
for (let k = 0; k < 30 * 90; k++) {
  // orbit the camera slowly so refreshParked picks several spots
  const an = k / 900; st.pos.set(X + Math.sin(an) * 150, 0, Z + Math.cos(an) * 150);
  if (k % 15 === 0) await new Promise(r => setTimeout(r, 1));
  T.update(1 / 30, st.pos, null, null); frames++;
  maxP = Math.max(maxP, T.parked.length);
  for (const p of T.parked) seenP.add(p.motion[4].toFixed(1) + ',' + p.motion[6].toFixed(1));
  for (const a of T.agents) {
    if (!a.active || !a.edge?.kr) continue;
    const m = a.motion, A = corners(m[4], m[6], m[7], m[8], a.len - 0.2, a.wid - 0.1);
    for (const p of T.parked) {
      const q = p.motion; if ((q[4] - m[4]) ** 2 + (q[6] - m[6]) ** 2 > 100) continue;
      if (!sep(corners(m[4], m[6], m[7], m[8], a.len + 0.6, a.wid + 0.6), corners(q[4], q[6], q[7], q[8], p.len + 0.6, p.wid + 0.6))) near.add(a.slot + ':' + q[4].toFixed(1));
      if (!sep(A, corners(q[4], q[6], q[7], q[8], p.len - 0.2, p.wid - 0.1))) { const key = a.slot + ':' + q[4].toFixed(1); const ep = a.edge.pts; let bl = 1e9; for (let j = 0; j + 3 < ep.length; j += 2) { const dx = ep[j+2]-ep[j], dz = ep[j+3]-ep[j+1], L2 = dx*dx+dz*dz, t = Math.max(0, Math.min(1, ((q[4]-ep[j])*dx+(q[6]-ep[j+1])*dz)/L2)); bl = Math.min(bl, Math.hypot(q[4]-ep[j]-dx*t, q[6]-ep[j+1]-dz*t)); }
        const h = hits.get(key) || { px: +q[4].toFixed(1), pz: +q[6].toFixed(1), parkToEdge: +bl.toFixed(2), carToEdge: 0, m0: +m[0].toFixed(1), L: +a.edge.L.toFixed(1), id: a.edge.id, n: 0, kind: a.kind, sp: m[1], hl: !!a.hl, bus: a.isBus, ow: !!a.edge.ow, c: a.edge.c, w: a.edge.w, lane: a.lane, lat: 0 }; h.n++; hits.set(key, h); }
    }
  }
}
const H = [...hits.values()];
console.log(`[info] Banwoldang 90 s: parked up to ${maxP} (${seenP.size} spots seen), near misses (0.3 m) ${near.size}, overlapping car-parked pairs ${H.length}`);
for (const h of H.slice(0, 5)) console.log('[info] overlap', JSON.stringify(h));
assert.ok(maxP >= 15, `regional roadside parking loads (${maxP}; tiles start with ALPK and used to be rejected)`);
console.log('[PASS] 1. parking tiles load');
assert.equal(H.length, 0, 'no moving car drives through a parked car');
console.log('[PASS] 2. no moving car overlaps a parked car');
// every placed regional spot keeps 10 m from junctions of the live regional graph
const E = T.graph.edges.filter(e => e.kr && !e.dead), J = new Set();
for (const e of E) for (const n of [e.u, e.v]) { const N = T.graph.nodes[n]; if (N[3].length >= 3) J.add(N); }
const close = T.parked.filter(p => [...J].some(N => Math.hypot(N[0] - p.motion[4], N[1] - p.motion[6]) < 10)).length;
console.log(`[info] ${T.parked.length} parked now, ${close} within 10 m of a junction (of ${J.size} junction nodes)`);
assert.equal(close, 0, 'parked cars keep 10 m from junctions');
console.log('[PASS] 3. junction setback');
console.log('=== KOREA REGIONAL PARKING TESTS PASSED ===');
