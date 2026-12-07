// R04 서울 보도 거리 소품 팩 — 주요 교차로 코너·지하철역(출구) 인근 보도 스냅, 추가 Draw Call ≤ 3
//  1) bollards : 차량진입 억제용 볼라드(차콜 강관 + 반구 캡 + 재귀반사 띠) — 횡단보도 진입부 1.5m 간격 3기
//  2) fences   : 보행자 방호울타리 2m 패널(포스트·상하 레일·세로살 절개 셰이더 + 반사 명판) — 코너 뒤 연석선
//  3) fixtures : 지상식 소화전 + 가로수(은행나무) 보호판 — 한 InstancedMesh 에 두 형상을 병합하고
//                인스턴스 속성 aType 과 정점 속성 aPart 가 다르면 정점을 원점으로 접어(퇴화 삼각형) 한 Draw Call 로 분기
// 외부 텍스처/GLB 0 B (보호판 방사 슬롯·울타리 살은 절차 셰이더). 배치는 ./sidewalk-props-placement.js (three.js 비의존).
import * as THREE from '../three-ns.js';
import { InstancedBufferAttribute } from 'three';
import { pointInPoly } from '../streamer.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion, TIME_MACHINE_RECONSTRUCTIONS } from '../districts.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PANEL_LEN, GRATE_HALF, CANOPY_R, placeSidewalkProps } from './sidewalk-props-placement.js';

export { placeSidewalkProps };

// 재귀반사 띠는 전조등·가로등 빛을 되돌려 보내므로 노을/야간에 은은하게 밝아진다(근사)
const TOD_GLOW = { sunset: 0.6, night: 1 };
// 부재 종류(aKind): 0 도장 금속/일반, 1 재귀반사 띠, 2 울타리 세로살 면(절개), 3 주철 보호판(방사 슬롯), 4 수관(잎)
const K = { metal: 0, reflect: 1, bars: 2, grate: 3, leaf: 4 };
const MAX = { bollards: 1600, fences: 900, fixtures: 1160 };
const TREE_BASE_H = 8;

export function makeParts() {
  const parts = [];
  const add = (g, x, y, z, rgb, kind = K.metal, part = 0) => {
    g.translate(x, y, z);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3), kd = new Float32Array(n).fill(kind), pt = new Float32Array(n).fill(part);
    for (let i = 0; i < n * 3; i++) col[i] = rgb[i % 3];
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aKind', new THREE.BufferAttribute(kd, 1));
    g.setAttribute('aPart', new THREE.BufferAttribute(pt, 1));
    if (!g.index) {
      const indices = new Uint16Array(n);
      for (let i = 0; i < n; i++) indices[i] = i;
      g.setIndex(new THREE.BufferAttribute(indices, 1));
    }
    parts.push(g);
  };
  const merge = () => {
    const m = mergeGeometries(parts, false);
    parts.forEach(g => g.dispose());
    return m;
  };
  return { add, merge };
}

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
  const red = [0.62, 0.05, 0.04], cap = [0.55, 0.04, 0.03], brass = [0.55, 0.45, 0.2];
  add(new THREE.CylinderGeometry(0.2, 0.22, 0.06, 12), 0, 0.03, 0, [0.3, 0.3, 0.3], K.metal, 0);  // 베이스 플랜지
  add(new THREE.CylinderGeometry(0.13, 0.14, 0.95, 12), 0, (0.75 - 0.2) / 2, 0, red, K.metal, 0);  // 몸체(−0.2m 매립)
  add(new THREE.SphereGeometry(0.135, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.75, 0, cap, K.metal, 0);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 6), 0, 0.89, 0, brass, K.metal, 0);            // 개폐 나사
  for (const sx of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8).rotateZ(Math.PI / 2), sx * 0.17, 0.48, 0, red, K.metal, 0);
    add(new THREE.CylinderGeometry(0.058, 0.058, 0.03, 8).rotateZ(Math.PI / 2), sx * 0.235, 0.48, 0, brass, K.metal, 0);
  }
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8).rotateX(Math.PI / 2), 0, 0.42, -0.17, red, K.metal, 0);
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
  const leaf = [[0.2, 0.34, 0.11], [0.24, 0.39, 0.13], [0.18, 0.3, 0.1]];
  const blobs = [[0, 3.6, 0, 1.0, 0.9], [0.25, 4.5, 0.15, 0.95, 1.0], [-0.2, 5.4, -0.1, 0.8, 0.95], [0.1, 6.3, 0.1, 0.62, 0.85], [0, 7.1, 0, 0.4, 0.7]];
  blobs.forEach(([x, y, z, r, sy], i) => {
    const b = new THREE.IcosahedronGeometry(1, 1).scale(r * CANOPY_R, r * sy, r * CANOPY_R);
    add(b, x * CANOPY_R * 0.5, y, z * CANOPY_R * 0.5, leaf[i % 3], K.leaf, 1);
  });
  return merge();
}

// ext = { color, pbr, emissive } GLSL 확장 훅(R05 공원 소품이 같은 aKind/aType 배관을 재사용). 빈 훅이면 R04 셰이더와 동일.
export function buildMaterial(uGlow, ext = {}) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.35 });
  mat.onBeforeCompile = shader => {
    shader.uniforms.uGlow = uGlow;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aKind;
attribute float aPart;
#ifdef USE_INSTANCING
attribute float aType;
#endif
varying float vKind;
varying vec2 vPropUv;
varying vec3 vPropPos;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vKind = aKind;
vPropUv = uv;
vPropPos = position;
#ifdef USE_INSTANCING
if (abs(aPart - aType) > 0.5) transformed = vec3(0.0);
#endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uGlow;
varying float vKind;
varying vec2 vPropUv;
varying vec3 vPropPos;
float isKind(float k) { return 1.0 - step(0.5, abs(vKind - k)); }`)
      // 울타리 세로살: 패널 면을 2m당 22살로 절개(살 폭 ~3cm), 상하 2cm 띠는 남김
      // 주철 보호판: 중앙 수간 구멍 + 방사 슬롯 + 동심 링 — 슬롯은 토양(어두움)이 보임
      // 잎: 정점 위치 기반 저주파 명암으로 덩어리감
      .replace('#include <color_fragment>', `#include <color_fragment>
if (isKind(2.0) > 0.5 && fract(vPropUv.x * 22.0) > 0.34 && vPropUv.y > 0.03 && vPropUv.y < 0.97) discard;
if (isKind(3.0) > 0.5) {
  vec2 q = vPropPos.xz;
  float r = length(q);
  if (r < 0.2) discard;
  float spokes = step(0.55, fract(atan(q.y, q.x) * 3.8197));
  float rings = step(0.22, fract(r * 14.0));
  float slot = spokes * rings * step(r, 0.56);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.04, 0.03), slot);
}
if (isKind(4.0) > 0.5) diffuseColor.rgb *= 0.82 + 0.3 * sin(vPropPos.x * 5.1 + vPropPos.y * 3.7 + vPropPos.z * 4.3);
${ext.color || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.3, isKind(1.0));
roughnessFactor = mix(roughnessFactor, 0.85, isKind(3.0) + isKind(4.0));`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor = mix(metalnessFactor, 0.0, isKind(4.0) + isKind(1.0));
${ext.pbr || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += vColor.rgb * (0.9 * uGlow) * isKind(1.0);
${ext.emissive || ''}`);
  };
  mat.customProgramCacheKey = () => JSON.stringify(ext);
  return mat;
}

export function createSidewalkProps({
  scene, manifest, heightAt, coverAt, streamer, coll, isLowSpec,
  streetlights = null, busStops = null, getHubs = () => null,
}) {
  const { lat, lon, kx, kz } = manifest.origin;
  const toX = value => (value - lon) * kx;
  const toZ = value => (lat - value) * kz;
  const landmarks = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
  const campuses = (manifest.zones || []).map(zone => zone.poly).filter(poly => poly?.length >= 6);
  const gates = TIME_MACHINE_RECONSTRUCTIONS.map(g => ({ x: toX(g.lon), z: toZ(g.lat) }));
  const uGlow = { value: 0 };
  const mat = buildMaterial(uGlow);
  const geos = [buildBollardGeometry(), buildFenceGeometry(), buildFixtureGeometry()];
  const mk = (geo, cap, name) => {
    const m = new THREE.InstancedMesh(geo, mat, cap);
    m.name = name;
    m.count = 0;
    m.receiveShadow = true;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(m);
    return m;
  };
  const bollards = mk(geos[0], MAX.bollards, 'sidewalk-bollards');
  const fences = mk(geos[1], MAX.fences, 'sidewalk-fences');
  const fixtures = mk(geos[2], MAX.fixtures, 'sidewalk-fixtures');
  const typeAttr = new InstancedBufferAttribute(new Float32Array(MAX.fixtures), 1);
  typeAttr.setUsage(THREE.DynamicDrawUsage);
  geos[2].setAttribute('aType', typeAttr);

  const matrix = new THREE.Matrix4(), probe = { x: 0, z: 0 };
  const pos = new THREE.Vector3(), scl = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  let bx, bz, lastCommit, lastLampVersion, lastStops;
  const lastExits = [];
  let sinceRebuild = Infinity, disposed = false, radius = 0;
  let placed = { bollards: [], fences: [], hydrants: [], trees: [] };
  const isBlocked = (x, z) => {
    if (!streamer.hasTerrainAt(x, z) ||
        landmarks.some(l => inHeroLandmarkExclusion(l, x, z, 0.3)) ||
        campuses.some(poly => pointInPoly(x, z, poly)) ||
        gates.some(g => Math.abs(x - g.x) < 14 && Math.abs(z - g.z) < 6)) return true;
    probe.x = x;
    probe.z = z;
    return !!coll.push(probe, 0.3);
  };

  // 기존 보도 시설: 가로등 폴, 버스 쉘터(차양 + 앞 승하차 구역 + 표지 폴), 지하철 출구 캐노피·토템
  function collectAvoid(hubs) {
    const avoid = [];
    for (const l of streetlights?.lamps || []) avoid.push({ x: l.x, z: l.z, r: 0.3 });
    for (const s of busStops?.stops || []) {
      const ux = Math.cos(s.yaw), uz = -Math.sin(s.yaw), nx = Math.sin(s.yaw), nz = Math.cos(s.yaw);
      for (let u = -4.5; u <= 6.01; u += 1.5) {
        avoid.push({ x: s.x + ux * u, z: s.z + uz * u, r: 1.0 });
        avoid.push({ x: s.x + ux * u - nx * 1.5, z: s.z + uz * u - nz * 1.5, r: 1.0 });
      }
      if (Number.isFinite(s.sx)) avoid.push({ x: s.sx, z: s.sz, r: 0.5 });
    }
    for (const h of hubs) {
      if (Number.isFinite(h.exitX) && (h.exitX || h.exitZ)) avoid.push({ x: h.exitX, z: h.exitZ, r: 3.5 });
      if (Number.isFinite(h.totemX) && (h.totemX || h.totemZ)) avoid.push({ x: h.totemX, z: h.totemZ, r: 0.6 });
    }
    return avoid;
  }

  function rebuild(x, z, hubsRaw) {
    const hubs = [];
    for (const h of hubsRaw) {
      if (Number.isFinite(h.x) && Number.isFinite(h.z)) hubs.push(h);
      if (Number.isFinite(h.exitX) && (h.exitX || h.exitZ)) hubs.push({ x: h.exitX, z: h.exitZ });
    }
    placed = placeSidewalkProps({
      roads: streamer.roadWaysAround(x, z, radius + 60), cx: x, cz: z, R: radius,
      heightAt, coverAt, isBlocked, avoid: collectAvoid(hubsRaw), hubs,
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
    for (const m of [bollards, fences, fixtures]) {
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
      m.visible = m.count > 0;
    }
    lastExits.length = 0;
    for (const h of hubsRaw) lastExits.push(h.exitX, h.exitZ, h.totemX, h.totemZ);
    bx = x;
    bz = z;
  }

  function update(dt, p, tod) {
    if (disposed || !p) return;
    const nextRadius = isLowSpec() ? 200 : 340;
    const commit = streamer.committedCount, lampVersion = streetlights?.version, stops = busStops?.stops;
    const hubs = getHubs() || [];
    const exitsChanged = hubs.length * 4 !== lastExits.length || hubs.some((h, i) => {
      const n = i * 4;
      return h.exitX !== lastExits[n] || h.exitZ !== lastExits[n + 1] ||
        h.totemX !== lastExits[n + 2] || h.totemZ !== lastExits[n + 3];
    });
    sinceRebuild += dt;
    const moved = nextRadius !== radius || !(Math.hypot(p.x - bx, p.z - bz) < 90);
    const dirty = lampVersion !== lastLampVersion || stops !== lastStops || exitsChanged || commit !== lastCommit;
    if (moved || (dirty && sinceRebuild >= 1.5)) {
      lastCommit = commit;
      lastLampVersion = lampVersion;
      lastStops = stops;
      sinceRebuild = 0;
      radius = nextRadius;
      rebuild(p.x, p.z, hubs);
    }
    const target = TOD_GLOW[tod] || 0;
    uGlow.value += (target - uGlow.value) * (1 - Math.exp(-1.5 * dt));
    if (Math.abs(target - uGlow.value) < 1e-3) uGlow.value = target;
  }

  return {
    bollards, fences, fixtures, update,
    get placed() { return placed; },
    get glow() { return uGlow.value; },
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(bollards, fences, fixtures);
      for (const m of [bollards, fences, fixtures]) {
        m.dispose();
        m.count = 0;
        m.visible = false;
      }
      geos.forEach(g => g.dispose());
      mat.dispose();
      placed = { bollards: [], fences: [], hydrants: [], trees: [] };
    },
  };
}
