// 교통 차가 실제로 그리는 카메라 기준으로 걸러지는지(gpu-a shots-1212-c 1: 대구 동성로 지방 긴급 출동 구급차가 움직이는데 10~22 m 뒤에서 찍은 6컷 모두 안 보임).
// 원인: 그리는 인스턴스(rIM, 신호등 poleR)는 traffic.update 때의 __game.camera(아직 플레이어를 따라가는 시점)로 걸렀고, 도구가 카메라를 구급차 뒤
// (플레이어에서 약 300 m)에 두고 그리면 플레이어 시야로 거른 목록이 그대로 쓰였다. 고침: scene.onBeforeRender(renderer.render 안, 카메라 행렬 갱신 뒤,
// 버퍼 올리기 전)에서 그리는 카메라로 다시 거른다.
//   1) 실제 대구 동성로 근거리 청크, 밤: 출동이 생기고, 플레이어 카메라가 반대쪽을 볼 때 update 뒤 구급차는 rIM에 없음(문제 조건).
//   2) 카메라를 구급차 15 m 뒤 6 m 위에 두고 renderer.render처럼 scene.onBeforeRender(r, scene, camera): 구급차가 rIM에 있음, 그리고 모든 살아 있는 차가
//      그 카메라 절두체(반경 12 m + 거리 25 % 구) 안이면 그려지고 밖이면 안 그려짐.
//   3) dispose 뒤 scene.onBeforeRender는 원래 함수.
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

// gpu-a 자리: 동성로 35.8690, 128.5960
const X = (128.5960 - O.lon) * O.kx, Z = (O.lat - 35.8690) * O.kz, full = new Map();
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE);
for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 4000);
globalThis.__game = { env: { tod: 'night' }, hour: 22, camera: cam };
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
const origBR = scene.onBeforeRender;
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals; T.onTeleport(st.pos);
// 플레이어 카메라: 플레이어 2 m 위
const playerCam = toward => { cam.position.set(X, 2, Z); cam.lookAt(toward[0], 2, toward[1]); cam.updateMatrixWorld(); };
playerCam([X, Z - 100]);

let ag = null;
for (let f = 0; f < 1500 && !ag; f++) { T.update(0.1, st.pos, null, null); if (f % 10 === 0) await new Promise(r => setTimeout(r, 2)); ag = T.agents.find(a => a.run && a.active); }
assert.ok(ag, 'an emergency run starts near Dongseongno');
for (let f = 0; f < 30; f++) T.update(0.1, st.pos, null, null);
const m = ag.motion, dP = Math.hypot(m[4] - X, m[6] - Z);
// 플레이어 가까이의 차는 고정밀 몫(hiIM)으로 그려진다. 두 목록 가운데 하나에 있으면 그려진 것이다 (차가 늘어 가까운 차가 생기면 rIM만 보던 검사가 틀렸다).
const drawn = a => { for (const r of [a.im.rIM, a.im.rIM.far, a.im.hiIM]) if (r?.visible !== false && r) for (let i = 0; i < r.count; i++) if (Math.floor(r.sigA[i] / 32) === a.slot) return true; return false; };

// 1) 플레이어가 구급차 반대쪽을 볼 때(update가 쓰는 카메라)
playerCam([2 * X - m[4], 2 * Z - m[6]]);
T.update(0.1, st.pos, null, null);
const before = drawn(ag);
console.log(`[info] run ${ag.kind} slot ${ag.slot}, lights ${ag.sr}, ${dP.toFixed(0)} m from the player; player camera looking away, after update: drawn ${before}`);
assert.equal(before, false, 'culled for the player view (the reported condition)');

// 2) 도구가 카메라를 구급차 15 m 뒤 6 m 위에 두고 그림: renderer.render는 카메라 행렬을 갱신한 뒤 scene.onBeforeRender를 부른다
cam.position.set(m[4] - 15 * m[7], 6, m[6] - 15 * m[8]); cam.lookAt(m[4], 1, m[6]); cam.updateMatrixWorld();
scene.onBeforeRender(null, scene, cam, null);
const after = drawn(ag);
console.log(`[info] camera 15 m behind the ambulance, at render: drawn ${after}`);
assert.equal(after, true, 'the emergency vehicle is drawn for the camera that renders');
// 모든 차: 절두체 안이면 그리고, 밖이면 안 그림(syncHi와 같은 구), 가까운 차는 hiIM, 나머지는 rIM
const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), sp = new THREE.Sphere();
let inF = 0, bad = 0;
for (const a of T.agents) {
  if (!a.active) continue;
  const M = a.im.instanceMatrix.array, o = a.slot * 16, want = fr.intersectsSphere(sp.set(new THREE.Vector3(M[o + 12], M[o + 13], M[o + 14]), 12 + .25 * Math.hypot(M[o + 12] - cam.position.x, M[o + 14] - cam.position.z)));
  inF += want; if (want !== drawn(a)) bad++;
}
console.log(`[info] ${T.agents.filter(a => a.active).length} active cars, ${inF} in the render camera's view, ${bad} drawn wrongly`);
assert.ok(inF >= 1 && bad === 0, 'drawn set matches the render camera');
// 3) dispose
T.dispose();
assert.equal(scene.onBeforeRender, origBR, 'scene hook restored on dispose');
console.log(`[PASS] traffic render camera: a regional emergency vehicle ${dP.toFixed(0)} m from the player is drawn for a camera placed behind it (was culled for the player view); the drawn set matches the render camera; hook restored`);
process.exit(0);
