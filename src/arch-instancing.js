// [ARCH-3] 건물 아키타입 인스턴싱 (?arch=1 전용 지연 청크). ARCHETYPES.md ARCH-1c 계약:
// public/data/arch-inst/{tx}_{tz}.bin(매직·버전·좌표·길이·청크 SHA-256 검증) → 인스턴스(12f: x,y,z,ux,uz,w,d,h,id,r,g,b) + 워커용 비트 마스크(설정 비트 = 렌더 메시만 생략).
// [ARCH-3b/3c] 전 아키타입·변형을 멀티 드로우 메시 1개(DC 1, 그림자 패스 +1, 절두체 안 청크가 없으면 0)로 그림.
// 3c: three BatchedMesh(부팅 vendor-three +4.4KB) 대신 렌더러의 isBatchedMesh 경로(batchingTexture·batchingIdTexture·batchingColorTexture + WEBGL_multi_draw)를 직접 채우는 경량 구현 — 청크 단위 절두체 컬링. 모델 public/models/arch/<id>.glb 와 ARCH-2c 변형 <id>_v<k>.glb
// (building-archetypes.json archetypes[].variants: 개수 또는 배열, 건물 인덱스 해시로 선택). ARCH-2: body 바닥 1×1·높이 0..1 + roof 세로 미터 고정 y=h, 로드 전·실패 시 기본형→박스.
// 창·층은 셰이더에서 월드 좌표로 타일링(칸 3.3m · 층고 = 아키타입 style.floorHeightM) → 비균등 스케일에도 창 비율 유지. 외벽색 = style.facadePaletteSrgb(건물 인덱스 해시).
import * as THREE from './three-ns.js';
import { DataTexture, RGBAFormat, FloatType, RedIntegerFormat, UnsignedIntType } from 'three';
import { loadGlbGeometries } from './glb-lite.js';

function geo(parts, fh = 3) {
  const P = [], N = [], C = [], R = [];
  for (const [g0, roof] of parts) {
    if (!g0) continue;
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color?.array;
    for (let i = 0; i < p.length; i += 3) {
      P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); R.push(roof, fh);
      if (c) C.push(c[i], c[i + 1], c[i + 2]); else { const v = roof || n[i + 1] > 0.5 ? 0.8 : 1; C.push(v, v, v); }
    }
    if (g !== g0) g.dispose();
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  G.setAttribute('aArch', new THREE.Float32BufferAttribute(R, 2)); // (지붕 여부, 층고 m)
  G.setAttribute('surfaceDetail', new THREE.Float32BufferAttribute(new Float32Array(R.length / 2).fill(1e4), 1));
  return G;
}

const VERT = /* glsl */`
{ vec3 aN = normalize( ( vec4( transformedNormal, 0.0 ) * viewMatrix ).xyz ); vR01N = aN;
  mat4 aM = modelMatrix * AM; vec3 aW = ( aM * vec4( transformed, 1.0 ) ).xyz; vR01W = aW;
  vec2 aUv = aArch.x > 0.5 || abs( aN.y ) > 0.5 ? vec2( 0.06 ) : vec2( dot( aW.xz, vec2( -aN.z, aN.x ) ) / 3.3, ( aW.y - aM[3].y - 1.2 ) / aArch.y );
  vMapUv = aUv;
  #ifdef USE_EMISSIVEMAP
  vEmissiveMapUv = aUv;
  #endif
  #ifdef USE_ROUGHNESSMAP
  vRoughnessMapUv = aUv;
  #endif
}`;
const NL = String.fromCharCode(10);
const ATTR = [['position', 3], ['normal', 3], ['color', 3], ['aArch', 2], ['surfaceDetail', 1]];
// per 텍셀/항목: 행렬 4(행 경계에 걸치지 않게 폭 4의 배수), 색 1(RGBA), ID 1(R32UI)
const tex = (n, per, int) => {
  let s = Math.ceil(Math.sqrt(n * per));
  if (per === 4) s = Math.max(4, Math.ceil(s / 4) * 4);
  const t = int ? new DataTexture(new Uint32Array(s * s), s, s, RedIntegerFormat, UnsignedIntType) : new DataTexture(new Float32Array(s * s * 4).fill(1), s, s, RGBAFormat, FloatType);
  t.needsUpdate = true;
  return t;
};
const SRGB = h => [1, 3, 5].map(i => Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2));

export function createArchPool({ root, mats, assetUrl, heightAt, shadows }) {
  const models = new Map(), ranges = new Map(), sty = [], nvar = [], cb = [], fr = new THREE.Frustum(), pm = new THREE.Matrix4();
  let mat = null, mesh = null, mver = 0, gver = -1, cap = 0, shown = 0, iS, iC, sp, mT, cT, idT, starts, counts;
  const draw = cam => { // 카메라(주·그림자)별 가시 청크의 인스턴스만 드로우 목록에 — 0이면 렌더러가 DC를 내지 않음
    if (!idT) return;
    fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(mesh.matrixWorld));
    const ids = idT.image.data;
    let k = 0;
    const P = fr.planes;
    for (const c of cb) if (fr.intersectsBox(c.box)) for (let i = c.a; i < c.b; i++) { // 청크 박스 → 인스턴스 구 컬링
      const q = i * 4, x = sp[q], y = sp[q + 1], z = sp[q + 2], r = -sp[q + 3];
      let j = 0;
      for (; j < 6; j++) { const n = P[j].normal; if (n.x * x + n.y * y + n.z * z + P[j].constant < r) break; }
      if (j === 6) { starts[k] = iS[i]; counts[k] = iC[i]; ids[k++] = i; }
    }
    mesh._multiDrawCount = k; idT.needsUpdate = true;
  };
  const wall = mats.wall;
  const styP = fetch(assetUrl('data/building-archetypes.json')).then(r => r.json()).then(j => { for (const a of j.archetypes) { sty[a.id] = a.style; nvar[a.id] = Array.isArray(a.variants) ? a.variants.length : a.variants | 0; } }).catch(() => {});
  const variant = (id, x, z) => (Math.imul(x * 7 + z * 13 | 0, 2654435761) >>> 16) % ((nvar[id] | 0) + 1);
  function load(key) {
    let pending = models.get(key);
    if (!pending) {
      pending = loadGlbGeometries(assetUrl(`models/arch/${key}.glb`)).then(parts => {
        try {
          if (!parts.body?.getAttribute('position')?.count) return null;
          const geometry = geo([[parts.body, 0], [parts.roof, 1], [parts.detail, 2]], sty[parseInt(key)]?.floorHeightM);
          geometryByKey.set(key, geometry);
          mver++;
          return geometry;
        } finally {
          Object.values(parts).forEach(part => part.dispose());
        }
      }).catch(() => null);
      models.set(key, pending);
    }
    return pending;
  }
  const geometryByKey = new Map();
  function releaseBatch() {
    if (mesh) {
      root.remove(mesh);
      mesh.geometry.dispose();
      mesh = null;
    }
    for (const resource of [mat, mT, cT, idT]) resource?.dispose();
    mat = mT = cT = idT = iS = iC = sp = starts = counts = null;
    cb.length = 0;
    ranges.clear();
    cap = shown = 0;
    gver = -1;
  }
  return {
    // 청크 원본 버퍼(raw)를 워커로 넘기기 전에 호출. 파일 없음·검증 실패 → null(기존 메시)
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
      const mask = new Uint8Array(Math.ceil(buildingCount / 8)), inst = new Float32Array(n * 12), bis = new Uint16Array(n), availability = new Array(n);
      let previous = -1;
      for (let k = 0; k < n; k++) {
        const o = 48 + k * 28, id = v.getUint16(o + 24, true), bi = v.getUint16(o + 26, true), yaw = v.getFloat32(o + 8, true);
        if (bi <= previous || bi >= buildingCount) return null;
        previous = bi;
        const h1 = Math.imul(bi + 1, 2654435761) >>> 0, h2 = Math.imul(bi + 17, 2246822519) >>> 0;
        const pal = sty[id]?.facadePaletteSrgb, base = pal ? SRGB(pal[(h1 >>> 24) % pal.length]) : [0.7, 0.7, 0.68];
        const lum = 0.88 + ((h2 & 0xff) / 255) * 0.24, warm = (((h2 >>> 8) & 0xff) / 255 - 0.5) * 0.07;
        const c = [Math.min(1, Math.max(0.02, base[0] * lum * (1 + warm))), Math.min(1, Math.max(0.02, base[1] * lum)), Math.min(1, Math.max(0.02, base[2] * lum * (1 - warm)))];
        bis[k] = bi;
        const x = v.getFloat32(o, true), z = v.getFloat32(o + 4, true), vId = variant(id, x, z);
        availability[k] = vId ? load(`${id}_v${vId}`).then(g => g || load(`${id}`)) : load(`${id}`);
        // y = NaN: 지반(DEM)은 청크 커밋 뒤 flush에서 샘플링
        inst.set([x, NaN, z, Math.cos(yaw), Math.sin(yaw), v.getFloat32(o + 12, true), v.getFloat32(o + 16, true), v.getFloat32(o + 20, true), id, ...c], k * 12);
      }
      const ready = await Promise.all(availability);
      let count = 0;
      for (let k = 0; k < n; k++) {
        if (!ready[k]) continue; // Leave the original worker shell and collision in place.
        const bi = bis[k];
        mask[bi >> 3] |= 1 << (bi & 7);
        bis[count] = bi;
        if (count !== k) inst.copyWithin(count * 12, k * 12, k * 12 + 12);
        count++;
      }
      if (!count) return null;
      // 워커 veto(유리·채움 등 기존 메시 유지 건물) 인스턴스 제외
      return { mask, inst: inst.subarray(0, count * 12), drop: vt => { const s = new Set(vt), o = []; bis.subarray(0, count).forEach((bi, k) => s.has(bi) || o.push(...inst.subarray(k * 12, k * 12 + 12))); return new Float32Array(o); } };
    },
    flush(chunks) {
      let N = 0;
      for (const a of chunks.values()) N += a.length / 12;
      if (!N) { releaseBatch(); return; }
      if (!mat) {
        mat = wall.clone(); // 공유 벽 재질 훅(R01·Push7 외벽 셰이딩) 그대로 상속, 정점부만 인스턴스용으로 보강
        const ob = mat.onBeforeCompile;
        mat.onBeforeCompile = (s, r) => {
          ob?.call(mat, s, r);
          s.vertexShader = s.vertexShader
            .replace('#include <common>', '#include <common>' + NL + 'attribute vec2 aArch;' + NL + '#ifdef USE_BATCHING' + NL + '#define AM batchingMatrix' + NL + '#else' + NL + '#define AM instanceMatrix' + NL + '#endif')
            .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + NL + 'if ( aArch.x > 0.5 && aArch.x < 1.5 ) objectNormal.y *= length( AM[1].xyz );')
            .replace('#include <begin_vertex>', '#include <begin_vertex>' + NL + 'if ( aArch.x > 0.5 && aArch.x < 1.5 ) transformed.y = 1.0 + transformed.y / length( AM[1].xyz );')
            .replace('#include <fog_vertex>', '#include <fog_vertex>' + NL + VERT);
        };
        mat.customProgramCacheKey = () => 'arch3-batch-v6';
      }
      if (gver !== mver) { // 모델 추가 시 전 아키타입·변형을 한 지오메트리로 재병합(시작 직후 수십 회 이내)
        gver = mver; ranges.clear();
        let nv = 0;
        for (const [k, G] of geometryByKey) { ranges.set(k, [nv, G.attributes.position.count]); nv += G.attributes.position.count; }
        const M = new THREE.BufferGeometry();
        for (const [name, sz] of ATTR) {
          const A = new Float32Array(nv * sz);
          for (const [k, [st]] of ranges) A.set(geometryByKey.get(k).attributes[name].array, st * sz);
          M.setAttribute(name, new THREE.Float32BufferAttribute(A, sz));
        }
        if (mesh) { mesh.geometry.dispose(); mesh.geometry = M; } else {
          mesh = new THREE.Mesh(M, mat);
          mesh.isBatchedMesh = true; mesh.frustumCulled = false; mesh.visible = false; mesh.raycast = () => {};
          mesh.castShadow = mesh.receiveShadow = shadows();
          mesh.onBeforeRender = (r, s, cam) => draw(cam);
          mesh.onBeforeShadow = (r, o, cam, sc) => draw(sc);
          root.add(mesh);
        }
      }
      if (!ranges.size) return;
      if (N > cap || cap > (N + 256) * 4) {
        cap = Math.ceil(N * 1.3) + 256;
        for (const t of [mT, cT, idT]) t?.dispose();
        mesh._matricesTexture = mT = tex(cap, 4); mesh._colorsTexture = cT = tex(cap, 1); mesh._indirectTexture = idT = tex(cap, 1, 1);
        mesh._multiDrawStarts = starts = new Int32Array(cap); mesh._multiDrawCounts = counts = new Int32Array(cap);
        iS = new Int32Array(cap); iC = new Int32Array(cap); sp = new Float32Array(cap * 4);
      }
      const MD = mT.image.data, CD = cT.image.data;
      let i = 0;
      cb.length = 0;
      for (const a of chunks.values()) {
        const box = new THREE.Box3(), first = i;
        for (let o = 0; o < a.length; o += 12) {
          const x = a[o], z = a[o + 2], ux = a[o + 3], uz = a[o + 4], w = a[o + 5], d = a[o + 6];
          if (a[o + 1] !== a[o + 1]) { // 지반 배치(1회): 기단 = MBR 네 모서리 최저 지반 − 1.2m, 꼭대기 = 중심 지반 + 원본 h
            const px = ux * w / 2, pz = uz * w / 2, qx = -uz * d / 2, qz = ux * d / 2;
            const g = Math.min(heightAt(x + px + qx, z + pz + qz), heightAt(x + px - qx, z + pz - qz), heightAt(x - px + qx, z - pz + qz), heightAt(x - px - qx, z - pz - qz)) - 1.2;
            a[o + 7] += heightAt(x, z) - g; a[o + 1] = g;
          }
          const id = a[o + 8], v = variant(id, x, z);
          const r = (v && ranges.get(`${id}_v${v}`)) || ranges.get(`${id}`);
          iS[i] = r[0]; iC[i] = r[1];
          MD.set([ux * w, 0, uz * w, 0, 0, a[o + 7], 0, 0, -uz * d, 0, ux * d, 0, x, a[o + 1], z, 1], i * 16);
          CD.set(a.subarray(o + 9, o + 12), i * 4);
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
    sync() { // TOD 창 발광·투명화·PBR 거칠기 동기화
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
