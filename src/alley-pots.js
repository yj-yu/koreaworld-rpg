// 골목 담장 앞 화분 줄, 스티로폼 텃밭 상자, 빨간 고무 대야([B75] + 종량제 봉투 더미, 봉투는 bake 행), 절차적 추정(실측 아님: 실제 위치,유무 데이터 없음)
// 배치: Near 청크 collider 건물(옥상 − 지반 30m 미만, 물탱크,파라펫 제외)의 외벽 변 중 바깥 3m 또는 6m 지점이 주거 골목(c4~c6) 노면인 면에서
//   9m 간격 후보마다 해시 35%, 벽에서 0.3~0.4m 띄워(뒷면 기준, 화분,상자 앞면 ≤ 0.8m, 대야 앞면 ≤ 1.0m) 한 무리(화분 3 + 텃밭 상자, 30%는 대야 추가)
//   생략: 변 4m 미만, 무리 바닥 네 모서리,중심이 차도(c≤5) 노면 안 또는 건물 풋프린트 안, 상가 띠(출입구) 면 1.5m 안, 지형 미로딩
// 메시: 병합 InstancedMesh 1개(DC +1), 대야는 per-instance morph로만 펼침(src/street-poles.js 변압기와 같은 방식), MeshLambertMaterial(vertexColors), 셰이더 0
// 공용 src/street-props.js(target 'coll' + withShop, 생성기 compute로 시간 분할)
import * as THREE from './three-ns.js';
import { createStreetProps, pip, hash, gridSteps, segD, isBldg as isBuilding, ring, edge, mergeParts, groundIndex, Mmax, Mmin, Matan2 } from './street-props.js';
import { facesFromShop } from './projecting-signs.js';
import { treeSeason } from './season.js';

// 상수는 지역 const(최소화 때 숫자로 접힘), 객체는 도구,검사용 export(번들에서 안 쓰이면 제거됨)
// 숫자 상수는 쓰는 곳에 같은 리터럴로 바꿈(번들 gzip 절감, 값,연산 순서 같아 결과 비트 동일), 아래 객체가 이름,값 표(도구,문서용, 번들에선 tree-shake로 빠짐)
export const POT = { STEP: 9, P: 0.35, TUB_P: 0.3, HMAX: 30, MIN_EDGE: 4, SHOP_PAD: 1.5 };

// 반환 [{ x, y, z, yaw, tub }], 로컬 +Z = 벽 바깥, X = 벽 방향
// 인자 이름 = 공용 compute ctx 이름(coll,blds,H*ter) → compute에 함수 그대로
export function* placePotsSteps({ coll: own, rd, bAt, shop, H: heightAt, ter: hasTerrain, rm, tx, tz }) {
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

function buildPotGeometry() {
  const parts = [], add = (g, x, y, z, rgb) => parts.push([g, rgb, x, y, z]);
  // 겨울(가로수 잎이 없는 12/1~4/4, src/season.js)에는 바깥 화분의 풀이 말라 줄고 텃밭 상자는 흙만 남는다. 가운데 화분은 사철 푸른 나무로 둔다(추정: 화분 종류 자료 없음)
  const dry = treeSeason().k === 'bare';
  const clay = [0.55, 0.24, 0.12], leaf = dry ? [0.34, 0.27, 0.15] : [0.16, 0.36, 0.1], leaf2 = [0.24, 0.42, 0.12], soil = [0.2, 0.15, 0.1];
  [[-0.9, 0.17, 0.3], [-0.5, 0.13, 0.24], [-0.15, 0.15, 0.28]].forEach(([x, r, h], k) => {
    const s = dry && !(k % 2) ? 0.7 : 1.2;
    add(new THREE.CylinderGeometry(r, r * 0.75, h, 6, 1, true), x, h / 2, 0, clay);              // 화분
    add(new THREE.SphereGeometry(r * s, 6, 4), x, h + r * s / 1.2, 0, k % 2 ? (dry ? [0.13, 0.27, 0.1] : leaf2) : leaf); // 잎 덩어리
  });
  add(new THREE.BoxGeometry(0.6, 0.28, 0.38), 0.4, 0.14, 0, [0.86, 0.86, 0.84]);                  // 스티로폼 상자
  add(new THREE.BoxGeometry(0.54, 0.12, 0.32), 0.4, dry ? 0.25 : 0.32, 0, dry ? soil : leaf2);                               // 상추,고추 이랑
  add(new THREE.CylinderGeometry(0.34, 0.29, 0.3, 8, 1, true), 1.05, 0.15, 0.05, [0.72, 0.06, 0.05]); // 빨간 고무 대야
  add(new THREE.CircleGeometry(0.32, 8).rotateX(-Math.PI / 2), 1.05, 0.24, 0.05, [0.2, 0.22, 0.24]);  // 고인 물
  // B75 봉투 더미(똑같은 공 3개)는 빼고 봉투 GLB bake 행으로(scripts/lib/tub-bags.mjs, 대야 무리마다 모양,크기,방향 다름). 바닥 X 2.2m 검사는 그 자리용으로 유지
  return mergeParts(parts, [8, 0.4, 0.1, 0]); // 대야(8번 부품부터)는 상자 속 한 점으로 접음
}

export const createAlleyPots = o => createStreetProps({
    ...o, geometry: buildPotGeometry(), morph: 'tub', maxCount: 2000, radius: [450, 220], move: 90, target: 'coll', withShop: true, ground: true,
    compute: placePotsSteps,
  });
