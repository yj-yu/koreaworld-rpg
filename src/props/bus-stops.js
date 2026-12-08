// R03 서울 버스정류장 쉘터 + BIS 안내판 — traffic busStops(53) 연동 보도 정렬, 추가 Draw Call ≤ 2
//  1) shelters : 기둥·캔틸레버 지붕·강화유리 후면/측면·벤치·시티라이트 광고판·BIS LED·정류소 표지 폴 병합 InstancedMesh
//                (aKind 정점 속성으로 유리 반사 / 캐노피 LED / BIS 앰버 도트 / 백라이트 패널 발광을 단일 머티리얼에서 분기)
//  2) pools    : 캐노피 하부 조명이 보도에 떨어지는 광원 풀(가산 혼합, DEM 경사 정렬) — 노을/야간에만 visible
// 외부 텍스처/GLB 0 B. 배치는 ./bus-stop-placement.js (three.js 비의존).
import * as THREE from '../three-ns.js';
import { makeBlocker, instanced, commit, disposeAll, glowStep, rebuildGate, makeParts, poolGeometry, poolMaterial, poolAligner } from './prop-kit.js';
import { SHELTER_LEN, SHELTER_DEPTH, SIGN_DX, SIGN_DV, SIDEWALK_LIFT, stopAnchors, placeBusStops } from './bus-stop-placement.js';

export { stopAnchors, placeBusStops };

// 캐노피 하부 LED 라인(약 5000K, 선형)
const CANOPY_LED = [1.0, 0.9, 0.78];
// 부재 종류(aKind): 0 금속/도장, 1 강화유리, 2 캐노피 LED, 3 BIS LED 표시면, 4 백라이트 패널(광고·정류소명)
const K = { frame: 0, glass: 1, led: 2, bis: 3, panel: 4 };
const POOL_SCALE = [SHELTER_LEN * 0.45, SHELTER_DEPTH * 0.4];
const POOL_GRID = [-1, 0, 1].flatMap(u => [-1, 0, 1].map(v => [u, v]));

// 로컬 +X = 버스 진행 방향, −Z = 차도(승차면), +Z = 후면(건물 쪽), y=0 = 보도 상면
function buildShelterGeometry() {
  const frame = [0.2, 0.21, 0.23], steel = [0.58, 0.6, 0.62], glass = [0.42, 0.5, 0.52];
  const roof = [0.15, 0.16, 0.18], navy = [0.04, 0.16, 0.42], white = [0.9, 0.91, 0.9];
  const { add, merge } = makeParts();
  const H = 2.62, back = SHELTER_DEPTH / 2 - 0.12, front = -SHELTER_DEPTH / 2;
  // 후면 기둥 4개(−0.45m 매립 스커트) — 앞면은 캔틸레버로 개방(휠체어 승하차)
  for (const x of [-3.55, -1.2, 1.2, 3.55]) add(new THREE.BoxGeometry(0.1, H + 0.45, 0.1), x, (H - 0.45) / 2, back, frame);
  // 지붕: 경사 캐노피 슬래브 + 앞 처마(정류소명 백라이트 밴드) + 하부 LED 라인 2줄
  add(new THREE.BoxGeometry(SHELTER_LEN + 0.3, 0.12, SHELTER_DEPTH + 0.35).rotateX(-0.05), 0, H + 0.05, -0.1, roof);
  add(new THREE.BoxGeometry(SHELTER_LEN + 0.3, 0.24, 0.05), 0, H + 0.02, front - 0.3, navy);
  add(new THREE.BoxGeometry(2.6, 0.13, 0.02), 0, H + 0.02, front - 0.335, white, K.panel);
  for (const z of [-0.45, 0.25]) add(new THREE.BoxGeometry(SHELTER_LEN - 0.6, 0.025, 0.09), 0, H - 0.03, z, CANOPY_LED, K.led);
  // 강화유리 후면(상·하 2분할 + 중간 프레임 레일) · 상류 측면 유리
  add(new THREE.BoxGeometry(SHELTER_LEN - 0.2, 1.05, 0.025), 0, 0.72, back, glass, K.glass);
  add(new THREE.BoxGeometry(SHELTER_LEN - 0.2, 0.95, 0.025), 0, 1.86, back, glass, K.glass);
  add(new THREE.BoxGeometry(SHELTER_LEN - 0.2, 0.06, 0.06), 0, 1.3, back, frame);
  add(new THREE.BoxGeometry(SHELTER_LEN - 0.2, 0.06, 0.06), 0, 2.36, back, frame);
  add(new THREE.BoxGeometry(0.025, 1.95, SHELTER_DEPTH * 0.62), 3.55, 1.27, back - SHELTER_DEPTH * 0.31, glass, K.glass);
  // 하류(앞문) 끝 시티라이트 광고·노선도 패널: 프레임 박스 + 양면 백라이트
  add(new THREE.BoxGeometry(0.2, 2.0, 1.28), -3.68, 1.12, back - 0.62, frame);
  add(new THREE.BoxGeometry(0.22, 1.72, 1.06), -3.68, 1.16, back - 0.62, white, K.panel);
  // 스테인리스 벤치(좌판 + 등받이 + 다리 3)
  add(new THREE.BoxGeometry(3.4, 0.05, 0.4), 0.3, 0.46, back - 0.32, steel);
  add(new THREE.BoxGeometry(3.4, 0.3, 0.04), 0.3, 0.72, back - 0.1, steel);
  for (const x of [-1.3, 0.3, 1.9]) add(new THREE.BoxGeometry(0.05, 0.46, 0.34), x, 0.22, back - 0.3, frame);
  // 캐노피 매달림 BIS(버스도착안내 단말기): 하우징 + 양면 LED 도트면 + 행거 2
  add(new THREE.BoxGeometry(1.7, 0.46, 0.14), 0.6, 2.18, front + 0.38, frame);
  add(new THREE.BoxGeometry(1.56, 0.34, 0.16), 0.6, 2.18, front + 0.38, [0.03, 0.025, 0.02], K.bis);
  for (const x of [0.0, 1.2]) add(new THREE.BoxGeometry(0.03, 0.3, 0.03), x, 2.52, front + 0.38, frame);
  // 정류소 표지 폴(하류 바깥, 연석 쪽): 강관 + 청색 표지판 + 정류소명 백라이트 + 소형 BIS
  const sx = SIGN_DX, sz = front + SIGN_DV;
  add(new THREE.CylinderGeometry(0.045, 0.055, 3.4, 8), sx, 1.25, sz, steel);
  add(new THREE.BoxGeometry(0.62, 0.62, 0.05), sx, 2.92, sz, navy);
  add(new THREE.BoxGeometry(0.5, 0.16, 0.06), sx, 3.04, sz, white, K.panel);
  add(new THREE.BoxGeometry(0.62, 0.36, 0.12), sx, 2.28, sz, frame);
  add(new THREE.BoxGeometry(0.54, 0.26, 0.13), sx, 2.28, sz, [0.03, 0.025, 0.02], K.bis);
  return merge();
}

function buildShelterMaterial(uGlow, uTime) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.45 });
  mat.onBeforeCompile = shader => {
    shader.uniforms.uGlow = uGlow;
    shader.uniforms.uTime = uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aKind;\nvarying float vKind;\nvarying vec2 vBisUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = aKind;\nvBisUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uGlow;
uniform float uTime;
varying float vKind;
varying vec2 vBisUv;
float isKind(float k) { return 1.0 - step(0.5, abs(vKind - k)); }
float bisHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`)
      // 강화유리: 매끈한 저금속 반사 / 도장 프레임은 기본값
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.06, isKind(1.0));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.15, isKind(1.0));')
      // BIS: 48×8 앰버 LED 도트 매트릭스, 2줄(노선번호·도착 예정) 의사 문자열이 4초마다 갱신 (GLSL 주석은 번들에 남으므로 JS 주석으로)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (isKind(3.0) > 0.5) {
  vec2 g = vec2(vBisUv.x * 48.0, vBisUv.y * 8.0);
  vec2 cell = floor(g);
  float dotMask = 1.0 - smoothstep(0.22, 0.4, length(fract(g) - 0.5));
  float line = step(0.5, cell.y) * step(cell.y, 3.5) + step(4.5, cell.y) * step(cell.y, 6.5);
  float gap = step(4.5, mod(cell.x, 6.0));
  float lit = step(0.42, bisHash(cell + floor(uTime * 0.25) * vec2(7.0, 3.0))) * dotMask * line * (1.0 - gap);
  vec3 bisCol = mix(vec3(1.0, 0.18, 0.04), vec3(1.0, 0.56, 0.06), step(4.5, cell.y));
  totalEmissiveRadiance += bisCol * lit * (1.1 + 1.6 * uGlow);
}
  totalEmissiveRadiance += vec3(${CANOPY_LED.map(v => (v * 6).toFixed(2)).join(', ')}) * uGlow * isKind(2.0);
  totalEmissiveRadiance += vColor.rgb * (0.08 + 1.35 * uGlow) * isKind(4.0);
`);
  };
  return mat;
}

export function createBusStops({ scene, manifest, graph, heightAt, coverAt, streamer, coll, isLowSpec, streetlights = null }) {
  const anchors = stopAnchors(graph);
  const maxCount = Math.max(1, anchors.length);
  const uGlow = { value: 0 }, uTime = { value: 0 };
  const geo = buildShelterGeometry();
  const mat = buildShelterMaterial(uGlow, uTime);
  const shelters = instanced(scene, geo, mat, maxCount, 'bus-stops');

  const poolGeo = poolGeometry();
  // 직선 LED 라인 배광: 길이 방향은 넓게, 깊이 방향은 캐노피 밖으로 빠르게 감쇠
  const poolMat = poolMaterial(uGlow, CANOPY_LED, 0.3, 'float f=(1.-smoothstep(.55,1.,abs(vP.x)))*(1.-smoothstep(.25,1.,abs(vP.y)));if(f<=0.)discard;');
  const pools = instanced(scene, poolGeo, poolMat, maxCount, 'bus-stop-pools');
  pools.renderOrder = 2;
  pools.receiveShadow = false;

  const matrix = new THREE.Matrix4();
  const align = poolAligner(streamer, heightAt, coverAt);
  let placed = [], disposed = false;
  // 가로등 버전 변화는 쿨다운 없이 즉시 리빌드(eager)
  const gate = rebuildGate(isLowSpec, [280, 420], 110, 0.5, [1]);
  const isBlocked = makeBlocker(manifest, streamer, coll, 0.45, () => 0.45);

  // 쉘터 발자국 안에서만 풀을 깔고 지형 꺾임은 생략
  const poolMatrix = p => align(matrix, p.x, p.z, p.yaw, 1, SIDEWALK_LIFT[p.c], 0.03, POOL_GRID, POOL_SCALE[0], POOL_SCALE[1], 0.08);

  function rebuild(x, z, radius, lowSpec) {
    placed = placeBusStops({
      anchors, roads: streamer.roadWaysAround(x, z, radius + 60), cx: x, cz: z, R: radius,
      heightAt, coverAt, isBlocked, avoid: streetlights?.lamps || [],
    });
    let poolCount = 0;
    placed.forEach((p, i) => {
      shelters.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z));
      const pool = lowSpec ? null : poolMatrix(p);
      if (pool) pools.setMatrixAt(poolCount++, pool);
    });
    shelters.count = placed.length;
    pools.count = poolCount;
    commit([shelters, pools]);
  }

  function update(dt, p, tod) {
    if (disposed || !p) return;
    const r = gate.tick(dt, p, [streamer.committedCount, streetlights?.version]);
    if (r) rebuild(p.x, p.z, r, isLowSpec());
    uTime.value += dt;
    pools.visible = pools.count > 0 && glowStep(uGlow, tod, dt) > 0.01;
  }

  return {
    shelters, pools, update,
    get stops() { return placed; },
    get anchors() { return anchors.length; },
    get glow() { return uGlow.value; },
    dispose() {
      if (disposed) return;
      disposed = true;
      disposeAll(scene, [shelters, pools], [geo, poolGeo, mat, poolMat]);
      placed = [];
    },
  };
}
