// [ARCH-3] 건물 아키타입 인스턴싱 (?arch=1 전용 지연 청크).
// 청크 워커가 넘긴 인스턴스(12f: x,y,z,ux,uz,w,d,h,id,r,g,b)를 아키타입별 InstancedMesh 풀 1개(= DC 1)로 그린다.
// 모델: public/models/arch/<id>.glb (ARCH-2, 노드 body 바닥 1×1·높이 0..1 + roof 세로 미터 고정 y=h).
// 모델이 없는 ID는 절차적 플레이스홀더(박스 / 7·19 박공). 창·층은 셰이더에서 월드 좌표로 타일링(층고 3m·칸 3.3m) → 비균등 스케일에도 창 비율 유지.
import * as THREE from './three-ns.js';
import { loadGlbGeometries } from './glb-lite.js';

function geo(parts) {
  const P = [], N = [], C = [], R = [];
  for (const [g0, roof] of parts) {
    if (!g0) continue;
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color?.array;
    for (let i = 0; i < p.length; i += 3) {
      P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); R.push(roof);
      if (c) C.push(c[i], c[i + 1], c[i + 2]); else { const v = roof || n[i + 1] > 0.5 ? 0.8 : 1; C.push(v, v, v); } // 지붕 = 벽색 × 0.8 (추정)
    }
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  G.setAttribute('aRoof', new THREE.Float32BufferAttribute(R, 1));
  G.setAttribute('surfaceDetail', new THREE.Float32BufferAttribute(new Float32Array(R.length).fill(1e4), 1));
  return G;
}

function placeholder(gable) {
  const p = [...new THREE.BoxGeometry(1, gable ? 0.8 : 1, 1).translate(0, gable ? 0.4 : 0.5, 0).toNonIndexed().attributes.position.array];
  if (gable) p.push(-.5, .8, .5, .5, .8, .5, .5, 1, 0, -.5, .8, .5, .5, 1, 0, -.5, 1, 0, .5, .8, -.5, -.5, .8, -.5, -.5, 1, 0, .5, .8, -.5, -.5, 1, 0, .5, 1, 0,
    .5, .8, .5, .5, .8, -.5, .5, 1, 0, -.5, .8, -.5, -.5, .8, .5, -.5, 1, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return geo([[g, 0]]);
}

const VERT = /* glsl */`
{ vec3 aN = normalize( ( vec4( transformedNormal, 0.0 ) * viewMatrix ).xyz ); vR01N = aN;
  mat4 aM = modelMatrix * instanceMatrix; vec3 aW = ( aM * vec4( transformed, 1.0 ) ).xyz;
  vec2 aUv = aRoof > 0.5 || abs( aN.y ) > 0.5 ? vec2( 0.06 ) : vec2( dot( aW.xz, vec2( -aN.z, aN.x ) ) / 3.3, ( aW.y - aM[3].y - 1.2 ) / 3.0 );
  vMapUv = aUv;
  #ifdef USE_EMISSIVEMAP
  vEmissiveMapUv = aUv;
  #endif
  #ifdef USE_ROUGHNESSMAP
  vRoughnessMapUv = aUv;
  #endif
}`;

export function createArchPool({ root, mats, assetUrl, shadows, onModel }) {
  const pools = new Map(), models = new Map(), ph = {};
  let mapP = null, mat = null;
  const wall = mats.wall;
  return {
    slice(file) {
      mapP ||= Promise.all(['data/arch-map/index.json', 'data/arch-map/assignments.bin'].map((u, i) => fetch(assetUrl(u)).then(r => (i ? r.arrayBuffer() : r.json())))).catch(() => null);
      return mapP.then(m => { const e = m?.[0].chunks[file]; return e ? new Uint8Array(m[1], e.offset, e.count).slice() : null; });
    },
    flush(chunks) {
      if (!mat) {
        mat = wall.clone(); // 공유 벽 재질 훅(R01·Push7 외벽 셰이딩) 그대로 상속, 정점부만 인스턴스용으로 보강
        const ob = mat.onBeforeCompile;
        mat.onBeforeCompile = (s, r) => {
          ob?.call(mat, s, r);
          s.vertexShader = s.vertexShader
            .replace('#include <common>', '#include <common>\nattribute float aRoof;')
            .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif ( aRoof > 0.5 ) objectNormal.y *= length( instanceMatrix[1].xyz );')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nif ( aRoof > 0.5 ) transformed.y = 1.0 + transformed.y / length( instanceMatrix[1].xyz );')
            .replace('#include <fog_vertex>', '#include <fog_vertex>\n' + VERT);
        };
        mat.customProgramCacheKey = () => 'arch3-inst-v2';
      }
      const byKind = new Map();
      for (const a of chunks.values()) for (let o = 0; o < a.length; o += 12) {
        const id = a[o + 8];
        if (!models.has(id)) {
          models.set(id, null);
          loadGlbGeometries(assetUrl(`models/arch/${id}.glb`)).then(g => { if (g.body) { models.set(id, geo([[g.body, 0], [g.roof, 1]])); onModel(); } }).catch(() => {});
        }
        const k = models.get(id) ? id : id === 7 || id === 19 ? 'g' : 'b';
        (byKind.get(k) || byKind.set(k, []).get(k)).push(a, o);
      }
      for (const [k, im] of pools) if (!byKind.has(k)) im.visible = false;
      for (const [k, list] of byKind) {
        const n = list.length / 2;
        let im = pools.get(k);
        if (!im || im.instanceMatrix.count < n) {
          if (im) { root.remove(im); im.dispose(); }
          const cap = Math.ceil(n * 1.3) + 64;
          im = new THREE.InstancedMesh(typeof k === 'number' ? models.get(k) : (ph[k] ||= placeholder(k === 'g')), mat, cap);
          im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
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
      return { on: true, pools: v.length, models: v.filter(([k]) => typeof k === 'number').length, inst: v.reduce((t, [, m]) => t + m.count, 0) };
    },
  };
}
