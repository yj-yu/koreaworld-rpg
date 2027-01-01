// 교회 첨탑,학교/공공 현관 캐노피,국기 게양대, 절차적 추정(실측 아님). 워커 [BLDG-B],[BLDG-B3],[BLDG-A5c] 블록(c2a5ce63, 워커 가드로 제거)을 메인 스레드 공용 API로 되살림
// 규칙(원래 그대로):
//   첨탑: 종교(k=5),비채움,비유리,h 6~25m,해시 r2<0.6 → 중심~꼭짓점0 중간에 첫 변 방향 3.2m각 탑(높이 4+0.3h, 외벽 팔레트 색) + 십자가(세로 0.3×3.4, 가로 1.7×0.3)
//        탑 자리는 지붕 변에서 2.3m 안(insideWithMargin). [재리뷰 important 1] 탑 충돌체(워커판과 같은 rect4 1.6m,상자 ±2.3m,top=탑 꼭대기)를
//        소속 bx/bz를 단 옥상 부속으로 그 청크 충돌 목록(streamer ChunkCollider 배열)에 넣음 → roofAt 착지,보행 push 막힘, 지상 목록(_gNum)은 bx 제외 그대로.
//        목록이 교체(청크 해제,재빌드)되면 함께 사라지고, 새 목록은 서명이 바뀌어 다시 계산,추가. 같은 목록 재계산 땐 spire 표시 항목을 먼저 지움
//   캐노피: 학교,공공(k=4,7) 정면, 외벽 루프 순서로 12m+ 변 중 처음으로 (변 중점 바깥 4.5m가 길 폭+2m 안) & 판 사각형(바깥 0.05m,반폭 2.5,반깊이 1.45)이
//        도로,건물에 안 걸리는 변 중앙, 1층 층고선(지면 2.6m 이상)에 5×0.3×3m 판(밑면 포함). 비채움,h≥6,옥상−(최저 지반−1.2)>6일 때만(워커 detailFacade)
//   게양대: 공공(k=7) 캐노피 옆(변 방향 3.3/4.4/5.5m, 외벽 3m 앞) 0.15m×9m 기둥 3본, 네 모서리가 도로,건물 밖일 때만, 밑면은 네 모서리 지반 최고점
// 입력: Near 충돌체 건물 항목(워커가 [BLDG-A5i]로 싣는 용도 k) + 이 청크 roadSegs. 길,건물 판정은 워커처럼 이 청크 것만(25m 격자, 도로 경계 상자 ±폭/2, 같은 식)
// 근사: 채움,유리 플래그(BFLAG)는 충돌체에 없음 → 채움 아님, 유리는 높이,해시 규칙만(플래그 유리 빠짐). h는 옥상 − min(꼭짓점 지반 평균, 중심 지반)으로 복원(A5h와 같음)
// 메시: 단위 상자(rooftop-props와 같은 지오메트리, 밑면 포함) InstancedMesh 1개(DC +1) + instanceColor, 반경 850m(저사양 520m, Near 반경)
// Outside the bundle: src/street-props-bundle.js fetches this file once and calls make(L).create(o). Node tests and scripts use src/civic-props.js, which passes the same helpers.
import { nurseryOf } from '../props-ext/nursery-places.js';
const { max: Mmax, min: Mmin, round: Mround, abs: Mabs, atan2: Matan2 } = Math;

export function make({ createStreetProps, pip, run, ring, edge, roadIndex, rnd, lin, insideWithMargin, buildGeometry }) {
  const AC = lin([0.86, 0.86, 0.82]), WH = [1, 1, 1], CK = lin([0.12, 0.12, 0.13]), YL = lin([0.95, 0.72, 0.12]), W5 = [[0.88, 0.86, 0.82], [0.74, 0.53, 0.44]].map(lin);
  // 모서리 4점 뒤에 중심,변 중점 4점(free 표본, 모서리 사이로 지나는 좁은 골목,작은 건물), 탑 충돌 다각형은 앞 4점(slice(0, 8))
  const rect4 = (x, z, a, b, ux, uz) => [[1, 1], [-1, 1], [-1, -1], [1, -1], [0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([s, t]) => [x + s * a * ux - t * b * uz, z + s * a * uz + t * b * ux]); // 점 쌍 배열(예전 평탄 배열, 값,순서 같음, 쓰는 곳은 free,탑 충돌 다각형,구획선 높이 표본,게양대)

  // Flat collision footprints only need four corners. Keep the arithmetic and
  // winding of rect4 so that a foot on a wall edge sees exactly the same polygon.
  const corners = (x, z, a, b, ux, uz) => [
    x + a * ux - b * uz, z + a * uz + b * ux,
    x - a * ux - b * uz, z - a * uz + b * ux,
    x - a * ux + b * uz, z - a * uz - b * ux,
    x + a * ux + b * uz, z + a * uz - b * ux,
  ];

  // 순수 배치(three 비의존). list: 이 청크 충돌체, own: 이 청크 roadSegs, 검증: .agent-shots/a5i-check.mjs(원래 워커 계측 사본과 위치 비교)
  // 반환 [{ x, y, z, yaw, s:[w,h,d], col }]
  const placeCivic = o => run(placeCivicSteps(o));
  // 인자 이름 = 공용 compute ctx 이름(coll,blds,H*ter) → compute에 함수 그대로
  function* placeCivicSteps({ coll: list, own, H: heightAt, rd, bAt, pg = [] } = {}) { // nr(근처 청크만 담 계산) 제거, 담은 항목 반경 200m로만 거름(배치 결과 같음, 바이트)
    if (!Array.isArray(list) || typeof heightAt !== 'function') return [];
    // 워커 grid25와 같은 25m 칸,경계 상자(도로 ±폭/2, 여유 2m 조회도 워커처럼 이 상자로만)
    const out = [], onRoad = yield* roadIndex(Array.isArray(own) ? own : [], 7, 25);
    rd ||= () => false;
    bAt ||= () => [];
    // 리뷰 Q24 P1: 경계 상자 = ±(a + b), 회전 사각의 축방향 반경(|a*ux| + |b*uz| ≤ a + b)을 늘 덮음. 고정 ±3m는 회전 조회대(반 3.1 × 1.6)의 상판 끝을 잘라 roofAt,push가 놓침
    // 충돌체 항목 공용(옥상 탑,골목 담): 회전 사각 a×b 반폭 풋프린트, 경계 상자 ±3m(탑 3.2m 정사각 대각 반 2.26,담 조각 반길이 ≤ 2 + 폭 0.3 안, 사전 거르기만, 판정은 pts), top*bx(지상 목록 _gNum 제외 표시),추가 키 e
    const cb = (x, z, a, b, ux, uz, top, bx, e) => ({ sl: list, sc: { pts: corners(x, z, a, b, ux, uz), x0: x - (a += b), z0: z - a, x1: x + a, z1: z + a, top, bx, ...e } });
    // 판,기둥 자리 검사(free)는 공용 3×3 입력으로(A5y nit 3: 이 청크 길,건물만 보던 탓에 경계 캐노피 82개가 이웃 청크 도로,건물 위)
    // rd = 공용 길 색인(c ≤ 9, 상자 ±(폭/2 + 0.3)), hi 7로 전과 같은 등급(c ≤ 7), 조회 여유 0, bAt = 이웃 3×3 건물 격자(부속,물탱크 제외)
    //   현관 방향 검사(onRoad 여유 2m)는 워커 grid25와 맞춘 이 청크 색인 그대로
    function inB(x, z) {
      const near = bAt(x, z);
      for (let i = 0; i < near.length; i++) {
        const b = near[i];
        if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue;
        if (pip(x, z, b.pts)) return true;
      }
      return false;
    }
    const blocked = (x, z) => rd(x, z, 0, 7) || inB(x, z);
    const free = R => !R.some(([x, z]) => blocked(x, z));
    // A wall checks its endpoints, quarter points and midpoint, along the
    // centre and both margins. The two old nine-point rectangles shared
    // their middle column. Stop at the first obstacle without building arrays.
    function clearWall(x, z, half, ux, uz) {
      const dx = 0.3 * uz, dz = 0.3 * ux;
      for (let i = -2; i <= 2; i++) {
        const t = i * half / 2, X = x + t * ux, Z = z + t * uz;
        if (blocked(X - dx, Z + dz) || blocked(X + dx, Z - dz) || blocked(X, Z)) return false;
      }
      return true;
    }
    const add = (x, y, z, w, h, d, col, ux = 1, uz = 0, r, e) => {
      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z) && Number.isFinite(w) && Number.isFinite(h) && Number.isFinite(d)) {
        out.push({ x, y, z, yaw: Matan2(-uz, ux), s: [w, h, d], col, r, ...e });
      }
    }; // r: 항목별 설치 반경(담장 200m, 없으면 레이어 반경, undefined 키는 다른 항목 배치,JSON 무관)
    let nb = 0;
    for (const b of list) { // k 없는 항목(부속,물탱크,탑 충돌체)은 아래 178 >> undefined & 1 = 0으로 빠짐 → 전 B 필터와 같음(nb는 그 뒤에서 셈)
      const k = b?.k;
      if (!(182 >> k & 1) || b.porch || b.open || globalThis.__koopGates?.on?.(b) || nurseryOf(b)) continue; // police, fire and hospital buildings bring their own door (traffic-ext/base-buildings.js), nurseries theirs (props-ext/nurseries.js)
      /* open: real shops at street level (data/real-shops.json) need no fence, school gate or flat porch */ // k = 1(아파트, [B23]),2([BLDG-A26] 단독주택 담만),4,5,7
      if (++nb % 4 === 0) yield;
      const P = b.pts;
      if (!P || P.length < 6 || !Number.isFinite(b.top)) continue;
      const [cx, cz, s, n, gs, gmin] = ring(P, heightAt);
      const top = b.top - (b.ridge ? b.ridge[4] : 0), gc = heightAt(cx, cz);
      if (!Number.isFinite(cx) || !Number.isFinite(cz) || !Number.isFinite(top) || !Number.isFinite(gc) || !Number.isFinite(gs) || !Number.isFinite(gmin)) continue;
      const r2 = rnd(Mround(cz * 5), Mround(cx * 2));
      const h = top - Mmin(gs / n, gc), glass = (k == 7 && h >= 20 && r2 < 0.3) || (h >= 40 && r2 < 0.6);
      if (k == 5) {
        if (h < 6 || h >= 25 || r2 >= 0.6) continue;
        const tx = (cx + P[0]) / 2, tz = (cz + P[1]) / 2, th = 4 + h * 0.3, [, , ex, ez, el] = edge(P, 0, n), ux = ex / (el || 1), uz = ez / (el || 1);
        if (!insideWithMargin(P, n, tx, tz, 2.3)) continue;
        add(tx, top, tz, 3.2, th, 3.2, W5[rnd(Mround(cx * 3), Mround(cz * 3)) * 2 | 0], ux, uz, 0, cb(tx, tz, 1.6, 1.6, ux, uz, top + th, b.x0, { rt: top, bz: b.z0 })); // 공용 cb(키,값 같음, 상자 2.3 → 3은 사전 거르기만)
        // 두 속성 sl*sc는 add 마지막 인자(e)를 펼쳐 붙임, 키 순서 …col → r → sl → sc로 예전 Object.assign(out.at(-1), …)과 같음(A28 −11B)
        // 탑이 속한 청크 충돌 목록(청크 재빌드로 목록이 바뀌면 서명이 바뀌어 다시 계산됨), compute 래퍼에서 옮김
        // 탑 충돌체는 탑 메시 항목에 달고(배치된 탑만 등록), rt = 소유 옥상(처마) 높이 → streamer push가 옥상 위 보행에서 탑 하부도 막음
        // spire: 1 표시 제거(읽는 곳 없음, sync는 sc로)
        add(tx, top + th, tz, 0.3, 3.4, 0.3, AC); add(tx, top + th + 2.1, tz, 1.7, 0.3, 0.3, AC, ux, uz);
        continue;
      }
      if (k == 2 ? h >= 6.5 : h < 6 || top - (gmin - 1.2) <= 6) continue; // 워커 detailFacade, k=2는 h < 6.5만(civic h ≥ 워커 h라 워커 shopOK(h ≥ 6.5) 상가 띠 동,필로티(h 9~20) 동은 빠짐, 워커 임계 바뀌면 같이)
      const floor = k < 2 ? 2.9 : glass ? 3.8 : 3.6, fh = top - 0.9 - gc, fA = fh > floor * 0.6 ? fh / Mmax(1, Mround(fh / floor)) : floor;
      const block = k == 4 && h > 20; // 학원 건물: 서울 학교는 5층까지라 20m를 넘는 "학교"는 학원이 든 사무 건물로 봄(추정). 벽시계와 담장 없음
      let D; // 학교,업무 현관 캐노피를 놓았음(전 break 대신, 뒤 변도 담은 돎)
      const shop = list.frontages?.get(P);
      for (let i = 0; i < n; i++) {
        const [xi, zi, dx, dz, L, xj, zj] = edge(P, i, n);
        if (L < (k == 2 ? 8 : 12)) continue; // k=2 변 8m+(줄임 뒤 4m 조각 2개 이상, 외딴 1조각 방지, C41 결함 3)
        const ux = dx / L, uz = dz / L, sg = s < 0 ? -1 : 1, nx = sg * uz, nz = -sg * ux, /* [BLDG-A5am] sg*dz/L = sg*uz(±1배라 비트 동일) */ qx = (xi + xj) / 2 + nx * 1.5, qz = (zi + zj) / 2 + nz * 1.5;
        // 단지 경계 담장(bldg-b B25 대안 (다), A21b 축약, 절차적 추정: 담장 위치,유무,재료 데이터 없음)
        //   대상 = 아파트(k=1),학교(k=4) 12m+ 변 중 길에 면한 변(f = 현관 캐노피와 같은 판정: 변 중점 바깥 4.5m에서 2m 안 이 청크 길)
        //   담 선 = 변을 바깥 d = 1.5m 평행 이동(현관 캐노피 qx와 같은 거리), 끝 연장 없음 + 양끝을 1.7m 줄임(오목 모서리 β ≤ 90°에서 이웃 변 담과 만나는 점이 끝에서 d*tan(β/2) ≤ 1.5m 안
        //   → 같은 건물 담끼리 안 겹침, 더 급한 오목은 아래 검사가 자기 건물로 거름, 볼록 모서리는 빈 채), ≤ 4m 조각
        //   조각마다 기존 free(rect4) 9점 검사(길 c ≤ 7,이웃 3×3 건물 안), 담 선 ±0.3m 띠라 몸체(0.19m)에서 길,건물까지 여유
        //   몸체 = 조각 중심 지반 − 0.6에서 높이 2.1(지상 ~1.5m, 4m 조각 안 경사 ±0.3m까지 매립,뜸 없음), 색 W5(밝은 블록/적벽돌, 해시), 충돌체 없음(보행 통과), 대문 틈 없음, 표시 반경 200m(항목 r)
        const f = onRoad(qx + nx * 3, qz + nz * 3, 2), T = []; // T: 이 변에 놓은 캐노피 [변 위 t, 반폭 + 0.5m](아파트 1.6+0.5, 학교 2.5+0.5)
        // Keep a mapped storefront's own entrance clear of guessed walls,
        // porch columns and parking paint, using the canopy clearance below.
        const bay = shop?.[0] === i && shop[1] + .4;
        if (bay) T.push([L / 2, bay]);
        if (k < 2) { // 판상형 아파트 동 1층 현관 캐노피(절차적 추정, 실제 현관 위치 데이터 없음): 북향(외벽 법선 −z 쪽) 20m+ 장변, 워커 옥탑 코어와 같은 24m 간격 칸 중앙마다 판 3.2×0.4×2.4m(벽~2.4m) + 앞 기둥 2개, 판 윗면 = 워커 1층 선(gc + floorA, k=1 층고 2.9, 워커 식, A5y important 1: 판이 워커 2층 발코니 띠(1층 선부터)에 묻히던 것) −0.05m, 판 밑 = min(칸 지반+2.6, 그 선−0.45), 칸 지반 위 2.2m 미만이면 그 칸 생략(경사 오르막 쪽, 동 단위로는 평지 칸까지 잃어 칸 단위), 기둥은 원래대로 판 밑 3.4m(판이 내려가도 밑면 ≤ 칸 지반−0.8)
          // [B78 → BLDG-B97] 단지 놀이터 세트(같은 규칙,자리)는 빌드 단계 bake로 옮김: scripts/lib/apt-yards.mjs → apt-playground 모델 행(OSM 놀이터 우선)
          if (L >= 20 && nz < -0.5) for (let m = L / Mround(L / 24), t = m / 2; t < L; t += m) { const px = xi + ux * t + nx * 1.2, pz = zi + uz * t + nz * 1.2, y = Mmin(heightAt(px, pz) + 2.6, gc + fA - 0.45); if ((!bay || Mabs(t - L / 2) >= bay + 1.6) && y > heightAt(px, pz) + 2.2 && free(rect4(px, pz, 1.6, 1.15, ux, uz))) { add(px, y, pz, 3.2, 0.4, 2.4, AC, ux, uz); T.push([t, 2.1]); for (const e of [-1.4, 1.4]) add(px + ux * e + nx, y - 3.4, pz + uz * e + nz, 0.3, 3.4, 0.3, AC); }
            // 단지 안 주차 구획선(B31 1위 중 구획선만, 절차적 추정, 실제 주차장 배치 데이터 없음): 현관 칸(캐노피 자리, 약 24m 간격)마다 ±10m에 2.5m 간격 흰 선 9줄(8대),
            // 벽 앞 3.5~8.5m(캐노피 끝 약 2.4m보다 바깥). 선 = civic 단위 상자 0.12 × 0.03 × 5m([BLDG-A5al] 10cm는 연석처럼 보여 3cm)(같은 메시,색 AC, DC 0)를 선마다 따로: 얇은 rect4 9점 + 옆 ±2.5m,길이 1/4 지점 rect4 9점(선 위 1/4 점 = 9점 사이 건물 모서리 7건, 옆 2.5m = V자 동 오목부에서 맞은편 변 캐노피(변 앞 ≤ 2.4m)와 겹치던 1건)이 차도(c ≤ 7) 밖,건물 밖이고
            // 선 범위 = 칸 중심 ±min(10, 칸 간격 m/2 − 1.25), 이웃 칸 끝 선끼리 최소 한 칸(2.5m) 떨어짐. 예전 ±10은 칸 간격 m ≤ 22.5에서 이웃 칸 선과 0~2.4m로 붙거나 같은 자리에 두 번(A5ao nit). 리드 안 m/2 − 0.1은 0.2~2.4m 쌍 418건이 남아 1.25로
            // 이 칸에 캐노피를 놓았으면(T, A5au 담과 같은 판정) 캐노피 반폭 + 0.5m(2.1m) 안 선은 생략, 현관 앞(기둥 ±1.4m 사이)으로 지나가던 가운데 선(e = 0)만 해당, 칸 5m 비움(C45 4번)
            // 선은 항목 반경 r 200m(담과 같음, A5bf 300 → A5bi 200): Near 가장자리 청크 계산 때 이웃 Mid 청크의 길,건물이 색인에 없어 선이 차도에 놓이던 일시 현상 회피 + 먼 선 인스턴스 절약. 배치는 마지막 재배치 지점 기준이라 플레이어 기준 최대 r + move 80 = 280m, + 청크 반대각 354 + 도로 넘침 약 40 = 674m < med nearR 680(high 850도 보장), low(520)는 반경으로 못 막음(C43 안 1 몫). 캐노피는 대상 아님. (참고: A5bf 실측 침범 거리, 수정 전 빌드 high 786m,med 428~786m,low 506~517m, 반경 근거가 아님)
            //   모서리 4점 + 중심 + 양끝 중점 7점의 지면 차 < 0.05m([BLDG-A5al] 0.1에서)일 때만(지형 삼각형이 선 가운데에서 꺾여도 뜨지 않게), 윗면 = 그 최고점 +2cm(밑면 −1cm), 선마다 지면 높이를 따로 잡아 경사를 따라감
            for (let e = -10; e <= 10; e += 2.5) if (Mabs(e) <= m / 2 - 1.25 && !T.some(([c, w]) => Mabs(t + e - c) < w)) { const R = rect4(px + ux * e + nx * 4.8, pz + uz * e + nz * 4.8, 0.06, 2.5, ux, uz), Y = [0, 1, 2, 3, 4, 7, 8].map(i => heightAt(...R[i])), y = Mmax(...Y); y - Mmin(...Y) < 0.05 && free(R) && free(rect4(...R[4], 2.5, 1.25, ux, uz)) && add(R[4][0], y - 0.01, R[4][1], 0.12, 0.03, 5, AC, ux, uz, 200); } } // 판 3.2×0.4×2.4m + 앞 모서리 기둥 2개(0.3m각, 판 중심 지반 − 0.8m부터 3.4m, 경사로 기둥 자리 지반이 낮아도 뜨지 않게, 지반 표본 생략으로 바이트 절약)
        } else if (k > 2 && !D && f && free(rect4(qx + nx * 0.05, qz + nz * 0.05, 2.5, 1.45, ux, uz))) { // k=2는 캐노피 없음(k=4,5,7 그대로)
          const Y = Mmax(gc + fA, heightAt(qx, qz) + 2.6);
          add(qx, Y, qz, 5, 0.3, 3, AC, ux, uz); T.push([L / 2, 3]); D = 1;
          // 학교(k=4) 현관 벽시계(B21 8위 '현관 시계 없음', 절차적 추정, 실제 시계 유무,위치 데이터 없음): 캐노피 변 중앙 외벽, 중심 = 옥상 − 3m
          //   어두운 테 1.6m, 흰 판 1.3m, 시침(위로 0.45m),분침(오른쪽 0.6m), 벽 앞 5~20cm(두께 0.1m), 같은 civic 메시,DC 0,충돌체 없음
          //   시계 밑면(옥상 − 3.8m)이 캐노피 윗면(Y + 0.3)보다 1m 넘게 높을 때만(낮은 동,캐노피와 겹침 생략)
          if (k == 4 && !block && top > Y + 5.1) for (const [w, h, e, o = 0, c = CK] of [[1.6, 1.6, .05], [1.3, 1.3, .1, 0, AC], [.08, .45, .15], [.6, .08, .15, .3]]) add((xi + xj) / 2 + nx * e + ux * o, top - 3 - (h > 1) * h / 2, (zi + zj) / 2 + nz * e + uz * o, w, h, .1, c, ux, uz);
          if (k > 4) for (let f = 3; f < 6; f++) { const px = qx + ux * f * 1.1 + nx * 1.5, pz = qz + uz * f * 1.1 + nz * 1.5, R = rect4(px, pz, 0.075, 0.075, 1, 0); if (free(R)) add(px, Mmax(...R.slice(0, 4).map(p => heightAt(...p))), pz, 0.15, 9, 0.15, AC); }
        }
        // 담은 캐노피 판정 뒤로: 캐노피(T) 반폭 + 양쪽 0.5m 안에 걸치는 조각은 생략(A5at important, 담이 현관 캐노피 밑을 지나 입구를 막던 8.7%)
        // tops: a shop front stands on this wall (src/chunk-worker.js)
        if (k < 5 && !block && f && !(b.tops?.[i] > -1e8)) {
          const W = L - 3.4, a = Mabs(heightAt(xj, zj) - heightAt(xi, zi)), g = t => heightAt(xi + ux * t + nx * 1.5, zi + uz * t + nz * 1.5), Q = [];
          // 위 조각 수에서 시작해, 어느 조각이든 양끝 지반이 중심 지반과 0.3m 넘게 다르면 조각을 하나씩 늘림(조각 ≥ 1m), 변 양끝 차만 보던 C47은 변 가운데 둔덕,골에서 담이 0.6m 넘게 묻히거나(B93 감사 2,055) 밑이 뜸(58)
          // 조각 수를 변 양끝 지면 차에 비례(조각당 차 ≤ 약 0.6m → 끝마다 ≤ 0.3m, 매립 0.6 안, 급경사 뜸 81 → 0, bldg-c 실측)
          let m = Math.ceil(W / 4 + a / .6) - 1, l;
          // Sample each shared seam once. Keep the same subdivision limit and
          // sample positions as before, without temporary arrays per attempt.
          do {
            l = W / ++m;
            if (m >= W) break;
            let end = g(1.7), j = 0;
            for (; j < m; j++) {
              const mid = g(1.7 + (j + .5) * l);
              if (Mabs(end - mid) > .3) break;
              end = g(1.7 + (j + 1) * l);
              if (Mabs(end - mid) > .3) break;
            }
            if (j === m) break;
          } while (m < W);
          // 1m 조각으로도 0.3m 안에 못 들면(m = W에서 멈춤, 축대,절벽 같은 급경사) 이 변 담 전체 생략
          for (let j = 0; j < m * (m < W); j++) {
            const t = 1.7 + (j + 0.5) * l, wx = xi + ux * t + nx * 1.5, wz = zi + uz * t + nz * 1.5;
            if (!T.some(([c, w]) => Mabs(t - c) < w + l / 2) && clearWall(wx, wz, l / 2, ux, uz) && (k != 2 || !inB(wx + nx * 1.8, wz + nz * 1.8))) Q.push([wx, wz]); // k=2 앞쪽 탐침: 담 선 길 쪽 1.8m(집 변 바깥 3.3m)가 건물 안이면 생략(간격 2.81~3.19m로 마주 선 두 집 담 겹침 전부 + 여유 0.1m,이웃 건물 바짝 앞 담), k=2 적벽돌(C41 결함 4: 밝은 블록은 맨바닥에 묻힘)
          }
          // 통과 조각 자리 Q를 모았다가 놓음(k≠2는 그대로 전부, 순서,값 같음, heightAt는 순수 함수). k=2 변은
          //   ① 2조각 이상 남을 때만(B51 W1, 길,건물 검사에서 나머지가 빠진 외딴 1조각 생략) ② 변 경사(양끝 지면 차 a / 변 길이 L) < 25%일 때만
          //   (C55 S2, 그보다 가파른 골목은 담이 아니라 축대,옹벽,계단, 단 0.6m 넘는 '벽돌 계단' 담 생략. C55 제안 27% = 최대 단 0.4m ÷ 판 1.5m, 바이트로 L / 4)
          (k != 2 || a < L / 4 && Q[1]) && Q.forEach(([wx, wz]) => {
            const y = heightAt(wx, wz);
            add(wx, y - 0.6, wz, l, 2.1, 0.19, W5[r2 * 2 | k == 2], ux, uz, 200, cb(wx, wz, l / 2, .15, ux, uz, y + 1.5, wx, { wall: 1 }));
          }); // 담 위 걷기 충돌체(wall: carjack/street-tops.js가 올라서고 균형 잡는 일을 맡음): 두겁 폭 0.3m, 윗면 지면 + 1.5m, bx = 조각 중심 x(지상 목록 제외 → 차량,소품 isBlocked 무시, roofHop 조각 구분), 놀이 규칙, 실물 근거 아님
          // 학교(k=4) 교문 기둥 2(B21 8위 '교문 기둥', 절차적 추정, 실제 교문 위치 데이터 없음): 담을 놓은 캐노피 변에서 캐노피 앞 담 틈(A5au: 캐노피 중심 ±3m 이상 비움)
          //   양끝 = 변 위 캐노피 중심 ± 3.3m, 담 선(바깥 1.5m)에 0.6 × 0.6m 기둥(지면 − 0.3 ~ + 1.9, 담 윗면 1.5에서 점프해도 옥상 착지 기록 2m 아래), 색 AC
          //   교문 전체 띠(캐노피 중심 ±3.6m × 담 선 ±0.3m, 9점) free(길,건물 밖)일 때만 둘 다(외기둥 없음), 충돌체(담과 같은 bx 부속, 사이 6m 열림, 캐노피 반폭 2.5m 밖), 반경 200m(담과 같음)
          if (k == 4 && T[0] && Q[0] && free(rect4(xi + ux * T[0][0] + nx * 1.5, zi + uz * T[0][0] + nz * 1.5, 3.6, .3, ux, uz))) for (const e of [-3.3, 3.3]) { const t = T[0][0] + e, px = xi + ux * t + nx * 1.5, pz = zi + uz * t + nz * 1.5, G = heightAt(px, pz); add(px, G - .3, pz, .6, 2.2, .6, AC, ux, uz, 200, cb(px, pz, .4, .4, ux, uz, G + 1.9, px)); }
        }
      }
    }
    // 학교 운동장 축구 골대 2,조회대,철봉 [FUN] (절차적 추정, 골대,조회대 위치 데이터 없음). 운동장 표 pg = manifest.playgrounds[청크]
    //   (scripts/build-playgrounds.mjs가 빌드 단계에서 계산: 학교 k=4 + 지형 피복 4 채우기 → 중심,주축 각 t,반길이 L,조회대 쪽 g = ±(반폭 − 3), 중심이 이 청크인 것만, 경계 중복 0)
    //   양끝 4m 안쪽 골대(기둥 0.12 × 2.44m, 간격 7.32 + 가로대, 기둥 충돌체), 학교 쪽 긴 변 3m 안쪽 가운데 조회대 6 × 1.2 × 3m(윗면 충돌체, main 보행은
    //   지면 +1m 넘어야 roofAt을 보므로 1m 초과, 점프 최고 1.225m 상승 중 착지), 반대쪽 긴 변 철봉(기둥 2 + 1.8m 봉). 골대,조회대,철봉 단위마다 전체 자리 free(길,건물 밖, 반쪽 골대 없음)
    //   색 = 캐노피 AC,W5[0] 재사용, 같은 InstancedMesh(DC 0)
    let Q;
    for (const [mx, mz, t, L, g, n] of Array.isArray(pg) ? pg : []) {
      if (!Number.isFinite(mx) || !Number.isFinite(mz) || !Number.isFinite(t) || !Number.isFinite(L) || !Number.isFinite(g)) continue;
      const ux = Math.cos(t), uz = Math.sin(t), at = (p, k) => [mx + p * ux - k * uz, mz + p * uz + k * ux], F = (p, k, w, D, R = rect4(...at(p, k), w, D, ux, uz)) => free(R) && R.map(q => heightAt(...q)), put = (p, k, w, h, D, c, y = 0, C, T, G) => { const [x, z] = at(p, k); G ??= heightAt(x, z); T && (h = T - G); add(x, G + y, z, w, h, D, c, ux, uz, 0, C && cb(x, z, w / 2 + .1, D / 2 + .1, ux, uz, G + y + h, x)); };
      // 경사 보정(리뷰 Q24 P2): put의 G = 밑면 지반(생략 시 그 자리 heightAt, 0이면 y가 절대 높이), T = 윗면 절대 높이(주면 높이 h = T − G)
      //   F = 자리 free면 그 사각 rect4 9표본 지반 배열(아니면 false). 골대 = 두 기둥은 각자 지반에서 시작(묻힘,뜸 없음), 기둥 끝,가로대 = 골대 자리 사각(±3.8) 최고 지반 + 2.44 → 두 기둥 끝이 가로대에 닿음(낮은 쪽 기둥이 더 김)
      // gpu-a school1 ④: goals were thin light grey and hard to see. Now white (WH, linear 1) with 0.2 m posts and crossbar (7.52 so it covers both posts).
      //   Pull-up bar: 3 yellow posts (YL) 2.3 m tall + 2 bars (1.6 / 2.2 m, two heights), inside the same free zone (13 − L, ±1.1) and the same build-playgrounds positions 12~14
      for (const p of [4 - L, L - 4]) if (Q = F(p, 0, .1, 3.8)) { const M = Mmax(...Q) + 2.44; for (const k of [-3.66, 3.66]) put(p, k, .2, 0, .2, WH, 0, 1, M); put(p, 0, .2, .2, 7.52, WH, M, 0, 0, 0); }
      // 조회대 옆 국기 게양대 3본 + 바깥 기둥 끝 깃발(흰 판 1.2 × 0.8m, 지면 8m), 학교 고유 요소(B21 11 목동 학교 소견), 기둥은 공공 k=7 게양대와 같은 0.15×9m,간격 1.1m, 단위 전체 자리 free, 충돌체 없음, 절차적 추정
      // 스탠드(계단식 관람석, 절차적 추정): 조회대 쪽 긴 변 게양대 반대편 p = −15 … −5, 0.8m 깊이 3단(안쪽 → 바깥으로 오름, 충돌체)
      //   윗면 = 9표본 최고 지반 + 1.2, 1.4, 1.6(B73 조회대와 같은 방식, 첫 단은 점프로 착지, 다음 단은 0.2m라 보행 push(발 + 0.5) 아래 → 걸어 오름)
      // , 밑면 = 최저 지반, n & 2(빌드: 지반 범위 > 0.3m,피복 칸 밖)면 생략 → 맨 윗단 − 가장 낮은 지반 ≤ 1.6 + 0.3 = 1.9m < 옥상 착지 기록 2m(리뷰 A5cg nit 1)
      if (!(n & 2) && (Q = F(-10, g, 5, 1.2))) for (const i of [0, 1, 2]) put(-10, g + (i - 1) * (g > 0 ? .8 : -.8), 10, 0, .8, W5[0], 0, 1, Mmax(...Q) + 1.2 + i * .2, Mmin(...Q));
      // 조회대(행 6번째 n & 1이면 생략, 빌드 단계에서 지반 범위 > 0.6m) = 밑면 9표본(네 모서리,중심,변 중점) 최저 지반, 윗면 = 최고 지반 + 1.2 → 어느 쪽에서 다가가도 발 지면 + 1m 문턱을 넘어 roofAt 착지, 내리막 쪽 뜸 없음
      n & 1 || (Q = F(0, g, 3, 1.5)) && put(0, g, 6, 0, 3, W5[0], 0, 1, Mmax(...Q) + 1.2, Mmin(...Q)); if (F(6.7, g, 1.8, .1)) { for (const p of [5, 6.1, 7.2]) put(p, g, .15, 9, .15, AC); put(7.9, g, 1.2, .8, .03, AC, 8); } if (F(13 - L, -g, 1.1, .1)) { for (const p of [12, 13, 14]) put(p - L, -g, .12, 2.3, .12, YL); for (const p of [0, 1]) put(12.5 + p - L, -g, 1.1, .07, .07, AC, 1.6 + p * .6); }
    }
    return out;
  }

  // 재리뷰3 important 3: 탑 충돌체 = 실제로 배치된(설치 반경 안,maxCount 이내) 탑 메시 항목의 sc만. 재배치(onRebuild)마다 등록 집합을 맞추고
  //   (빠진 것은 그 청크 충돌 목록에서 제거, 새로 배치된 것은 추가) dispose 때 전부 제거. 목록은 byChunk,_byNum이 공유하는 배열(_gNum은 bx라 무관)
  function createCivicProps(o) {
    let on = new Map(); // 등록된 탑 충돌체 → 넣은 청크 목록
    const sync = items => {
      const want = new Map();
      for (const it of items) if (it.sc) want.set(it.sc, it.sl);
      for (const [c, l] of on) if (want.get(c) !== l && l.includes(c)) l.splice(l.indexOf(c), 1); // 같은 동작(있으면 그 자리 1개 제거)
      for (const [c, l] of want) if (!l.includes(c)) l.push(c);
      on = want;
    };
    return createStreetProps({
      ...o, geometry: buildGeometry(true), maxCount: 4800, /* [BLDG-A5ak,A5al] 주차 구획선 몫, 전 청크 최악 장면 추정 1,776(반경 안 청크 중심 합)~3,432(청크 반대각 여유 포함), 캐노피 등 기존만으로도 보수 추정 1,610이라 옛 1600은 잘릴 수 있음 */ radius: [850, 520], move: 80, /* [BLDG-A22] 담장 표시 200m + 청크 반대각 354m */ target: 'coll', // 아파트 캐노피(판+기둥 = 3개) 수용, 개포 최악 ~880, 인스턴스당 76B(1600 → 122KB)
      compute: c => placeCivicSteps({ ...c, pg: o.manifest?.playgrounds?.[c.tx + ',' + c.tz] }), // 운동장 표(빌드 단계)
      stamp: () => globalThis.__koopGates?.tables || 0, // lay out again when a list of police, fire and hospital buildings arrives
      onRebuild: sync,
      onDispose: () => sync([]), // 래퍼 대신 옵션(메시 해제 뒤 충돌 목록 정리, 순서 무관)
    });
  }

  return { placeCivic, placeCivicSteps, create: createCivicProps };
}
