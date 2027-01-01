// [BLDG-D] gpu-a shots-1214-h 수원 1: 화성행궁(lm-near-palace-kr-hwaseong-haenggung) 37.282023,127.014018에 기와 갓만 땅 위 0.8 ~ 1.0 m(담,벽이 런타임 지형 밑)
//   GLB를 만든 쪽 지면이 동서로 4 ~ 5 m 기울어 런타임 지형(거의 평평)과 어긋남. src/landmarks/index.js FIT_TILT 목록(apply_palace_meta.py FIT_TILT가 재생성 때 meta에도 씀)
//   -> src/landmarks/index.js가 public/props/landmark-ground.js prepare(fitTilt: 만든 쪽 바닥 평면 D, 런타임 지형 평면 R, 꼭짓점마다 R − SINK − D)로 맞춤
//  1. 목록: index.js FIT_TILT는 화성행궁만(meta fitTilt 있으면 그 안), fitProps 아님, 생성 스크립트가 같은 키를 씀, index.js가 fitTilt면 맞춤
//  2. 맞춤 전: 쏜 자리 8 m 안 조각 바닥이 지형보다 1 m 넘게 아래(고장 재현), 다각형 바닥 − 지형 가운데값 < −1.5 m
//  3. 맞춤 뒤: 쏜 자리 8 m 안 조각 바닥이 지형 − 1 m 위이고 1.5 m 넘게 올라옴(담 3.2 m 중 2.2 m 넘게 보임), 다각형 바닥 − 지형 가운데값 −0.8 ~ 0.2 m(바닥 − SINK 근처), 가운데 50 % 폭이 예전보다 좁음
//     꼭짓점 이동 = 평면 차 그대로(그룹 x, z의 1차식), 두 평면 기울기 차 < 0.03(전단 1.7° 안), 같은 지형 다시 맞춤은 안 씀, 충돌 윗면 = 기준 + h + 가운데 이동
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { make, SINK } from '../public/props/landmark-ground.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';

await MeshoptDecoder.ready;
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')), LM = JSON.parse(fs.readFileSync('public/data/landmarks-meta.json', 'utf8'));
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
// glTF(EXT_meshopt_compression, KHR_mesh_quantization) → 노드마다 THREE.Mesh(위치,배율 = 노드)
function readGlb(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(20 + n + 8);
  const views = j.bufferViews.map(v => { const e = v.extensions?.EXT_meshopt_compression; if (!e) return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); const out = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, bin.subarray(e.byteOffset || 0, (e.byteOffset || 0) + e.byteLength), e.mode, e.filter); return out; });
  const acc = i => { const a = j.accessors[i], v = views[a.bufferView], T = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType], nc = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], st = j.bufferViews[a.bufferView].byteStride || T.BYTES_PER_ELEMENT * nc, out = new Float32Array(a.count * nc);
    for (let k = 0; k < a.count; k++) { const src = new T(v.buffer.slice(v.byteOffset + (a.byteOffset || 0) + k * st, v.byteOffset + (a.byteOffset || 0) + k * st + T.BYTES_PER_ELEMENT * nc)); for (let c = 0; c < nc; c++) out[k * nc + c] = a.normalized ? Math.max(-1, src[c] / { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType]) : src[c]; }
    return out; };
  const ms = [];
  for (const nd of j.nodes) { if (nd.mesh == null) continue; for (const p of j.meshes[nd.mesh].primitives) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(acc(p.attributes.POSITION), 3)); if (p.indices != null) g.setIndex(Array.from(acc(p.indices)));
    const m = new THREE.Mesh(g); m.position.fromArray(nd.translation || [0, 0, 0]); m.scale.fromArray(nd.scale || [1, 1, 1]); ms.push(m); } }
  return ms;
}
const ROOT = process.cwd(), origFetch = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; }
  return { ok: false, status: 404 }; };
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
const TT = new Map();

const l = ws.heroLandmarks.find(q => q.id === 'palace-kr-hwaseong-haenggung'), m = LM.meta.find(q => q.id === l.id);
const ex = (l.lon - O.lon) * O.kx, ez = -(l.lat - O.lat) * O.kz;
try { for (let a = Math.floor((ex - 300) / 1000); a <= Math.floor((ex + 300) / 1000); a++) for (let b = Math.floor((ez - 300) / 1000); b <= Math.floor((ez + 300) / 1000); b++) TT.set(a + ',' + b, decodeTerrainTile(await kr.buildTerrain(a, b, undefined, false), 1)); } finally { globalThis.fetch = origFetch; }
const H0 = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => t.heights[b * t.n + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };

// 1
// 목록은 index.js FIT_TILT(meta fitTilt는 재생성 뒤에만 있음: 있으면 같은 목록이어야 함)
const src = fs.readFileSync('src/landmarks/index.js', 'utf8'), ft = src.match(/const FIT_TILT = new Set\(\[([^\]]*)\]\)/);
const flagged = ft ? [...ft[1].matchAll(/'([^']+)'/g)].map(q => q[1]) : [];
assert.deepEqual(flagged, ['palace-kr-hwaseong-haenggung'], 'only Haenggung fits by tilt');
assert.ok(LM.meta.filter(q => q.fitTilt).every(q => flagged.includes(q.id)), 'meta fitTilt only on listed heroes');
assert.ok(/if \(FIT_TILT\.has\(e\.id\)\) e\.fitTilt = 1;/.test(src), 'index.js sets fitTilt from the list');
assert.ok(!m.fitProps && !LM.meta.some(q => q.fitHouses) && m.coll.length > 1, 'fitTilt (not fitProps), polygons');
const gen = fs.readFileSync('scripts/palaces/apply_palace_meta.py', 'utf8');
assert.ok(/FIT_TILT = \{'palace-kr-hwaseong-haenggung'\}/.test(gen) && /\*\*\(\{'fitTilt': 1\} if hid in FIT_TILT/.test(gen), 'generator keeps the flag');
assert.ok(/\|\| e\.fitTilt \|\| e\.fitProps\) \{ if \(e\.coll\?\.length > 1/.test(src), 'index.js fits fitTilt heroes');
const G = make(THREE), e = { ...m, fitTilt: 1, x: ex, z: ez, h: l.h };
const ms = readGlb('public/' + m.glb), F = G.prepare(e, ms), gy = H0(ex, ez), nb = F.coll.length;
assert.ok(F && F.D && F.parts.every(p => p.gxz?.length === p.n * 2), 'prepared for tilt');
const [ox, oz] = [(127.014018 - O.lon) * O.kx - ex, -(37.282023 - O.lat) * O.kz - ez];
const V = new THREE.Vector3();
const lowNear = () => { let worst = Infinity; for (const o of ms) { o.updateMatrix(); const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { V.fromBufferAttribute(pa, i).applyMatrix4(o.matrix); if (Math.hypot(V.x - ox, V.z - oz) < 8) worst = Math.min(worst, V.y + gy - H0(ex + V.x, ez + V.z)); } } return worst; };
const gr = F.coll.map(c => G.lowGround(e, c, H0)), q = (a, k) => { const v = a.slice().sort((x, y) => x - y); return v[Math.floor(k * (v.length - 1))]; };
const gap = d => F.coll.map((c, b) => F.base[b] + (d ? d[b] : 0) + gy - gr[b]);
// 2
const before = lowNear(), g0 = gap();
assert.ok(before < -1 && q(g0, 0.5) < -1.5, `before: shot parts ${before.toFixed(2)} m, median base gap ${q(g0, 0.5).toFixed(2)} m`);
const orig = F.parts.map(p => Float32Array.from(p.arr));
// 3
const fps = F.coll.map(() => ({ top: 0 }));
assert.ok(F.conform(e, H0, gy, fps, 100), 'conformed');
const after = lowNear(), g1 = gap(F.delta);
assert.ok(after > -1 && after - before > 1.5, `after: shot parts ${after.toFixed(2)} m (was ${before.toFixed(2)})`);
assert.ok(q(g1, 0.5) > -0.8 && q(g1, 0.5) < 0.2 && q(g1, 0.75) - q(g1, 0.25) < q(g0, 0.75) - q(g0, 0.25), `median base gap ${q(g1, 0.5).toFixed(2)} m, IQR ${(q(g1, 0.75) - q(g1, 0.25)).toFixed(2)} (was ${(q(g0, 0.75) - q(g0, 0.25)).toFixed(2)})`);
const [R, D] = [F.R, F.D], dd = (x, z) => (R[0] + R[1] * x + R[2] * z - SINK - gy) - (D[0] + D[1] * x + D[2] * z);
F.parts.forEach((p, k) => { for (let i = 0; i < p.n; i++) { const d = dd(p.gxz[i * 2], p.gxz[i * 2 + 1]); for (let c = 0; c < 3; c++) assert.ok(Math.abs(p.arr[i * 3 + c] - (orig[k][i * 3 + c] + [p.dv.x, p.dv.y, p.dv.z][c] * d)) < 2e-3, 'planar shift'); } });
const slope = Math.hypot(R[1] - D[1], R[2] - D[2]);
assert.ok(slope < 0.03, `plane difference slope ${slope.toFixed(4)} (under 1.7 degrees of shear)`);
F.coll.forEach((c, b) => assert.ok(Math.abs(fps[b].top - (100 + (c.h ?? e.h) + F.delta[b])) < 1e-9, 'collision top follows'));
assert.equal(F.conform(e, H0, gy, fps, 100), false, 'same ground, no rewrite');
console.log('[PASS] regional-haenggung-fit', JSON.stringify({ houses: nb, before: +before.toFixed(2), after: +after.toFixed(2), medianGap: [+q(g0, 0.5).toFixed(2), +q(g1, 0.5).toFixed(2)], shift: [+Math.min(...F.delta).toFixed(2), +Math.max(...F.delta).toFixed(2)], slope: +Math.hypot(R[1] - D[1], R[2] - D[2]).toFixed(4) }));
process.exit(0);
