// 일반 건물 평지붕 옥상 살림(물탱크 받침대,계단실,난간,상업 실외기 묶음,위성 안테나,옥상 텃밭), 절차적 추정(실측 아님: 옥상 설비 위치,유무 데이터 없음)
// 본보기: src/wall-units.js,src/rooftop-props.js(공용 src/street-props.js 청크 캐시,분산,시간 분할). 워커,streamer 재질 무수정, 워커 바이트 0
// 대상(Near 충돌체 건물 항목: 평지붕 = ridge 없음, 기와 gw 제외, 용도 k, 옥상 높이 top, 높이 h = top − min(꼭짓점 지반 평균, 중심 지반) = rooftop-props와 같은 복원):
//   k=2 다세대(6~20m): 계단실(워커 옥탑방,코어가 없을 때 75%), 옥탑방 지붕 위 물탱크(50%), 위성 안테나(25%), 9m 미만(워커 파라펫 없음) 난간 50%
//   k=3 상업,미분류,k=0 기타(5~40m): 계단실(코어 없을 때 80%, 25m 이하), 원통 물탱크 1~2개(50%), 실외기 묶음(60%, 80㎡+), 텃밭(12%, 200㎡+), 안테나(10%), 난간(40%, 25m 이하)
//   k=4 교육,k=7 공공: 실외기 묶음 70%, 텃밭 35%, 물탱크 30%, 난간 30%, 계단실(코어 없을 때 60%)
//   k=1 공동주택 15m 미만: 안테나 20%만(판상,고층은 워커 코어,크라운이 있음). k=5 종교,k=6 산업은 대상 아님
// 피하는 것(점유 원): 워커 중앙 코어,옥상 간판 근사(중심, max(짧은 변 0.16 + 1, min(짧은 변 0.22, 7) + 0.8)), 물탱크(tank),옥탑방(top = 옥상 + 2.4) 충돌체,
//   워커 소형 실외기(35%, 같은 해시), rooftop-props 화분,대야,평상 후보 자리(같은 해시, 실제 놓였는지와 무관하게 전부). 소품끼리도 서로 피함(놓은 순서대로)
//   모든 소품은 풋프린트 안(변에서 여유), 이웃 건물 밖(±r 3×3점). 파라펫 띠 충돌체(in)가 있으면 난간 없음
// 결정론: 건물 중심 정수 해시(rnd, 워커 hr과 같은 식)만 씀, 소금값은 워커,rooftop-props가 쓰지 않는 수
// 파라펫 두겁(t 8, 9 m 이상 평지붕): 워커가 세운 파라펫 위에 얹는 시멘트 갓,금속 후레싱. 130 m 안, 재질과 묶음(roof-life-levels)이 같아 드로콜 0. 재질,색 비율은 추정(자료 없음)
//   가까운 바깥 면엔 public/props-ext/facade-relief.js가 얇은 턱을 그리는데 두겁이 이것을 덮고 윗면,안쪽 면까지 잇는다
// 옥탑방(t 9)과 강판 지붕(t 10): 위성 사진(망원, 신림)에서 저층 옥상의 절반쯤에 5~10 m 길이 밝은 지붕이 있다. 작은 계단실만 두던 자리의 절반(다세대), 40%(상업)를
//   긴 변에 붙은 4.2~7.4 × 3~4.4 m 방으로 바꾼다(옥상 넓이의 45% 이하, 자리가 없으면 계단실 그대로). 지붕 색은 흰색과 회색이 많고 초록, 파랑이 섞인다. 워커 옥탑방도 탱크, 안테나가 없으면 강판 지붕을 덮는다
//   비율, 크기, 색은 위성 사진을 눈으로 본 추정이다. 장독대와 빨래 건조대(t 11)는 다세대 넷 중 하나(추정)
// 메시: 소품 종류마다 InstancedMesh 1개(6개, DC +6), 절차 지오메트리(CC0 자산,문자,로고 없음), MeshLambertMaterial(vertexColors, 안테나만 양면)
//   충돌체 추가 없음(옥상 보행,착지 판정 불변: 계단실은 통과됨)
// 지방 저층 주택 색 강판 박공지붕(별도 층 public/props/metal-roofs.js가 이 make를 써서 그림, 서울 청크 밖 kr만): 서울 manifest에 없는 청크(korea-stream 전국 건물)의 k=2 주택 3~7.5m(단층 80%, 2층 50%),
//   직사각형(네 각 ±10°, 마주 변 차 < 0.8m, 짧은 변 3.5~12m, 긴 변 ≤ 26m), 옥상 부속(옥탑방,탱크,파라펫) 없음, 워커 기와 박공(gw) 아님,
//   워커 소형 실외기,rooftop-props 화분 자리(둘 다 6m 이상, 같은 해시)가 아닌 집 → 긴 변 방향 용마루, 기울기 약 20°(높이 = 짧은 변 0.18, 0.6~1.8m), 처마 0.3m
//   (처마가 더 높은 이웃 건물에 들면 처마 없이 벽 5cm 안쪽, 그래도 들면 생략). 거의 정사각(긴 변 ≤ 짧은 변 × 1.3) 집은 모임(사각뿔) 지붕(같은 메시 모프 대상).
//   색 = 시골,지방 도시 칼라 강판(파랑 30%, 청록 10%, 빨강 20%, 고동 10%, 초록 30%), 추정(지붕 재질,색 데이터 없음). 이 집엔 다른 옥상 살림을 두지 않음
// 번들 밖 모듈(public/props, totalJS 밖): 런타임은 src/street-props-bundle.js가 처음 쓸 때 URL로 한 번 받아 make(L)에 공용부를 넘김, 노드 검사는 src/roof-life.js가 같은 L로 묶음
// L = { THREE(쓰는 클래스만), createStreetProps, pip, run, ring, edge, mergeParts, warm, rnd, lin }
import { bareAt } from '../lib/tree-season.js';
import { hypot as Mhypot } from '../lib/hyp.js';
import { attachLevels } from '../app-ext/prop-levels.js';
import { hillHome, GABLE as HILL_GABLE } from '../structs/hill-paint.js';
import { tank, stair, condenser, dish, rail, bed, panelTank, unit, coping, room, lid, yard } from './roof-models.js';
export function make({ THREE, createStreetProps, pip, run, ring, edge, mergeParts, warm, rnd, lin }) {
  const { atan2: Matan2, floor: Mfloor, abs: Mabs, min: Mmin, max: Mmax, round: Mround } = Math;

  // 종류 번호 t = 메시 순서(코드에선 숫자 그대로, 아래 표는 도구,검사용)
  const T = { TANK: 0, STAIR: 1, AC: 2, DISH: 3, RAIL: 4, BED: 5, PANEL: 6, UNIT: 7, COPING: 8, ROOM: 9, LID: 10, YARD: 11 }; // 6, 7 = 워커가 그린 네모 물탱크, 작은 실외기 상자를 감싸는 모양, 8 = 워커 파라펫 두겁
  const TANK_COL = [[0.78, 0.79, 0.8], [0.3, 0.48, 0.72], [0.86, 0.83, 0.72], [0.36, 0.56, 0.42]].map(lin); // 스테인리스, 파랑,아이보리,초록 FRP
  const WALL_COL = [[0.83, 0.81, 0.76], [0.7, 0.69, 0.67], [0.8, 0.74, 0.64], [0.67, 0.65, 0.61]].map(lin); // 계단실: 때 탄 흰 페인트, 시멘트 회색, 베이지, 짙은 미장(추정)
  const RAIL_COL = [[0.66, 0.69, 0.71], [0.6, 0.62, 0.63], [0.82, 0.8, 0.74], [0.36, 0.47, 0.4], [0.4, 0.31, 0.27]].map(lin); // 난간 칠: 스테인리스 둘, 아이보리, 짙은 초록, 고동(건물마다 하나, 추정)
  // 파라펫 두겁: 시멘트 셋(밝은, 때 탄, 누런), 금속 후레싱 셋(은회색, 흐린 회색, 짙은 고동). 건물마다 하나, 비율은 추정
  const CAP_COL = [[0.66, 0.65, 0.61], [0.56, 0.55, 0.52], [0.63, 0.59, 0.51], [0.47, 0.49, 0.5], [0.66, 0.68, 0.7], [0.3, 0.28, 0.26]].map(lin), CAP_R = 130;
  // 옥탑방 강판 지붕: 바랜 흰색 넷, 회색 셋, 초록 둘, 파랑 하나(추정)
  const LID_COL = [[0.88, 0.88, 0.85], [0.83, 0.84, 0.83], [0.86, 0.84, 0.78], [0.8, 0.8, 0.78], [0.66, 0.68, 0.69], [0.7, 0.69, 0.66], [0.56, 0.59, 0.61], [0.42, 0.62, 0.5], [0.36, 0.55, 0.42], [0.32, 0.46, 0.64]].map(lin);
  // 위성 안테나 방향: 천리안,무궁화 위성(동경 116°) 서울 방위각 약 200°(남남서), 북 = −Z(main shot 방향 식) → 로컬 +Z가 (sin 200°, −cos 200°)
  const DISH_YAW = Matan2(-0.342, 0.94);
  const METAL = [[0.16, 0.34, 0.62], [0.16, 0.34, 0.62], [0.16, 0.34, 0.62], [0.12, 0.46, 0.5], [0.66, 0.16, 0.12], [0.66, 0.16, 0.12], [0.45, 0.16, 0.13], [0.2, 0.46, 0.26], [0.2, 0.46, 0.26], [0.2, 0.46, 0.26]].map(lin);

  // 지방 강판 박공지붕 판정(머리말 규칙): 놓을 지붕 항목 { t: 0, x, y, z, yaw, s, col } 또는 null. s = 부호 있는 넓이 2배(ring), own = 워커 옥상 부속
  function metalRoof(b, P, n, s, h, top, hr, own, bAt) {
    const hill = hillHome(P[0], P[1]); // flat painted roofs, few gables
    if (hill && hr(271, 277) > .17) return null;
    if (b.k === 2 && h >= 3 && h <= 7.5 && n === 4 && !own.length && !(h >= 6 && Mabs(s) >= 80 && (hr(23, 29) < 0.35 || hr(41, 43) < 0.2)) && hr(271, 277) < (h <= 5 ? 0.8 : 0.5)) {
      const E = [0, 1, 2, 3].map(i => edge(P, i, n)), lo = Mmin(E[0][4], E[1][4]), hi = Mmax(E[0][4], E[1][4]);
      if (lo >= 3.5 && lo <= 12 && hi <= 26 && Mabs(E[0][4] - E[2][4]) < 0.8 && Mabs(E[1][4] - E[3][4]) < 0.8 && E.every((e, i) => { const f = E[(i + 1) % 4]; return Mabs(e[2] * f[2] + e[3] * f[3]) <= 0.17 * e[4] * f[4]; })) {
        const e = E[0][4] >= E[1][4] ? E[0] : E[1], ux = e[2] / e[4], uz = e[3] / e[4], mx = (P[0] + P[2] + P[4] + P[6]) / 4, mz = (P[1] + P[3] + P[5] + P[7]) / 4;
        // 처마(모서리,변 가운데 8점)가 이 지붕보다 높은 이웃 건물 안이면(맞벽 산동네) 처마 없이 벽 5cm 안쪽으로, 그래도 들면 생략
        const fits = ov => [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]].every(([a, c]) => { const x = mx + uz * a * (lo / 2 + ov) + ux * c * (hi / 2 + ov), z = mz - ux * a * (lo / 2 + ov) + uz * c * (hi / 2 + ov); return !bAt(x, z).some(o => o !== b && o.pts !== P && o.top > top - 0.05 && pip(x, z, o.pts)); });
        const ov = fits(0.3) ? 0.3 : fits(-0.05) ? -0.05 : 0;
        if (ov) {
          // 거의 정사각(긴 변 ≤ 짧은 변 × 1.3)이면 모임(사각뿔) 지붕 p = 1(같은 메시의 모프 대상), 아니면 박공
          return { t: 0, x: mx, y: top, z: mz, yaw: Matan2(ux, uz), s: [lo + ov * 2, Mmin(1.8, Mmax(0.6, lo * 0.18)), hi + ov * 2], col: hill ? HILL_GABLE[Mfloor(hr(281, 283) * HILL_GABLE.length)] : METAL[Mfloor(hr(281, 283) * 10)], p: +(hi <= lo * 1.3) };
        }
      }
    }
    return null;
  }

  // Same answer as insideWithMargin of src/rooftop-props.js (inside the outline and m or more from every wall), which makes lists for each
  // of the thousands of points asked. The cheap half first: most points that fail are outside.
  const insideBy = (P, n, x, z, m) => {
    if (!pip(x, z, P)) return false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (!(Mhypot(x - ax - t * dx, z - az - t * dz) >= m)) return false;
    }
    return true;
  };
  // Buildings and their parts belong together by the corner of the building's box. Two numbers as the key: a text of both cost several ms a tile.
  const corners = () => {
    const X = new Map();
    return {
      get: (x, z) => X.get(x)?.get(z),
      set(x, z, v) { let Z = X.get(x); if (!Z) X.set(x, Z = new Map()); Z.set(z, v); return v; },
    };
  };
  const partsOf = list => {
    const parts = corners();
    for (const b of list) if (b.bx !== undefined && !b.rl) (parts.get(b.bx, b.bz) || parts.set(b.bx, b.bz, [])).push(b); // rl = 이 층이 넣은 충돌체(아래), 다시 계산할 때 무시
    return parts;
  };

  // 순수 배치 생성기(three 비의존, 노드 검사용). 인자 이름 = 공용 compute ctx(coll, bAt, H)
  // 반환 [{ t, x, y, z, yaw, s?, col?, r? }], y = 놓이는 면(옥상 또는 옥탑방 지붕), 로컬 +Z = 앞
  // 한옥 마을(korea-atlas.json cfg.hanok 원) 낮은 k=2 집은 public/props/hanok-roofs.js가 곡선 기와 지붕을 씌움: 옥상 살림,강판 지붕 없음(그쪽 isHanokHouse와 같은 식)
  const hanokCircles = o => { const C = o.streamer?.korea?.atlas?.cfg?.hanok, O = o.manifest?.origin; return C && O ? C.map(([la, lo, r]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz, r * r]) : []; };
  const hanokSkip = (hk, b, cx, cz, h) => !!hk?.length && b.k === 2 && b.pts.length >= 8 && h >= 2.5 && h <= 8.5 && hk.some(([x, z, r2]) => (cx - x) ** 2 + (cz - z) ** 2 <= r2);
  function* placeRoofLifeSteps({ coll: list, bAt, H: heightAt, kr, hk }) {
    const parts = partsOf(list), out = [], kinds = corners(); // 건물 상자 → 용도(두겁 색). 두겁은 부속(parts)이 있는 건물에서만 찾으므로 그런 건물만 둠
    let nb = 0;
    for (const b of list) {
      if (b.bx === undefined && !b.tank && !b.ledge) { if (parts.get(b.x0, b.z0)) kinds.set(b.x0, b.z0, b.k); }
      if (b.bx !== undefined || b.tank || b.ledge || b.ridge || b.gw || !(b.pts?.length >= 6)) continue;
      const k = b.k;
      if (k === undefined || k === 5 || k === 6) continue;
      if (++nb % 4 === 0) yield;
      const P = b.pts, [cx, cz, s, n, gs] = ring(P, heightAt), D = s < 0 ? -1 : 1, A = Mabs(s) / 2;
      const top = b.top, h = top - Mmin(gs / n, heightAt(cx, cz)), bw = b.x1 - b.x0, bd = b.z1 - b.z0, bM = Mmin(bw, bd);
      if (hanokSkip(hk, b, cx, cz, h)) continue;
      const villa = k === 2, com = k === 3 || k === 0, pub = k === 4 || k === 7, apt = k === 1;
      const hr = (a, c) => rnd(Mround(cx * a), Mround(cz * c));
      const own = parts.get(b.x0, b.z0) || [];
      if (kr && metalRoof(b, P, n, s, h, top, hr, own, bAt)) continue; // 지방 강판 박공지붕 집(public/props/metal-roofs.js가 그림)엔 옥상 살림 없음
      if (villa ? h < 3 || h >= 20 || A < 40 : com ? h < 5 || h >= 40 || A < 30 : pub ? h < 5 || h >= 40 || A < 60 : !apt || h < 6 || h >= 15 || A < 40) continue;
      // Is any of the 3 x 3 points r apart in another building? Only a building whose box holds the point can say yes, and most boxes
      // miss all nine. The corners name every list needed, as r is far below the 20 m of a cell.
      const hits = (L, x, z, r) => {
        for (let q = 0; q < L.length; q++) {
          const o = L[q];
          if (x - r > o.x1 + .01 || x + r < o.x0 - .01 || z - r > o.z1 + .01 || z + r < o.z0 - .01 || o === b || o.pts === P) continue;
          for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
            const X = x + i * r, Z = z + j * r;
            if (X > o.x0 - .01 && X < o.x1 + .01 && Z > o.z0 - .01 && Z < o.z1 + .01 && pip(X, Z, o.pts)) return true;
            if (!r) i = j = 2;
          }
        }
        return false;
      };
      const inR = (x, z, r) => {
        const A = bAt(x - r, z - r), B = r ? bAt(x + r, z - r) : A, C = r ? bAt(x - r, z + r) : A, E = r ? bAt(x + r, z + r) : A;
        return hits(A, x, z, r) || B !== A && hits(B, x, z, r) || C !== A && hits(C, x, z, r) || E !== B && E !== C && hits(E, x, z, r);
      };
      const inside = (x, z, m) => insideBy(P, n, x, z, m);
      // 점유 원 [x, z, r]
      const core = bw * bd > 250 && h >= 12 && n >= 4; // 워커 코어 조건 근사(채움 플래그 없음 → 있다고 봄)
      // 중앙 원: 코어 건물,상업,공공(워커 옥상 간판 dm&8 가능)만, 코어 없는 다세대,공동주택 옥상 가운데는 비어 있음(워커 O의 중앙 원은 자리 비움용일 뿐)
      const O = core || com || pub ? [[cx, cz, Mmax(bM * 0.16 + 1, Mmin(bM * 0.22, 7) + 0.8)]] : [], fr = (x, z, r) => O.every(([a, c, q]) => Mhypot(x - a, z - c) > q + r);
      let pent = null, para = false, tk = null;
      for (const p of own) {
        if (p.tank) {
          const w = p.x1 - p.x0, x = (p.x0 + p.x1) / 2, z = (p.z0 + p.z1) / 2;
          O.push([x, z, w]); tk = [x, z, w * 0.72 + 0.15, O.length - 1];
          // 워커 탱크는 축에 나란한 상자: 조금 큰 패널 탱크로 감싼다. 사다리(+X) 쪽은 넷 중 하나
          if (w < 2.2) out.push({ t: 6, x, y: top, z, yaw: Mfloor(hr(313, 317) * 4) * Math.PI / 2, s: [w * 1.11, (p.top - top) * 1.08, w * 1.11], col: TANK_COL[Mfloor(hr(89, 97) * 4)] });
        }
        else if (Mabs(p.top - top - 2.4) < 1e-6) { O.push([p.x0 + 2.6, p.z0 + 2.6, 2.6]); pent = p; }
        else if (p.in) para = true;
      }
      // 워커 소형 실외기(lr 건물, ROOFTOP_AC_P 0.35)와 rooftop-props 화분,평상 후보(k=2, g<0.2)
      const lr = (villa || apt && h < 15) && h < 20;
      if (lr && Mabs(s) >= 80 && hr(23, 29) < 0.35) { const vj = Mfloor(hr(31, 37) * n); const x = cx + (P[vj * 2] - cx) * 0.7, z = cz + (P[vj * 2 + 1] - cz) * 0.7;
        // 워커 조건(변에서 0.8 m, 다른 건물 밖, 탱크와 옥탑방에서 떨어짐)이 맞는 자리만 상자가 있다. 팬은 옥상 안쪽
        if (inside(x, z, 0.8) && !inR(x, z, 0.45) && fr(x, z, 0.6)) out.push({ t: 7, x, y: top, z, yaw: cz >= z ? 0 : Math.PI, r: 260 });
        O.push([x, z, 0.6]); }
      const g = hr(41, 43);
      if (villa && g < 0.2 && Mabs(s) >= 80) {
        const [ax, az, dx, dz, L] = edge(P, Mfloor(g * 5 * n), n), ux = dx / L, uz = dz / L, at = (t, d, r) => O.push([ax + ux * t - uz * D * d, az + uz * t + ux * D * d, r]);
        for (let t = 1; t < Mmin(L - 0.6, 6); t += 1.1) at(t, 0.9, 0.5);
        if (g < 0.1) at(L / 2, 2.4, 1.1);
      }
      // 가장 긴 변 방향(계단실,텃밭 정렬)
      let li = 0, lL = 0;
      for (let i = 0; i < n; i++) { const L = edge(P, i, n)[4]; if (L > lL) { lL = L; li = i; } }
      const [, , ldx, ldz] = edge(P, li, n), lyaw = Matan2(ldx, ldz);
      const tv = (v, f) => [cx + (P[v * 2] - cx) * f, cz + (P[v * 2 + 1] - cz) * f];
      const o0 = out.length;
      const put = (t, x, z, r, o) => { O.push([x, z, r]); out.push({ t, x, y: top, z, ...o }); };

      // 0) 옥탑방: 긴 변부터 한쪽 끝에 붙여 본다. 큰 것이 안 들면 작은 것. 등은 변, 문(+Z)은 옥상 안쪽
      const roofRoom = () => {
        const L0 = 5 + hr(349, 353) * 2.4, D0 = 3.4 + hr(359, 367), sh = 2.4 + hr(373, 379) * 0.2, end = hr(383, 389) < 0.5;
        const ord = Array.from({ length: n }, (_, i) => i).sort((a, c) => edge(P, c, n)[4] - edge(P, a, n)[4]).slice(0, 3);
        for (const [len, dep] of [[L0, D0], [4.2, 3]]) if (len * dep <= A * 0.45) for (const e of ord) {
          const [ax, az, dx, dz, L] = edge(P, e, n), ux = dx / L, uz = dz / L, ix = -uz * D, iz = ux * D;
          if (L < len + 1) continue;
          for (const t of end ? [0.5 + len / 2, L - 0.5 - len / 2] : [L - 0.5 - len / 2, 0.5 + len / 2]) {
            const at = (u, v) => [ax + ux * (t + u) + ix * (0.5 + dep / 2 + v), az + uz * (t + u) + iz * (0.5 + dep / 2 + v)], [x, z] = at(0, 0);
            const grid = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(c => at(a * len / 2, c * dep / 2)));
            if (!grid.every(([a, c]) => inside(a, c, 0.4) && !inR(a, c, 0.05)) || !inside(...at(0, dep / 2 + 0.7), 0.3)) continue;
            if (!O.every(([a, c, q], i) => { if (tk && i === tk[3]) q = tk[2]; const u = Mabs((a - x) * ux + (c - z) * uz) - len / 2, v = Mabs((a - x) * ix + (c - z) * iz) - dep / 2; return Mhypot(Mmax(u, 0), Mmax(v, 0)) > q; })) continue;
            const yaw = Matan2(ix, iz), m = Math.ceil(len / dep * 1.5), rr = Mhypot(dep / 2, len / m / 2);
            for (let i = 0; i < m; i++) O.push([...at(len * ((i + 0.5) / m - 0.5), 0), rr]);
            O.push([...at(0, dep / 2 + 0.6), 0.6]); // 문 앞
            out.push({ t: 9, x, y: top, z, yaw, s: [len, sh, dep], col: WALL_COL[Mfloor(hr(79, 83) * 4)] }, lidOn(x, top + sh, z, yaw, len, dep));
            return true;
          }
        }
        return false;
      };
      // 강판 지붕: 앞 처마 0.45 m, 뒤 0.1 m, 옆 0.2 m
      const lidOn = (x, y, z, yaw, len, dep) => ({ t: 10, x: x + Math.sin(yaw) * 0.17, y, z: z + Math.cos(yaw) * 0.17, yaw, s: [len + 0.4, 1, dep + 0.55], col: LID_COL[Mfloor(hr(397, 401) * 10)] });
      // 1) 계단실: 2.4×3.0m(다세대) 또는 2.6×3.4m, 높이 2.5~2.8m, 긴 변과 나란히, 문(+Z)은 옥상 중심 쪽
      const pS = villa ? 0.75 : com ? 0.8 : pub ? 0.6 : 0;
      const roomed = !pent && !core && h >= 5 && h <= 25 && hr(53, 59) < pS && hr(337, 347) < (villa ? 0.5 : com ? 0.4 : 0) && roofRoom();
      if (!roomed && !pent && !core && h >= 6 && h <= 25 && hr(53, 59) < pS) {
        const w = villa ? 2.4 : 2.6, d = villa ? 3 : 3.4, sh = 2.5 + hr(61, 67) * 0.3, R = Mhypot(w, d) / 2, v0 = Mfloor(hr(71, 73) * n);
        for (let i = 0; i < n * 2; i++) {
          const [x, z] = tv((v0 + i) % n, i < n ? 0.55 : 0.3);
          const c = Math.cos(lyaw), si = Math.sin(lyaw), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, e]) => [x + c * a * w / 2 + si * e * d / 2, z - si * a * w / 2 + c * e * d / 2]);
          if (inside(x, z, R * 0.5) && C.every(([qx, qz]) => inside(qx, qz, 0.3)) && !inR(x, z, R) && fr(x, z, R)) {
            const fwd = (cx - x) * si + (cz - z) * c >= 0 ? lyaw : lyaw + Math.PI;
            put(1, x, z, R, { yaw: fwd, s: [w, sh, d], col: WALL_COL[Mfloor(hr(79, 83) * 4)] });
            break;
          }
        }
      }
      // 2) 물탱크: 옥탑방 지붕 위(다세대) 또는 옥상 원통 1~2개, 지름 1.1~1.7m, 높이 1.5~2.3m(받침 포함)
      const tc = TANK_COL[Mfloor(hr(89, 97) * 4)];
      if (pent && villa && hr(101, 103) < 0.5) {
        const q = pent.pts, x = (q[0] + q[2] + q[4] + q[6]) / 4, z = (q[1] + q[3] + q[5] + q[7]) / 4, dd = 1 + hr(107, 109) * 0.3;
        out.push({ t: 0, x, y: pent.top, z, yaw: 0, s: [dd, 1.4 + dd * 0.4, dd], col: tc });
      }
      if ((com && hr(113, 127) < 0.5 || pub && hr(113, 127) < 0.3 || villa && h < 6 && hr(113, 127) < 0.45) && A >= 40) {
        const m = 1 + (!villa && A > 200 && hr(131, 137) < 0.5), dd = 1.1 + hr(139, 149) * 0.6, r = dd / 2 + 0.2, v0 = Mfloor(hr(151, 157) * n);
        for (let i = 0, c = 0; i < n && c < m; i++) {
          const [x, z] = tv((v0 + i) % n, 0.6);
          if (inside(x, z, r + 0.4) && !inR(x, z, r) && fr(x, z, r)) {
            put(0, x, z, r, { yaw: 0, s: [dd, 1.5 + dd * 0.5, dd], col: tc });
            // 둘째 탱크는 바로 옆(중심 간격 지름 + 0.5m, 점유 원 합 지름 + 0.4m보다 커야 함), 안 되면 다른 꼭짓점
            const ox = x + (dd + 0.5) * Math.cos(lyaw), oz = z - (dd + 0.5) * Math.sin(lyaw);
            if (++c < m && inside(ox, oz, r + 0.4) && !inR(ox, oz, r) && fr(ox, oz, r)) { put(0, ox, oz, r, { yaw: 0, s: [dd, 1.5 + dd * 0.5, dd], col: tc }); c++; }
          }
        }
      }
      // 3) 실외기 묶음: 한 변(가장 긴 변부터 해시 순) 안쪽 1.2m에 1.05m 간격 2~6대, 앞(팬)은 옥상 안쪽, 넓으면 둘째 줄(2.8m)
      if ((com && hr(163, 167) < 0.6 || pub && hr(163, 167) < 0.7) && A >= 80) {
        const e0 = hr(173, 179) < 0.5 ? li : Mfloor(hr(181, 191) * n);
        for (let i = 0, done = 0; i < n && !done; i++) {
          const [ax, az, dx, dz, L] = edge(P, (e0 + i) % n, n);
          if (L < 4) continue;
          const ux = dx / L, uz = dz / L, ix = -uz * D, iz = ux * D, yaw = Matan2(ix, iz), m = Mmin(6, Mfloor((L - 2) / 1.05)), rows = 1 + (m >= 4 && A > 300 && hr(193, 197) < 0.4);
          for (let rw = 0; rw < rows; rw++) for (let j = 0; j < m; j++) {
            const t = L / 2 + (j - (m - 1) / 2) * 1.05, x = ax + ux * t + ix * (1.2 + rw * 1.6), z = az + uz * t + iz * (1.2 + rw * 1.6);
            if (inside(x, z, 0.55) && !inR(x, z, 0.5) && fr(x, z, 0.5)) { out.push({ t: 2, x, y: top, z, yaw, r: 260 }); done++; }
          }
          if (done) for (const it of out.slice(-done)) O.push([it.x, it.z, 0.55]);
        }
      }
      // 4) 옥상 텃밭: 긴 변과 나란한 화단 1~3줄(길이 2~4m, 폭 1.0m, 높이 0.4m, 1.6m 간격), 옥상 안쪽 2.2m부터
      if ((com && hr(199, 211) < 0.12 || pub && hr(199, 211) < 0.35) && A >= 200) {
        const [ax, az, dx, dz, L] = edge(P, li, n), ux = dx / L, uz = dz / L, ix = -uz * D, iz = ux * D, len = Mmin(4, L - 4), m = 1 + Mfloor(hr(223, 227) * 3);
        if (len >= 2) for (let j = 0; j < m; j++) {
          const x = ax + ux * L / 2 + ix * (2.2 + j * 1.6), z = az + uz * L / 2 + iz * (2.2 + j * 1.6), r = len / 2 + 0.2;
          if (inside(x, z, 0.6) && [-1, 1].every(e => inside(x + ux * e * len / 2, z + uz * e * len / 2, 0.4)) && !inR(x, z, 0.6) && O.every(([a, c, q]) => segDist(a, c, x, z, ux, uz, len / 2) > q + 0.6)) {
            O.push([x, z, r]); out.push({ t: 5, x, y: top, z, yaw: Matan2(ux, uz) + Math.PI / 2, s: [len, 1, 1], r: 300 });
          }
        }
      }
      // 5) 위성 안테나(접시 0.6m, 기둥 0.75m): 꼭짓점 쪽 0.8, 옥탑방 있으면 반은 그 지붕 위
      if (hr(229, 233) < (villa ? 0.25 : apt ? 0.2 : com ? 0.1 : 0)) {
        if (pent && hr(239, 241) < 0.5) { const q = pent.pts, x = (q[0] + q[2] + q[4] + q[6]) / 4, z = (q[1] + q[3] + q[5] + q[7]) / 4; out.push({ t: 3, x: x + (q[0] - x) * 0.6, y: pent.top, z: z + (q[1] - z) * 0.6, yaw: DISH_YAW, r: 220 }); }
        else for (let i = 0, v0 = Mfloor(hr(251, 257) * n); i < n; i++) {
          const [x, z] = tv((v0 + i) % n, 0.8);
          if (inside(x, z, 0.5) && !inR(x, z, 0.4) && fr(x, z, 0.4)) { put(3, x, z, 0.4, { yaw: DISH_YAW, r: 220 }); break; }
        }
      }
      // 5-1) 워커 옥탑방의 강판 지붕(그 지붕 위에 탱크, 안테나가 없을 때 70%). 로컬 X = 긴 쪽, 문 쪽(+Z)은 옥상 가운데
      if (pent && hr(409, 419) < 0.7 && !out.slice(o0).some(i => i.y === pent.top)) {
        const q = pent.pts, a = [q[2] - q[0], q[3] - q[1]], c = [q[4] - q[2], q[5] - q[3]], la = Mhypot(...a), lc = Mhypot(...c), [u, len, dep] = la >= lc ? [a, la, lc] : [c, lc, la];
        const x = (q[0] + q[2] + q[4] + q[6]) / 4, z = (q[1] + q[3] + q[5] + q[7]) / 4, y0 = Matan2(-u[1], u[0]), yaw = (cx - x) * Math.sin(y0) + (cz - z) * Math.cos(y0) >= 0 ? y0 : y0 + Math.PI;
        out.push(lidOn(x, pent.top, z, yaw, len, dep));
      }
      // 5-2) 장독대와 빨래 건조대: 긴 변 안쪽 1.1 m, 변과 나란히
      if (villa && h >= 5 && hr(421, 431) < 0.25) for (let i = 0; i < n; i++) {
        const [ax, az, dx, dz, L] = edge(P, (li + i) % n, n), ux = dx / L, uz = dz / L, ix = -uz * D, iz = ux * D;
        if (L < 4.4) continue;
        const t = L * (0.35 + 0.3 * hr(433, 439)), at = u => [ax + ux * (t + u) + ix * 1.1, az + uz * (t + u) + iz * 1.1];
        if ([-1.6, -0.8, 0, 0.8, 1.6].every(u => { const [x, z] = at(u); return inside(x, z, 0.4) && !inR(x, z, 0.6) && fr(x, z, 0.6); })) {
          for (const u of [-1.1, 0, 1.1]) O.push([...at(u), 0.75]);
          const [x, z] = at(0); out.push({ t: 11, x, y: top, z, yaw: Matan2(ix, iz), r: 110 }); break;
        }
      }
      // 6) 난간: 변마다 안쪽 0.2m, 2m 이하 마디(마디마다 기둥 1개 + 위,중간 가로대), 높이 1.07m. 파라펫 충돌체 있으면 없음,
      //   변 바깥 1m가 다른 건물 안(맞벽)이거나 마디 가운데가 다른 건물 안이면 그 변 생략
      const pR = villa ? (h < 6 ? 0.35 : h < 9 ? 0.5 : 0) : com ? (h <= 25 ? 0.4 : 0) : pub ? 0.3 : 0;
      const rc = RAIL_COL[Mfloor(hr(307, 311) * 5)];
      if (!para && hr(263, 269) < pR) for (let i = 0; i < n; i++) {
        const [ax, az, dx, dz, L] = edge(P, i, n);
        if (L < 1.5) continue;
        const ux = dx / L, uz = dz / L, ix = -uz * D, iz = ux * D;
        if (inR(ax + dx / 2 - ix, az + dz / 2 - iz, 0)) continue;
        const c = Math.ceil((L - 0.4) / 2), sl = (L - 0.4) / c, yaw = Matan2(ix, iz);
        for (let j = 0; j < c; j++) {
          const t = 0.2 + sl * (j + 0.5), x = ax + ux * t + ix * 0.2, z = az + uz * t + iz * 0.2;
          if (inside(x, z, 0.1) && !inR(x, z, 0)) out.push({ t: 4, x, y: top, z, yaw, s: [sl, 1, 1], col: rc, r: 160 });
        }
      }
      // 걷기 충돌체(계단실,물탱크): 워커 옥탑방,물탱크 부속과 같은 모양 { pts, 상자, top, bx/bz = 소속 건물 x0/z0 } → push(벽)와 roofAt(위에 착지)이 그대로 씀.
      //   물탱크는 tank(다른 소품 층이 점유 원으로 피함, 지상 건물 목록에서 빠짐). sl = 이 청크 충돌 목록, 실제 그려지는 항목만 onRebuild에서 등록(civic 탑과 같은 방식)
      for (let i = o0; i < out.length; i++) {
        const it = out[i], [w, hh, d] = it.s || [];
        if (it.t > 1 && it.t !== 9) continue; // 6, 7은 워커 충돌체가 이미 있다
        // 네 모서리 (-1,-1), (1,-1), (1,1), (-1,1): 크기 8 배열 하나만(중간 배열 없음), 값은 예전 식과 같음
        const c = Math.cos(it.yaw), si = Math.sin(it.yaw), cw = c * w / 2, sd = si * d / 2, sw = si * w / 2, cd = c * d / 2;
        const x0 = it.x - cw - sd, z0 = it.z + sw - cd, x1 = it.x + cw - sd, z1 = it.z - sw - cd, x2 = it.x + cw + sd, z2 = it.z - sw + cd, x3 = it.x - cw + sd, z3 = it.z + sw + cd;
        it.sl = list; it.sc = { pts: [x0, z0, x1, z1, x2, z2, x3, z3], x0: Mmin(x0, x1, x2, x3), z0: Mmin(z0, z1, z2, z3), x1: Mmax(x0, x1, x2, x3), z1: Mmax(z0, z1, z2, z3), top: it.y + hh, bx: b.x0, bz: b.z0, rl: 1, tank: it.t ? undefined : 1 };
      }
    }
    // 7) 파라펫 두겁: 워커가 세운 파라펫(충돌체 in, 변마다 네 점: 바깥 둘, 안쪽 둘, top = 윗면)마다 하나. 양끝은 0.07 m 더 나와 모서리에서 이웃 변과 만난다. 충돌체 없음
    for (const p of list) if (p.in && p.pts?.length >= 8 && !p.rl) {
      if (++nb % 16 === 0) yield;
      const k = kinds.get(p.bx, p.bz), q = rnd(Mround(p.bx * 331), Mround(p.bz * 337)), c = CAP_COL[k === 2 ? (q < 0.36 ? 0 : q < 0.66 ? 1 : q < 0.86 ? 2 : q < 0.93 ? 3 : 4) : q < 0.22 ? 0 : q < 0.42 ? 1 : q < 0.5 ? 2 : q < 0.65 ? 3 : q < 0.85 ? 4 : 5];
      const Q = p.pts;
      for (let i = 0; i + 7 < Q.length; i += 8) {
        const ax = Q[i], az = Q[i + 1], bx = Q[i + 2], bz = Q[i + 3], dx = bx - ax, dz = bz - az, L = Mhypot(dx, dz);
        if (L < 0.3) continue;
        // 바깥 방향 = 안쪽 두 점의 반대. 모서리에서 겹치는 윗면이 깜박이지 않게 변마다 3 mm씩 높이를 바꾼다
        const sg = (Q[i + 4] - ax) * -dz + (Q[i + 5] - az) * dx > 0 ? -1 : 1, nx = -dz / L * sg, nz = dx / L * sg;
        out.push({ t: 8, x: (ax + bx) / 2 - nx * 0.07, y: p.top - 0.1 + (i / 8 % 3) * 0.003, z: (az + bz) / 2 - nz * 0.07, yaw: Matan2(nx, nz), s: [L + 0.14, 1, 1], col: c, r: CAP_R });
      }
    }
    return out;
  }
  const placeRoofLife = o => run(placeRoofLifeSteps(o));
  // 점(a, c)과 선분(중심 x,z, 방향 u, 반길이 hl) 거리
  const segDist = (a, c, x, z, ux, uz, hl) => { const t = Mmax(-hl, Mmin(hl, (a - x) * ux + (c - z) * uz)); return Mhypot(a - x - ux * t, c - z - uz * t); };

  // 로컬 지오메트리(y = 0 바닥, +Z 앞): 모양은 public/props/roof-models.js. 인스턴스 크기 s로 늘림. L: 2 디테일, 1 일반, 0 멀리
  // 텃밭은 겨울(가로수 잎 없는 철, public/lib/tree-season.js bareAt)에 마른 줄기만 남는다(추정)
  const SHAPES = [tank, stair, condenser, dish, rail, bed, panelTank, unit, coping, room, lid, yard];
  function buildRoofGeometry(t, L = 1) {
    const d = SHAPES[t](L, bareAt()), g = new THREE.PlaneGeometry(1, 1), A = g.attributes.position.constructor;
    g.deleteAttribute('uv');
    for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new A(d[k], 3));
    g.setIndex(d.index);
    g.computeBoundingSphere();
    return g;
  }
  const buildRoofGeometries = (L = 1) => SHAPES.map((_, t) => buildRoofGeometry(t, L));
  const MAX = [1500, 900, 3000, 1500, 6000, 600, 1500, 1500, 3000, 700, 900, 500];

  // kr = 서울 manifest에 없는 청크(전국 스트리밍 건물): 강판 박공지붕 대상
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 지방 강판 박공지붕 배치(public/props/metal-roofs.js 층): 옥상 살림과 같은 건물 순회,복원 높이
  // [BLDG-D 87] gpu-a shots-1214-w 김해 sr0 90°: 큰길 모퉁이 단층 상가에 초록 강판 모임지붕이 크게 얹혀 길모퉁이를 차지함.
  //   읍,시내 상가 거리 건물엔 강판 지붕 없음(평지붕 그대로): 4 m 이상 변 바깥 SHOP_D m 중 한 점이 큰길(등급 ≤ SHOP_G, 다리 아님)이고 같은 청크 상업(k 3) 건물이
  //   가운데 SHOP_R m 안에 SHOP_N동 이상. 런타임(rd가 있을 때)만, 추정(지붕 재질 자료 없음). 마을 길가 집(상업 이웃 없음)은 그대로
  const SHOP_G = 2, SHOP_R = 40, SHOP_N = 2, SHOP_D = [1.5, 3, 4.5, 6];
  const shopStreet = (b, P, list, rd) => {
    const n = P.length >> 1;
    let f = false;
    for (let i = 0; i < n && !f; i++) {
      const j = (i + 1) % n, ax = P[2 * i], az = P[2 * i + 1], dx = P[2 * j] - ax, dz = P[2 * j + 1] - az, L0 = Mhypot(dx, dz);
      if (L0 < 4) continue;
      const mx = ax + dx / 2, mz = az + dz / 2;
      let nx = dz / L0, nz = -dx / L0;
      if (pip(mx + nx * 0.5, mz + nz * 0.5, P)) { nx = -nx; nz = -nz; }
      f = SHOP_D.some(d => rd(mx + nx * d, mz + nz * d, 0, SHOP_G, 0, 1));
    }
    if (!f) return false;
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    let k = 0;
    for (const q of list) if (q !== b && q.k === 3 && q.pts && Mhypot((q.x0 + q.x1) / 2 - cx, (q.z0 + q.z1) / 2 - cz) < SHOP_R && ++k >= SHOP_N) return true;
    return false;
  };
  function* placeMetalRoofsSteps({ coll: list, bAt, H: heightAt, hk, rd = null }) {
    const parts = partsOf(list), out = [];
    let nb = 0;
    for (const b of list) {
      if (b.bx !== undefined || b.tank || b.ledge || b.ridge || b.gw || b.k !== 2 || !(b.pts?.length >= 6)) continue;
      if (++nb % 8 === 0) yield;
      const P = b.pts, [cx, cz, s, n, gs] = ring(P, heightAt), top = b.top, h = top - Mmin(gs / n, heightAt(cx, cz));
      if (hanokSkip(hk, b, cx, cz, h)) continue;
      if (rd && shopStreet(b, P, list, rd)) continue;
      const it = metalRoof(b, P, n, s, h, top, (a, c) => rnd(Mround(cx * a), Mround(cz * c)), parts.get(b.x0, b.z0) || [], bAt);
      if (it) out.push(it);
    }
    return out;
  }
  function buildMetalRoofGeometry() {
    // 강판 박공지붕: 단위 상자(x −0.5~0.5, y 0~1, z −0.5~0.5, z 10칸)의 윗면 꼭짓점을 x = 0으로 모은 삼각기둥(용마루 = z축), 면마다 평평한 법선.
    //   꼭짓점 색: 경사면 z칸 번갈아 1 / 0.84(골 무늬), 박공 삼각면 0.8, 처마 밑면 0.45 → instanceColor(강판 색)와 곱함
    const roof = new THREE.BoxGeometry(1, 1, 1, 1, 1, 10).translate(0, 0.5, 0), rp = roof.attributes.position;
    for (let i = 0; i < rp.count; i++) if (rp.getY(i) > 0.99) rp.setX(i, 0);
    roof.deleteAttribute('uv'); roof.computeVertexNormals();
    const rn = roof.attributes.normal, rcol = rn.clone(); // 색 속성 = 법선 복제(L의 THREE에 BufferAttribute 없음)
    for (let i = 0; i < rp.count; i++) {
      const v = rn.getY(i) < -0.5 ? 0.45 : Mabs(rn.getZ(i)) > 0.9 ? 0.8 : Mround((rp.getZ(i) + 0.5) * 10) % 2 ? 0.84 : 1;
      rcol.setXYZ(i, v, v, v);
    }
    roof.setAttribute('color', rcol);
    // 모프 대상 0 = 모임(사각뿔) 지붕: 용마루 꼭짓점을 가운데(x = z = 0)로 모음, 같은 꼭짓점 순서라 인스턴스마다 0(박공)/1(모임)로 고름
    const pyr = roof.clone(), pp = pyr.attributes.position;
    for (let i = 0; i < pp.count; i++) if (pp.getY(i) > 0.99) pp.setXYZ(i, 0, 1, 0);
    pyr.computeVertexNormals();
    roof.morphAttributes.position = [pp]; roof.morphAttributes.normal = [pyr.attributes.normal];
    return roof;
  }
  // 층: InstancedMesh 1개(DC +1), instanceColor = 강판 색. 서울 청크는 빈 배치
  const createMetalRoofs = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), MO = { morphTargetInfluences: [0] };
    const api = createStreetProps({
      ...o, geometry: buildMetalRoofGeometry(), maxCount: 4000, radius: [320, 200], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeMetalRoofsSteps({ ...ctx, hk: hanokCircles(o) }) : []; },
      write: () => {},
      onRebuild: placed => {
        const m = api.mesh;
        let i = 0;
        for (const it of placed) {
          if (i >= 4000) break;
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
          MO.morphTargetInfluences[0] = it.p || 0; m.setMorphAt(i, MO);
          m.setColorAt(i++, C.setRGB(...it.col));
        }
        m.count = i; m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        if (m.morphTexture) m.morphTexture.needsUpdate = true;
        if (i) m.computeBoundingSphere();
      },
    });
    // 모프 표는 첫 setMorphAt 때 그때 count 크기로 만들어지므로 용량(instanceMatrix.count)으로 한 번 만듦
    const m0 = api.mesh, c0 = m0.count;
    m0.setColorAt(0, C.set(1, 1, 1)); m0.count = m0.instanceMatrix.count; m0.setMorphAt(0, MO); m0.count = c0;
    // 메시 이름(gpu-a 촬영,__game 장면 검색용): 지방 강판 박공지붕
    m0.name = 'metal-roofs';
    return api;
  };

  const createRoofLife = o => {
    const G = buildRoofGeometries(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const meshes = G.slice(1).map((g, i) => {
      const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: i === 2 ? THREE.DoubleSide : THREE.FrontSide }), MAX[i + 1]);
      m.count = 0; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (i === 0 || i === 3 || i === 5 || i === 7 || i === 8 || i === 9) m.setColorAt(0, C.set(1, 1, 1));
      o.scene.add(m); warm(m);
      return m;
    });
    let all, levels, on = new Map();
    const api = createStreetProps({
      ...o, geometry: G[0], maxCount: 16500, radius: [320, 200], move: 60, target: 'coll', col: true,
      compute: ctx => placeRoofLifeSteps({ ...ctx, kr: isKr(o, ctx), hk: isKr(o, ctx) ? hanokCircles(o) : [] }),
      write: () => {},
      onRebuild: placed => {
        // 충돌체 등록 집합을 반경 안 실제 항목에 맞춤(빠진 것은 그 목록에서 1개 제거, 새것은 추가)
        const want = new Map();
        for (const it of placed) if (it.sc) want.set(it.sc, it.sl);
        for (const [c, l] of on) if (want.get(c) !== l && l.includes(c)) l.splice(l.indexOf(c), 1);
        for (const [c, l] of want) if (!l.includes(c)) l.push(c);
        on = want;
        const n = all.map(() => 0);
        for (const it of placed) {
          const m = all[it.t], i = n[it.t];
          if (i >= MAX[it.t]) continue;
          Q.setFromAxisAngle(UP, it.yaw);
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, it.s ? S.set(...it.s) : S.set(1, 1, 1)));
          if (it.col && m.instanceColor) m.setColorAt(i, C.setRGB(...it.col));
          n[it.t]++;
        }
        all.forEach((m, t) => {
          m.count = n[t]; m.instanceMatrix.needsUpdate = true;
          if (m.instanceColor) m.instanceColor.needsUpdate = true;
          if (n[t]) m.computeBoundingSphere();
          if (t) m.visible = n[t] > 0 || !m.frustumCulled;
        });
      },
      onDispose: () => { levels.forEach(l => l.dispose()); for (const [c, l] of on) l.includes(c) && l.splice(l.indexOf(c), 1); on.clear(); meshes.forEach(m => { o.scene.remove(m); m.dispose(); m.geometry.dispose(); m.material.dispose(); }); },
    });
    api.meshes = all = [api.mesh, ...meshes]; // 종류 순서(검사,__game 확인용)
    // One material for all but the two-sided antennas: prop-levels.js then draws them in one call.
    meshes.forEach((m, i) => { if (i !== 2) { m.material.dispose(); m.material = api.mesh.material; } });
    // 메시 이름(gpu-a 촬영,__game 장면 검색용): roof-life, roof-life-1 … roof-life-3(종류 순서)
    all.forEach((m, i) => { m.name = i ? 'roof-life-' + i : 'roof-life'; });
    // 거리별 단계(public/app-ext/prop-levels.js): 가까우면 디테일, 멀면 원거리 모양. 메시의 배치,색,개수는 그대로
    levels = all.map((mesh, t) => attachLevels({ scene: o.scene, mesh, hi: () => buildRoofGeometry(t, 2), far: () => buildRoofGeometry(t, 0) }));
    return api;
  };
  return { T, placeRoofLifeSteps, placeRoofLife, buildRoofGeometry, buildRoofGeometries, createRoofLife, create: createRoofLife, metalRoof, placeMetalRoofsSteps, placeMetalRoofs: o => run(placeMetalRoofsSteps(o)), buildMetalRoofGeometry, createMetalRoofs };
}
