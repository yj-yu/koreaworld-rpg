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
import { createStreetProps, pip, hash, gridSteps, run, isBldg as isBuilding, ring, edge, roadIndex, mergeParts } from './street-props.js';

const UNIT_W = 0.8, UNIT_H = 0.6, UNIT_D = 0.3, UNIT_GAP = 0.05, UNIT_FLOOR = 3.1, UNIT_BAY = 3.3, UNIT_COPING = 0.9, UNIT_SHOP = 4.5, UNIT_HMIN = 9, UNIT_HMAX = 20, UNIT_AMIN = 60, UNIT_AMAX = 600, UNIT_P_ROAD = 0.55, UNIT_P_SIDE = 0.2, UNIT_MIN_EDGE = 2.5;
// [BLDG-A5j] 상수는 지역 const(최소화 때 숫자로 접힘), 객체는 도구·검사용 export(번들에서 안 쓰이면 제거됨)
export const UNIT = { W: UNIT_W, H: UNIT_H, D: UNIT_D, GAP: UNIT_GAP, FLOOR: UNIT_FLOOR, BAY: UNIT_BAY, COPING: UNIT_COPING, SHOP: UNIT_SHOP, HMIN: UNIT_HMIN, HMAX: UNIT_HMAX, AMIN: UNIT_AMIN, AMAX: UNIT_AMAX, P_ROAD: UNIT_P_ROAD, P_SIDE: UNIT_P_SIDE, MIN_EDGE: UNIT_MIN_EDGE };

// 순수 배치 생성기(three 비의존). own: 이 청크 충돌체, near: 이웃 3×3 충돌체(침범 판정), roads: 이웃 3×3 roadSegs,
// bAt: near 격자 조회(공용부가 줌, 없으면 만듦). return [{ x, y, z, yaw }] — y = 실외기 바닥, 로컬 +Z = 외벽 바깥 법선
export function* placeUnitsSteps({ own, near = own, roads = [], bAt, heightAt, hasTerrain = () => true, maxCount = 4000 }) {
  const on = yield* roadIndex(roads, 6); // [BLDG-A5j] 공용 길 격자(조회 여유 0 → 경계 상자 ±폭/2로 충분, 결과 같음)
  bAt ||= yield* gridSteps(near, b => [b.x0, b.z0, b.x1, b.z1]);
  const roadAt = (x, z, pad, maxC) => on(x, z, pad, maxC, 0, 1);
  const inOther = (x, z, y, self) => bAt(x, z).some(b => b !== self && isBuilding(b) && b.top > y && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && pip(x, z, b.pts));

  const out = [];
  for (const b of own) {
    if (!isBuilding(b) || out.length >= maxCount) continue;
    yield;
    const P = b.pts, [cx, cz, s, n] = ring(P);
    const area = Math.abs(s) / 2;
    if (area < UNIT_AMIN || area > UNIT_AMAX || !hasTerrain(cx, cz)) continue;
    const gc = heightAt(cx, cz), hh = b.top - gc;
    if (!(hh >= UNIT_HMIN && hh < UNIT_HMAX)) continue;
    const facadeH = b.top - UNIT_COPING - gc, rows = Math.max(1, Math.round(facadeH / UNIT_FLOOR)), fh = facadeH / rows;
    if (fh < 2.4) continue;
    for (let i = 0; i < n && out.length < maxCount; i++) {
      const [xi, zi, dx, dz, L] = edge(P, i, n);
      if (L < UNIT_MIN_EDGE) continue;
      const ux = dx / L, uz = dz / L;
      let nx = uz, nz = -ux; if (s < 0) { nx = -nx; nz = -nz; } // 워커와 같은 바깥 법선
      const mx = xi + dx / 2, mz = zi + dz / 2;
      const facing = roadAt(mx + nx * 4, mz + nz * 4, 0, 6) || roadAt(mx + nx * 8, mz + nz * 8, 0, 6);
      const p = facing ? UNIT_P_ROAD : UNIT_P_SIDE, bays = Math.max(1, Math.round(L / UNIT_BAY));
      const yaw = Math.atan2(nx, nz);
      for (let f = 1; f < rows; f++) {
        const y = gc + f * fh + 0.05; // 본체 0.05~0.65m: 창 아래를 거의 가리지 않음
        if (facing && y < gc + UNIT_SHOP) continue; // 도로 쪽 1층 상가 띠·차양 높이 피함
        for (let k = 0; k < bays && out.length < maxCount; k++) {
          const t = (k + 0.5) / bays * L, x = xi + ux * t, z = zi + uz * t;
          if (hash(x * 1.7 + f, z * 1.3 - f) >= p) continue;
          // 실외기 앞면 선(벽에서 0.45m)의 양끝·중앙: 차도 위·다른 건물 안이면 생략
          const fx = x + nx * (UNIT_GAP + UNIT_D + 0.1), fz = z + nz * (UNIT_GAP + UNIT_D + 0.1), hw = UNIT_W / 2 + 0.05;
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
export const placeUnits = opts => run(placeUnitsSteps(opts));

// 로컬: 벽면 z=0, +Z 바깥, y=0 = 본체 바닥
function buildUnitGeometry() {
  const body = [0.72, 0.72, 0.66], grille = [0.16, 0.17, 0.18], steel = [0.22, 0.23, 0.24]; // 선형 색(lin(0.86..) 근사)
  const parts = [], add = (g, rgb) => parts.push([g, rgb]);
  const W = UNIT_W, H = UNIT_H, D = UNIT_D, GAP = UNIT_GAP;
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
  return mergeParts(parts);
}

export function createWallUnits(o) { // [BLDG-A5j] o = { scene, heightAt, streamer, coll, isLowSpec } 그대로 공용부에
  const props = createStreetProps({
    ...o, name: 'wall-ac-units', geometry: buildUnitGeometry(), alias: 'units', maxCount: 2400,
    radius: [170, 110], move: 50, target: 'coll', // 실외기는 작아 원거리 이득이 적음 → Near 디테일보다 좁게
    compute: ({ coll: own, blds, roads, bAt, H, ter }) => placeUnitsSteps({ own, near: blds, roads, bAt, heightAt: H, hasTerrain: ter }),
  });
  props.mesh.receiveShadow = false; // 원본과 같음
  return props;
}
