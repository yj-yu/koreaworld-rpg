// 보도,공원 소품 공용 키트, 배제 판정, InstancedMesh 생성/커밋/해제, TOD 글로, 리빌드 주기를 한 곳에 모아
// 소품 모듈마다 반복되던 배관을 제거한다(지연 traffic 청크 gzip 절감, 동작은 각 모듈 기존 값 그대로).
import { uploadPrefix } from '../instance-prefix.js';
import * as THREE from '../three-ns.js';
import { InstancedBufferAttribute } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pointInPoly } from '../streamer.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, heroExclusionIndex, TIME_MACHINE_RECONSTRUCTIONS } from '../districts.js';

export const TOD_GLOW = { sunset: 0.6, night: 1 };

// 지형 미적재, 히어로 랜드마크(margin), 캠퍼스 존, 타임머신 게이트, 건물 충돌(coll 반경 collR(clearance)) 배제
export function makeBlocker(manifest, streamer, coll, margin, collR = () => 0.3) {
  const { lat, lon, kx, kz } = manifest.origin;
  const toX = v => (v - lon) * kx, toZ = v => (lat - v) * kz;
  const inLm = heroExclusionIndex(SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ)));
  const campuses = (manifest.zones || []).map(zone => zone.poly).filter(poly => poly?.length >= 6);
  const gates = TIME_MACHINE_RECONSTRUCTIONS.map(g => ({ x: toX(g.lon), z: toZ(g.lat) }));
  const probe = { x: 0, z: 0 };
  return (x, z, clearance = margin) => {
    if (!streamer.hasTerrainAt(x, z) || coll.onTrack?.(x, z, .25) ||
        inLm(x, z, clearance) ||
        campuses.some(poly => pointInPoly(x, z, poly)) ||
        gates.some(g => Math.abs(x - g.x) < 14 && Math.abs(z - g.z) < 6)) return true;
    probe.x = x;
    probe.z = z;
    return !!coll.push(probe, collR(clearance));
  };
}

export function instanced(scene, geo, mat, cap, name) {
  const m = new THREE.InstancedMesh(geo, mat, cap);
  m.name = name;
  m.count = 0;
  m.visible = false;
  m.receiveShadow = true;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(m);
  return m;
}

// 인스턴스별 형상 분기 속성(aType, buildMaterial 의 퇴화 삼각형 분기)
export function typeAttribute(geo, cap) {
  const a = new InstancedBufferAttribute(new Float32Array(cap), 1);
  a.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aType', a);
  return a;
}

export function commit(meshes) {
  for (const m of meshes) {
    uploadPrefix(m.instanceMatrix, m.count);
    const type = m.geometry.attributes.aType;
    if (type) uploadPrefix(type, m.count);
    m.computeBoundingSphere();
    m.visible = m.count > 0;
  }
}

export function disposeAll(scene, meshes, resources) {
  scene.remove(...meshes);
  for (const m of meshes) {
    m.dispose();
    m.count = 0;
    m.visible = false;
  }
  resources.forEach(r => r.dispose());
}

// TOD 전환 시정수 ~0.7s
export function glowStep(u, tod, dt, table = TOD_GLOW) {
  // In the evening preset park, pavement and bike dock lamps wait for the street lamps (about 15 minutes after sunset,
  // public/app-ext/street-glow.js lampLevel): the preset starts over an hour before sunset.
  const g = globalThis.__game, s = tod === 'sunset' ? g?.streetlights?.glow : null;
  const target = Math.max(s ?? (table[tod] || 0), g?.env?.dark || 0);
  u.value += (target - u.value) * (1 - Math.exp(-1.5 * dt));
  if (Math.abs(target - u.value) < 1e-3) u.value = target;
  return u.value;
}

// 리빌드 주기: 반경 변경,step(m) 이동 즉시, keys(커밋/연동 버전 등) 변화는 wait(s) 쿨다운 후.
// eager = keys 변화도 즉시 리빌드할 인덱스 집합(버스정류장의 가로등 버전 등). tick → 리빌드할 반경 또는 0.
export function rebuildGate(isLowSpec, [lo, hi], step, wait, eager = []) {
  let bx, bz, since = Infinity, radius = 0, last = [];
  return {
    get radius() { return radius; },
    force() { bx = undefined; },
    tick(dt, p, keys) {
      const next = isLowSpec() ? lo : hi;
      since += dt;
      const changed = keys.length !== last.length || keys.some((k, i) => k !== last[i]);
      const urgent = eager.some(i => keys[i] !== last[i]);
      if (next !== radius || !(Math.hypot(p.x - bx, p.z - bz) < step) || urgent || (changed && since >= wait)) {
        last = keys;
        since = 0;
        radius = next;
        bx = p.x;
        bz = p.z;
        return radius;
      }
      return 0;
    },
  };
}

// 부품 병합: add(geo, x, y, z, rgb, kind, part) → color/aKind/aPart 정점 속성 + 인덱스 통일 후 merge()
export function makeParts() {
  const parts = [];
  const add = (g, x, y, z, rgb, kind = 0, part = 0) => {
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

// 노면 광원 풀(가산 혼합 평면, 배광 타원은 인스턴스 스케일). falloff = GLSL 로 감쇠 f 계산(vP ∈ [−1,1]²)
export function poolGeometry() {
  const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  return g;
}
export function poolMaterial(uGlow, rgb, gain, falloff) {
  return new THREE.ShaderMaterial({
    uniforms: { uGlow, uColor: { value: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]) } },
    vertexShader: `varying vec2 vP;
void main(){vP=position.xz;vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
gl_Position=projectionMatrix*modelViewMatrix*p;}`,
    fragmentShader: `uniform float uGlow;uniform vec3 uColor;varying vec2 vP;
void main(){${falloff}
gl_FragColor=vec4(uColor*(${gain}*uGlow*f),1.);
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

// DEM 경사(±e 중앙차분) 정렬 풀 행렬. 한 평면은 지형 꺾임을 못 따르므로 samples([u,v],(sx,sz)) 중 하나라도
// 지형 미적재,수면이거나 지면과 tol 이상 어긋나면 null(풀 생략). 높이 = 지면 + lift + offset
export function poolAligner(streamer, heightAt, coverAt) {
  const up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const sample = new THREE.Vector3(), qTilt = new THREE.Quaternion(), qYaw = new THREE.Quaternion(), q = new THREE.Quaternion();
  const has = (x, z) => streamer.hasTerrainAt(x, z);
  return (matrix, cx, cz, yaw, e, lift, offset, samples, sx, sz, tol) => {
    if (!has(cx + e, cz) || !has(cx - e, cz) || !has(cx, cz + e) || !has(cx, cz - e)) return null;
    nrm.set(-(heightAt(cx + e, cz) - heightAt(cx - e, cz)) / (2 * e), 1, -(heightAt(cx, cz + e) - heightAt(cx, cz - e)) / (2 * e)).normalize();
    qTilt.setFromUnitVectors(up, nrm);
    qYaw.setFromAxisAngle(up, yaw);
    q.multiplyQuaternions(qTilt, qYaw);
    pos.set(cx, heightAt(cx, cz) + lift + offset, cz);
    for (const [u, v] of samples) {
      sample.set(u * sx, 0, v * sz).applyQuaternion(q).add(pos);
      if (!has(sample.x, sample.z) || coverAt(sample.x, sample.z) === 3 ||
          Math.abs(sample.y - lift - heightAt(sample.x, sample.z)) > tol) return null;
    }
    return matrix.compose(pos, q, scl.set(sx, 1, sz));
  };
}

// 기존 보도 시설 회피 원 목록: 가로등 폴, 버스 쉘터(차양 + 앞 승하차 구역 + 표지 폴), 지하철 출구 캐노피,토템
export function facilityAvoid(streetlights, busStops, hubs) {
  const avoid = [...(globalThis.__koopGates?.spots || [])]; // 소방서 차고 앞 (public/traffic-ext/base-buildings.js)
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
    for (const e of h._xe || []) avoid.push({ x: e.x, z: e.z, r: 3.5 });
  }
  return avoid;
}
