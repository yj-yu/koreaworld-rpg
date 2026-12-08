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
// chunk-worker ROAD_Y[c] + 보도 0.13 + 0.05 여유 — 차도·보도 리본 위에 얹힘 (c=1: 0.29, c=2: 0.285)
const POOL_LIFT = { 1: 0.29, 2: 0.285 };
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
    vertexShader: 'varying vec2 vP;void main(){vP=position.xz;vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}',
    fragmentShader: 'uniform float uGlow;uniform vec3 uColor;varying vec2 vP;void main(){float r=length(vP);if(r>=1.)discard;float f=(1.-smoothstep(0.,1.,r))*(.55+.45/(1.+9.*r*r));gl_FragColor=vec4(uColor*(.34*uGlow*f),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

export function createPropBlocker({ manifest, streamer, coll }) {
  const { lat, lon, kx, kz } = manifest.origin;
  const toX = v => (v - lon) * kx, toZ = v => (lat - v) * kz;
  const lms = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
  const camps = (manifest.zones || []).map(z => z.poly).filter(p => p?.length >= 6);
  const gates = TIME_MACHINE_RECONSTRUCTIONS.map(g => ({ x: toX(g.lon), z: toZ(g.lat) }));
  const probe = { x: 0, z: 0 };
  return (x, z, c = 0.45) => {
    if (!streamer.hasTerrainAt(x, z) || lms.some(l => inHeroLandmarkExclusion(l, x, z, c)) ||
        camps.some(p => pointInPoly(x, z, p)) || gates.some(g => Math.abs(x - g.x) < 14 && Math.abs(z - g.z) < 6)) return true;
    probe.x = x; probe.z = z;
    return !!coll.push(probe, Math.max(0.45, c));
  };
}

export function createTiltPool({ streamer, heightAt, coverAt }) {
  const m = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3();
  const pos = new THREE.Vector3(), scl = new THREE.Vector3(), smp = new THREE.Vector3();
  const qT = new THREE.Quaternion(), qY = new THREE.Quaternion(), q = new THREE.Quaternion();
  return (x, z, yaw, e, lift, rx, rz, pts, tol, dy = 0) => {
    if (!streamer.hasTerrainAt(x + e, z) || !streamer.hasTerrainAt(x - e, z) ||
        !streamer.hasTerrainAt(x, z + e) || !streamer.hasTerrainAt(x, z - e)) return null;
    nrm.set(-(heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), 1, -(heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e)).normalize();
    qT.setFromUnitVectors(up, nrm);
    qY.setFromAxisAngle(up, yaw);
    q.multiplyQuaternions(qT, qY);
    pos.set(x, heightAt(x, z) + lift + dy, z);
    for (const [u, v] of pts) {
      smp.set(u * rx, 0, v * rz).applyQuaternion(q).add(pos);
      if (!streamer.hasTerrainAt(smp.x, smp.z) || coverAt(smp.x, smp.z) === 3 ||
          Math.abs(smp.y - lift - heightAt(smp.x, smp.z)) > tol) return null;
    }
    return m.compose(pos, q, scl.set(rx, 1, rz));
  };
}

export function stepTodGlow(uGlow, tod, dt) {
  const t = TOD_GLOW[tod] || 0;
  uGlow.value += (t - uGlow.value) * (1 - Math.exp(-1.5 * dt));
  if (Math.abs(t - uGlow.value) < 1e-3) uGlow.value = t;
}

export function makePoolMesh(maxCount, poolMat, name) {
  const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const im = new THREE.InstancedMesh(g, poolMat, maxCount);
  im.name = name; im.count = 0; im.renderOrder = 2; im.visible = false;
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return { poolGeo: g, pools: im };
}

export function createStreetlights({ scene, manifest, heightAt, coverAt, streamer, coll, isLowSpec }) {
  const maxCount = 600, geo = buildPoleGeometry(), uGlow = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.55 });
  mat.onBeforeCompile = shader => {
    shader.uniforms.uGlow = uGlow;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(${LED.map(v => (v * 9).toFixed(2)).join(', ')}) * step(0.08, vColor.b - vColor.r) * uGlow;`);
  };
  const poles = new THREE.InstancedMesh(geo, mat, maxCount);
  poles.name = 'streetlights'; poles.count = 0; poles.receiveShadow = true;
  poles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const poolMat = buildPoolMaterial(uGlow);
  const { poolGeo, pools } = makePoolMesh(maxCount, poolMat, 'streetlight-pools');
  pools.frustumCulled = true;
  scene.add(poles, pools);

  const matrix = new THREE.Matrix4(), placementScratch = createStreetlightPlacementScratch();
  const isBlocked = createPropBlocker({ manifest, streamer, coll });
  const tiltPool = createTiltPool({ streamer, heightAt, coverAt });
  let bx, bz, lastCommit, sinceRebuild = Infinity, disposed = false, radius = 0, placedLamps = [], version = 0;

  function rebuild(x, z) {
    const lamps = placeStreetlights({
      roads: [...streamer.roadWaysAround(x, z, radius + 60)], cx: x, cz: z, R: radius,
      maxCount, heightAt, coverAt, isBlocked, requireSidewalk: true,
    }, placementScratch);
    let poolCount = 0;
    lamps.forEach((p, i) => {
      poles.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z));
      const [rx, rz] = POOL[p.c];
      const pm = tiltPool(p.hx, p.hz, p.yaw, 2.5, POOL_LIFT[p.c], rx, rz, POOL_EDGE, 0.16);
      if (pm) pools.setMatrixAt(poolCount++, pm);
    });
    poles.count = lamps.length; placedLamps = lamps; version++; pools.count = poolCount;
    poles.instanceMatrix.needsUpdate = pools.instanceMatrix.needsUpdate = true;
    poles.computeBoundingSphere(); pools.computeBoundingSphere();
    bx = x; bz = z;
  }

  function update(dt, p, tod) {
    if (disposed || !p) return;
    const nextRadius = isLowSpec() ? 280 : 420, commit = streamer.committedCount;
    sinceRebuild += dt;
    if (nextRadius !== radius || !(Math.hypot(p.x - bx, p.z - bz) < 110) || (commit !== lastCommit && sinceRebuild >= 0.5)) {
      lastCommit = commit; sinceRebuild = 0; radius = nextRadius; rebuild(p.x, p.z);
    }
    stepTodGlow(uGlow, tod, dt);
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
      poles.dispose(); pools.dispose(); geo.dispose(); poolGeo.dispose(); mat.dispose(); poolMat.dispose();
      poles.count = pools.count = 0; poles.visible = pools.visible = false;
      placedLamps = []; version++;
    },
  };
}
