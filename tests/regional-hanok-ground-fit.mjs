// 지방 한옥 마을 히어로 GLB 집마다 런타임 지형 맞춤 검사(public/props/landmark-ground.js + src/landmarks/index.js 연결), gpu-a shots-1213-i 1: 하회(36.5391,128.518) 한옥,회색 판이 여러 층으로 뜸
//  1. 하회 GLB 6개(meshopt 풀어 읽음): 모델 안 집 바닥이 가운데 기준 수 m 흩어짐(맞춤 전 런타임 개관 지형에서 2 m 넘게 뜬 집 있음 = 고장 재현)
//  2. 런타임 지형 둘(DEM 없을 때 2 km 개관 macroHeightAt, 기운 평면)마다 맞춤 뒤: 모든 집 바닥 = 다각형 지형 최저 − SINK(± 0.01 m), 조각은 통째로 옮김(꼭짓점 이동 = 조각 이동),
//     충돌 상자 윗면 = 기준 + h + 옮긴 양, 같은 지형 다시 맞춤은 안 씀, 지형이 바뀌면 다시 씀
//  3. src/landmarks/index.js 연결: palace-kr-hanok-* GLB 적재 뒤 prepare, 30프레임마다 conform, 해제 때 비움
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { make, SINK, FIT_ID } from '../public/props/landmark-ground.js';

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
// 런타임 지형 1: DEM 타일 없을 때(gpu-a에서 본 것과 같은 경우) 쓰는 2 km 개관 macroHeightAt
const origFetch = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return { ok: false, status: 404 }; };
let macro;
try { const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP; macro = kr.macroHeightAt; } finally { globalThis.fetch = origFetch; }
const G = make(THREE), ids = LM.meta.filter(m => /^palace-kr-hanok-hahoe-/.test(m.id)).map(m => m.id);
assert.equal(ids.length, 6, 'six Hahoe GLBs');
assert.ok(ids.every(id => FIT_ID.test(id)), 'Hahoe ids are fitted');
const res = {};
let floatBefore = 0;
for (const id of ids) {
  const meta = LM.meta.find(m => m.id === id), hl = ws.heroLandmarks.find(l => l.id === id), demY = ws.landmarkDemY[id];
  const e = { ...hl, ...meta, x: (hl.lon - O.lon) * O.kx, z: -(hl.lat - O.lat) * O.kz };
  for (const [tn, ter] of [['macro', macro], ['plane', (x, z) => 70 + 0.02 * (x - e.x) - 0.03 * (z - e.z)]]) {
    const ms = readGlb(`public/${meta.glb}`), orig = ms.map(m => m.geometry.attributes.position.array.slice());
    const F = G.prepare(e, ms);
    assert.ok(F && F.coll.length === meta.coll.length, `${id} prepared`);
    const gy = demY, fps = meta.coll.map(() => ({ top: 0 }));
    // 맞춤 전: 집 바닥(그룹 gy) − 지형 최저
    if (tn === 'macro') for (let b = 0; b < F.coll.length; b++) if (gy + F.base[b] - G.lowGround(e, F.coll[b], ter) > 2) floatBefore++;
    assert.equal(F.conform(e, ter, gy, fps, gy), true, 'first conform writes');
    assert.equal(F.conform(e, ter, gy, fps, gy), false, 'same terrain: no rewrite');
    // 집 바닥 다시 잼(다각형 안 가장 낮은 꼭짓점)
    const low = new Float64Array(F.coll.length).fill(Infinity), V = new THREE.Vector3();
    const inP = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    ms.forEach((m, k) => {
      m.updateMatrix(); const P = m.geometry.attributes.position.array, part = F.parts[k];
      for (let i = 0; i < P.length / 3; i++) {
        const b = part.own[part.cid[i]];
        V.fromArray(P, i * 3).applyMatrix4(m.matrix);
        // 조각 통째 이동: 그룹 y 이동 = 그 집 delta, xz 그대로
        const W0 = new THREE.Vector3().fromArray(orig[k], i * 3).applyMatrix4(m.matrix);
        assert.ok(Math.abs(V.x - W0.x) < 1e-3 && Math.abs(V.z - W0.z) < 1e-3 && Math.abs(V.y - W0.y - F.delta[b]) < 1e-3, 'rigid shift per piece');
        if (inP(V.x, V.z, F.coll[b].pts)) low[b] = Math.min(low[b], V.y);
      }
    });
    let worst = 0;
    for (let b = 0; b < F.coll.length; b++) {
      if (low[b] === Infinity) continue;
      const want = G.lowGround(e, F.coll[b], ter) - SINK, got = gy + low[b];
      worst = Math.max(worst, Math.abs(got - want));
      assert.ok(Math.abs(fps[b].top - (gy + F.coll[b].h + F.delta[b])) < 1e-6, 'collision top follows');
    }
    assert.ok(worst < 0.01, `${id} ${tn}: building bases on the runtime ground (worst ${worst.toFixed(3)} m)`);
    assert.equal(F.conform(e, (x, z) => ter(x, z) + 1, gy, fps, gy), true, 'terrain change: rewrite');
    (res[id] ||= {})[tn] = { buildings: F.coll.length, shift: [Math.min(...F.delta).toFixed(1), Math.max(...F.delta).toFixed(1)] };
  }
}
// 2b. Piece to house: the grid of polygon boxes answers as a plain scan over every polygon does (the smallest distance, the lowest index
//     among equals), also for points on a corner, far outside, with no place, and for polygons laid over each other. Bukchon has 1,500.
{
  const inP = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
  const polyD = (x, z, P) => { if (inP(x, z, P)) return 0; let d = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) d = Math.min(d, segD(x, z, P[j][0], P[j][1], P[i][0], P[i][1])); return d; };
  const scan = (coll, x, z) => { let best = 0, bd = Infinity; for (let b = 0; b < coll.length; b++) { const d = polyD(x, z, coll[b].pts); if (d < bd) { bd = d; best = b; } } return best; };
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296;
  const sq = (x, z, r) => ({ pts: [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]] });
  const sets = [...['palace-hanok-bukchon-1', 'palace-hanok-bukchon-5', ids[0]].map(id => LM.meta.find(m => m.id === id).coll.filter(c => c && !Array.isArray(c) && c.pts?.length >= 3)),
    [sq(0, 0, 1), sq(0, 0, 1), sq(0, 0, 3), sq(2, 0, 1), sq(500, 500, 1)], [sq(0, 0, 1), sq(0, 0, 1)], [{ pts: [[0, 0], [0, 0], [0, 0]] }, sq(4, 0, 1)], Array.from({ length: 40 }, (_, i) => sq(i * 3, 0, 1))];
  let checked = 0;
  for (const coll of sets) {
    assert.ok(coll.length >= 2);
    const find = G.polyFinder(coll), all = coll.flatMap(c => c.pts), xs = all.map(q => q[0]), zs = all.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const pts = [[NaN, 0], [0, NaN], [x0 - 5e3, z0 - 5e3], [x1 + 5e3, z0], [x0, z1 + 5e3], [(x0 + x1) / 2, (z0 + z1) / 2], ...all.slice(0, 600), ...all.slice(0, 300).map(([x, z]) => [x + 1e-7, z - 1e-7])];
    for (let k = 0; k < 4000; k++) pts.push([x0 + (x1 - x0) * (rnd() * 1.4 - 0.2), z0 + (z1 - z0) * (rnd() * 1.4 - 0.2)]);
    for (const [x, z] of pts) { assert.equal(find(x, z), scan(coll, x, z), `house of the piece at ${x}, ${z} among ${coll.length}`); checked++; }
  }
  assert.ok(checked > 25000);
  // The long loops over a mesh's vertices hand the frame back as well (a Bukchon mesh has 170,000 vertices: 65 to 88 ms in one step before)
  const id = 'palace-hanok-bukchon-1', meta = LM.meta.find(m => m.id === id), ms = readGlb(`public/${meta.glb}`), verts = ms.reduce((a, m) => a + m.geometry.attributes.position.count, 0);
  const it = G.prepareSteps({ ...meta, x: 0, z: 0 }, ms); let steps = 0, r; while (!(r = it.next()).done) steps++;
  assert.ok(verts > 1e5 && r.value.parts.length === ms.length);
  assert.ok(steps >= r.value.parts.reduce((a, p) => a + (p.own.length >> 8), 0) + 4 * Math.floor(verts / 16384) - 8, `prepareSteps yields inside the vertex loops (${steps} steps, ${verts} vertices)`);
}
assert.ok(floatBefore >= 5, `before the fit some Hahoe buildings float over the overview terrain (${floatBefore})`);
// 3
const src = fs.readFileSync('src/landmarks/index.js', 'utf8');
assert.ok(/FIT_ID = \/\^palace-kr-hanok-\//.test(src) && src.includes("props/landmark-ground.js") && src.includes('e.fit = G.prepare(e, ms)') && src.includes('e.fit.conform(e, heightAt, e.nearGroup.position.y, e.footprints, e.y)') && src.includes('e.fit = null;'), 'landmark loader hooks');
console.log(`[PASS] regional-hanok-ground-fit Hahoe: ${floatBefore} buildings > 2 m over the overview terrain before | after: every base on the runtime ground ${JSON.stringify(res)}`);
