// 지방 고속도로 앞차 간격(regional.js HW_GAP_K): 천안 경부고속도로에서 앞차를 따라가는 차의 차두 간격(꽁무니까지, 초) 가운데 값이
// 도로용량편람 용량에 맞는 약 1.45 s 근처인지 본다(바꾸기 전 0.98 s).
import assert from 'node:assert/strict';
import { HW_GAP_K } from '../public/traffic-ext/regional.js';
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
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
globalThis.fetch = async url => { const u = String(url), s = u.startsWith('file:') ? '' : u.replace(/^\.?\//, ''), fp = u.startsWith('file:') ? new URL(u).pathname : path.join(ROOT, 'public', s); if (!s.includes('../') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } return { ok: false, status: 404 }; };
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p }); await kr.readyP;
const loaded = new Map(); let cc = 1;
const streamer = { get committedCount() { return cc; }, *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* (loaded.get(tx + ',' + tz) || []); }, roadSegsAround: () => [] };
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'))); await loadTrafficPack('models/traffic-pack.fmb');
const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3 };
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals; T.update(1/30, st.pos, null, null);

const [la, lo] = [36.80, 127.17];
{
  const X = (lo - O.lon) * O.kx, Z = (O.lat - la) * O.kz, ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE);
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); loaded.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  cc++; st.pos.set(X, 0, Z); T.onTeleport(st.pos);
}
const H = [];
for (let k = 0; k < 30 * 90; k++) {
  T.update(1 / 30, st.pos, null, null); if (k % 60 === 0) await new Promise(r => setTimeout(r, 5));
  if (k > 30 * 30 && k % 15 === 0) for (const a of T.agents) if (a.active && !a.off && a.edge?.kr && !a.edge.c && a._who === 0 && a._wr && a.motion[1] > 15) {
    H.push((Math.hypot(a._wr.motion[4] - a.motion[4], a._wr.motion[6] - a.motion[6]) - (a.len + a._wr.len) / 2) / a.motion[1]);
  }
}
H.sort((p, q) => p - q);
const med = H[H.length >> 1];
console.log('followers', H.length, 'median headway s', med?.toFixed(2), 'p10', H[H.length * .1 | 0]?.toFixed(2));
assert.ok(Math.abs(HW_GAP_K - 1 / 1.45) < .01, 'HW_GAP_K is 1 / 1.45 s');
assert.ok(H.length >= 20, 'enough followers on the expressway: ' + H.length);
assert.ok(med > 1.3 && med < 1.9, 'median follower headway near 1.45 s: ' + med);
assert.ok(/look = Mmin\(hw \? 60 : \d+/.test(fs.readFileSync('src/traffic/index.js', 'utf8')), 'expressway look-ahead reaches the HW_GAP_K gap');
console.log('PASS highway-headway');
process.exit(0);
