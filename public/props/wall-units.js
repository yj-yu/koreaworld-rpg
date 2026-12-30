// 다세대 외벽 걸이형 에어컨 실외기, 절차적 추정(실측 아님: 세대별 실외기 위치,유무 데이터 없음)
// 원본: feat/bldg-house 1d2e14cb src/wall-units.js(BLDG-C, 같은 저장소), 배치 규칙,지오메트리는 그대로, 청크 캐시,색인,분산,메시 관리는 공용 src/street-props.js로 이관
// 배치: 렌더된 Near 청크 충돌체(coll.byChunk) 중 다세대로 보이는 건물(옥상 높이 − 중심 지반 9~20m, 풋프린트 60~600㎡,
//   물탱크,파라펫 띠 등 보조 충돌체 제외, 워커가 유형 k를 충돌체에 싣지 않아 높이,면적만 씀)의 외벽 변을 따라
//   층마다 창 아래(층 바닥 + 0.05m부터 0.6m 높이) 창 칸 중앙에 건다.
//   층,창 칸은 워커 외벽과 같은 격자를 근사: 층 높이 = (옥상 − 코핑 0.9m − 중심 지반) / round(그 값 / 유형별 층고), 창 칸 = 변 길이 / round(L / 유형별 창 폭). 예전엔 모든 유형을 3.1 x 3.3m로 봐서 실외기가 창 한가운데 떠 있었다
//   도로 쪽 면 우선: 변 바깥 4,8m 지점이 길(c≤6) 위면 창 칸의 55%, 아니면 20%(해시). 1층 제외, 도로 쪽 면은 상가 띠(4.5m) 위부터.
//   다음 경우 생략: 실외기 앞 0.45m 선(양끝,중앙)이 차도,골목(c≤5, 교량 제외) 위, 다른 건물 풋프린트(그 높이까지 올라오는) 안, 지형 미로딩,
//     (방범창도 벽 앞 0.02,0.2m 선으로 같은 검사) 그 선이나 벽 앞 0.02,0.2m 선(양끝,중앙)이 낮은 k 2 이웃(옥상 − 지반 ≤ 8.5m) 풋프린트 안이고 실외기 바닥이 그 옥상 + 3.3m(곡선 기와 지붕 몫) 아래
// 메시: 본체(0.8×0.6×0.3m) + 팬 그릴 + 볼트 박은 삼각 받침 + 테이프 감은 배관, 배수 호스 병합 InstancedMesh 1개(DC +1), MeshLambertMaterial(vertexColors) + 공용 때, 녹 셰이더(prop-wear.js), 크기와 색은 인스턴스마다 추정
// 워커 바이트 0. 배치는 생성기(건물마다 yield), 공용부가 프레임당 3ms(저사양 2ms)까지만 진행해 큰 청크(원본 최대 13~15ms)도 여러 프레임에 나눔
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o), 노드 검사는 src/wall-units.js가 같은 L로 묶음
// 상수는 지역 const(최소화 때 숫자로 접힘), 객체는 도구,검사용 export(번들에서 안 쓰이면 제거됨)
// 숫자 상수는 쓰는 곳에 같은 리터럴로 바꿈(번들 gzip 절감, 값,연산 순서 같아 결과 비트 동일), 아래 객체가 이름,값 표(도구,문서용, 번들에선 tree-shake로 빠짐)
// 배관과 배수 호스(추정, 세대별 배관 자료 없음): 테이프를 감은 배관이 창 아래를 지나 창과 창 사이 기둥을 타고 창 머리 옆 구멍으로 들어간다(실외기 열에 여섯쯤).
//   다세대만: 상가와 사무실은 창 사이 기둥이 좁아 배관이 유리에 걸린다
//   나머지는 바로 뒷벽으로 들어가는 짧은 배관 그대로. 배수 호스는 열에 넷쯤 기둥을 따라 1.6 m 늘어진다(상가 띠 위에서는 그리지 않음)
//   같은 재질의 인스턴스 메시 둘이라 실외기와 한 페이지로 묶여 그리기가 늘지 않는다(app-ext/prop-levels.js)
import { toGeometry } from './shop-alley-kit.js';
import { levels } from './prop-dress.js';
import { shape } from './shop-alley-shapes.js';
import { wallSigns } from '../props-ext/wall-signs.js';
export const RUN = 1.5; // 그린 가로 길이. 인스턴스 x 크기로 실제 기둥까지 늘인다
const TAPE = [.62, .605, .55], HOSE = [.36, .365, .36], dim = (c, f) => c.map(v => v * f);
// 로컬 원점과 축은 실외기와 같다. 배관은 실외기 모델의 벽 구멍 자리(.045, -.245), 호스는 모델 호스 끝(-.128, -.385)에서 이어진다
export function pipeRun(k) {
  const lv = k.lv, n = [3, 4, 5][lv], z = .034, X = RUN, r = .029;
  const P = lv ? [[.03, -.243, z], [.75, -.266, z], [X - .09, -.245, z], [X, -.15, z], [X + .012, .9, z], [X, 2.02, z], [X - .035, 2.08, .002]] : [[.03, -.25, z], [X, -.25, z], [X, 2.06, z]];
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], m = lv > 1 ? Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .2)) : 1, at = t => a.map((v, j) => v + (b[j] - v) * t);
    for (let j = 0; j < m; j++) k.rod(at(j / m), at((j + 1) / m), r, n, dim(TAPE, j & 1 ? .87 : 1)); // 감은 테이프 마디
  }
  if (lv > 1) { // 새들(배관 고정쇠)과 구멍을 메운 퍼티
    for (const y of [.12, 1.02, 1.86]) { k.box(X - .034, X + .044, y - .012, y + .012, .004, z + .032, [.4, .41, .42], 'k'); for (const s of [-1, 1]) k.box(X + .005 + s * .055 - .02, X + .005 + s * .055 + .02, y - .012, y + .012, .002, .006, [.4, .41, .42], 'k'); }
    k.disc(X - .035, 2.085, .003, .06, 12, [.42, .4, .36]);
  }
  for (const v of k.v) v[2] = Math.max(v[2], .001);
}
export function hoseRun(k) {
  const lv = k.lv, X = RUN - .075, z = .016;
  const P = lv ? [[-.128, -.385, .022], [.3, -.43, z], [.95, -.415, z], [X - .05, -.455, z], [X, -.56, z], [X - .012, -1.3, z], [X + .012, -1.92, .024], [X + .02, -2, .05]] : [[-.128, -.39, z], [X, -.45, z], [X, -2, z]];
  for (let i = 1; i < P.length; i++) k.rod(P[i - 1], P[i], .011, lv > 1 ? 6 : 3, HOSE);
  for (const v of k.v) v[2] = Math.max(v[2], .001);
}
export const UNIT = { W: 0.8, H: 0.6, D: 0.3, GAP: 0.05, FLOOR: 3.1, BAY: 3.3, COPING: 0.9, SHOP: 4.5, HMIN: 9, HMAX: 20, AMIN: 60, AMAX: 600, P_ROAD: 0.55, P_SIDE: 0.2, MIN_EDGE: 2.5 };
export function make({ THREE, createStreetProps, pip, hash, run, isBldg: isBuilding, ring, edge, dress, stub, rnd }) {
  const { max: Mmax, round: Mround, abs: Mabs, atan2: Matan2, min: Mmin } = Math;
// 순수 배치 생성기(three 비의존). own: 이 청크 충돌체, near: 이웃 3×3 충돌체(침범 판정), roads: 이웃 3×3 roadSegs,
// bAt: near 격자 조회(공용부가 줌, 없으면 만듦). return [{ x, y, z, yaw }], y = 실외기 바닥, 로컬 +Z = 외벽 바깥 법선
// 인자 이름 = 공용 compute ctx 이름(coll,blds,H*ter) → compute에 함수 그대로
function* placeUnitsSteps({ coll: own, rd: on, bAt, H: heightAt, ter: hasTerrain, maxCount = 4000 }) {
  // on = 공용 길 색인(ctx.rd, 조회마다 hi 5,6,다리 제외, 전 roadIndex(roads, 6)과 결과 같음)
  const roadAt = (x, z, pad, maxC) => on(x, z, pad, maxC, 0, 1);
  const inAny = (x, z) => bAt(x, z).some(b => isBuilding(b) && pip(x, z, b.pts)); // 워커 inB(자기 포함 모든 건물 풋프린트)와 같은 판정
  // The front of a unit needs both wall and roof clearance. The bars and
  // the two probes behind the front only need roof clearance. Visit the
  // shared building bucket once per point, and sample the terrain only
  // inside a low neighbour whose roof could actually reach this height.
  function occupied(x, z, y, self, walls, roofs) {
    const list = bAt(x, z);
    let ground;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b === self || !(x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)) continue;
      const wall = walls && b.top > y;
      // Reserve 3.3 m above low houses for the curved hanok roof.
      if (!wall && !(roofs && b.k === 2 && b.top + 3.3 > y)) continue;
      if (!isBuilding(b) || !pip(x, z, b.pts)) continue;
      if (wall || b.top - (ground ??= heightAt(x, z)) <= 8.5) return true;
    }
    return false;
  }
  function obstructed(b, x, z, y, ux, uz, nx, nz, half, unit) {
    for (let i = unit ? 2 : 1; i >= 0; i--) {
      const front = i === 2, d = front ? .45 : i ? .2 : .02;
      const X = x + nx * d, Z = z + nz * d;
      for (let j = 0; j < 3; j++) {
        const offset = j === 0 ? 0 : j === 1 ? -half : half;
        const px = X + ux * offset, pz = Z + uz * offset;
        if (front && roadAt(px, pz, 0, 5) || occupied(px, pz, y, b, front, true)) return true;
      }
    }
    return false;
  }

  const out = [], bars = []; // 방범창은 따로 모아 끝에 붙임, 실외기 순서,청크 상한(maxCount, 실외기만 셈) 그대로
  for (const b of own) {
    if (!isBuilding(b) || out.length >= maxCount) continue;
    yield;
    if (b.k > 2 || b.fl === false) continue;
    const P = b.pts, [cx, cz, s, n] = ring(P), D = s < 0 ? -1 : 1;
    if (Mabs(s) < 120 || Mabs(s) > 1200 || // 면적 = |s|/2 비교를 2배로(÷2는 정확, 같은 판정)
        !hasTerrain(cx, cz)) continue;
    // 저층 방범창(B31 3위, 절차적 추정, 실제 설치 여부 데이터 없음): Q = 다세대(k=2)면 워커 창 칸 목표 폭 3.3,(0.8 + 0.35,hr(13,13)), 아니면 false
    //   (false면 L / Q = Infinity라 아래 칸 수 비교가 항상 거짓, 따로 k 검사 안 함)
    const gc = heightAt(cx, cz), hh = b.top - gc, Q = b.k === 2, j = .8 + .35 * rnd(Mround(cx * 13), Mround(cz * 13)),
      // 워커 창 격자(PROFILE[3], [12]): 아파트 2.9 x 3, 나머지 폭은 건물마다 다름
      W = b.k === 1 ? 3 : 3.3 * j, FL = b.k === 1 ? 2.9 : 3.1;
    // The windows of shops, offices, schools and factories reach down close to the floor line: a unit on the wall would hang in front of the
    // glass. Theirs stand on the roof (roof-life.js). Villas and apartments keep a sill high enough for a unit below it.
    if (!(hh >= 9 && hh < 20)) continue; // fl = 워커가 정한 층 수, 유리 커튼월은 false (벽걸이 실외기 없음)
    // 모임지붕, 박공지붕은 top이 용마루라 처마까지만 층으로 나눈다 (전에는 실외기와 창살이 층마다 위로 밀려 창유리 앞에 걸렸다)
    const facadeH = b.top - (b.ridge ? b.ridge[4] : 0) - 0.9 - gc, rows = b.fl || Mmax(1, Mround(facadeH / FL)), fh = facadeH / rows;
    if (fh < 2.4) continue;
    // 창 칸 폭을 실측 값이나 유리 면 규칙으로 바꾼 건물은 여기 격자와 창이 어긋난다: 워커가 센 창 수(b.win)와 같을 때만 창 사이로 긴 배관을 올린다
    // 1층 창은 거의 모두 창살이 있고 2층은 집마다 다르다: 열 채 중 여섯(추정)
    const low = rnd(Mround(cx * 23), Mround(cz * 29)) < .6;
    let grid;
    const fits = () => {
      if (b.win === undefined) return true;
      let c = 0;
      for (let i = 0; i < n; i++) {
        const [xi, zi, dx, dz, L] = edge(P, i, n), nx = D * dz / L, nz = -D * dx / L;
        if (!(L > 0) || L / W < .34 || [2, 4].some(o => [.25, .75].every(t => inAny(xi + dx * t + nx * o, zi + dz * t + nz * o)))) continue;
        c += Mmax(1, Mround(L / W));
      }
      return c * rows === b.win;
    };
    for (let i = 0; i < n && out.length < maxCount; i++) {
      const [xi, zi, dx, dz, L] = edge(P, i, n);
      if (L < 2.5) continue;
      const ux = dx / L, uz = dz / L;
      const nx = D * uz, nz = -D * ux; // 워커와 같은 바깥 법선
      const mx = xi + dx / 2, mz = zi + dz / 2;
      const facing = [4, 8].some(e => roadAt(mx + nx * e, mz + nz * e, 0, 6));
      // b.tops: upper edge of each shop front the worker painted. On a slope, or on a yard, that is not 4.5 m above the middle of the building.
      const p = facing ? 0.55 : 0.2, bays = Mmax(1, Mround(L / W));
      // 워커 면 역할과 같은 판정: 다세대 면 25,75% 두 점 바깥 2m 또는 4m가 건물 안이면 워커가 무창 측벽으로 그림 → 그 면엔 방범창 생략(빈 벽에 뜬 창살 방지). 실외기는 측벽에도 흔해 그대로. 이 판정은 청크 경계 너머 이웃도 봐 워커(같은 청크 건물만)보다 넓음, 창 있는 면에서 방범창이 빠질 수는 있어도 빈 벽에 남지는 않음
      const pw = Q && [2, 4].some(o => [.25, .75].every(t => inAny(xi + dx * t + nx * o, zi + dz * t + nz * o)));
      const yaw = Matan2(nx, nz);
      // 워커가 상가 층띠와 간판에 남긴 면(b.sg)은 중앙 최대 12m, 변 끝 1.6m 안쪽에 실외기 반폭 0.45m 여유를 둔다.
      // 워커 층 격자와 최대 1.1m 어긋나는 동이 있어 2~5층선까지 비운다.
      const sw = b.sg?.includes(i) && Mmin(6, L / 2 - 1.6) + 0.45;
      // 1층 창살(f = 0, 실외기 없음): 필로티(b.pil)와 상가 면은 제외. 현관(villa-stair-entry) 앞 창살은 놓은 뒤 wr가 숨긴다
      for (let f = Q && !b.pil ? 0 : 1; f < rows; f++) {
        const y = gc + f * fh + 0.05; // 본체 0.05~0.65m: 창 아래를 거의 가리지 않음
        if (facing && !Q && y < gc + 4.5 || y < b.tops?.[i] + .15) continue; // 도로 쪽 1층 상가 띠,차양 높이 피함
        for (let k = 0; k < bays && out.length < maxCount; k++) {
          const t = (k + 0.5) / bays * L, x = xi + ux * t, z = zi + uz * t;
          // 2층(f=1) 창마다 세로 창살 판, 실외기 해시,검사 전에(실외기 유무와 무관). 조건:
          //  , 워커 창 칸 수 = 실외기 칸 수(round(L/3.3))인 변만 → 칸 중심 = 워커 창 중심(창 폭 = 칸 × 0.656, 판 0.68배). 다르면 창과 어긋나므로 생략(정렬 96%, 표본 검사)
          // , 상가가 열린 면(b.tops)만 뺀다. 도로 쪽 면을 모두 빼던 때엔 망원동 다세대 앞면에 방범창이 하나도 없었다. 간판과 겹치는 창살은 wr가 숨긴다
          //  , 높이: 실외기 층선(y = 층 바닥 + 0.05) + 층고 0.22 = 창 아래(유리 v 0.28~0.77), 판 높이 층고 × 0.5. 1층은 필로티(워커 50%) 판정 바이트 때문에 이번엔 제외
          //  , s z = −1(거울): 이 항목에선 실외기 부품이 벽 속으로 접혀 안 보이고 창살(벽 뒤 −0.09 → 앞 +0.09)만 보임. 실외기 항목(s 없음)에선 창살이 벽 속
          if (f < 2 && Q && !pw && (f ? low : 1) && (f || heightAt(x, z) < y + fh * .2) && !b.tops?.[i] && !obstructed(b, x, z, y + fh * .22, ux, uz, nx, nz, .4, false)) bars.push({ x, y: y + fh * 0.22, z, yaw, s: [L / bays * 0.68, fh * 0.5, -1] }); //
          if (!f || hash(x * 1.7 + f, z * 1.3 - f) >= p || f > 1 && f < 6 && Mabs(t - L / 2) < sw) continue;
          // 실외기 앞면 선(벽에서 0.45m)의 양끝,중앙: 차도 위,다른 건물 안이면 생략
          if (obstructed(b, x, z, y, ux, uz, nx, nz, .45, true)) continue;
          // 배관이 타고 오를 기둥: 칸 경계(마지막 칸은 건물 모서리에서 0.2m 안). hose: 늘어진 호스 끝이 상가 띠나 옆집 지붕에 닿지 않음
          const off = L / bays / 2 - (k > bays - 2 ? .2 : .04), rx = x + ux * off + nx * .06, rz = z + uz * off + nz * .06;
          out.push({ x, y, z, yaw, off: Q && off > 1 && off < 2.2 && (grid ??= fits()) && !occupied(rx, rz, y - .4, b, true, false) ? off : 0, hose: !(facing && y - 2.2 < gc + 4.5 || y - 2.2 < b.tops?.[i] + .15) && y - 2.2 > gc && !occupied(rx, rz, y - 2.2, b, true, false) });
        }
      }
    }
  }
  return out.concat(bars);
}
// 한 번에 끝까지(노드 검사용)
const placeUnits = opts => run(placeUnitsSteps(opts));

// 로컬: 벽면 z=0, +Z 바깥, y=0 = 본체 바닥. 모양은 public/models/wall-ac-unit.glb 세 버전 + 벽 뒤로 접은 방범창 살(public/props/shop-alley-dress.js units), 한 메시라 DC 1
const createWallUnits = o => {
  // [SIGN-AC] 실제 상호 간판(1~3층 띠, 꼭대기)과 위층 간판, 업종 글씨, 돌출 간판에 걸리는 실외기는 숨김(크기 0). 자리는 props-ext/wall-signs.js가 간판 메시에서 읽음
  // Entrances of villas (rooftops.js) stand on the wall after the bars: a cage or an outdoor unit in front of one is folded away.
  const doors = new Map(), cell = (x, z) => Math.floor(x / 4) * 65536 + Math.floor(z / 4);
  // rooftops.js adds one stair batch directly to the scene. Do not walk every
  // building, vehicle and character on each frame while waiting for it.
  let stairs;
  const isStair = m => m.name === 'villa-stair-entry';
  const way = () => stairs?.parent === o.scene ? stairs : o.scene.children.find(isStair);
  const entries = () => { doors.clear(); const m = way(), a = m?.instanceMatrix?.array; for (let i = 0; i < (m?.count || 0); i++) { const x = a[i * 16 + 12], z = a[i * 16 + 14], k = cell(x, z); doors.set(k, [...doors.get(k) || [], x, z, a[i * 16 + 13]]); } };
  const atDoor = it => {
    const c = Math.cos(it.yaw), n = Math.sin(it.yaw);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
      const d = doors.get(cell(it.x + i * 4, it.z + j * 4)) || [];
      for (let k = 0; k < d.length; k += 3) { const u = d[k] - it.x, v = d[k + 1] - it.z; if (it.y < d[k + 2] + 7 && Math.abs(u * c - v * n) < (it.s ? it.s[0] / 2 : .45) + 1.5 && Math.abs(u * n + v * c) < 1.6) return true; }
    }
    return false;
  };
  const wr = (it, i, m) => {
    if (!i) { signs = wallSigns(o.streamer); entries(); }
    if (!i) runs.forEach(m => { m.count = 0; });
    const hide = signs.hit(it.x, it.z, Math.sin(it.yaw), Math.cos(it.yaw), it.y - .5, it.y + .8, .5);
    const s = it.s, h = hash(it.x * 3.1 + it.y, it.z * 2.7), q = h * 7 % 1;
    // [AC-AGE] 창턱(층고의 0.16부터)을 덜 가리게 0.1m 낮춘다. 크기(소형~중형)와 색(새것, 누렇게 바랜 것, 때 탄 것)은 해시 추정
    M4.makeRotationY(it.yaw).setPosition(it.x, s ? it.y : it.y - .1, it.z);
    if (hide || doors.size && atDoor(it)) M4.scale(V3.setScalar(0));
    else if (s) M4.scale(V3.set(s[0], s[1], s[2]));
    else M4.scale(V3.set(.92 + .14 * q, .94 + .18 * q, .92 + .14 * q));
    m.setMatrixAt(i, M4);
    // 해시로 고른 배관과 호스. 테이프는 흰색, 누렇게 뜬 것, 때 탄 것
    if (!s && !hide && it.off) for (const [j, u] of [[0, h * 131 % 1 < .6], [1, it.hose && h * 977 % 1 < .4]]) if (u && runs[j].count < 2400) {
      const g = runs[j], n = g.count++, v = h * 53 % 1;
      g.setMatrixAt(n, M4.makeRotationY(it.yaw).setPosition(it.x, it.y - .1, it.z).scale(V3.set(it.off / RUN, 1, 1)));
      g.setColorAt(n, C0.setRGB(1.12 - .3 * v, 1.11 - .33 * v, 1.12 - .45 * v));
    }
    m.setColorAt(i, s ? C0.setScalar(1) : C0.fromArray(AGE[h * AGE.length | 0]).multiplyScalar(.9 + .2 * q));
  };
  const runs = [], flush = () => runs.forEach(m => { m.visible = m.count > 0 || !m.frustumCulled; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; if (m.count) m.computeBoundingSphere(); });
  let L = [];
  const onWall = m => { m.userData.onWall = true; return m; }; // all sit at least .8 m from a corner for the .35 m they stand out, the pipes .15 m for .06 m
  const api = dress(createStreetProps({ // o = { scene, heightAt, streamer, coll, isLowSpec } 그대로 공용부에
    ...o, geometry: stub(), maxCount: 4800, // 방범창 몫(장면 최대 약 600개 관측)까지 2배
    radius: [170, 110], move: 50, target: 'coll', shadow: false, // 원본과 같음(receiveShadow), 실외기는 작아 원거리 이득이 적음 → Near 디테일보다 좁게
    compute: placeUnitsSteps,
    col: true, write: wr,
    onRebuild: placed => { if (!placed.length) runs.forEach(m => { m.count = 0; }); flush(); },
    onDispose: () => { L.forEach(l => l.dispose()); for (const m of runs) { o.scene.remove(m); m.dispose(); m.geometry.dispose(); } },
  }), 'units', o), up = api.update;
  let rev = 0, stairVersion = 0, w = onWall(api.mesh);
  // Unit and window bars share the geometry, one half in front of the wall (z > 0) and one behind it for mirrored instances.
  // Windows are recessed, so the hidden half showed through the glass above each unit: fold it to a point.
  w.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#ifdef USE_BATCHING
if (position.z * determinant(mat3(batchingMatrix)) < 0.) transformed = vec3(0.);
#elif defined(USE_INSTANCING)
if (position.z * determinant(mat3(instanceMatrix)) < 0.) transformed = vec3(0.);
#endif
#include <project_vertex>`); };
  w.material.customProgramCacheKey = () => 'wall-units';
  // rain streaks, dust and rust as on the other street props (one shared map); drawn plain where the module cannot load
  const u = globalThis.document?.baseURI;
  if (u) import(/* @vite-ignore */ new URL('app-ext/prop-wear.js', u).href).then(p => p.wearProp(w.material, { foot: false, amount: 1.2 })).catch(() => {});
  // same material and attributes as the units: prop-levels.js puts all three meshes on one page, one draw
  L = [pipeRun, hoseRun].map((fn, j) => {
    const g = lv => toGeometry(THREE, shape(fn, lv)), m = runs[j] = new THREE.InstancedMesh(g(1), w.material, 2400);
    m.name = ['wall-unit-pipes', 'wall-unit-hoses'][j]; m.count = 0; m.castShadow = w.castShadow; m.receiveShadow = w.receiveShadow; m.renderOrder = w.renderOrder;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, C0.setRGB(1, 1, 1)); o.scene.add(onWall(m));
    return levels(o.scene, m, () => g(2), g(0));
  });
  // 간판 메시가 새로 붙으면(배치는 그대로) 이미 놓인 실외기만 다시 검사
  api.update = (dt, p) => {
    up(dt, p);
    if (!api.items.length) return;
    const next = way(), version = next?.instanceMatrix?.version || 0;
    const r = o.streamer.signRev + (globalThis.__floorSigns?.rev || 0) / 1e6;
    if (r === rev && stairs === next && stairVersion === version) return;
    rev = r; stairs = next; stairVersion = version;
    api.items.forEach((it, i) => wr(it, i, w)); flush();
    w.instanceMatrix.needsUpdate = w.instanceColor.needsUpdate = true;
  };
  return api;
};
// body tints (linear, times the model's warm white): new, usual, usual, yellowed, yellowed, grey, grimy, old and dark
const AGE = [[1.2, 1.22, 1.26], [1, 1, 1], [.95, .95, .93], [1.1, .98, .74], [.95, .83, .6], [.72, .74, .74], [.6, .56, .48], [.42, .4, .36]], C0 = new THREE.Color();
let signs;
const M4 = new THREE.Matrix4(), V3 = new THREE.Vector3();
return { placeSteps: placeUnitsSteps, place: placeUnits, create: createWallUnits };
}
