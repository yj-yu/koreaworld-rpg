// 골목 담장 앞 화분 줄, 스티로폼 텃밭 상자, 빨간 고무 대야([B75] + 종량제 봉투 더미, 봉투는 bake 행), 절차적 추정(실측 아님: 실제 위치,유무 데이터 없음)
// 배치: Near 청크 collider 건물(옥상 − 지반 30m 미만, 물탱크,파라펫 제외)의 외벽 변 중 바깥 3m 또는 6m 지점이 주거 골목(c4~c6) 노면인 면에서
//   9m 간격 후보마다 해시 35%, 벽에서 0.3~0.4m 띄워(뒷면 기준, 화분,상자 앞면 ≤ 0.8m, 대야 앞면 ≤ 1.0m) 한 무리(화분 3 + 텃밭 상자, 30%는 대야 추가)
//   생략: 변 4m 미만, 무리 바닥 네 모서리,중심이 차도(c≤5) 노면 안 또는 건물 풋프린트 안, 상가 띠(출입구) 면 1.5m 안, 지형 미로딩
// 메시: InstancedMesh 1개(DC +1), 대야는 인스턴스 색 한 칸으로 켜고 끈다. 모양과 세 버전은 public/props/shop-alley-dress.js pots
// 공용 src/street-props.js(target 'coll' + withShop, 생성기 compute로 시간 분할)
// Outside the bundle: src/street-props-bundle.js fetches this file once and calls make(L).create(o). Node tests and scripts use src/alley-pots.js, which passes the same helpers.
const { max: Mmax, min: Mmin, atan2: Matan2 } = Math;

export const POT = { STEP: 9, P: 0.35, TUB_P: 0.3, HMAX: 30, MIN_EDGE: 4, SHOP_PAD: 1.5 };

// The stair towers of a mesh in squares of 4 m: 'i,j' -> [x, z, ...]
export function stairCells(stairs) {
  const A = stairs?.instanceMatrix.array, cells = new Map();
  for (let i = 0; i < (stairs?.count || 0) * 16; i += 16) { const k = Math.floor(A[i + 12] / 4) + ',' + Math.floor(A[i + 14] / 4); (cells.get(k) || cells.set(k, []).get(k)).push(A[i + 12], A[i + 14]); }
  return cells;
}
// Does a row of pots (-1.1 to 1.4 m along the wall, 2.2 m with a tub) stand before one of these towers, 3.4 m wide?
export function atStairs({ x, z, yaw, tub }, cells) {
  const c = Math.cos(yaw), s = Math.sin(yaw), I = Math.floor(x / 4), J = Math.floor(z / 4);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
    const list = cells.size ? cells.get(I + i + ',' + (J + j)) || [] : [];
    for (let k = 0; k < list.length; k += 2) { const u = list[k] - x, v = list[k + 1] - z, a = u * c - v * s; if (Math.abs(u * s + v * c) < 1.6 && a > -2.85 && a < (tub ? 3.95 : 3.15)) return true; }
  }
  return false;
}

export function make({ THREE, createStreetProps, pip, hash, gridSteps, segD, isBldg: isBuilding, ring, edge, dress, stub, groundIndex, facesFromShop }) {
  // 상수는 지역 const(최소화 때 숫자로 접힘), 객체는 도구,검사용 export(번들에서 안 쓰이면 제거됨)
  // 숫자 상수는 쓰는 곳에 같은 리터럴로 바꿈(번들 gzip 절감, 값,연산 순서 같아 결과 비트 동일), 아래 객체가 이름,값 표(도구,문서용, 번들에선 tree-shake로 빠짐)

  // 반환 [{ x, y, z, yaw, tub }], 로컬 +Z = 벽 바깥, X = 벽 방향
  // 인자 이름 = 공용 compute ctx 이름(coll,blds,H*ter) → compute에 함수 그대로
  function* placePotsSteps({ coll: own, rd, bAt, shop, H: heightAt, ter: hasTerrain, rm, tx, tz }) {
    const on = (x, z, lo, hi) => rd(x, z, 0, hi, lo, 1), gy = yield* groundIndex(rm, heightAt, tx, tz); // gy: 노면,보도 보정 바닥 // 공용 길 격자(다리 제외는 조회에서)
    // 상가 띠 면(출입구): shop 메시 사각형의 아래 두 정점 A*B
    const sAt = yield* gridSteps(shop ? facesFromShop(shop) : [], q => [Mmin(q.ax, q.bx) - 3, Mmin(q.az, q.bz) - 3, Mmax(q.ax, q.bx) + 3, Mmax(q.az, q.bz) + 3]); // 간판과 같은 면 해석
    const out = [];
    for (const b of own) {
      if (!isBuilding(b)) continue;
      const P = b.pts, [cx, cz, s, n] = ring(P);
      if (!hasTerrain(cx, cz) || b.top - heightAt(cx, cz) >= 30) continue;
      for (let i = 0; i < n; i++) {
        yield; // 변마다(긴 변,많은 변 건물도 한 단계가 짧게)
        const [xi, zi, dx, dz, L] = edge(P, i, n);
        if (L < 4) continue;
        const ux = dx / L, uz = dz / L, sg = s < 0 ? -1 : 1, nx = sg * uz, nz = -sg * ux, mx = xi + dx / 2, mz = zi + dz / 2;
        if (![3, 6].some(e => on(mx + nx * e, mz + nz * e, 4, 6))) continue;
        for (let t = 2; t < L - 2; t += 9) {
          const h = hash(xi + ux * t, zi + uz * t);
          if (h >= 0.35) continue;
          const off = 0.5 + h * 0.3, x = xi + ux * t + nx * off, z = zi + uz * t + nz * off; // 무리 중심(뒤 0.2m) → 뒷면이 벽에서 0.3~0.4m
          // 바닥 사각형(무리 X −1.1~1.4, Z −0.2~0.4)의 네 모서리,중심: 차도 노면,어느 건물(자기 건물 포함, 오목한 모서리) 안이면 생략
          //   로컬 X축 = makeRotationY(yaw)의 X = (nz, −nx), 변 방향(ux)과 반대일 수 있음
          // 대야 무리(30%)는 바깥쪽에 종량제 봉투 더미(로컬 X 1.4~2.15)까지 → 그 무리만 바닥 사각형 X 끝을 2.2m로 넓혀 검사
          // 상가 띠 면 생략 거리도 X + 0.1(일반 1.5m 그대로, 대야+봉투 2.3m, 리뷰 A5cg nit 2), 면 격자 여유 2 → 3m(조회 후보만 넓힘)
          const tub = h < 0.35 * 0.3, X = tub ? 2.2 : 1.4, ends = [[-1.1, -0.2], [X, -0.2], [-1.1, 0.4], [X, 0.4], [0, 0]].map(([a, c]) => [x + nz * a + nx * c, z - nx * a + nz * c]);
          if (ends.some(([qx, qz]) => on(qx, qz, 0, 5) || bAt(qx, qz).some(o => isBuilding(o) && pip(qx, qz, o.pts)))) continue;
          const y = gy(ends); // 무리 바닥 네 모서리,중심 최저(차 > 0.25m, 보도 턱 걸침,경사, 면 생략)
          if (sAt(x, z).some(q => segD(x, z, q.ax, q.az, q.bx, q.bz) < X + .1) || !hasTerrain(x, z) || y !== y) continue;
          out.push({ x, y, z, yaw: Matan2(nx, nz), tub });
        }
      }
    }
    return out;
  }

  const m4 = new THREE.Matrix4(), c = new THREE.Color(), NONE = new THREE.Vector3();
  // 모양: public/props/shop-alley-shapes.js pots(겨울에는 마른 풀과 흙, 가운데 화분은 사철 푸른 나무). 대야가 있는 무리는 인스턴스 색 b = 1
  // A row of pots in front of a villa's stair tower (rooftops.js) stood on its doorstep (Haebangchon, 2026-12): it is folded away.
  const createAlleyPots = o => {
    let stairs, version = -1, cells;
    const find = () => stairs?.parent === o.scene ? stairs : o.scene.children?.find(m => m.name === 'villa-stair-entry');
    const write = (q, i, mesh) => {
      if (!i) cells = stairCells(find());
      m4.makeRotationY(q.yaw).setPosition(q.x, q.y, q.z);
      if (atStairs(q, cells)) m4.scale(NONE);
      mesh.setMatrixAt(i, m4); mesh.setColorAt(i, c.setRGB(1, 1, +q.tub));
    };
    const api = dress(createStreetProps({
      ...o, geometry: stub(), col: true, maxCount: 2000, radius: [450, 220], move: 90, target: 'coll', withShop: true, ground: true,
      compute: placePotsSteps, write,
    }), 'pots', o), up = api.update;
    // the towers arrive and change on their own time
    api.update = (dt, p) => {
      up(dt, p);
      const next = find(), v = next?.instanceMatrix.version ?? -1;
      if (!api.items.length || next === stairs && v === version) return;
      stairs = next; version = v;
      api.items.forEach((q, i) => write(q, i, api.mesh));
      api.mesh.instanceMatrix.needsUpdate = true;
    };
    return api;
  };

  return { placePotsSteps, create: createAlleyPots };
}
