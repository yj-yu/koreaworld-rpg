// 서울 보도 거리 소품 팩, 주요 교차로 코너,지하철역(출구) 인근 보도 스냅, 추가 Draw Call ≤ 3
//  1) bollards : 차량진입 억제용 볼라드(차콜 강관 + 반구 캡 + 재귀반사 띠), 횡단보도 진입부 1.5m 간격 3기
//  2) fences   : 보행자 방호울타리 2m 패널(포스트,상하 레일,세로살 절개 셰이더 + 반사 명판), 코너 뒤 연석선
//  3) fixtures : 지상식 소화전 + 가로수(은행나무) 보호판, 한 InstancedMesh 에 두 형상을 병합하고
//                인스턴스 속성 aType 과 정점 속성 aPart 가 다르면 정점을 원점으로 접어(퇴화 삼각형) 한 Draw Call 로 분기
// 외부 텍스처/GLB 0 B (보호판 방사 슬롯,울타리 살은 절차 셰이더). 배치는 ./sidewalk-props-placement.js (three.js 비의존).
import * as THREE from '../three-ns.js';
import { IcosahedronGeometry } from 'three';
import { makeBlocker, instanced, typeAttribute, commit, disposeAll, glowStep, rebuildGate, makeParts, facilityAvoid } from './prop-kit.js';
import { PANEL_LEN, GRATE_HALF, CANOPY_R, placeSidewalkProps } from './sidewalk-props-placement.js';
import { treeSeason } from '../season.js';
import { SWAY_U, SWAY_HEAD, SWAY_GLSL_M } from '../tree-wind.js';

export { placeSidewalkProps, makeParts };

// 재귀반사 띠는 전조등,가로등 빛을 되돌려 보내므로 노을/야간에 은은하게 밝아진다(근사, prop-kit TOD_GLOW)
// 부재 종류(aKind): 0 도장 금속/일반, 1 재귀반사 띠, 2 울타리 세로살 면(절개), 3 주철 보호판(방사 슬롯), 4 수관(잎)
const K = { metal: 0, reflect: 1, bars: 2, grate: 3, hyd: 10, leaf: 4 }; // 10 소화전 도장(바램,벗겨짐,녹; park-props 가 5~9 사용)
const MAX = { bollards: 1600, fences: 900, fixtures: 1160 };
const TREE_BASE_H = 8;

// 로컬 y=0 = 보도 상면, 매립 스커트로 경사 보도에서도 뜨지 않음
function buildBollardGeometry() {
  const { add, merge } = makeParts();
  const body = [0.17, 0.18, 0.19], band = [0.92, 0.78, 0.12];
  add(new THREE.CylinderGeometry(0.1, 0.11, 1.25, 12), 0, (0.9 - 0.35) / 2, 0, body);         // 강관(−0.35m 매립)
  add(new THREE.SphereGeometry(0.1, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.9, 0, body);  // 반구 캡
  add(new THREE.CylinderGeometry(0.104, 0.104, 0.07, 12, 1, true), 0, 0.74, 0, band, K.reflect);
  add(new THREE.CylinderGeometry(0.104, 0.104, 0.04, 12, 1, true), 0, 0.64, 0, band, K.reflect);
  add(new THREE.CylinderGeometry(0.15, 0.16, 0.04, 12), 0, 0.02, 0, [0.3, 0.3, 0.3]);         // 바닥 플랜지
  return merge();
}

// 로컬 +X = 패널 길이(2m), −Z = 차도
function buildFenceGeometry() {
  const { add, merge } = makeParts();
  const paint = [0.13, 0.19, 0.16], H = 1.0;
  for (const x of [-PANEL_LEN / 2 + 0.03, PANEL_LEN / 2 - 0.03]) add(new THREE.BoxGeometry(0.06, H + 0.3, 0.06), x, (H - 0.3) / 2, 0, paint);
  add(new THREE.BoxGeometry(PANEL_LEN, 0.06, 0.05), 0, H - 0.04, 0, paint);   // 상부 레일
  add(new THREE.BoxGeometry(PANEL_LEN, 0.05, 0.04), 0, 0.14, 0, paint);       // 하부 레일
  add(new THREE.BoxGeometry(PANEL_LEN - 0.12, H - 0.25, 0.02), 0, 0.14 + (H - 0.25) / 2, 0, paint, K.bars);
  // 차도 쪽 반사 명판(야간 시인성)
  add(new THREE.BoxGeometry(0.3, 0.08, 0.012), 0, H - 0.14, -0.035, [0.95, 0.95, 0.9], K.reflect);
  return merge();
}

// part 0 = 지상식 소화전(토출구 −Z = 차도), part 1 = 가로수 보호판 + 은행나무(인스턴스 y 스케일 = 수고/8m)
function buildFixtureGeometry() {
  const { add, merge } = makeParts();
  const red = [0.62, 0.05, 0.04], cap = [0.55, 0.04, 0.03], brass = [0.4, 0.33, 0.17]; // 마개: 손때 묻은 어두운 황동
  add(new THREE.CylinderGeometry(0.2, 0.22, 0.06, 12), 0, 0.03, 0, [0.3, 0.3, 0.3], K.hyd, 0);  // 베이스 플랜지
  add(new THREE.CylinderGeometry(0.13, 0.14, 0.95, 12), 0, (0.75 - 0.2) / 2, 0, red, K.hyd, 0);  // 몸체(−0.2m 매립)
  add(new THREE.SphereGeometry(0.135, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.75, 0, cap, K.hyd, 0);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 6), 0, 0.89, 0, brass, K.metal, 0);            // 개폐 나사
  for (const sx of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8).rotateZ(Math.PI / 2), sx * 0.17, 0.48, 0, red, K.hyd, 0);
    add(new THREE.CylinderGeometry(0.058, 0.058, 0.03, 8).rotateZ(Math.PI / 2), sx * 0.235, 0.48, 0, brass, K.metal, 0);
  }
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8).rotateX(Math.PI / 2), 0, 0.42, -0.17, red, K.hyd, 0);
  add(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 8).rotateX(Math.PI / 2), 0, 0.42, -0.24, brass, K.metal, 0);
  add(new THREE.CylinderGeometry(0.142, 0.142, 0.05, 12, 1, true), 0, 0.64, 0, [0.95, 0.95, 0.92], K.reflect, 0);

  // 보호판: 1.2m 각 주철 격자판 + 테두리 앵글 / 수간 / 수관(은행나무: 좁고 높은 원추형 다단 덩어리)
  const g = GRATE_HALF;
  add(new THREE.BoxGeometry(g * 2, 0.025, g * 2), 0, 0.012, 0, [0.16, 0.15, 0.14], K.grate, 1);
  for (const [w, d, x, z] of [[g * 2 + 0.06, 0.03, 0, g + 0.015], [g * 2 + 0.06, 0.03, 0, -g - 0.015], [0.03, g * 2, g + 0.015, 0], [0.03, g * 2, -g - 0.015, 0]]) {
    add(new THREE.BoxGeometry(w, 0.03, d), x, 0.015, z, [0.24, 0.24, 0.23], K.metal, 1);
  }
  const bark = [0.24, 0.2, 0.16];
  add(new THREE.CylinderGeometry(0.08, 0.13, 3.6, 7), 0, 3.6 / 2 - 0.1, 0, bark, K.metal, 1);
  add(new THREE.CylinderGeometry(0.03, 0.06, 1.6, 5).rotateZ(0.5), 0.3, 3.8, 0, bark, K.metal, 1);
  add(new THREE.CylinderGeometry(0.03, 0.06, 1.6, 5).rotateZ(-0.45).rotateY(1.9), -0.15, 4.0, 0.25, bark, K.metal, 1);
  // 은행나무 철 (../season.js, 추정): 봄 연두, 단풍철 노랑, 겨울엔 잎 덩어리 대신 위로 뻗은 가지
  const sz = treeSeason(), au = sz.k === 'autumn' ? sz.a : 0;
  const leaf = sz.k === 'spring' ? [[0.32, 0.46, 0.12], [0.36, 0.5, 0.14], [0.28, 0.42, 0.1]]
    : [[0.2, 0.34, 0.11], [0.24, 0.39, 0.13], [0.18, 0.3, 0.1]].map(([r, g, b], i) => [r + (0.62 + i * 0.04 - r) * au, g + (0.44 + i * 0.03 - g) * au, b + (0.03 - b) * au]);
  if (sz.k === 'bare') {
    for (const [l, rz, ry, x, y, z] of [[2.2, 0.28, 0, 0.12, 4.6, 0], [2, -0.3, 2.1, -0.1, 4.9, 0.08], [1.8, 0.24, 4.2, 0.05, 5.6, -0.1], [1.5, -0.2, 1, -0.06, 6.3, 0.05], [1.1, 0.12, 3.3, 0.03, 6.9, 0]]) {
      add(new THREE.CylinderGeometry(0.018, 0.045, l, 5).rotateZ(rz).rotateY(ry), x, y, z, bark, K.metal, 1);
    }
    add(new THREE.CylinderGeometry(0.03, 0.07, 3.8, 6), 0, 5.4, 0, bark, K.metal, 1); // 곧게 선 원줄기 윗부분
    return merge();
  }
  const blobs = [[0, 3.6, 0, 1.0, 0.9], [0.25, 4.5, 0.15, 0.95, 1.0], [-0.2, 5.4, -0.1, 0.8, 0.95], [0.1, 6.3, 0.1, 0.62, 0.85], [0, 7.1, 0, 0.4, 0.7]];
  blobs.forEach(([x, y, z, r, sy], i) => {
    const b = new IcosahedronGeometry(1, 1).scale(r * CANOPY_R, r * sy, r * CANOPY_R);
    add(b, x * CANOPY_R * 0.5, y, z * CANOPY_R * 0.5, leaf[i % 3], K.leaf, 1);
  });
  return merge();
}

// ext = { color, pbr, emissive } GLSL 확장 훅(R05 공원 소품이 같은 aKind/aType 배관을 재사용). 빈 훅이면 셰이더와 동일.
export function buildMaterial(uGlow, ext = {}) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.35 });
  mat.defaultAttributeValues = { aType: [0] };
  mat.onBeforeCompile = shader => {
    shader.uniforms.uGlow = uGlow;
    Object.assign(shader.uniforms, SWAY_U); // 가로수 잎이 바람에 흔들림 (../tree-wind.js)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aKind;
attribute float aPart;
#ifdef USE_INSTANCING
attribute float aType;
#endif
varying float vKind;
varying vec2 vPropUv;
varying vec3 vPropPos;
${SWAY_HEAD}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vKind=aKind;
vPropUv=uv;
vPropPos=position;
#ifdef USE_INSTANCING
if(abs(aPart-aType)>.5)transformed=vec3(0.);
#endif
${SWAY_GLSL_M}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
uniform float uGlow;
varying float vKind;
varying vec2 vPropUv;
varying vec3 vPropPos;
float isKind(float k){return 1.-step(.5,abs(vKind-k));}`)
      // 울타리 세로살: 패널 면을 2m당 22살로 절개(살 폭 ~3cm), 상하 2cm 띠는 남김
      // 주철 보호판: 중앙 수간 구멍 + 방사 슬롯 + 동심 링, 슬롯은 토양(어두움)이 보임
      // 잎: 정점 위치 기반 저주파 명암으로 덩어리감
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
if(isKind(2.)>.5&&fract(vPropUv.x*22.)>.34&&vPropUv.y>.03&&vPropUv.y<.97)discard;
if(isKind(3.)>.5){
vec2 q=vPropPos.xz;
float r=length(q);
if(r<.2)discard;
float spokes=step(.55,fract(atan(q.y,q.x)*3.8197));
float rings=step(.22,fract(r*14.));
float slot=spokes*rings*step(r,.56);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.04,.03),slot);
}
if(isKind(4.)>.5)diffuseColor.rgb*=.82+.3*sin(vPropPos.x*5.1+vPropPos.y*3.7+vPropPos.z*4.3);
if(isKind(10.)>.5){
vec3 hp=vPropPos*vec3(23.,11.,23.);float hn=fract(sin(dot(floor(hp),vec3(12.9898,78.233,37.719)))*43758.5453);
float hs=fract(sin(dot(floor(vPropPos*61.),vec3(12.9898,78.233,37.719)))*43758.5453);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.25,2.4,2.2)+vec3(.04,0.,0.),.35*smoothstep(.2,.8,vPropPos.y)*(.6+.4*hn));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.09,.07),step(.93,hs)*.85);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.12,.06),(1.-smoothstep(.0,.16,vPropPos.y))*(.5+.4*hn));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.15,.07),step(.82,hn)*(1.-smoothstep(.2,.46,vPropPos.y))*.6);
}
` + (ext.color || ''))
      .replace('#include <roughnessmap_fragment>', /* glsl */ `#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.3,isKind(1.));
roughnessFactor=mix(roughnessFactor,.85,isKind(3.)+isKind(4.));
roughnessFactor=mix(roughnessFactor,.68,isKind(10.));`)
      .replace('#include <metalnessmap_fragment>', /* glsl */ `#include <metalnessmap_fragment>
metalnessFactor=mix(metalnessFactor,0.,isKind(4.)+isKind(1.)+isKind(10.));
` + (ext.pbr || ''))
      .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
totalEmissiveRadiance+=vColor.rgb*(.9*uGlow)*isKind(1.);
` + (ext.emissive || ''));
  };
  mat.customProgramCacheKey = () => JSON.stringify(ext);
  return mat;
}

export function createSidewalkProps({
  scene, manifest, heightAt, coverAt, streamer, coll, isLowSpec,
  streetlights = null, busStops = null, getHubs = () => null, treeClear = [],
}) {
  const uGlow = { value: 0 };
  const mat = buildMaterial(uGlow);
  const geos = [buildBollardGeometry(), buildFenceGeometry(), buildFixtureGeometry()];
  const mk = (geo, cap, name) => instanced(scene, geo, mat, cap, name);
  const bollards = mk(geos[0], MAX.bollards, 'sidewalk-bollards');
  const fences = mk(geos[1], MAX.fences, 'sidewalk-fences');
  const fixtures = mk(geos[2], MAX.fixtures, 'sidewalk-fixtures');
  const typeAttr = typeAttribute(geos[2], MAX.fixtures);

  const matrix = new THREE.Matrix4();
  const pos = new THREE.Vector3(), scl = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const gate = rebuildGate(isLowSpec, [200, 340], 90, 1.5);
  let disposed = false, version = 0;
  let placed = { bollards: [], fences: [], hydrants: [], trees: [] };
  const isBlocked = makeBlocker(manifest, streamer, coll, 0.3);

  function rebuild(x, z, radius, hubsRaw) {
    const hubs = [];
    for (const h of hubsRaw) {
      if (Number.isFinite(h.x) && Number.isFinite(h.z)) hubs.push(h);
      if (Number.isFinite(h.exitX) && (h.exitX || h.exitZ)) hubs.push({ x: h.exitX, z: h.exitZ });
    }
    placed = placeSidewalkProps({
      roads: streamer.roadWaysAround(x, z, radius + 60), cx: x, cz: z, R: radius,
      heightAt, coverAt, isBlocked, avoid: facilityAvoid(streetlights, busStops, hubsRaw), hubs, treeClear,
      max: { bollards: MAX.bollards, fences: MAX.fences, hydrants: 260, trees: MAX.fixtures - 260 },
    });
    placed.bollards.forEach((p, i) => bollards.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z)));
    placed.fences.forEach((p, i) => {
      q.setFromAxisAngle(up, p.yaw);
      fences.setMatrixAt(i, matrix.compose(pos.set(p.x, p.y, p.z), q, scl.set(p.len / PANEL_LEN, 1, 1)));
    });
    let n = 0;
    for (const p of placed.hydrants) {
      fixtures.setMatrixAt(n, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z));
      typeAttr.array[n++] = 0;
    }
    for (const p of placed.trees) {
      q.setFromAxisAngle(up, p.yaw);
      fixtures.setMatrixAt(n, matrix.compose(pos.set(p.x, p.y, p.z), q, scl.set(1, p.h / TREE_BASE_H, 1)));
      typeAttr.array[n++] = 1;
    }
    bollards.count = placed.bollards.length;
    fences.count = placed.fences.length;
    fixtures.count = n;
    typeAttr.needsUpdate = true;
    commit([bollards, fences, fixtures]);
    version++;
  }

  function update(dt, p, tod) {
    if (disposed || !p) return;
    const hubs = getHubs() || [];
    const keys = [streamer.committedCount, streetlights?.version, busStops?.stops, globalThis.__koopGates?.version];
    for (const h of hubs) keys.push(h.exitX, h.exitZ, h.totemX, h.totemZ);
    const r = gate.tick(dt, p, keys);
    if (r) rebuild(p.x, p.z, r, hubs);
    glowStep(uGlow, tod, dt);
  }

  return {
    bollards, fences, fixtures, update,
    get placed() { return placed; },
    // 따릉이 등 후속 보도 시설이 소품 위치를 피하도록 배치 버전 공개
    get version() { return version; },
    get glow() { return uGlow.value; },
    dispose() {
      if (disposed) return;
      disposed = true;
      disposeAll(scene, [bollards, fences, fixtures], [...geos, mat]);
      version++;
      placed = { bollards: [], fences: [], hydrants: [], trees: [] };
    },
  };
}
