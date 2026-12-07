// [B9] 골목 담장 앞 화분 줄 · 스티로폼 텃밭 상자 · 빨간 고무 대야 — 절차적 추정(실측 아님: 실제 위치·유무 데이터 없음)
// 배치: Near 청크 collider 건물(옥상 − 지반 30m 미만, 물탱크·파라펫 제외)의 외벽 변 중 바깥 3m 또는 6m 지점이 주거 골목(c4~c6) 노면인 면에서
//   9m 간격 후보마다 해시 35%, 벽에서 0.3~0.4m 띄워(뒷면 기준, 화분·상자 앞면 ≤ 0.8m, 대야 앞면 ≤ 1.0m) 한 무리(화분 3 + 텃밭 상자, 30%는 대야 추가)
//   생략: 변 4m 미만 · 무리 바닥 네 모서리·중심이 차도(c≤5) 노면 안 또는 건물 풋프린트 안 · 상가 띠(출입구) 면 1.5m 안 · 지형 미로딩
// 메시: 병합 InstancedMesh 1개(DC +1), 대야는 per-instance morph로만 펼침(src/street-poles.js 변압기와 같은 방식), MeshLambertMaterial(vertexColors), 셰이더 0
// 공용 src/street-props.js(target 'coll' + withShop, 생성기 compute로 시간 분할)
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createStreetProps, pip, hash, gridSteps } from './street-props.js';

export const POT = { STEP: 9, P: 0.35, TUB_P: 0.3, HMAX: 30, MIN_EDGE: 4, SHOP_PAD: 1.5 };
const isBuilding = b => !b.tank && b.bx === undefined && b.pts?.length >= 6;
export const segD = (x, z, ax, az, bx, bz) => { // [B11] 보도 입간판에서 재사용
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
};

// 반환 [{ x, y, z, yaw, tub }] — 로컬 +Z = 벽 바깥, X = 벽 방향
export function* placePotsSteps({ own, roads, bAt, shop, heightAt, hasTerrain = () => true }) {
  const segs = [];
  for (const r of roads) { if (r.c <= 6 && !r.bridge && r.pts?.length > 1) for (let i = 1; i < r.pts.length; i++) segs.push({ a: r.pts[i - 1], b: r.pts[i], hw: r.w / 2, c: r.c }); if (segs.length % 64 < 2) yield; }
  const rAt = yield* gridSteps(segs, s => [Math.min(s.a[0], s.b[0]) - s.hw, Math.min(s.a[1], s.b[1]) - s.hw, Math.max(s.a[0], s.b[0]) + s.hw, Math.max(s.a[1], s.b[1]) + s.hw]);
  const on = (x, z, lo, hi) => rAt(x, z).some(s => s.c >= lo && s.c <= hi && segD(x, z, s.a[0], s.a[1], s.b[0], s.b[1]) < s.hw);
  // 상가 띠 면(출입구): shop 메시 사각형의 아래 두 정점 A·B
  const shops = [], P0 = shop?.attributes.position.array || [];
  for (let a = 0; a + 11 < P0.length; a += 12) shops.push([P0[a], P0[a + 2], P0[a + 3], P0[a + 5]]);
  const sAt = yield* gridSteps(shops, q => [Math.min(q[0], q[2]) - 2, Math.min(q[1], q[3]) - 2, Math.max(q[0], q[2]) + 2, Math.max(q[1], q[3]) + 2]);
  const out = [];
  for (const b of own) {
    if (!isBuilding(b)) continue;
    const P = b.pts, n = P.length / 2;
    let cx = 0, cz = 0, s = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; cx += P[i * 2]; cz += P[i * 2 + 1]; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
    cx /= n; cz /= n;
    if (!hasTerrain(cx, cz) || b.top - heightAt(cx, cz) >= POT.HMAX) continue;
    for (let i = 0; i < n; i++) {
      yield; // 변마다(긴 변·많은 변 건물도 한 단계가 짧게)
      const j = (i + 1) % n, xi = P[i * 2], zi = P[i * 2 + 1], dx = P[j * 2] - xi, dz = P[j * 2 + 1] - zi, L = Math.hypot(dx, dz);
      if (L < POT.MIN_EDGE) continue;
      const ux = dx / L, uz = dz / L, sg = s < 0 ? -1 : 1, nx = uz * sg, nz = -ux * sg, mx = xi + dx / 2, mz = zi + dz / 2;
      if (!on(mx + nx * 3, mz + nz * 3, 4, 6) && !on(mx + nx * 6, mz + nz * 6, 4, 6)) continue;
      for (let t = 2; t < L - 2; t += POT.STEP) {
        const h = hash(xi + ux * t, zi + uz * t);
        if (h >= POT.P) continue;
        const off = 0.5 + h * 0.3, x = xi + ux * t + nx * off, z = zi + uz * t + nz * off; // 무리 중심(뒤 0.2m) → 뒷면이 벽에서 0.3~0.4m
        // 바닥 사각형(무리 X −1.1~1.4, Z −0.2~0.4)의 네 모서리·중심: 차도 노면·어느 건물(자기 건물 포함, 오목한 모서리) 안이면 생략
        //   로컬 X축 = makeRotationY(yaw)의 X = (nz, −nx) — 변 방향(ux)과 반대일 수 있음
        const ends = [[-1.1, -0.2], [1.4, -0.2], [-1.1, 0.4], [1.4, 0.4], [0, 0]].map(([a, c]) => [x + nz * a + nx * c, z - nx * a + nz * c]);
        if (ends.some(([qx, qz]) => on(qx, qz, 0, 5) || bAt(qx, qz).some(o => isBuilding(o) && pip(qx, qz, o.pts)))) continue;
        if (sAt(x, z).some(q => segD(x, z, q[0], q[1], q[2], q[3]) < POT.SHOP_PAD) || !hasTerrain(x, z)) continue;
        out.push({ x, y: heightAt(x, z), z, yaw: Math.atan2(nx, nz), tub: h < POT.P * POT.TUB_P });
      }
    }
  }
  return out;
}

function buildPotGeometry() {
  const parts = [];
  let tubStart = 0;
  const add = (g, x, y, z, rgb) => {
    g = g.index ? g.toNonIndexed() : g; g.translate(x, y, z); g.deleteAttribute('uv');
    const c = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < c.length; i++) c[i] = rgb[i % 3];
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push(g);
  };
  const clay = [0.55, 0.24, 0.12], leaf = [0.16, 0.36, 0.1], leaf2 = [0.24, 0.42, 0.12];
  [[-0.9, 0.17, 0.3], [-0.5, 0.13, 0.24], [-0.15, 0.15, 0.28]].forEach(([x, r, h], k) => {
    add(new THREE.CylinderGeometry(r, r * 0.75, h, 6, 1, true), x, h / 2, 0, clay);              // 화분
    add(new THREE.IcosahedronGeometry(r * 1.2), x, h + r, 0, k % 2 ? leaf2 : leaf);                // 잎 덩어리
  });
  add(new THREE.BoxGeometry(0.6, 0.28, 0.38), 0.4, 0.14, 0, [0.86, 0.86, 0.84]);                  // 스티로폼 상자
  add(new THREE.BoxGeometry(0.54, 0.12, 0.32), 0.4, 0.32, 0, leaf2);                               // 상추·고추 이랑
  tubStart = parts.reduce((a, g) => a + g.attributes.position.count, 0);
  add(new THREE.CylinderGeometry(0.34, 0.29, 0.3, 8, 1, true), 1.05, 0.15, 0.05, [0.72, 0.06, 0.05]); // 빨간 고무 대야
  add(new THREE.CircleGeometry(0.32, 8).rotateX(-Math.PI / 2), 1.05, 0.24, 0.05, [0.2, 0.22, 0.24]);  // 고인 물
  const m = mergeGeometries(parts, false), pos = m.attributes.position, d = new Float32Array(pos.count * 3);
  for (let i = tubStart; i < pos.count; i++) { d[i * 3] = pos.getX(i) - 0.4; d[i * 3 + 1] = pos.getY(i) - 0.1; d[i * 3 + 2] = pos.getZ(i); pos.setXYZ(i, 0.4, 0.1, 0); } // 대야는 상자 속 한 점으로 접음
  m.morphAttributes.position = [new THREE.BufferAttribute(d, 3)];
  m.morphTargetsRelative = true;
  return m;
}

export function createAlleyPots({ scene, heightAt, streamer, coll, isLowSpec }) {
  const maxCount = 2000, matrix = new THREE.Matrix4(), morph = { morphTargetInfluences: [0] };
  const props = createStreetProps({
    scene, streamer, coll, isLowSpec, name: 'alley-pots', geometry: buildPotGeometry(),
    material: new THREE.MeshLambertMaterial({ vertexColors: true }), maxCount, radius: [450, 220], move: 90, target: 'coll', withShop: true,
    compute: ({ coll: own, roads, bAt, shop }) => placePotsSteps({ own, roads, bAt, shop, heightAt, hasTerrain: (x, z) => streamer.hasTerrainAt(x, z) }),
    write(p, i, mesh) { mesh.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z)); morph.morphTargetInfluences[0] = p.tub ? 1 : 0; mesh.setMorphAt(i, morph); },
  });
  props.mesh.count = maxCount; props.mesh.setMorphAt(0, morph); props.mesh.count = 0; // morph 텍스처 maxCount 행 미리 할당
  return { mesh: props.mesh, update: props.update, stats: props.stats, get pots() { return props.items; }, dispose: () => props.dispose() };
}
