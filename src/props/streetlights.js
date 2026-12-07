// R02 서울 보도 가로등 + 야간 발광 — 상세 Near 간선도로 보도 스냅, 추가 Draw Call ≤ 2
//  1) poles : 강관 폴·암·등기구·청백 확산판 병합 InstancedMesh (렌즈만 TOD 발광)
//  2) pools : 등기구 직하 노면 광원 풀(가산 혼합, 지형 경사 정렬) InstancedMesh — 노을/야간에만 visible
// 외부 텍스처/GLB 0 B. 배치는 ./streetlight-placement.js (three.js 비의존).
import * as THREE from '../three-ns.js';
import { pointInPoly } from '../streamer.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion, TIME_MACHINE_RECONSTRUCTIONS } from '../districts.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { POLE_H, ARM, HEAD_HALF_WIDTH, createStreetlightPlacementScratch, placeStreetlights } from './streetlight-placement.js';

export { placeStreetlights };

// 노을 = 점등 직후(감광), 야간 = 정격
const TOD_GLOW = { sunset: 0.6, night: 1 };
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
  const parts = [];
  const add = (g, x, y, rgb) => {
    g.translate(x, y, 0);
    g.deleteAttribute('uv');
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) col[i] = rgb[i % 3];
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g);
  };
  add(new THREE.CylinderGeometry(0.2, 0.24, 1.1, 8), 0, 0.05, dark);             // 앵커 베이스 커버(−0.5m 매립 스커트)
  add(new THREE.CylinderGeometry(0.07, 0.17, POLE_H, 8), 0, POLE_H / 2, steel);   // 테이퍼 강관
  add(new THREE.BoxGeometry(ARM, 0.12, 0.12), ARM / 2, POLE_H, steel);            // 암
  add(new THREE.BoxGeometry(HEAD_HALF_WIDTH * 2, 0.13, 0.3), ARM, POLE_H, dark);  // 등기구 하우징
  add(new THREE.BoxGeometry(0.58, 0.03, 0.24), ARM, POLE_H - 0.07, LENS);         // 확산판(발광)
  const merged = mergeGeometries(parts, false);
  parts.forEach(g => g.dispose());
  return merged;
}

function buildPoolMaterial(uGlow) {
  return new THREE.ShaderMaterial({
    uniforms: { uGlow, uColor: { value: new THREE.Color().setRGB(LED[0], LED[1], LED[2]) } },
    vertexShader: `
      varying vec2 vP;
      void main() {
        vP = position.xz;
        vec4 p = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * p;
      }`,
    fragmentShader: `
      uniform float uGlow;
      uniform vec3 uColor;
      varying vec2 vP;
      void main() {
        float r = length(vP);
        if (r >= 1.0) discard;
        // 역제곱 근사 핫스팟 + 부드러운 가장자리 감쇠 (배광 타원은 인스턴스 스케일)
        float f = (1.0 - smoothstep(0.0, 1.0, r)) * (0.55 + 0.45 / (1.0 + 9.0 * r * r));
        gl_FragColor = vec4(uColor * (0.34 * uGlow * f), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

export function createStreetlights({ scene, manifest, heightAt, coverAt, streamer, coll, isLowSpec }) {
  const maxCount = 600;
  const { lat, lon, kx, kz } = manifest.origin;
  const toX = value => (value - lon) * kx;
  const toZ = value => (lat - value) * kz;
  const landmarks = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
  const campuses = (manifest.zones || []).map(zone => zone.poly).filter(poly => poly?.length >= 6);
  const gates = TIME_MACHINE_RECONSTRUCTIONS.map(g => ({ x: toX(g.lon), z: toZ(g.lat) }));
  const geo = buildPoleGeometry();
  const uGlow = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.55 });
  mat.onBeforeCompile = shader => {
    shader.uniforms.uGlow = uGlow;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(${LED.map(v => (v * 9).toFixed(2)).join(', ')}) * step(0.08, vColor.b - vColor.r) * uGlow;`);
  };

  const poles = new THREE.InstancedMesh(geo, mat, maxCount);
  poles.name = 'streetlights';
  poles.count = 0;
  poles.receiveShadow = true;
  poles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(poles);

  const poolGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  poolGeo.deleteAttribute('uv');
  poolGeo.deleteAttribute('normal');
  const poolMat = buildPoolMaterial(uGlow);
  const pools = new THREE.InstancedMesh(poolGeo, poolMat, maxCount);
  pools.name = 'streetlight-pools';
  pools.count = 0;
  pools.renderOrder = 2;
  pools.frustumCulled = true;
  pools.visible = false;
  pools.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(pools);

  const matrix = new THREE.Matrix4(), probe = { x: 0, z: 0 };
  const up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const sample = new THREE.Vector3();
  const qTilt = new THREE.Quaternion(), qYaw = new THREE.Quaternion(), q = new THREE.Quaternion();
  let bx, bz, lastCommit;
  let sinceRebuild = Infinity, disposed = false, radius = 0;
  // R03 버스정류장 등 후속 보도 시설이 폴 위치를 피하도록 최근 배치·버전 공개
  let placedLamps = [], version = 0;
  const isBlocked = (x, z, clearance = 0.45) => {
    if (!streamer.hasTerrainAt(x, z) ||
        landmarks.some(l => inHeroLandmarkExclusion(l, x, z, clearance)) ||
        campuses.some(poly => pointInPoly(x, z, poly)) ||
        gates.some(g => Math.abs(x - g.x) < 14 && Math.abs(z - g.z) < 6)) return true;
    probe.x = x;
    probe.z = z;
    return !!coll.push(probe, Math.max(0.45, clearance));
  };

  // 등기구 직하 노면에 DEM 경사(±2.5m 중앙차분) 정렬 → 경사로에서도 광원 풀이 지면에 밀착
  function poolMatrix(p) {
    const e = 2.5, hx = p.hx, hz = p.hz;
    if (!streamer.hasTerrainAt(hx + e, hz) || !streamer.hasTerrainAt(hx - e, hz) ||
        !streamer.hasTerrainAt(hx, hz + e) || !streamer.hasTerrainAt(hx, hz - e)) return null;
    const gx = (heightAt(hx + e, hz) - heightAt(hx - e, hz)) / (2 * e);
    const gz = (heightAt(hx, hz + e) - heightAt(hx, hz - e)) / (2 * e);
    nrm.set(-gx, 1, -gz).normalize();
    qTilt.setFromUnitVectors(up, nrm);
    qYaw.setFromAxisAngle(up, p.yaw);
    q.multiplyQuaternions(qTilt, qYaw);
    const [rx, rz] = POOL[p.c];
    pos.set(hx, heightAt(hx, hz) + POOL_LIFT[p.c], hz);
    // A single plane cannot follow a DEM break. Skip pools that would visibly
    // float or cut through the ground, or extend onto missing terrain or water.
    for (const [u, v] of POOL_EDGE) {
      sample.set(u * rx, 0, v * rz).applyQuaternion(q).add(pos);
      if (!streamer.hasTerrainAt(sample.x, sample.z) || coverAt(sample.x, sample.z) === 3 ||
          Math.abs(sample.y - POOL_LIFT[p.c] - heightAt(sample.x, sample.z)) > 0.16) return null;
    }
    scl.set(rx, 1, rz);
    return matrix.compose(pos, q, scl);
  }

  const placementScratch = createStreetlightPlacementScratch();
  function rebuild(x, z) {
    const lamps = placeStreetlights({
      roads: [...streamer.roadWaysAround(x, z, radius + 60)], cx: x, cz: z, R: radius,
      maxCount, heightAt, coverAt, isBlocked, requireSidewalk: true,
    }, placementScratch);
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
    poles.instanceMatrix.needsUpdate = true;
    pools.instanceMatrix.needsUpdate = true;
    poles.computeBoundingSphere();
    pools.computeBoundingSphere();
    bx = x;
    bz = z;
  }

  function update(dt, p, tod) {
    if (disposed || !p) return;
    const lowSpec = isLowSpec();
    const nextRadius = lowSpec ? 280 : 420;
    const commit = streamer.committedCount;
    sinceRebuild += dt;
    if (nextRadius !== radius || !(Math.hypot(p.x - bx, p.z - bz) < 110) ||
        (commit !== lastCommit && sinceRebuild >= 0.5)) {
      lastCommit = commit;
      sinceRebuild = 0;
      radius = nextRadius;
      rebuild(p.x, p.z);
    }
    // TOD 전환 시 약 0.7초의 시정수로 밝기를 전환한다.
    const target = TOD_GLOW[tod] || 0;
    const k = 1 - Math.exp(-1.5 * dt);
    uGlow.value += (target - uGlow.value) * k;
    if (Math.abs(target - uGlow.value) < 1e-3) uGlow.value = target;
    poles.visible = poles.count > 0;
    pools.visible = pools.count > 0 && uGlow.value > 0.01;
  }

  return {
    poles, pools, update,
    get glow() { return uGlow.value; },
    get lamps() { return placedLamps; },
    get version() { return version; },
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(poles, pools);
      poles.dispose();
      pools.dispose();
      geo.dispose();
      poolGeo.dispose();
      mat.dispose();
      poolMat.dispose();
      poles.count = pools.count = 0;
      poles.visible = pools.visible = false;
      placedLamps = [];
      version++;
    },
  };
}
