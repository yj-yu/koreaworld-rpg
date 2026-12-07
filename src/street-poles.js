// [T59] 골목 전봇대 — 절차적 추정(실측 아님: 한전 전주 위치·변압기 유무 데이터 미사용)
// 배치: 렌더된 Near 청크의 이면도로(c4 동네길·c5 골목·service·c6 보행로; OSM ODbL 폴리라인·폭)를 따라 35m 간격으로
//   (c4 포함 이유: 서울 다세대 골목 대부분이 OSM residential=c4 — c5·6만이면 관악 다세대 청크 0개. c≤3 간선은 가로등 R02·지중화, c7 등산로·보도는 제외)
//   길 한쪽 가장자리 1.2m 바깥에 세운다. 다음 경우 생략:
//   - 어느 길(차도·다른 골목) 노면 위
//   - 건물·물탱크 등 충돌체 위
//   - 교차로 8m 이내(다른 길이 15° 넘게 꺾여 8m 안을 지나거나, 다른 길 끝점 노드가 8m 안)
//   - 지형 미로딩·랜드마크·캠퍼스·궁궐 정문
// 메시: 콘크리트 기둥 + 완목 + 변압기 통을 병합한 InstancedMesh 1개(DC +1).
//   변압기는 per-instance morph(setMorphAt)로 일부(해시 25%)만 펼친다.
//   재질은 기본 MeshLambertMaterial(vertexColors)이고 커스텀 셰이더는 0이다.
// 워커 바이트 0: 워커 배치안은 최소 구현도 +170B라 15KB 가드 여유(통합 40B)를 넘어, 이미 워커가 보내는 roadSegs만 쓴다.
// Copy-First: 차단 판정(isBlocked)은 src/props/streetlights.js(R02) 구조를 따른다.
// [B7] 청크별 캐시·3×3 무효화·충돌체 색인·프레임당 1청크·InstancedMesh 관리는 공용 src/street-props.js — 여기엔 배치·지오메트리·전선만
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion, TIME_MACHINE_RECONSTRUCTIONS } from './districts.js';
import { createStreetProps, pip, hash, key, CELL } from './street-props.js';

export const POLE = { H: 10, SPACING: 35, START: 17, EDGE: 1.2, JUNCTION: 8, TRANSFORMER_P: 0.25, CLS: [4, 5, 6] };
// [T59b] 전선: 같은 길 다음 기둥(≤45m) 쌍, 완목 끝(±0.8m, 지상 9.3m) 2가닥, 처짐 = 경간 × 3%(현수선 포물선 근사), 6분할
export const WIRE = { MAX: 45, ARM: 0.8, Y: POLE.H - 0.7, SAG: 0.03, SEG: 6 };

// 순수 배치(three 비의존, 노드 검사용). roads: 전봇대를 세울 roadSegs({c,w,bridge,pts:[[x,z],…]}),
// index: 노면·교차로 판정에 쓸 주변 길 전체(기본 roads — 런타임은 이웃 3×3 청크)
// 반환: [{ x, y, z, yaw, tr }] — 로컬 +X(완목 방향) = 길 직각, tr = 변압기 여부
export function placePoles({ roads, index = roads, cx = 0, cz = 0, R = Infinity, heightAt, isBlocked, maxCount = 2000 }) {
  // 주변 길 세그먼트 20m 격자 색인 (노면 판정·교차로 판정)
  const grid = new Map(), segs = [];
  for (const r of index) {
    if (r.c > 7 || !r.pts || r.pts.length < 2) continue;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.01) continue;
      const s = { r, ax, az, bx, bz, ux: (bx - ax) / L, uz: (bz - az) / L, hw: r.w / 2, e0: i === 1, e1: i === r.pts.length - 1 };
      segs.push(s);
      for (let gi = Math.floor((Math.min(ax, bx) - s.hw) / CELL); gi <= Math.floor((Math.max(ax, bx) + s.hw) / CELL); gi++)
        for (let gj = Math.floor((Math.min(az, bz) - s.hw) / CELL); gj <= Math.floor((Math.max(az, bz) + s.hw) / CELL); gj++) {
          const k = key(gi, gj); (grid.get(k) || grid.set(k, []).get(k)).push(s);
        }
    }
  }
  const near = (x, z, d, f) => {
    for (let gi = Math.floor((x - d) / CELL); gi <= Math.floor((x + d) / CELL); gi++)
      for (let gj = Math.floor((z - d) / CELL); gj <= Math.floor((z + d) / CELL); gj++)
        for (const s of grid.get(key(gi, gj)) || []) if (f(s)) return true;
    return false;
  };
  const dist = (x, z, s) => {
    const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2));
    return Math.hypot(x - s.ax - t * dx, z - s.az - t * dz);
  };
  const out = [];
  for (const r of roads) {
    if (!POLE.CLS.includes(r.c) || r.bridge || !r.pts || r.pts.length < 2) continue;
    const side = hash(r.pts[0][0], r.pts[0][1]) < 0.5 ? 1 : -1, off = r.w / 2 + POLE.EDGE;
    let a = POLE.START, last = null; // [T59b] last: 이 길에서 직전에 선 기둥
    for (let i = 1; i < r.pts.length && out.length < maxCount; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.01) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz * side, nz = ux * side;
      for (; a < L; a += POLE.SPACING) {
        const qx = ax + ux * a, qz = az + uz * a, x = qx + nx * off, z = qz + nz * off;
        if (Math.hypot(x - cx, z - cz) > R) continue;
        // 노면 위(자기 길 포함 모든 길: 폭 절반 + 0.3m)
        if (near(x, z, 6, s => dist(x, z, s) < s.hw + 0.3)) continue;
        // 교차로 8m: ① 다른 길 중심선이 기준점 8m 안에서 15° 넘게 꺾여 지나감 ② 다른 길의 끝점(노드)이 전봇대 8m 안
        //   — 단 이 길 끝점과 겹치고 평행한 끝점(청크 경계에서 끊긴 같은 길의 이어짐)은 제외
        const J = POLE.JUNCTION, ends = [r.pts[0], r.pts.at(-1)];
        const endNear = (ex, ez, s) => Math.hypot(ex - x, ez - z) < J && !(Math.abs(s.ux * uz - s.uz * ux) < 0.26 && ends.some(e => Math.hypot(e[0] - ex, e[1] - ez) < 0.5));
        if (near(qx, qz, J, s => s.r !== r && (Math.abs(s.ux * uz - s.uz * ux) > 0.26 && dist(qx, qz, s) < J || s.e0 && endNear(s.ax, s.az, s) || s.e1 && endNear(s.bx, s.bz, s)))) continue;
        if (isBlocked(x, z)) continue;
        const p = { x, y: heightAt(x, z), z, yaw: Math.atan2(-nz, nx), tr: hash(x, z) < POLE.TRANSFORMER_P };
        if (last && Math.hypot(x - last.x, z - last.z) <= WIRE.MAX) p.prev = last; // [T59b] 전선 쌍(생략된 후보가 끼면 70m라 자동으로 끊김)
        out.push(last = p);
      }
      a -= L;
    }
  }
  return out;
}

// 로컬: y=0 지반, +X = 완목(길 직각) 방향. 변압기는 −Z쪽(길 방향 옆) 7m 높이
function buildPoleGeometry() {
  const concrete = [0.6, 0.6, 0.57], steel = [0.3, 0.31, 0.32], can = [0.42, 0.47, 0.45];
  const parts = [];
  const add = (g, x, y, z, rgb) => {
    g.translate(x, y, z);
    g.deleteAttribute('uv');
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) col[i] = rgb[i % 3];
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g);
  };
  add(new THREE.CylinderGeometry(0.13, 0.19, POLE.H + 0.5, 8), 0, (POLE.H - 0.5) / 2, 0, concrete); // 0.5m 매립
  add(new THREE.BoxGeometry(1.8, 0.1, 0.1), 0, POLE.H - 0.7, 0, steel);                              // 완목
  add(new THREE.BoxGeometry(1.2, 0.08, 0.08), 0, POLE.H - 1.5, 0, steel);                            // 아래 완목
  const tStart = parts.reduce((s, g) => s + g.attributes.position.count, 0);
  add(new THREE.CylinderGeometry(0.28, 0.28, 1.0, 10), 0, 7, -0.48, can);                             // 변압기 통
  const merged = mergeGeometries(parts, false);
  parts.forEach(g => g.dispose());
  // 변압기 정점: 기본 위치는 기둥 속 한 점으로 접고, morph 0번(상대값)이 펼친 위치
  const pos = merged.attributes.position, delta = new Float32Array(pos.count * 3);
  for (let i = tStart; i < pos.count; i++) {
    delta[i * 3] = pos.getX(i); delta[i * 3 + 1] = pos.getY(i) - 7; delta[i * 3 + 2] = pos.getZ(i);
    pos.setXYZ(i, 0, 7, 0);
  }
  merged.morphAttributes.position = [new THREE.BufferAttribute(delta, 3)];
  merged.morphTargetsRelative = true;
  return merged;
}

const edge = (x, z, P) => {
  for (let i = 0, j = P.length / 2 - 1; i < P.length / 2; j = i++) {
    const ax = P[j * 2], az = P[j * 2 + 1], dx = P[i * 2] - ax, dz = P[i * 2 + 1] - az, L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    if (Math.hypot(x - ax - t * dx, z - az - t * dz) < 0.4) return true;
  }
  return false;
};

// [T59b] 전선 정점(청크 캐시): 선 중점이 충돌체 안이면 그 쌍 생략
//   + 지시보다 엄격히: 두 가닥 각 11점(1/12 간격) 중 그 지점 전선 높이보다 높은 충돌체 안에 든 점이 있으면 생략(전선 아래 낮은 건물은 허용)
function addWires(poles, bAt) {
  const inColl = (x, z, y) => bAt(x, z).some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.top > y && pip(x, z, b.pts));
  for (const p of poles) {
    const q = p.prev;
    if (!q) continue;
    const sag = WIRE.SAG * Math.hypot(p.x - q.x, p.z - q.z), wy = t => q.y + (p.y - q.y) * t + WIRE.Y - sag * 4 * t * (1 - t);
    if (inColl((p.x + q.x) / 2, (p.z + q.z) / 2, -Infinity) || [-WIRE.ARM, WIRE.ARM].some(e => { const ax = q.x + Math.cos(q.yaw) * e, az = q.z - Math.sin(q.yaw) * e, dx = p.x + Math.cos(p.yaw) * e - ax, dz = p.z - Math.sin(p.yaw) * e - az; for (let k = 1; k < 12; k++) if (inColl(ax + dx * k / 12, az + dz * k / 12, wy(k / 12))) return true; return false; })) continue;
    const v = p.wire = new Float32Array(WIRE.SEG * 12);
    let o = 0;
    for (const e of [-WIRE.ARM, WIRE.ARM]) {
      const ax = q.x + Math.cos(q.yaw) * e, az = q.z - Math.sin(q.yaw) * e, ay = q.y + WIRE.Y;
      const bx2 = p.x + Math.cos(p.yaw) * e, bz2 = p.z - Math.sin(p.yaw) * e, by = p.y + WIRE.Y;
      for (let k = 0; k < WIRE.SEG; k++) for (const t of [k / WIRE.SEG, (k + 1) / WIRE.SEG]) {
        v[o++] = ax + (bx2 - ax) * t; v[o++] = ay + (by - ay) * t - sag * 4 * t * (1 - t); v[o++] = az + (bz2 - az) * t;
      }
    }
  }
  return poles;
}

export function createStreetPoles({ scene, manifest, heightAt, streamer, coll, isLowSpec }) {
  const maxCount = 1500;
  const { lat, lon, kx, kz } = manifest.origin;
  const toX = v => (v - lon) * kx, toZ = v => (lat - v) * kz;
  const landmarks = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
  const campuses = (manifest.zones || []).map(z => z.poly).filter(p => p?.length >= 6);
  const gates = TIME_MACHINE_RECONSTRUCTIONS.map(g => ({ x: toX(g.lon), z: toZ(g.lat) }));
  // [T59b] 전선: LineSegments 1개(기본 LineBasicMaterial, DC +1), 정점 버퍼는 최대치로 한 번 할당 후 drawRange로 개수 조절
  const wirePos = new Float32Array(maxCount * WIRE.SEG * 12);
  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.BufferAttribute(wirePos, 3).setUsage(THREE.DynamicDrawUsage));
  wireGeo.setDrawRange(0, 0);
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1c1d1f });
  const wires = new THREE.LineSegments(wireGeo, wireMat);
  wires.name = 'street-pole-wires';
  wires.visible = false;
  wireGeo.boundingSphere = new THREE.Sphere(); // 재배치 때 반경 구로 직접 갱신(정점 순회 없음)
  scene.add(wires);
  let wireN = 0;
  const matrix = new THREE.Matrix4(), morph = { morphTargetInfluences: [0] };

  const props = createStreetProps({
    scene, streamer, coll, isLowSpec, name: 'street-poles', geometry: buildPoleGeometry(),
    material: new THREE.MeshLambertMaterial({ vertexColors: true }), maxCount, radius: [320, 200], move: 90,
    compute({ own, roads, bAt }) {
      // 충돌체(0.4m 여유로 안·가장자리 — streamer collider.push와 같은 반경)·지형·랜드마크·캠퍼스·궁궐 정문
      const isBlocked = (x, z) => !streamer.hasTerrainAt(x, z) ||
        landmarks.some(l => inHeroLandmarkExclusion(l, x, z, 0.4)) ||
        campuses.some(p => pip(x, z, p)) ||
        gates.some(q => Math.abs(x - q.x) < 14 && Math.abs(z - q.z) < 6) ||
        bAt(x, z).some(b => x > b.x0 - 0.4 && x < b.x1 + 0.4 && z > b.z0 - 0.4 && z < b.z1 + 0.4 && (pip(x, z, b.pts) || edge(x, z, b.pts)));
      return addWires(placePoles({ roads: own, index: roads, heightAt, isBlocked }), bAt);
    },
    write(p, i, mesh) {
      mesh.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z));
      morph.morphTargetInfluences[0] = p.tr ? 1 : 0;
      mesh.setMorphAt(i, morph);
    },
    onRebuild(placed, x, z, radius) { // [T59b] 이번 반경에 둘 다 놓인 쌍만 전선 복사
      const on = new Set(placed);
      wireN = 0;
      for (const p of placed) if (p.wire && on.has(p.prev)) { wirePos.set(p.wire, wireN * p.wire.length); wireN++; }
      wireGeo.setDrawRange(0, wireN * WIRE.SEG * 4);
      if (wireN) { // 0개면 갱신 범위를 쌓지 않음(리뷰 nit 1: 숨긴 객체라 렌더러가 범위를 비우지 않음)
        wireGeo.attributes.position.addUpdateRange?.(0, wireN * WIRE.SEG * 12);
        wireGeo.attributes.position.needsUpdate = true;
      }
      wireGeo.boundingSphere.center.set(x, heightAt(x, z), z); wireGeo.boundingSphere.radius = radius + 60;
      wires.visible = wireN > 0;
    },
  });
  // setMorphAt은 첫 호출 때 morph 텍스처를 그 순간의 count 행으로 만든다 → maxCount 행으로 한 번 미리 할당
  props.mesh.count = maxCount; props.mesh.setMorphAt(0, morph); props.mesh.count = 0;

  return {
    mesh: props.mesh, update: props.update, wires,
    get poles() { return props.items; },
    get wireCount() { return wireN; }, // [T59b] 전선 쌍 수(쌍당 2가닥)
    dispose: () => props.dispose(() => { scene.remove(wires); wireGeo.dispose(); wireMat.dispose(); wireN = 0; }),
  };
}
