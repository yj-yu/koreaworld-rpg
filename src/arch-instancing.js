// [ARCH-3] 건물 아키타입 인스턴싱 (?arch=1 전용 지연 청크). ARCHETYPES.md ARCH-1c 계약:
// public/data/arch-inst/{tx}_{tz}.bin(매직·버전·좌표·길이·청크 SHA-256 검증) → 인스턴스(12f: x,y,z,ux,uz,w,d,h,id,r,g,b) + 워커용 비트 마스크(설정 비트 = 렌더 메시만 생략).
// [ARCH-3b] 전 아키타입·변형을 BatchedMesh 1개(멀티 드로우 = DC 1, 그림자 패스 +1)로 그림. 모델 public/models/arch/<id>.glb 와 ARCH-2c 변형 <id>_v<k>.glb
// (building-archetypes.json archetypes[].variants: 개수 또는 배열, 건물 인덱스 해시로 선택). ARCH-2: body 바닥 1×1·높이 0..1 + roof 세로 미터 고정 y=h, 로드 전·실패 시 기본형→박스.
// 창·층은 셰이더에서 월드 좌표로 타일링(칸 3.3m · 층고 = 아키타입 style.floorHeightM) → 비균등 스케일에도 창 비율 유지. 외벽색 = style.facadePaletteSrgb(건물 인덱스 해시).
import * as THREE from './three-ns.js';
import { BatchedMesh } from 'three';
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
const SRGB = h => [1, 3, 5].map(i => Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2));

export function createArchPool({ root, mats, assetUrl, heightAt, shadows, onModel }) {
  const models = new Map(), gid = new Map(), sty = [], nvar = [], ids = [], m4 = new THREE.Matrix4(), col = new THREE.Color();
  let mat = null, bm = null, vcap = 0, shown = 0;
  const wall = mats.wall;
  const styP = fetch(assetUrl('data/building-archetypes.json')).then(r => r.json()).then(j => { for (const a of j.archetypes) { sty[a.id] = a.style; nvar[a.id] = Array.isArray(a.variants) ? a.variants.length : a.variants | 0; } }).catch(() => {});
  return {
    // 청크 원본 버퍼(raw)를 워커로 넘기기 전에 호출. 파일 없음·검증 실패 → null(기존 메시)
    async prep(meta, raw) {
      const r = await fetch(assetUrl(`data/arch-inst/${meta.tx}_${meta.tz}.bin`)).catch(() => null);
      if (!r?.ok) return null;
      const b = await r.arrayBuffer(), v = new DataView(b), n = b.byteLength >= 48 ? v.getUint16(12, true) : 0;
      if (!n || raw.byteLength < 12 || v.getUint32(0) !== 0x41524348 ||
          v.getUint16(4, true) !== 1 || v.getUint16(6, true) !== 48 ||
          v.getInt16(8, true) !== meta.tx || v.getInt16(10, true) !== meta.tz ||
          b.byteLength !== 48 + 28 * n) return null;
      const buildingCount = v.getUint16(14, true);
      if (buildingCount !== new DataView(raw).getUint16(10, true) || n > buildingCount) return null;
      const hs = new Uint8Array(await crypto.subtle.digest('SHA-256', raw)), hf = new Uint8Array(b, 16, 32);
      if (hs.some((x, i) => x !== hf[i])) return null;
      await styP;
      const mask = new Uint8Array(Math.ceil(buildingCount / 8)), inst = new Float32Array(n * 12), bis = new Uint16Array(n);
      let previous = -1;
      for (let k = 0; k < n; k++) {
        const o = 48 + k * 28, id = v.getUint16(o + 24, true), bi = v.getUint16(o + 26, true), yaw = v.getFloat32(o + 8, true);
        if (bi <= previous || bi >= buildingCount) return null;
        previous = bi;
        const h1 = Math.imul(bi + 1, 2654435761) >>> 0, h2 = Math.imul(bi + 17, 2246822519) >>> 0;
        const pal = sty[id]?.facadePaletteSrgb, base = pal ? SRGB(pal[(h1 >>> 24) % pal.length]) : [0.7, 0.7, 0.68];
        const lum = 0.88 + ((h2 & 0xff) / 255) * 0.24, warm = (((h2 >>> 8) & 0xff) / 255 - 0.5) * 0.07;
        const c = [Math.min(1, Math.max(0.02, base[0] * lum * (1 + warm))), Math.min(1, Math.max(0.02, base[1] * lum)), Math.min(1, Math.max(0.02, base[2] * lum * (1 - warm)))];
        mask[bi >> 3] |= 1 << (bi & 7); bis[k] = bi;
        // y = NaN: 지반(DEM)은 청크 커밋 뒤 flush에서 샘플링
        inst.set([v.getFloat32(o, true), NaN, v.getFloat32(o + 4, true), Math.cos(yaw), Math.sin(yaw), v.getFloat32(o + 12, true), v.getFloat32(o + 16, true), v.getFloat32(o + 20, true), id, ...c], k * 12);
      }
      // 워커 veto(유리·채움 등 기존 메시 유지 건물) 인스턴스 제외
      return { mask, inst, drop: vt => { const s = new Set(vt), o = []; bis.forEach((bi, k) => s.has(bi) || o.push(...inst.subarray(k * 12, k * 12 + 12))); return new Float32Array(o); } };
    },
    flush(chunks) {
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
        mat.customProgramCacheKey = () => 'arch3-batch-v5';
      }
      const want = [];
      const geoOf = key => { // 지오메트리 지연 로드 → BatchedMesh 지오메트리 ID(없으면 undefined)
        if (!models.has(key)) {
          models.set(key, null);
          const id = parseInt(key);
          (key === 'box' ? Promise.resolve({ body: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0) }) : loadGlbGeometries(assetUrl(`models/arch/${key}.glb`)))
            .then(g => { if (g.body) { models.set(key, geo([[g.body, 0], [g.roof, 1], [g.detail, 2]], sty[id]?.floorHeightM)); onModel(); } }).catch(() => {});
        }
        const G = models.get(key);
        if (G && !gid.has(key) && bm) {
          const nv = G.attributes.position.count;
          if (nv > bm.unusedVertexCount) bm.setGeometrySize(vcap = Math.max(vcap * 2, vcap - bm.unusedVertexCount + nv), 0);
          gid.set(key, bm.addGeometry(G));
        }
        return gid.get(key);
      };
      for (const a of chunks.values()) for (let o = 0; o < a.length; o += 12) {
        if (a[o + 1] !== a[o + 1]) { // 지반 배치(1회): 기단 = MBR 네 모서리 최저 지반 − 1.2m, 꼭대기 = 중심 지반 + 원본 h
          const x = a[o], z = a[o + 2], ux = a[o + 3] * a[o + 5] / 2, uz = a[o + 4] * a[o + 5] / 2, vx = -a[o + 4] * a[o + 6] / 2, vz = a[o + 3] * a[o + 6] / 2;
          const g = Math.min(heightAt(x + ux + vx, z + uz + vz), heightAt(x + ux - vx, z + uz - vz), heightAt(x - ux + vx, z - uz + vz), heightAt(x - ux - vx, z - uz - vz)) - 1.2;
          a[o + 7] += heightAt(x, z) - g; a[o + 1] = g;
        }
        want.push(a, o);
      }
      if (!bm) {
        vcap = 16384;
        bm = new BatchedMesh(Math.ceil(want.length / 2 * 1.3) + 256, vcap, 0, mat);
        bm.frustumCulled = false; bm.sortObjects = false; // 개체별 절두체 컬링(perObjectFrustumCulled)은 유지
        bm.castShadow = bm.receiveShadow = shadows();
        root.add(bm);
      }
      const n = want.length / 2;
      if (n > bm.maxInstanceCount) bm.setInstanceCount(Math.ceil(n * 1.3) + 256);
      const box = geoOf('box');
      let k = 0;
      for (let i = 0; i < n; i++) {
        const a = want[i * 2], o = want[i * 2 + 1], id = a[o + 8], nv = nvar[id] | 0;
        const v = nv ? (Math.imul(a[o] * 7 + a[o + 2] * 13 | 0, 2654435761) >>> 16) % (nv + 1) : 0; // 0 = 기본형
        let g = v ? geoOf(`${id}_v${v}`) : undefined;
        if (g === undefined) g = geoOf(`${id}`);
        if (g === undefined) g = box;
        if (g === undefined) continue;
        if (k >= ids.length) ids.push(bm.addInstance(g)); else { bm.setGeometryIdAt(ids[k], g); bm.setVisibleAt(ids[k], true); }
        const ux = a[o + 3], uz = a[o + 4], w = a[o + 5], d = a[o + 6];
        bm.setMatrixAt(ids[k], m4.set(ux * w, 0, -uz * d, a[o], 0, a[o + 7], 0, a[o + 1], uz * w, 0, ux * d, a[o + 2], 0, 0, 0, 1));
        bm.setColorAt(ids[k], col.setRGB(a[o + 9], a[o + 10], a[o + 11]));
        k++;
      }
      for (let i = k; i < ids.length; i++) bm.setVisibleAt(ids[i], false);
      shown = k; bm.visible = k > 0;
    },
    sync() { // TOD 창 발광·투명화·PBR 거칠기 동기화
      if (!mat) return;
      mat.emissiveIntensity = wall.emissiveIntensity; mat.opacity = wall.opacity; mat.transparent = wall.transparent; mat.depthWrite = wall.depthWrite;
      if (mat.roughnessMap !== wall.roughnessMap) { mat.roughnessMap = wall.roughnessMap; mat.needsUpdate = true; }
    },
    stats() {
      return { on: true, pools: bm?.visible ? 1 : 0, models: [...gid.keys()].filter(k => k !== 'box').length, inst: shown };
    },
  };
}
