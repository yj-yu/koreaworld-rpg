// [ARCH-3] 건물 아키타입 인스턴싱 (?arch=1 전용 지연 청크). ARCHETYPES.md ARCH-1c 계약:
// public/data/arch-inst/{tx}_{tz}.bin(매직,버전,좌표,길이,청크 SHA-256 검증) → 인스턴스(12f: x,y,z,ux,uz,w,d,h,id,r,g,b) + 워커용 비트 마스크(설정 비트 = 렌더 메시만 생략).
// [ARCH-3b/3c] 전 아키타입,변형을 멀티 드로우 메시 1개(DC 1, 그림자 패스 +1, 절두체 안 청크가 없으면 0)로 그림.
// 3c: three BatchedMesh(부팅 vendor-three +4.4KB) 대신 렌더러의 isBatchedMesh 경로(batchingTexture,batchingIdTexture,batchingColorTexture + WEBGL_multi_draw)를 직접 채우는 경량 구현 — 청크 단위 절두체 컬링. 모델 public/models/arch/<id>.glb 와 ARCH-2c 변형 <id>_v<k>.glb
// (building-archetypes.json archetypes[].variants: 개수 또는 배열, 위치 해시로 선택). 변형→기본 GLB 모두 실패하면 워커의 원본 셸을 유지한다.
// 창,층은 셰이더에서 월드 좌표로 타일링(칸 3.3m, 층고 = 아키타입 style.floorHeightM) → 비균등 스케일에도 창 비율 유지. 외벽색 = style.facadePaletteSrgb(건물 인덱스 해시).
import * as THREE from './three-ns.js';
import { tex, planes, inSphere, fr } from './shell-pool.js'; // [ARCH-3d] 공유 헬퍼(부팅 streamer 청크)
import { loadGlbGeometries } from './glb-lite.js';

// 모델 = 정점 속성 Float32Array 묶음(+ 정점 수 n) — 병합 전용이라 BufferGeometry를 만들지 않는다
function geo(parts, fh = 3) {
  const A = { position: [], normal: [], color: [], aArch: [] }; // aArch = (지붕 여부, 층고 m)
  for (const [g0, roof] of parts) {
    if (!g0) continue;
    if (!g0.getAttribute('color')) return null; // ARCH GLBs supply vertex colors. Keep the source shell for invalid models.
    const g = g0.index ? g0.toNonIndexed() : g0;
    for (const k of ['position', 'normal', 'color']) for (const v of g.attributes[k].array) A[k].push(v);
    for (let i = g.attributes.position.count; i--;) A.aArch.push(roof, fh);
    if (g !== g0) g.dispose();
  }
  for (const k in A) A[k] = new Float32Array(A[k]);
  A.surfaceDetail = new Float32Array(A.n = A.position.length / 3).fill(1e4);
  return A;
}

const S = 14; // 인스턴스 float 수: x,y,z,ux,uz,w,d,h,id,r,g,b, 원본 지붕색 패킹, 기단 낙차
const ATTR = [['position', 3], ['normal', 3], ['color', 3], ['aArch', 2], ['surfaceDetail', 1]];
const cl = v => Math.min(1, Math.max(0.02, v));
const SRGB = h => [1, 3, 5].map(i => Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2));

export function createArchPool({ root, mats, assetUrl, heightAt, shadows }) {
  const models = new Map(), ranges = new Map(), sty = [], nvar = [], cb = [];
  let mat = null, mesh = null, sh = null, mver = 0, gver = -1, cap = 0, shown = 0, iS, iC, sp, mT, cT, idT;
  const draw = cam => { // 카메라(주,그림자)별 가시 청크의 인스턴스만 드로우 목록에 — 0이면 렌더러가 DC를 내지 않음
    const P = planes(cam, mesh.matrixWorld), ids = idT.image.data;
    let k = 0;
    for (const c of cb) if (fr.intersectsBox(c.box)) for (let i = c.a; i < c.b; i++) { // 청크 박스 → 인스턴스 구 컬링
      const q = i * 4;
      if (inSphere(P, sp[q], sp[q + 1], sp[q + 2], sp[q + 3])) { mesh._multiDrawStarts[k] = iS[i]; mesh._multiDrawCounts[k] = iC[i]; ids[k++] = i; }
    }
    mesh._multiDrawCount = k; idT.needsUpdate = true;
  };
  const wall = mats.wall;
  const styP = Promise.all([
    fetch(assetUrl('data/building-archetypes.json')).then(r => r.json()).then(j => { for (const a of j.archetypes) { sty[a.id] = a.style; nvar[a.id] = Array.isArray(a.variants) ? a.variants.length : a.variants | 0; } }).catch(() => {}),
    fetch(assetUrl('data/arch-shaders.json')).then(r => (r.ok ? r.json() : null)).then(j => { sh = j; }).catch(() => {}),
  ]);
  const variant = (id, x, z) => (Math.imul(x * 7 + z * 13 | 0, 2654435761) >>> 16) % ((nvar[id] | 0) + 1);
  function load(key) {
    if (models.has(key)) return Promise.resolve(models.get(key));
    const pending = loadGlbGeometries(assetUrl(`models/arch/${key}.glb`)).then(parts => {
      try {
        return parts.body && geo([[parts.body, 0], [parts.roof, 1], [parts.detail, 2]], sty[parseInt(key)]?.floorHeightM);
      } finally {
        Object.values(parts).forEach(part => part.dispose());
      }
    }).catch(() => null).then(geometry => {
      models.set(key, geometry);
      if (geometry) mver++;
      return geometry;
    });
    models.set(key, pending);
    return pending;
  }
  function releaseBatch() {
    if (mesh) root.remove(mesh), mesh.geometry.dispose();
    for (const r of [mat, mT, cT, idT]) r?.dispose();
    mesh = mat = mT = cT = idT = iS = iC = sp = null;
    cb.length = cap = shown = 0; gver = -1;
    ranges.clear();
  }
  return {
    // 청크 원본 버퍼(raw)를 워커로 넘기기 전에 호출. 파일 없음,검증 실패 → null(기존 메시)
    async prep(meta, raw) {
      const r = await fetch(assetUrl(`data/arch-inst/${meta.tx}_${meta.tz}.bin`)).catch(() => null);
      if (!r?.ok) return null;
      const b = await r.arrayBuffer(), v = new DataView(b), n = b.byteLength >= 48 ? v.getUint16(12, true) : 0;
      if (!n || raw.byteLength < 12 || v.getUint32(0) !== 0x41524348 ||
          v.getUint16(4, true) !== 2 || v.getUint16(6, true) !== 48 ||
          v.getInt16(8, true) !== meta.tx || v.getInt16(10, true) !== meta.tz ||
          b.byteLength !== 48 + 28 * n) return null;
      const buildingCount = v.getUint16(14, true);
      if (buildingCount !== new DataView(raw).getUint16(10, true) || n > buildingCount) return null;
      const hs = new Uint8Array(await crypto.subtle.digest('SHA-256', raw)), hf = new Uint8Array(b, 16, 32);
      if (hs.some((x, i) => x !== hf[i])) return null;
      await styP;
      const availability = [];
      let previous = -1;
      for (let o = 48; o < b.byteLength; o += 28) {
        const id = v.getUint16(o + 24, true), bi = v.getUint16(o + 26, true);
        if (bi <= previous || bi >= buildingCount) return null;
        previous = bi;
        const vId = variant(id, v.getFloat32(o, true), v.getFloat32(o + 4, true));
        availability.push(vId ? load(`${id}_v${vId}`).then(g => g || load(id)) : load(id));
      }
      const ready = await Promise.all(availability);
      const mask = new Uint8Array(Math.ceil(buildingCount / 8)), values = [], bis = [];
      for (let k = 0; k < n; k++) {
        if (!ready[k]) continue;
        const o = 48 + k * 28, id = v.getUint16(o + 24, true), bi = v.getUint16(o + 26, true), yaw = v.getFloat32(o + 8, true);
        const h1 = Math.imul(bi + 1, 2654435761) >>> 0, h2 = Math.imul(bi + 17, 2246822519) >>> 0;
        const pal = sty[id]?.facadePaletteSrgb, base = pal ? SRGB(pal[(h1 >>> 24) % pal.length]) : [0.7, 0.7, 0.68];
        const lum = 0.88 + ((h2 & 0xff) / 255) * 0.24, warm = (((h2 >>> 8) & 0xff) / 255 - 0.5) * 0.07;
        const c = [cl(base[0] * lum * (1 + warm)), cl(base[1] * lum), cl(base[2] * lum * (1 - warm))];
        bis.push(bi);
        mask[bi >> 3] |= 1 << (bi & 7);
        // y = NaN: 지반(DEM)은 청크 커밋 뒤 flush에서 샘플링
        values.push(v.getFloat32(o, true), NaN, v.getFloat32(o + 4, true), Math.cos(yaw), Math.sin(yaw), v.getFloat32(o + 12, true), v.getFloat32(o + 16, true), v.getFloat32(o + 20, true), id, ...c, 0, 0);
      }
      if (!bis.length) return null;
      const inst = new Float32Array(values);
      // 워커 veto(유리,채움 등 기존 메시 유지 건물) 인스턴스 제외, [ARCH-QA5] 워커가 준 원본 지붕색(bi, 패킹) → 슬롯 12
      return { mask, inst, drop: (vt, rf) => { const s = new Set(vt), m = new Map(), o = []; for (let i = 0; rf && i < rf.length; i += 2) m.set(rf[i], rf[i + 1]); bis.forEach((bi, k) => s.has(bi) || o.push(...inst.subarray(k * S, k * S + 12), m.get(bi) || 0, 0)); return new Float32Array(o); } };
    },
    flush(chunks) {
      let N = 0;
      for (const a of chunks.values()) N += a.length / S;
      if (!N) { releaseBatch(); return; }
      if (!mat) {
        mat = wall.clone(); // 공유 벽 재질 훅(R01,Push7 외벽 셰이딩) 그대로 상속, 정점부만 인스턴스용으로 보강
        mat.side = 2; // [ARCH-QA5] GLB 재질 arch_vc는 doubleSided: 박공 끝면 등 안쪽 감김 면이 단면 컬링되면 지붕 경사면만 떠 막대처럼 보임(ARCH-VQA #11)
        const ob = mat.onBeforeCompile;
        mat.onBeforeCompile = (s, r) => {
          ob?.call(mat, s, r);
          if (!sh) return;
          s.vertexShader = s.vertexShader
            .replace('#include <common>', sh.common)
            .replace('#include <beginnormal_vertex>', sh.norm)
            .replace('#include <begin_vertex>', sh.begin)
            .replace('#include <fog_vertex>', sh.fog);
          for (const [a, b] of sh.frag || []) s.fragmentShader = s.fragmentShader.replace(RegExp(a), b); // [ARCH-QA5] 경사 낙차 구간 무창 기단(정규식: 빌드 GLSL 축소로 void main(){ 공백이 사라짐)
        };
        mat.customProgramCacheKey = () => 'arch3-batch-v7';
      }
      if (gver !== mver) { // 모델 추가 시 전 아키타입,변형을 한 지오메트리로 재병합(시작 직후 수십 회 이내)
        gver = mver; ranges.clear();
        let nv = 0;
        for (const [k, G] of models) if (G?.n) { ranges.set(k, [nv, G.n]); nv += G.n; }
        const M = new THREE.BufferGeometry();
        for (const [name, sz] of ATTR) {
          const A = new Float32Array(nv * sz);
          for (const [k, [st]] of ranges) A.set(models.get(k)[name], st * sz);
          M.setAttribute(name, new THREE.Float32BufferAttribute(A, sz));
        }
        if (mesh) { mesh.geometry.dispose(); mesh.geometry = M; } else {
          root.add(mesh = Object.assign(new THREE.Mesh(M, mat), { isBatchedMesh: true, frustumCulled: false, visible: false, raycast() {}, onBeforeRender: (r, s, cam) => draw(cam), onBeforeShadow: (r, o, cam, sc) => draw(sc) }));
        }
      }
      if (!ranges.size) return;
      if (N > cap || cap > (N + 256) * 4) {
        cap = Math.ceil(N * 1.3) + 256;
        for (const t of [mT, cT, idT]) t?.dispose();
        mesh._matricesTexture = mT = tex(cap, 4); mesh._colorsTexture = cT = tex(cap, 1); mesh._indirectTexture = idT = tex(cap, 1, 1);
        mesh._multiDrawStarts = new Int32Array(cap); mesh._multiDrawCounts = new Int32Array(cap);
        iS = new Int32Array(cap); iC = new Int32Array(cap); sp = new Float32Array(cap * 4);
      }
      const MD = mT.image.data, CD = cT.image.data;
      let i = 0;
      cb.length = 0;
      for (const a of chunks.values()) {
        const box = new THREE.Box3(), first = i;
        for (let o = 0; o < a.length; o += S) {
          const x = a[o], z = a[o + 2], ux = a[o + 3], uz = a[o + 4], w = a[o + 5], d = a[o + 6];
          if (a[o + 1] !== a[o + 1]) { // 지반 배치(1회): 기단 = MBR 격자(6m 이하 간격) 최저 지반 − 1.2m, 꼭대기 = 중심 지반 + 원본 h
            // [ARCH-QA5] 경사지: 네 모서리만 보면 변 중간 골에서 뜸 → 격자 최저값. 낙차(최대 한 층 3.3m, 슬롯 13)만큼 창 시작을 올려 낮은 쪽은 무창 기단(셰이더). 상한이 없으면 급경사 학교 동이 2층 높이 민벽이 됨
            let g0 = 1e9, g1 = -1e9;
            for (let nu = Math.min(8, Math.ceil(w / 6)), nv = Math.min(8, Math.ceil(d / 6)), s = 0; s <= nu; s++) for (let t = 0; t <= nv; t++) {
              const fu = w * (s / nu - .5), fv = d * (t / nv - .5), y = heightAt(x + ux * fu - uz * fv, z + uz * fu + ux * fv);
              g0 = Math.min(g0, y); g1 = Math.max(g1, y);
            }
            a[o + 7] += heightAt(x, z) - g0 + 1.2; a[o + 1] = g0 - 1.2; a[o + 13] = Math.min(g1 - g0, 3.3);
          }
          const id = a[o + 8], v = variant(id, x, z);
          const r = (v && ranges.get(`${id}_v${v}`)) || ranges.get(id);
          iS[i] = r[0]; iC[i] = r[1];
          MD.set([ux * w, 0, uz * w, 0, 0, a[o + 7], 0, 0, -uz * d, 0, ux * d, 0, x, a[o + 1], z, 1], i * 16);
          CD.set(a.subarray(o + 9, o + 12), i * 4); CD[i * 4 + 3] = a[o + 12] * 64 + Math.min(63, Math.round(a[o + 13] * 4)); // [ARCH-QA5] 알파 = 지붕색 18비트 × 64 + 기단 낙차(0.25m 단위), arch-shaders.json에서 풂
          const rr = Math.hypot(w, d) / 2 + 4; // + 지붕(roofH) 여유
          const lo = box.min, hi = box.max, y0 = a[o + 1];
          sp.set([x, y0 + a[o + 7] / 2, z, Math.hypot(rr, a[o + 7] / 2 + 4)], i * 4);
          lo.set(Math.min(lo.x, x - rr), Math.min(lo.y, y0), Math.min(lo.z, z - rr));
          hi.set(Math.max(hi.x, x + rr), Math.max(hi.y, y0 + a[o + 7] + 4), Math.max(hi.z, z + rr));
          i++;
        }
        if (i > first) cb.push({ box, a: first, b: i });
      }
      shown = i; mT.needsUpdate = cT.needsUpdate = true; mesh.visible = i > 0;
    },
    cameraNear(camera, normalNear) {
      if (!mesh?.visible) return normalNear;
      const p = camera.position;
      // Keep the entire near-plane rectangle in front of a grazing façade.
      const t = Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
      const span = Math.hypot(1, t, t * camera.aspect);
      const limit = normalNear * span;
      let clearance = limit;
      const matrices = mT.image.data;
      for (const chunk of cb) {
        if (chunk.box.distanceToPoint(p) >= clearance) continue;
        for (let i = chunk.a * 16; i < chunk.b * 16; i += 16) {
          const x = p.x - matrices[i + 12], y = p.y - matrices[i + 13], z = p.z - matrices[i + 14];
          const a = matrices[i], b = matrices[i + 2], c = matrices[i + 8], d = matrices[i + 10];
          const w = Math.hypot(a, b), depth = Math.hypot(c, d);
          const dx = Math.abs((x * a + z * b) / w) - w * 0.5;
          const dz = Math.abs((x * c + z * d) / depth) - depth * 0.5;
          const dy = Math.max(-y, y - matrices[i + 5]);
          clearance = Math.min(clearance, Math.hypot(Math.max(0, dx), Math.max(0, dy), Math.max(0, dz)));
        }
      }
      return clearance === limit ? normalNear : Math.max(0.06, clearance / span);
    },
    sync() { // TOD 창 발광,투명화,PBR 거칠기 동기화
      if (!mat) return;
      mesh.castShadow = mesh.receiveShadow = shadows();
      mat.emissiveIntensity = wall.emissiveIntensity; mat.opacity = wall.opacity; mat.transparent = wall.transparent; mat.depthWrite = wall.depthWrite;
      if (mat.roughnessMap !== wall.roughnessMap) { mat.roughnessMap = wall.roughnessMap; mat.needsUpdate = true; }
    },
    stats() {
      return { on: true, pools: mesh?.visible ? 1 : 0, models: ranges.size, inst: shown };
    },
  };
}
