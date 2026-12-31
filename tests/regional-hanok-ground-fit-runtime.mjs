// 하회 한옥 GLB 지형 맞춤을 실제 런타임 경로로 검사(gpu-a shots-1213-k 1: main에서 lm-near-palace-kr-hanok-hahoe-1..6 꼭짓점 1235개가 땅 위 12 m+, 20/40/60초에 그대로 = 맞춤이 한 번도 안 돎)
//   원인: src/landmarks/index.js 맞춤 조건의 hasTerrainAt(e.x, e.z). DEM이 없거나 안 오는 곳은 지형 타일이 끝내 안 생겨 조건이 늘 거짓
//  브라우저 없이: 진짜 createLandmarkManager + GLTFLoader(meshopt) + public/props/landmark-ground.js(document.baseURI = public/, fetch = 디스크)
//  1. 마을 가운데에서 ensureNear: 여섯 GLB 모두 적재, 그룹 이름 lm-near-palace-kr-hanok-hahoe-N, e.fit 있음
//  2. 지형 = 2 km 개관(macroHeightAt), hasTerrainAt 늘 거짓(gpu-a 경우): update 120번 뒤 모든 near 인스턴스 e.fitRuns ≥ 1,
//     150 m 안 꼭짓점 표본 중 땅 위 12 m+ 수가 맞춤 전의 5 % 밑
//  3. 지형이 바뀌면(타일 도착 흉내: +3 m) 다시 앉힘(fitRuns 늘어남), 여전히 5 % 밑. hasTerrainAt 참이어도 같음. dispose
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import * as THREE from 'three';

const PUB = path.resolve('public') + '/';
const keep = { document: globalThis.document, fetch: globalThis.fetch, Request: globalThis.Request, ProgressEvent: globalThis.ProgressEvent, self: globalThis.self };
// 이미지(텍스처)는 바로 load, 노드에 없는 Request,ProgressEvent는 최소 흉내
globalThis.document = { baseURI: pathToFileURL(PUB).href, createElement: () => ({ getContext: () => ({ fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }), drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), width: 0, height: 0, style: {} }), createElementNS: () => { const L = {}; return { style: {}, width: 1, height: 1, addEventListener(k, f) { (L[k] ||= []).push(f); }, removeEventListener() {}, set src(v) { setTimeout(() => (L.load || []).forEach(f => f.call(this, {})), 0); } }; } };
globalThis.self ||= globalThis;
globalThis.ProgressEvent = class { constructor(t, o) { Object.assign(this, o); } };
globalThis.Request = class { constructor(u) { this.url = String(u); } };
globalThis.fetch = async u => { let s = String(u?.url || u); s = s.startsWith('file:') ? fileURLToPath(s) : path.join(PUB, s.split('?')[0]); return fs.existsSync(s) ? new Response(fs.readFileSync(s)) : new Response(null, { status: 404 }); };
let lm;
try {
  const { loadSeoulBootData } = await import('../src/seoul-boot.js');
  await loadSeoulBootData({});
  const { createKoreaStreamer } = await import('../src/korea-stream.js');
  const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  let lift = 0, terrain = false;
  const H = (x, z) => kr.macroHeightAt(x, z) + lift;
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  lm = createLandmarkManager({ scene: { add() {}, remove() {} }, heightAt: H, hasTerrainAt: () => terrain });
  const ids = [1, 2, 3, 4, 5, 6].map(k => 'palace-kr-hanok-hahoe-' + k), E = ids.map(id => lm.get(id));
  assert.ok(E.every(Boolean), 'six Hahoe entries');
  const c = E[0], pos = { x: c.x, y: 0, z: c.z };
  // 1
  assert.ok(lm.entries.every(e => !e.nearGroup.parent), 'unloaded landmarks stay out of the scene graph');
  await lm.ensureNear(pos);
  assert.ok(E.every(e => e.nearGroup.parent === lm.root), 'resident groups join the scene');
  E.forEach((e, k) => { assert.equal(e.nearGroup.name, 'lm-near-' + ids[k]); assert.ok(e.nearLoaded && e.nearGroup.children.some(o => o.isMesh), ids[k] + ' loaded'); });
  for (let f = 0; f < 200 && !E.every(e => e.fit); f++) await new Promise(r => setTimeout(r, 5));
  assert.ok(E.every(e => e.fit && !e.fitErr), 'prepare ran for every near instance: ' + E.map(e => e.fitErr || !!e.fit).join());
  const V = new THREE.Vector3();
  const floating = () => { let n = 0, tot = 0; for (const e of E) { e.nearGroup.updateMatrixWorld(true); e.nearGroup.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i += 7) { V.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); if (Math.hypot(V.x - c.x, V.z - c.z) > 150) continue; tot++; if (V.y - H(V.x, V.z) > 12) n++; } }); } return [n, tot]; };
  const run = async n => { for (let f = 0; f < n; f++) { lm.update(pos, null, f / 60); if (f % 20 === 0) await new Promise(r => setImmediate(r)); } while (globalThis.__koopWork?.pending) await new Promise(r => setTimeout(r, 5)); }; // the fit waits its turn (src/frame-work.js)
  // 2
  const [b0, tot] = floating();
  assert.ok(b0 > 300, `reproduces the float before any update: ${b0}/${tot} samples > 12 m over the ground`);
  await run(120);
  const r1 = E.map(e => e.fitRuns), [a1] = floating();
  assert.ok(r1.every(v => v >= 1), 'conform ran on every lm-near instance with no terrain tile (hasTerrainAt false): ' + r1);
  assert.ok(a1 < b0 * 0.05, `float after ${a1} (before ${b0})`);
  // 3
  lift = 3; terrain = true;
  await run(120);
  const r2 = E.map(e => e.fitRuns), [a2] = floating();
  assert.ok(r2.every((v, k) => v > r1[k]), 'terrain change refits: ' + r2);
  assert.ok(a2 < b0 * 0.05, `float after the terrain change ${a2}`);
  await run(120);
  assert.deepEqual(E.map(e => e.fitRuns), r2, 'same terrain: no more rewrites');
  console.log(`[PASS] regional-hanok-ground-fit-runtime lm-near Hahoe 1..6: samples > 12 m over the ground ${b0}/${tot} -> ${a1} (no terrain tile) -> ${a2} (terrain +3 m), fitRuns ${r2.join(',')}`);
  lm.update({ x: 2e6, z: 2e6 }, null, 0);
  assert.ok(E.every(e => !e.nearGroup.parent && !e.nearLoaded), 'eviction detaches the near group');
  await lm.ensureNear(pos);
  assert.ok(E.every(e => e.nearGroup.parent === lm.root && e.nearLoaded), 'returning attaches the model again');
} finally {
  lm?.dispose();
  for (const [k, v] of Object.entries(keep)) if (v === undefined) delete globalThis[k]; else globalThis[k] = v;
}
