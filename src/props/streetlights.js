// R02 서울 보도 가로등 + 야간 발광 — 상세 Near 간선도로 보도 스냅, 추가 Draw Call ≤ 2
//  1) poles : 강관 폴·암·등기구·청백 확산판 병합 InstancedMesh (렌즈만 TOD 발광)
//  2) pools : 등기구 직하 노면 광원 풀(가산 혼합, 지형 경사 정렬) InstancedMesh — 노을/야간에만 visible
// 외부 텍스처/GLB 0 B. 배치는 ./streetlight-placement.js (three.js 비의존).
import * as THREE from '../three-ns.js';
import { makeBlocker, instanced, commit, disposeAll, glowStep, rebuildGate, makeParts, poolGeometry, poolMaterial, poolAligner } from './prop-kit.js';
import { POLE_H, ARM, HEAD_HALF_WIDTH, placeStreetlights } from './streetlight-placement.js';

export { placeStreetlights };

// 렌즈 식별: 청백 확산판만 b−r ≥ 0.08 (나머지 부재 b−r ≤ 0.04) → 셰이더가 vColor 로 발광 마스크 판정
const LENS = [0.84, 0.9, 0.97];
// 4000K 계열 LED 백색(선형) — 렌즈 휘도 / 노면 조도 색
const LED = [1.0, 0.82, 0.64];
// 노면 광원 풀 반경 [횡(차도 방향), 종(도로 방향)] — 간선(c=1)은 10m 폴·넓은 배광
const POOL = { 1: [7.5, 10], 2: [6.5, 8.5] };
// chunk-worker ROAD_Y[c] + 보도 0.12 + 0.06 여유 — 차도·보도 리본 위에 얹힘 (c=1: 0.50, c=2: 0.48)
const POOL_LIFT = { 1: 0.5, 2: 0.48 };
const POOL_EDGE = Array.from({ length: 8 }, (_, i) => {
  const angle = i * Math.PI / 4;
  return [Math.cos(angle), Math.sin(angle)];
});

// 로컬 +X = 차도 방향, y=0 = 지반
function buildPoleGeometry() {
  const steel = [0.33, 0.35, 0.37], dark = [0.18, 0.19, 0.2];
  const { add: put, merge } = makeParts(), add = (g, x, y, rgb) => put(g, x, y, 0, rgb);
  add(new THREE.CylinderGeometry(0.2, 0.24, 1.1, 8), 0, 0.05, dark);             // 앵커 베이스 커버(−0.5m 매립 스커트)
  add(new THREE.CylinderGeometry(0.07, 0.17, POLE_H, 8), 0, POLE_H / 2, steel);   // 테이퍼 강관
  add(new THREE.BoxGeometry(ARM, 0.12, 0.12), ARM / 2, POLE_H, steel);            // 암
  add(new THREE.BoxGeometry(HEAD_HALF_WIDTH * 2, 0.13, 0.3), ARM, POLE_H, dark);  // 등기구 하우징
  add(new THREE.BoxGeometry(0.58, 0.03, 0.24), ARM, POLE_H - 0.07, LENS);         // 확산판(발광)
  return merge();
}

export function createStreetlights({ scene, manifest, heightAt, coverAt, streamer, coll, isLowSpec }) {
  const maxCount = 600;
  const geo = buildPoleGeometry();
  const uGlow = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.55 });
  mat.onBeforeCompile = shader => {
    shader.uniforms.uGlow = uGlow;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(${LED.map(v => (v * 9).toFixed(2)).join(', ')}) * step(0.08, vColor.b - vColor.r) * uGlow;`);
  };

  const poles = instanced(scene, geo, mat, maxCount, 'streetlights');

  const poolGeo = poolGeometry();
  // 노면 광원 풀: 역제곱 근사 핫스팟 + 부드러운 가장자리 감쇠
  const poolMat = poolMaterial(uGlow, LED, 0.34, 'float r=length(vP);if(r>=1.)discard;float f=(1.-smoothstep(0.,1.,r))*(.55+.45/(1.+9.*r*r));');
  const pools = instanced(scene, poolGeo, poolMat, maxCount, 'streetlight-pools');
  pools.renderOrder = 2;
  pools.receiveShadow = false;

  const matrix = new THREE.Matrix4();
  const align = poolAligner(streamer, heightAt, coverAt);
  const gate = rebuildGate(isLowSpec, [280, 420], 110, 0.5);
  let disposed = false;
  // R03 버스정류장 등 후속 보도 시설이 폴 위치를 피하도록 최근 배치·버전 공개
  let placedLamps = [], version = 0;
  const isBlocked = makeBlocker(manifest, streamer, coll, 0.45, c => Math.max(0.45, c));

  // 등기구 직하 노면에 DEM 경사(±2.5m 중앙차분) 정렬 → 경사로에서도 광원 풀이 지면에 밀착(지형 꺾임·수면이면 생략)
  const poolMatrix = p => align(matrix, p.hx, p.hz, p.yaw, 2.5, POOL_LIFT[p.c], 0, POOL_EDGE, POOL[p.c][0], POOL[p.c][1], 0.16);

  function rebuild(x, z, radius) {
    const lamps = placeStreetlights({
      roads: [...streamer.roadWaysAround(x, z, radius + 60)], cx: x, cz: z, R: radius,
      maxCount, heightAt, coverAt, isBlocked, requireSidewalk: true,
    });
    let poolCount = 0;
    lamps.forEach((p, i) => {
      poles.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z));
      const pool = poolMatrix(p);
      if (pool) pools.setMatrixAt(poolCount++, pool);
    });
    poles.count = lamps.length;
    placedLamps = lamps;
    version++;
    pools.count = poolCount;
    commit([poles, pools]);
  }

  function update(dt, p, tod) {
    if (disposed || !p) return;
    const r = gate.tick(dt, p, [streamer.committedCount]);
    if (r) rebuild(p.x, p.z, r);
    // 노을 = 점등 직후(감광), 야간 = 정격
    pools.visible = pools.count > 0 && glowStep(uGlow, tod, dt) > 0.01;
  }

  return {
    poles, pools, update,
    get glow() { return uGlow.value; },
    get lamps() { return placedLamps; },
    get version() { return version; },
    dispose() {
      if (disposed) return;
      disposed = true;
      disposeAll(scene, [poles, pools], [geo, poolGeo, mat, poolMat]);
      placedLamps = [];
      version++;
    },
  };
}
