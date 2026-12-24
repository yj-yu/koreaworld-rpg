// 지방 우편 집배 오토바이(scripts/patches/post-delivery.mjs 'post', public/traffic-ext/freight.js postOn, 'post' 구역): 일하는 날 9~18시 주택가 c2~4 길에만
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack, parkedGeometry } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^file:\/\/.*?\/public\//, '').replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const TM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(TM);
await loadTrafficPack('models/traffic-pack.fmb');

const P = await import('../public/traffic-ext/freight.js');
// 1) 행과 규칙
const row = TM.agentSpec.find(r => r[0] === 'post');
assert.ok(row && row[1] === 'scooter_125' && row[2] === 'dlv' && row[3] === 4 && row.length === 8 && TM.freightSpec.post?.z === 'post', 'post agentSpec row');
assert.ok(row[6].every(c => (c >> 16) > 0xb0 && ((c >> 8) & 255) < 0x40), '빨간 차체');
globalThis.__game = { weekday: 3 };
assert.equal(P.postOn(11, 0, 20000), true); assert.equal(P.postOn(11, 3, 20000), true); assert.equal(P.postOn(11, 1, 2000), false, '2,000가구면 한 대(1400가구에 1명 x .5 = .71)'); assert.equal(P.postOn(11, 0, 2000), true);
assert.equal(P.postOn(8, 0, 20000), false, '9시 전'); assert.equal(P.postOn(18, 0, 20000), false, '18시부터 없음'); assert.equal(P.postOn(11, 0, 1000), false, '가구 적으면 없음');
assert.equal(P.POP_HH * 8000 > 6000, true, '인구 밀도 8,000명/km²면 800 m 안 약 7,000가구');
globalThis.__game = { weekday: 0 }; assert.equal(P.postOn(11, 0, 20000), false, '일요일');
globalThis.__game = { weekday: 6 }; assert.equal(P.postOn(11, 0, 20000), false, '토요일');
globalThis.__game = { weekday: 3, weather: { mode: 'snow' } }; assert.equal(P.postOn(11, 0, 20000), false, '눈');
const src = fs.readFileSync('src/traffic/index.js', 'utf8');
assert.match(src, /ag\.kind === 'meal' \|\| ag\.kind === 'post'\) && ag !== ridingAgent && !ag\.em\) sp = hail\(/, '길가에 서기(hail)');
assert.match(src, /ag\.kind === 'moto' \|\| ag\.kind === 'post'\)/, '고속도로 못 들어감');
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const chunksAt = async (X, Z, R = 3) => {
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), m = new Map();
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); m.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  return m;
};
async function run(la, lo, secs, hour = 12, weekday = 3) {
  const X = (lo - O.lon) * O.kx, Z = (O.lat - la) * O.kz, full = await chunksAt(X, Z);
  let cc = 1;
  const streamer = { get committedCount() { return cc; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: 'noon' }, hour, weekday }; // a Wednesday: building sites work (Sundays, holidays: tests/freight-days.mjs)
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const S = { frames: 0, c0: 0, c0Cont: 0, cont: 0, mix: 0, dump: 0, contBad: 0, siteBad: 0, kinds: {} };
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 100 || f % 10) continue;
    S.frames++;
    for (const a of T.agents) {
      if (!a.active || !a.edge) continue;
      const e = a.edge;
      if (e.c === 0) { S.c0++; if (a.kind === 'container') S.c0Cont++; S.kinds[a.kind] = (S.kinds[a.kind] || 0) + 1; }
      if (a.kind === 'container') { S.cont++; if (!e.kr || e.c > 2) S.contBad++; if (e.c) S.contLocal = (S.contLocal || 0) + 1; }
      if (a.kind === 'post') { S.post = (S.post || 0) + 1; if (!e.kr || e.c < 2 || e.c > 4) S.postBad = (S.postBad || 0) + 1; }
    }
  }
  return { S, T, X, Z };
}

// 2) 대전 둔산(아파트 많은 곳) 수요일 11시: 집배 오토바이가 보이고 모두 지방 c2~4 길. 3시에는 없음
const D = await run(36.351, 127.385, 60, 11, 3);
console.log(`[info] Daejeon Dunsan Wed 11 h: post ${D.S.post || 0} samples, off c2..4 ${D.S.postBad || 0}`);
assert.ok((D.S.post || 0) > 0, '평일 낮 집배 오토바이'); assert.equal(D.S.postBad || 0, 0, '주택가 c2~4 길만');
const N = await run(36.351, 127.385, 30, 15, 0);
assert.equal(N.S.post || 0, 0, '일요일엔 없음');
console.log('[PASS] post-delivery');
process.exit(0);
