// 하회 한옥 GLB 지형 맞춤: 맞춤 모듈(public/props/landmark-ground.js) 받기가 실패해도 까닭이 보이고 가까이 있는 동안 다시 시도해 결국 맞춤(gpu-a shots-1213-m 1)
//  1. document.baseURI = GLB 디코더만 둔 폴더, 데이터는 public에서 읽음: 여섯 near 항목 적재, e.fit 없음, e.fitErr가 landmark-ground.js 받기 실패를 말함, 꼭짓점 그대로
//  2. baseURI를 진짜 public으로: update 300번 안에 모든 항목 e.fit 생김, e.fitErr 빔, fitRuns ≥ 1, 150 m 안 땅 위 12 m+ 표본이 처음의 5 % 밑
//  3. 맞춤 뒤 다시 시도 없음(e.fitMs 비움), dispose
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import * as THREE from 'three';

const PUB = path.resolve('public') + '/';
const BASE = fs.mkdtempSync(path.join(os.tmpdir(), 'hanok-fit-')) + '/';
const keep = { document: globalThis.document, fetch: globalThis.fetch, Request: globalThis.Request, ProgressEvent: globalThis.ProgressEvent, self: globalThis.self };
globalThis.document = { baseURI: pathToFileURL(BASE).href, createElement: () => ({ getContext: () => ({ fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }), drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), width: 0, height: 0, style: {} }), createElementNS: () => { const L = {}; return { style: {}, width: 1, height: 1, addEventListener(k, f) { (L[k] ||= []).push(f); }, removeEventListener() {}, set src(v) { setTimeout(() => (L.load || []).forEach(f => f.call(this, {})), 0); } }; } };
globalThis.self ||= globalThis;
globalThis.ProgressEvent = class { constructor(t, o) { Object.assign(this, o); } };
globalThis.Request = class { constructor(u) { this.url = String(u); } };
// Leave the module URL missing. Serve the real data and GLBs through the
// fixture fetcher without needing filesystem symlink privileges.
globalThis.fetch = async u => {
  const url = String(u?.url || u);
  let file = url.startsWith('file:') ? fileURLToPath(url) : path.join(PUB, url.split('?')[0]);
  const rel = path.relative(BASE, file);
  if (!rel.startsWith('..') && !path.isAbsolute(rel) && rel.split(path.sep)[0] !== 'props') file = path.join(PUB, rel);
  return fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response(null, { status: 404 });
};
let lm;
try {
  fs.mkdirSync(path.join(BASE, 'lib'));
  fs.copyFileSync(path.join(PUB, 'lib/meshopt_decoder.js'), path.join(BASE, 'lib/meshopt_decoder.js'));
  const { loadSeoulBootData } = await import('../src/seoul-boot.js');
  await loadSeoulBootData({});
  const { createKoreaStreamer } = await import('../src/korea-stream.js');
  const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  const H = (x, z) => kr.macroHeightAt(x, z);
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  lm = createLandmarkManager({ scene: { add() {}, remove() {} }, heightAt: H, hasTerrainAt: () => false });
  const ids = [1, 2, 3, 4, 5, 6].map(k => 'palace-kr-hanok-hahoe-' + k), E = ids.map(id => lm.get(id));
  // gpu-a 길 높이 컷 자리(36.5391, 128.518)
  const O = manifest.origin, c = { x: (128.518 - O.lon) * O.kx, z: -(36.5391 - O.lat) * O.kz }, pos = { x: c.x, y: 0, z: c.z };
  const V = new THREE.Vector3();
  const floating = () => { let n = 0, tot = 0; for (const e of E) { e.nearGroup.updateMatrixWorld(true); e.nearGroup.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i += 7) { V.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); if (Math.hypot(V.x - c.x, V.z - c.z) > 150) continue; tot++; if (V.y - H(V.x, V.z) > 12) n++; } }); } return [n, tot]; };
  const run = async n => {
    for (let f = 0; f < n; f++) {
      lm.update(pos, null, f / 60);
      // The source yields a long fit to the next timer after 6 ms. Give
      // pending jobs a turn on busy machines. Keep the 300 update limit.
      if (f % 20 === 0 || E.some(e => e.fitPending)) await new Promise(r => setTimeout(r, 2));
    }
  };
  // 1
  await lm.ensureNear(pos);
  await run(200);
  assert.ok(E.every(e => e.nearLoaded && !e.fit && /landmark-ground\.js/.test(e.fitErr || '')), 'module load failure is reported: ' + E.map(e => `${!!e.fit}:${e.fitErr}`).join(' | '));
  const err0 = E[0].fitErr, [b0, tot] = floating();
  assert.ok(b0 > 300, `unfitted: ${b0}/${tot}`);
  // 2
  globalThis.document.baseURI = pathToFileURL(PUB).href;
  await run(300);
  assert.ok(E.every(e => e.fit && !e.fitErr && e.fitRuns >= 1), 'retried and fitted: ' + E.map(e => `${!!e.fit}:${e.fitRuns}:${e.fitErr}`).join(' | '));
  const [a1] = floating();
  assert.ok(a1 < b0 * 0.05, `float after the retry ${a1} (before ${b0})`);
  // 3
  assert.ok(E.every(e => !e.fitMs && !e.fitPending), 'no more retries once fitted');
  console.log(`[PASS] regional-hanok-ground-fit-retry Hahoe 1..6 at 36.5391,128.518: module missing -> fitErr "${err0.slice(0, 60)}", after retry samples > 12 m over the ground ${b0}/${tot} -> ${a1}`);
} finally {
  lm?.dispose();
  fs.rmSync(BASE, { recursive: true, force: true });
  for (const [k, v] of Object.entries(keep)) if (v === undefined) delete globalThis[k]; else globalThis[k] = v;
}
