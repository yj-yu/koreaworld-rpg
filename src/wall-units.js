// [T64] 다세대 외벽 걸이형 에어컨 실외기 — 절차적 추정(실측 아님: 세대별 실외기 위치·유무 데이터 없음)
// 원본: feat/bldg-house 1d2e14cb src/wall-units.js(BLDG-C, 같은 저장소) — [B8] 배치 규칙·지오메트리는 그대로, 청크 캐시·색인·분산·메시 관리는 공용 src/street-props.js로 이관
// 배치: 렌더된 Near 청크 충돌체(coll.byChunk) 중 다세대로 보이는 건물(옥상 높이 − 중심 지반 9~20m, 풋프린트 60~600㎡,
//   물탱크·파라펫 띠 등 보조 충돌체 제외 — 워커가 유형 k를 충돌체에 싣지 않아 높이·면적만 씀)의 외벽 변을 따라
//   층마다 창 아래(층 바닥 + 0.05m부터 0.6m 높이) 창 칸 중앙에 건다.
//   층·창 칸은 워커 외벽과 같은 격자를 근사: 층 높이 = (옥상 − 코핑 0.9m − 중심 지반) / round(그 값 / 3.1m), 창 칸 = 변 길이 / round(L / 3.3m)
//   도로 쪽 면 우선: 변 바깥 4·8m 지점이 길(c≤6) 위면 창 칸의 55%, 아니면 20%(해시). 1층 제외, 도로 쪽 면은 상가 띠(4.5m) 위부터.
//   다음 경우 생략: 실외기 앞 0.45m 선(양끝·중앙)이 차도·골목(c≤5, 교량 제외) 위 · 다른 건물 풋프린트(그 높이까지 올라오는) 안 · 지형 미로딩
// 메시: 본체(0.8×0.6×0.3m) + 팬 그릴 판 + 철제 삼각 받침 2장 병합 InstancedMesh 1개(DC +1), 기본 MeshLambertMaterial(vertexColors), 셰이더 0
// 워커 바이트 0. [B8] 배치는 생성기(건물마다 yield) — 공용부가 프레임당 3ms(저사양 2ms)까지만 진행해 큰 청크(원본 최대 13~15ms)도 여러 프레임에 나눔
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createStreetProps, pip, hash, gridSteps } from './street-props.js';

export const UNIT = {
  W: 0.8, H: 0.6, D: 0.3, GAP: 0.05, FLOOR: 3.1, BAY: 3.3, COPING: 0.9, SHOP: 4.5,
  HMIN: 9, HMAX: 20, AMIN: 60, AMAX: 600, P_ROAD: 0.55, P_SIDE: 0.2, MIN_EDGE: 2.5,
};
const isBuilding = b => !b.tank && b.bx === undefined && b.pts && b.pts.length >= 6;

// 순수 배치 생성기(three 비의존). own: 이 청크 충돌체, near: 이웃 3×3 충돌체(침범 판정), roads: 이웃 3×3 roadSegs,
// bAt: near 격자 조회(공용부가 줌, 없으면 만듦). return [{ x, y, z, yaw }] — y = 실외기 바닥, 로컬 +Z = 외벽 바깥 법선
export function* placeUnitsSteps({ own, near = own, roads = [], bAt, heightAt, hasTerrain = () => true, maxCount = 4000 }) {
  const segs = [];
  for (const r of roads) {
    if (r.c > 6 || !r.pts || r.pts.length < 2) continue;
    for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i]; segs.push({ ax, az, bx, bz, hw: r.w / 2, c: r.c, bridge: r.bridge }); }
    if (segs.length % 64 < r.pts.length) yield;
  }
  // 길 세그먼트 격자(폭 절반 + 2m 여유 → 한 칸 조회로 충분)
  const rAt = yield* gridSteps(segs, s => [Math.min(s.ax, s.bx) - s.hw - 2, Math.min(s.az, s.bz) - s.hw - 2, Math.max(s.ax, s.bx) + s.hw + 2, Math.max(s.az, s.bz) + s.hw + 2]);
  bAt ||= yield* gridSteps(near, b => [b.x0, b.z0, b.x1, b.z1]);
  const dist = (x, z, s) => {
    const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2));
    return Math.hypot(x - s.ax - t * dx, z - s.az - t * dz);
  };
  const roadAt = (x, z, pad, maxC) => rAt(x, z).some(s => s.c <= maxC && !s.bridge && dist(x, z, s) < s.hw + pad);
  const inOther = (x, z, y, self) => bAt(x, z).some(b => b !== self && isBuilding(b) && b.top > y && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && pip(x, z, b.pts));

  const out = [];
  for (const b of own) {
    if (!isBuilding(b) || out.length >= maxCount) continue;
    yield;
    const P = b.pts, n = P.length / 2;
    let cx = 0, cz = 0, s = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; cx += P[i * 2]; cz += P[i * 2 + 1]; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
    cx /= n; cz /= n;
    const area = Math.abs(s) / 2;
    if (area < UNIT.AMIN || area > UNIT.AMAX || !hasTerrain(cx, cz)) continue;
    const gc = heightAt(cx, cz), hh = b.top - gc;
    if (!(hh >= UNIT.HMIN && hh < UNIT.HMAX)) continue;
    const facadeH = b.top - UNIT.COPING - gc, rows = Math.max(1, Math.round(facadeH / UNIT.FLOOR)), fh = facadeH / rows;
    if (fh < 2.4) continue;
    for (let i = 0; i < n && out.length < maxCount; i++) {
      const j = (i + 1) % n, xi = P[i * 2], zi = P[i * 2 + 1], dx = P[j * 2] - xi, dz = P[j * 2 + 1] - zi, L = Math.hypot(dx, dz);
      if (L < UNIT.MIN_EDGE) continue;
      const ux = dx / L, uz = dz / L;
      let nx = uz, nz = -ux; if (s < 0) { nx = -nx; nz = -nz; } // 워커와 같은 바깥 법선
      const mx = xi + dx / 2, mz = zi + dz / 2;
      const facing = roadAt(mx + nx * 4, mz + nz * 4, 0, 6) || roadAt(mx + nx * 8, mz + nz * 8, 0, 6);
      const p = facing ? UNIT.P_ROAD : UNIT.P_SIDE, bays = Math.max(1, Math.round(L / UNIT.BAY));
      const yaw = Math.atan2(nx, nz);
      for (let f = 1; f < rows; f++) {
        const y = gc + f * fh + 0.05; // 본체 0.05~0.65m: 창 아래를 거의 가리지 않음
        if (facing && y < gc + UNIT.SHOP) continue; // 도로 쪽 1층 상가 띠·차양 높이 피함
        for (let k = 0; k < bays && out.length < maxCount; k++) {
          const t = (k + 0.5) / bays * L, x = xi + ux * t, z = zi + uz * t;
          if (hash(x * 1.7 + f, z * 1.3 - f) >= p) continue;
          // 실외기 앞면 선(벽에서 0.45m)의 양끝·중앙: 차도 위·다른 건물 안이면 생략
          const fx = x + nx * (UNIT.GAP + UNIT.D + 0.1), fz = z + nz * (UNIT.GAP + UNIT.D + 0.1), hw = UNIT.W / 2 + 0.05;
          const pts = [[fx, fz], [fx - ux * hw, fz - uz * hw], [fx + ux * hw, fz + uz * hw]];
          if (pts.some(([qx, qz]) => roadAt(qx, qz, 0, 5) || inOther(qx, qz, y, b))) continue;
          out.push({ x, y, z, yaw });
        }
      }
    }
  }
  return out;
}
// 한 번에 끝까지(노드 검사용)
export const placeUnits = opts => { const it = placeUnitsSteps(opts); let r; while (!(r = it.next()).done); return r.value; };

// 로컬: 벽면 z=0, +Z 바깥, y=0 = 본체 바닥
function buildUnitGeometry() {
  const body = [0.72, 0.72, 0.66], grille = [0.16, 0.17, 0.18], steel = [0.22, 0.23, 0.24]; // 선형 색(lin(0.86..) 근사)
  const parts = [];
  const add = (g, rgb) => {
    g.deleteAttribute('uv');
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) col[i] = rgb[i % 3];
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g.index ? g.toNonIndexed() : g);
  };
  const { W, H, D, GAP } = UNIT;
  add(new THREE.BoxGeometry(W, H, D).translate(0, H / 2, GAP + D / 2), body);
  add(new THREE.PlaneGeometry(0.42, 0.42).translate(-0.13, H / 2, GAP + D + 0.004), grille); // 팬 그릴(앞면 왼쪽)
  // 철제 삼각 받침: 벽(z=0) 위 0.35m 아래 꼭짓점 → 본체 밑면 앞끝, 양면(±X 법선) 각 1장
  for (const x of [-W / 2 + 0.08, W / 2 - 0.08]) {
    const tri = (sx) => {
      const g = new THREE.BufferGeometry();
      const v = sx > 0 ? [x, 0, 0, x, 0, GAP + D, x, -0.35, 0] : [x, 0, 0, x, -0.35, 0, x, 0, GAP + D];
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([sx, 0, 0, sx, 0, 0, sx, 0, 0]), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));
      return g;
    };
    add(tri(1), steel); add(tri(-1), steel);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach(g => g.dispose());
  return merged;
}

export function createWallUnits({ scene, heightAt, streamer, coll, isLowSpec }) {
  const matrix = new THREE.Matrix4();
  const props = createStreetProps({
    scene, streamer, coll, isLowSpec, name: 'wall-ac-units', geometry: buildUnitGeometry(),
    material: new THREE.MeshLambertMaterial({ vertexColors: true }), maxCount: 2400,
    radius: [170, 110], move: 50, target: 'coll', // 실외기는 작아 원거리 이득이 적음 → Near 디테일보다 좁게
    compute: ({ coll: own, blds, roads, bAt }) => placeUnitsSteps({ own, near: blds, roads, bAt, heightAt, hasTerrain: (x, z) => streamer.hasTerrainAt(x, z) }),
    write: (p, i, mesh) => mesh.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z)),
  });
  props.mesh.receiveShadow = false; // 원본과 같음
  return { mesh: props.mesh, update: props.update, stats: props.stats, get units() { return props.items; }, dispose: () => props.dispose() };
}
