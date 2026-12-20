// [BLDG-A] V52 regional night traffic (public/traffic-ext/regional.js rushDensity and nightShare, src/traffic/index.js):
//   in a regional city (Daejeon Dunsan and Busan Seomyeon) from 00 to 05 h the general traffic (not buses or zone kinds) is low but
//   not zero, and taxis and trucks (1 t open truck, box van) make up most of it, more than by day; by day the mix is unchanged.
//   Headlights: the regional cars use the same traffic material as Seoul (one manager), lit at night (uNight) and with fog on, so
//   they fade with distance the same way (three.js fog over the emissive).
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
const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const TM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(TM);
await loadTrafficPack('models/traffic-pack.fmb');
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
await kr.readyP;
const chunksAt = async (X, Z, R = 3) => {
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), m = new Map();
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); m.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  return m;
};
const TAXI = new Set(['taxi']), TRUCK = new Set(['truck', 'kcar_box']), GEN = new Set(['taxi', 'sedan', 'hatch', 'sedan_l', 'suv', 'suv_mid', 'kcar_box', 'ev', 'truck', 'delivery']);
async function run(la, lo, secs, hour, wd = 2) {
  const X = (lo - O.lon) * O.kx, Z = (O.lat - la) * O.kz, full = await chunksAt(X, Z);
  let cc = 1;
  const streamer = { get committedCount() { return cc; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: hour < 6 || hour >= 20 ? 'night' : 'noon' }, hour, weekday: wd };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x101820, 430, 6600);
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const S = { frames: 0, gen: 0, taxi: 0, truck: 0, kinds: {} };
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 100 || f % 10) continue;
    S.frames++;
    for (const a of T.agents) {
      if (!a.active || !a.edge || !GEN.has(a.kind) || a.fz) continue;
      S.gen++; S.kinds[a.kind] = (S.kinds[a.kind] || 0) + 1;
      if (TAXI.has(a.kind)) S.taxi++; if (TRUCK.has(a.kind)) S.truck++;
    }
  }
  const mats = new Set(); scene.traverse(o => { if (o.isInstancedMesh && T.agents.some(a => a.im === o) && o.material) mats.add(o.material); });
  S.mats = mats; S.T = T;
  return S;
}
const per = S => S.gen / Math.max(1, S.frames), dom = S => (S.taxi + S.truck) / Math.max(1, S.gen);
const out = [];
for (const [name, la, lo] of [['daejeon-dunsan', 36.351, 127.378], ['busan-seomyeon', 35.1578, 129.0597]]) {
  const D = await run(la, lo, 60, 12.5), N = await run(la, lo, 60, 2.5), M = await run(la, lo, 60, 4.5);
  console.log(`[info] ${name}: noon ${per(D).toFixed(1)} general vehicles a frame (taxi+truck ${(dom(D) * 100).toFixed(0)} %), 02:30 ${per(N).toFixed(1)} (${(dom(N) * 100).toFixed(0)} %), 04:30 ${per(M).toFixed(1)} (${(dom(M) * 100).toFixed(0)} %); 02:30 kinds ${JSON.stringify(N.kinds)}`);
  out.push([name, D, N, M]);
}
fs.writeFileSync(process.env.NIGHT_OUT || '/dev/null', JSON.stringify(out.map(([n, D, N, M]) => [n, per(D), dom(D), per(N), dom(N), per(M), dom(M)])));
for (const [name, D, N, M] of out) {
  for (const [h, S] of [['02:30', N], ['04:30', M]]) {
    assert.ok(per(S) > 0, `${name} ${h}: some traffic at night`);
    assert.ok(per(S) < 0.4 * per(D), `${name} ${h}: night traffic low (${per(S).toFixed(1)} against ${per(D).toFixed(1)} at noon)`);
    assert.ok(dom(S) >= 0.5 && dom(S) > dom(D) + 0.15, `${name} ${h}: taxis and trucks dominate (${(dom(S) * 100).toFixed(0)} % against ${(dom(D) * 100).toFixed(0)} % at noon)`);
  }
  for (const m of [...D.mats, ...N.mats]) assert.ok(m.fog !== false, `${name}: traffic material ${m.type} takes the fog (distance fade)`);
  assert.ok(N.mats.size > 0, `${name}: regional cars drawn with the traffic materials`);
}
console.log(`[PASS] regional night traffic: ${out.map(([n, D, N, M]) => `${n} noon ${per(D).toFixed(1)}, 02:30 ${per(N).toFixed(1)} (taxi+truck ${(dom(N) * 100).toFixed(0)} %), 04:30 ${per(M).toFixed(1)} (${(dom(M) * 100).toFixed(0)} %)`).join('; ')}; headlights fog-faded like Seoul`);
