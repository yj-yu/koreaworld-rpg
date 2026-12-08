// [ARCH-3] 건물 아키타입 인스턴싱 (?arch=1 전용 지연 청크). ARCHETYPES.md ARCH-1c 계약:
// public/data/arch-inst/{tx}_{tz}.bin(매직·버전·좌표·길이·청크 SHA-256 검증) → 인스턴스(12f: x,y,z,ux,uz,w,d,h,id,r,g,b) + 워커용 비트 마스크(설정 비트 = 렌더 메시만 생략).
// 아키타입별 InstancedMesh 풀 1개(= DC 1). 모델 public/models/arch/<id>.glb(ARCH-2: body 바닥 1×1·높이 0..1 + roof 세로 미터 고정 y=h), 로드 전·실패 시 박스.
// 창·층은 셰이더에서 월드 좌표로 타일링(칸 3.3m · 층고 = 아키타입 style.floorHeightM) → 비균등 스케일에도 창 비율 유지. 외벽색 = style.facadePaletteSrgb(건물 인덱스 해시).
import * as THREE from './three-ns.js';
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
  mat4 aM = modelMatrix * instanceMatrix; vec3 aW = ( aM * vec4( transformed, 1.0 ) ).xyz;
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
  const pools = new Map(), models = new Map(), sty = [];
  let mat = null, box = null;
  const wall = mats.wall;
  const styP = fetch(assetUrl('data/building-archetypes.json')).then(r => r.json()).then(j => { for (const a of j.archetypes) sty[a.id] = a.style; }).catch(() => {});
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
        const pal = sty[id]?.facadePaletteSrgb, c = pal ? SRGB(pal[(Math.imul(bi + 1, 2654435761) >>> 28) % pal.length]) : [0.7, 0.7, 0.68];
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
            .replace('#include <common>', '#include <common>' + NL + 'attribute vec2 aArch;')
            .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + NL + 'if ( aArch.x > 0.5 ) objectNormal.y *= length( instanceMatrix[1].xyz );')
            .replace('#include <begin_vertex>', '#include <begin_vertex>' + NL + 'if ( aArch.x > 0.5 ) transformed.y = 1.0 + transformed.y / length( instanceMatrix[1].xyz );')
            .replace('#include <fog_vertex>', '#include <fog_vertex>' + NL + VERT);
        };
        mat.customProgramCacheKey = () => 'arch3-inst-v3';
      }
      const byKind = new Map();
      for (const a of chunks.values()) for (let o = 0; o < a.length; o += 12) {
        const id = a[o + 8];
        if (a[o + 1] !== a[o + 1]) { // 지반 배치(1회): 기단 = MBR 네 모서리 최저 지반 − 1.2m, 꼭대기 = 중심 지반 + 원본 h
          const x = a[o], z = a[o + 2], ux = a[o + 3] * a[o + 5] / 2, uz = a[o + 4] * a[o + 5] / 2, vx = -a[o + 4] * a[o + 6] / 2, vz = a[o + 3] * a[o + 6] / 2;
          const g = Math.min(heightAt(x + ux + vx, z + uz + vz), heightAt(x + ux - vx, z + uz - vz), heightAt(x - ux + vx, z - uz + vz), heightAt(x - ux - vx, z - uz - vz)) - 1.2;
          a[o + 7] += heightAt(x, z) - g; a[o + 1] = g;
        }
        if (!models.has(id)) {
          models.set(id, null);
          loadGlbGeometries(assetUrl(`models/arch/${id}.glb`)).then(g => { if (g.body) { models.set(id, geo([[g.body, 0], [g.roof, 1]], sty[id]?.floorHeightM)); onModel(); } }).catch(() => {});
        }
        const k = models.get(id) ? id : 0;
        (byKind.get(k) || byKind.set(k, []).get(k)).push(a, o);
      }
      for (const [k, im] of pools) if (!byKind.has(k)) im.visible = false;
      for (const [k, list] of byKind) {
        const n = list.length / 2;
        let im = pools.get(k);
        if (!im || im.instanceMatrix.count < n) {
          if (im) { root.remove(im); im.dispose(); }
          const cap = Math.ceil(n * 1.3) + 64;
          im = new THREE.InstancedMesh(k ? models.get(k) : (box ||= geo([[new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 0]])), mat, cap);
          im.instanceColor = new im.instanceMatrix.constructor(new Float32Array(cap * 3), 3); // InstancedBufferAttribute (three-ns 미노출)
          im.frustumCulled = false; im.castShadow = im.receiveShadow = shadows();
          root.add(im); pools.set(k, im);
        }
        const M = im.instanceMatrix.array, C = im.instanceColor.array;
        for (let i = 0; i < n; i++) {
          const a = list[i * 2], o = list[i * 2 + 1], ux = a[o + 3], uz = a[o + 4], w = a[o + 5], d = a[o + 6];
          M.set([ux * w, 0, uz * w, 0, 0, a[o + 7], 0, 0, -uz * d, 0, ux * d, 0, a[o], a[o + 1], a[o + 2], 1], i * 16);
          C.set(a.subarray(o + 9, o + 12), i * 3);
        }
        im.count = n; im.visible = n > 0;
        im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true;
      }
    },
    sync() { // TOD 창 발광·투명화·PBR 거칠기 동기화
      if (!mat) return;
      mat.emissiveIntensity = wall.emissiveIntensity; mat.opacity = wall.opacity; mat.transparent = wall.transparent; mat.depthWrite = wall.depthWrite;
      if (mat.roughnessMap !== wall.roughnessMap) { mat.roughnessMap = wall.roughnessMap; mat.needsUpdate = true; }
    },
    stats() {
      const v = [...pools].filter(([, m]) => m.visible);
      return { on: true, pools: v.length, models: v.filter(([k]) => k).length, inst: v.reduce((t, [, m]) => t + m.count, 0) };
    },
  };
}
