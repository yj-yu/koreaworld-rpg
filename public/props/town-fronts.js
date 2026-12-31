// 지방 읍내 큰길 저층 가게 앞(김제,화순,홍성 같은 읍 중심가): 알루미늄 틀 가게 전면(낮 유리 / 밤 셔터), 기울어진 천 차양, 간판 자리. 절차적 추정(실측 아님: 업종,상호,간판 위치 데이터 없음)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
// 대상(지방 청크 = manifest에 없는 청크, Near 충돌체): 용도 k=2,3, 높이(옥상 − 벽 앞 지반) 2.8~8.5m 건물의 4m 이상 변 중
//   바깥 1.5/3/4.5/6m 중 한 점이 큰길(지방 도로 등급 1 간선 ~ 4 이면도로, 다리 제외) 위이고, 워커 1층 상가 띠 면이 없는 변(띠 있는 면은 shop-fronts,projecting-signs 몫)
//   변 해시 75%만(나머지는 그냥 집). 바깥 0.5m가 다른 건물 안이면 생략
// 칸 = 변 길이 / round(길이 / 4.5)(shop-fronts 칸과 같은 식), 칸마다 가게 하나:
//   전면: 서울 가게와 같은 상가 재질 면(안쪽,문,밤 불빛). 닫은 시각(85%)과 빈 가게는 같은 재질의 셔터. 큰 상자 상가는 알루미늄 틀 + 밝은 유리
//   차양: 칸 폭 −0.4m, 깊이 1.1m(바깥 끝이 차도 안이면 0.6m, 그래도 안이면 없음), 벽 쪽 2.75m에서 20° 아래로, 앞 드림 0.25m. 5색 중 하나
//   간판: 자리만 정하고(t 1) 글자와 판은 props-ext/town-signs.js와 floor-signs.js가 서울 가게와 같은 간판으로 그림: 자료에 있는 실제 상호가 먼저, 없으면 업종 낱말(추정)
//   길이 이면도로(등급 4)뿐이고 자료에 가게가 없는 용도 k=2 낮은 집은 살림집(담장은 civic-props.js)
// 메시 2개: 단위 상자(틀,셔터,차양, instanceColor)와 가게 앞 면(상가 재질). 서울 청크는 빈 배치
// 낮,밤 = 상가 재질 발광 > 0.8(shop-fronts와 같은 판정), 바뀌면 같은 배치로 다시 그림
// [BLDG-D 91] 제주 가게 앞(public/props/jeju-data.js JEJU_BOX 안 건물 변): 차양색 = JEJU_AWN 4색, 틀 앞 바닥에 현무암 받침(칸 폭 − 0.3, 0.5 m, 벽 앞 0.08 m). 추정
import { uploadTransforms } from '../npc/instance-uploads.js';
import { cullBoxes } from '../props-ext/view-cull.js';
import { JEJU_AWN, BASALT, jejuBoxXZ } from './jeju-data.js';
export const WORDS = ['약국', '철물', '식당', '다방', '이용원', '미용실', '상회', '정육점', '양품점', '문구', '사진관', '방앗간', '농약사', '종묘사', '수선', '전파사'];
// 도심 상가 거리 1층(서면, 동성로, 은행동, 충장로 같은 지방 도심): 워커 상가 띠가 빠져 1층이 맨 벽인 높은 상업 건물 변
//   대상: 용도 k = 3, 필로티(b.pil),경사 지붕,유리 벽 아님, 높이(옥상 − 벽 앞 지반) 8.5 ~ 80 m, 바깥 1.5/3/4.5/6 m에 등급 1~4 길(읍내 규칙과 같음),
//   그 면에 워커 상가 띠 없음, 변 가운데 40 m 안 워커 상가 띠 면 3개 이상(상가 거리), 변 해시 < 0.9(나머지 10 %는 로비,주차 입구 같은 맨 벽)
//   public/props/corner-stores.js도 이 판정으로 같은 변을 건너뜀(한 변에 가게 둘 안 겹침)
//   bf = [[x, z, 법선 x, 법선 z, 길이]](워커 상가 띠 면), H(x, z) 지반, hash = street-props hash
// PLAZA: 길 없는 도심 변이 볼 마당 깊이(m)
// 상가 셰이더(shop.1.1.glsl)는 칸 번호와 건물 씨앗으로 셔터를 정함: 표본 29가 0.05 미만이면 늘 닫힘, 0.22보다 크고 표본 0이 0.78보다 작으면 밤에도 안 닫음.
//   그런 칸 번호를 골라 여닫는 시각은 shop-hours.js만 정하게 함
export function bayFor(seed, bay, shut) {
  while (shut ? sample(seed, bay, 29) >= 0.05 : sample(seed, bay, 29) < 0.25 || sample(seed, bay, 0) > 0.7) bay++;
  return bay;
}
export const FRONT = 0.12, BARE = 0.71, PLAZA = 12, DT_N2 = 8, DT_K2MAX = 20, DT_P = 0.9, DT_R = 40, DT_N = 3, DT_HMIN = 8.5, DT_HMAX = 80, LANE = [1.5, 3, 4.5, 6, 7.5, 9];
export function isDowntownEdge(b, hh, mx, mz, bf, hash) {
  if (b.k !== 3 || b.pil || b.ridge || b.gw || !(hh > DT_HMIN && hh <= DT_HMAX)) return false;
  if (hash(mx * 1.37 + 3, mz * 1.91 - 5) >= DT_P) return false;
  let n = 0;
  for (const f of bf) if ((f[0] - mx) ** 2 + (f[1] - mz) ** 2 < DT_R * DT_R && ++n >= DT_N) return true;
  return false;
}
// [gpu-a shots-1213-t 대구 4] 넓힌 도심 변(mode 'dtx','full'만; isDowntownEdge는 그대로): 붉은 벽돌 중층(범어동 35.8575,128.6235) 같은 용도 k 2(주거,근린 섞임)
//   8.5 ~ DT_K2MAX m도 가게 띠 면이 40 m 안 DT_N2개 이상(상가 밀집)이면 도심 변. corner-stores도 이것으로 건너뜀
// [gpu-a shots-1213-v 송도 5] 신도시 고층 사무동(송도 37.3900,126.6380): 워커 상가 띠가 둘레에 하나도 없어 1층이 위층과 같은 유리였음.
//   상업(k 3) 탑 높이 DT_TH ~ DT_THMAX m, 바닥 상자 DT_TA m² 이상이면 띠 면 수와 상관없이 도심 변(저층부 가게, 추정)
//   [gpu-a shots-1213-w 부산 센텀 4] 높고 가는 동(k 1)도 바닥 상자 DT_TA1 m² 이상(아파트 한 동보다 훨씬 큰 주상복합 저층부, 35.1705,129.1325)이면 같음
export const BB_H = 6, BB_A = 8000, BB_L = 40, BB_P = 0.8, BB_SIGN = 4.1, DT_TH = 25, DT_THMAX = 250, DT_TA = 1500, KA = 150, KH = 9, KR = 12, DT_TA1 = 8000;
export function isDowntownEdgeX(b, hh, mx, mz, bf, hash) {
  if (isDowntownEdge(b, hh, mx, mz, bf, hash)) return true;
  const fa = (b.x1 - b.x0) * (b.z1 - b.z0);
  if ((b.k === 3 && fa >= DT_TA || b.k === 1 && fa >= DT_TA1) && !b.pil && !b.ridge && !b.gw && hh >= DT_TH && hh <= DT_THMAX && hash(mx * 1.37 + 3, mz * 1.91 - 5) < DT_P) return true;
  if (b.k !== 2 || b.pil || b.ridge || b.gw || !(hh > DT_HMIN && hh <= DT_K2MAX)) return false;
  if (hash(mx * 1.37 + 3, mz * 1.91 - 5) >= DT_P) return false;
  let n = 0;
  for (const f of bf) if ((f[0] - mx) ** 2 + (f[1] - mz) ** 2 < DT_R * DT_R && ++n >= DT_N2) return true;
  return false;
}
// 도심 가게 간판 낱말(WORDS 번호): 약국, 식당, 미용실, 문구, 사진관, 수선(읍내 옛 업종 방앗간,농약사 등은 뺌)
const DT_WORDS = [0, 2, 5, 9, 10, 14];
import { make as makeShopFronts } from './shop-fronts.js';
// 원도심 구역(public/props/old-town.js: 목포,군산): 그 안은 old-town 근대 입면 껍질이 1층 가게 창까지 그려 이 층(일반 가게 띠,간판 낱말) 항목을 뺌
import { oldTownZones } from './old-town.js';
import { clockHour, closesAt, closingTimes, shopKey, isOpen } from './shop-hours.js';
import { places } from '../props-ext/town-signs.js';
import { sample } from '../props-ext/facade-relief.js';
export function make(L) {
  const { THREE, createStreetProps, pip, hash, isBldg, mergeParts, warm, run } = L;
  // shop-fronts 칸 배치(셔터 함,유리문 자리)를 같은 식으로 다시 셈: L에 facesFromShop,placeBoardsSteps,groundIndex가 있을 때만(번들 L, 노드 검사 L은 넘길 때만)
  let sf0;
  const SF = () => sf0 ?? (sf0 = L.facesFromShop && L.placeBoardsSteps && L.groundIndex ? makeShopFronts(L) : null);
  // 띠 칸 아래 전면 색: 굽도리,타일 벽(베이지, 벽돌, 슬레이트, 흰 타일, 초록 타일, 나무)
  const TILE = [[0.75, 0.68, 0.55], [0.55, 0.3, 0.22], [0.35, 0.38, 0.42], [0.85, 0.85, 0.82], [0.3, 0.45, 0.35], [0.45, 0.3, 0.18]].map(c => c.map(v => v ** 2.2));
  const SGLASS = [0.16, 0.2, 0.23].map(v => v ** 2.2), FRAME = [[0.22, 0.23, 0.24], [0.62, 0.63, 0.62], [0.3, 0.2, 0.12]].map(c => c.map(v => v ** 2.2));
  const { max: Mmax, min: Mmin, round: Mround, hypot: Mhypot, atan2: Matan2, sin: Msin, cos: Mcos, floor: Mfloor, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const BBGLASS = lin([0.52, 0.6, 0.62]), BBFASCIA = lin([0.9, 0.9, 0.87]);
  const ALU = lin([0.55, 0.57, 0.58]), SHUT = lin([0.6, 0.61, 0.6]);
  const AWN = [[0.2, 0.45, 0.3], [0.2, 0.32, 0.6], [0.7, 0.2, 0.18], [0.85, 0.5, 0.15], [0.86, 0.82, 0.7]].map(lin);
  const NW = WORDS.length;
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 상가 띠 면(워커 shop 메시, 정점 4개 = 한 면): 가운데,법선
  const bandFaces = shop => {
    if (!shop) return [];
    const P = shop.attributes.position.array, N = shop.attributes.normal.array, out = [];
    for (let v = 0; v + 3 < P.length / 3; v += 4) out.push([(P[v * 3] + P[v * 3 + 3]) / 2, (P[v * 3 + 2] + P[v * 3 + 5]) / 2, N[v * 3], N[v * 3 + 2], Mhypot(P[v * 3 + 3] - P[v * 3], P[v * 3 + 5] - P[v * 3 + 2])]);
    return out;
  };
  // 반환 [{ t: 0 상자 / 1 간판 자리 / 2 가게 앞 면(bay 칸 번호, seed 건물 씨앗; 여는 칸은 유리(ph 2)와 셔터(ph 1) 면이 번갈아 보임), ph: 0 늘 / 1 밤 / 2 낮, x, y(가운데), z, yaw, p(앞으로 숙임), s, col, g(WORDS 번호) }]
  // 기록 placeSteps.last = { dtEdges, dtCells, dtVacant }(도심 변,칸,빈 가게 수)
  // mode: 'town'(기본, 읍내 규칙만: 예전과 같음) / 'dt'(도심 상가 거리 1층만) / 'all'(읍내 + 도심, 예전 런타임 층 그대로)
  //   / 'dtx'(넓힌 도심: dt + 골목 변 lane + 밀집 k 2 중층, gpu-a shots-1213-t) / 'strip'(띠 칸 아래 전면만) / 'full'(읍내 + dtx + strip)
  //   / 'kiosk'(넓은 판 가운데 외딴 작은 건물 1층만, gpu-a shots-1213-w) / 'fullk'(full + kiosk)
  //   / 'bigbox'(큰 상자 상가 긴 변만, gpu-a shots-1214-c) / 'fullb'(런타임 층: fullk + bigbox)
  // jeju: 제주 사각 [x0, z0, x1, z1](create가 manifest origin으로 넘김, 없으면 제주 변형 없음)
  function* placeSteps({ tx, tz, coll: own, bAt, rd, H, shop, mode = 'town', cover, ter, jeju = null }) {
    const out = [], bf = bandFaces(shop);
    let dtEdges = 0, dtCells = 0, dtVacant = 0;
    const clearPlaza = (b, mx, mz, nx, nz) => {
      for (let d = 0.5; d <= PLAZA + 1e-9; d += 0.5) { const x = mx + nx * d, z = mz + nz * d; if (inO(b, x, z) || rd(x, z, 0.5, 9, 0, 1)) return false; }
      return !cover || cover(mx + nx * PLAZA, mz + nz * PLAZA) === 0;
    };
    // lane: 마당이 막힌 도심 변은 길(등급 1 ~ 9) 1.5 ~ 9 m 앞이면 그 길까지 비었을 때 가게(gpu-a shots-1213-t 광주 3,대구 4: 뒷골목,건물 사이 길, 넓은 보도 뒤 큰길)
    const clearFront = (b, mx, mz, nx, nz, lane) => {
      const dr = lane ? LANE.find(d => rd(mx + nx * d, mz + nz * d, 0, 9, 1, 1)) : [1.5, 3, 4.5, 6].find(d => rd(mx + nx * d, mz + nz * d, 0, 4, 1, 1));
      if (dr === undefined) return false;
      for (let d = 0.5; d <= dr + 1e-9; d += 0.5) if (inO(b, mx + nx * d, mz + nz * d)) return false;
      return true;
    };
    const inO = (b, x, z) => {
      const near = bAt(x, z);
      for (let i = 0; i < near.length; i++) {
        const o = near[i];
        if (o === b || x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1) continue;
        if (isBldg(o) && pip(x, z, o.pts)) return true;
      }
      return false;
    };
    // Most of the measured shop bands in the tile are on unrelated streets.
    // Reject by the same radius before computing the distance or face direction.
    function hasBand(mx, mz, nx, nz, length) {
      for (let i = 0; i < bf.length; i++) {
        const face = bf[i], dx = face[0] - mx, dz = face[1] - mz;
        const radius = length / 2 + face[4] / 2 + 0.5;
        if (Math.abs(dx) >= radius || Math.abs(dz) >= radius) continue;
        if (face[2] * nx + face[3] * nz > 0.9 && Math.abs(dx * nx + dz * nz) < 0.6 &&
            Mhypot(dx, dz) < radius) return true;
      }
      return false;
    }
    const KC = new Map(), kiosk = b => { if (!KC.has(b)) KC.set(b, (b.x1 - b.x0) * (b.z1 - b.z0) <= KA && !b.pil && !b.gw && [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].every(([a, c]) => !inO(b, a < 0 ? b.x0 - KR : a > 0 ? b.x1 + KR : (b.x0 + b.x1) / 2, c < 0 ? b.z0 - KR : c > 0 ? b.z1 + KR : (b.z0 + b.z1) / 2))); return KC.get(b); };
    const clearKiosk = (b, mx, mz, nx, nz) => {
      for (let d = 0.5; d <= 6 + 1e-9; d += 0.5) { const x = mx + nx * d, z = mz + nz * d; if (inO(b, x, z) || rd(x, z, 0.5, 9, 0, 1)) return false; }
      const c = cover ? cover(mx + nx * 6, mz + nz * 6) : 0; return c === 0 || c === 6;
    };
    const onCarr = (x, z) => rd(x, z, -0.3, 5, 0, 1);
    let k = 0;
    const XM = mode === 'dtx' || mode === 'full' || mode === 'fullk' || mode === 'fullb';
    // 큰 상자 상가(mode 'bigbox','fullb'): 아래 BB 규칙
    const BBM = mode === 'bigbox' || mode === 'fullb', clearBB = (b, mx, mz, nx, nz) => [0.5, 1.5, 3, 4.5, 6].every(d => !inO(b, mx + nx * d, mz + nz * d) && !onCarr(mx + nx * d, mz + nz * d));
    for (const b of own) {
      if (++k % 32 === 0) yield;
      // k 1(높고 가는 동)은 넓힌 모드에서 바닥 상자 DT_TA1 m² 이상(주상복합 저층부, isDowntownEdgeX)만
      if (!isBldg(b) || (b.k !== 2 && b.k !== 3 && !(XM && b.k === 1 && (b.x1 - b.x0) * (b.z1 - b.z0) >= DT_TA1)) || !(b.pts?.length >= 6) || b.ridge || b.gw) continue;
      const P = b.pts, n = P.length >> 1;
      let s2 = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; s2 += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, L0 = Mhypot(dx, dz);
        if (L0 < 4) continue;
        const ux = dx / L0, uz = dz / L0, sg = s2 < 0 ? -1 : 1, nx = uz * sg, nz = -ux * sg, mx = ax + dx / 2, mz = az + dz / 2;
        if (pip(mx + nx * 0.5, mz + nz * 0.5, P) || inO(b, mx + nx * 0.5, mz + nz * 0.5)) continue;
        // 길 앞(읍내,도심 규칙) 또는 도심만: 넓은 마당 앞(plaza, 아래 dt 판정에서 clearPlaza)
        const onRoad = [1.5, 3, 4.5, 6].some(d => rd(mx + nx * d, mz + nz * d, 0, 4, 1, 1));
        if (mode === 'strip' || !onRoad && mode === 'town') continue;
        if (hasBand(mx, mz, nx, nz, L0)) continue;
        const g = Mmin(H(mx + nx * 0.6, mz + nz * 0.6), H(ax + nx * 0.6, az + nz * 0.6), H(P[j * 2] + nx * 0.6, P[j * 2 + 1] + nz * 0.6)), hh = b.top - g;
        // dt = 도심 상가 거리 높은 건물 1층(isDowntownEdge). 아니면 읍내 규칙 그대로(해시 < 0.75, 높이 2.8 ~ 8.5 m)
        // 도심 변은 앞이 트여야 함: 벽 앞 0.5 m부터 처음 길 점(1.5/3/4.5/6 m)까지 0.5 m마다 다른 건물 밖(맞붙은 건물 사이 틈을 거리로 보지 않게)
        // [gpu-a shots-1213-s 울산 2, 창원 3] 울산 삼산동,창원 상남동 같은 계획 도심은 큰 가구(블록) 안 길 자료가 없어 상가,사무동 1층이 길이 아니라
        //   블록 안 넓은 포장 마당을 봄: 도심 변은 길 대신 앞 0.5 ~ PLAZA m가 다른 건물,길 밖이고 PLAZA m 끝이 포장 지면(cover 0, ctx.cover 없으면 늘)이어도 됨
        // dtx,full: 넓힌 판정(isDowntownEdgeX) + 마당이 막히면 lane(길 등급 1 ~ 9가 LANE 앞)
        const X = mode === 'dtx' || mode === 'full' || mode === 'fullk' || mode === 'fullb';
        let dt = (X ? isDowntownEdgeX : isDowntownEdge)(b, hh, mx, mz, bf, hash) && (onRoad ? clearFront(b, mx, mz, nx, nz) : clearPlaza(b, mx, mz, nx, nz) || X && LANE.some(d => rd(mx + nx * d, mz + nz * d, 0, 9, 1, 1)) && clearFront(b, mx, mz, nx, nz, 1));
        // [gpu-a shots-1213-w 부산 센텀 1] 넓은 판 가운데 외딴 작은 건물(35.1685,129.1345 큰 유리동 앞 2층 상자 하나): 판매점,카페 1층(mode 'kiosk','fullk')
        //   바닥 상자 KA m² 이하, 높이 2.8 ~ KH m, 상자 둘레 KR m 8점이 다른 건물 밖(외딴), 변 앞 0.5 ~ 6 m가 다른 건물,길 밖이고 6 m 끝이 포장(덮개 0) 또는 돌 광장(6)
        if (mode === 'kiosk' || mode === 'bigbox') dt = false;
        if (!dt && (mode === 'kiosk' || mode === 'fullk' || mode === 'fullb') && hh >= 2.8 && hh <= KH && kiosk(b) && clearKiosk(b, mx, mz, nx, nz)) dt = true;
        // [gpu-a shots-1214-c 창원 4] 큰 상자 상가(35.2220,128.6825 동쪽 14 m, 바닥 상자 2.2 ha 대형 매장): 주차장 쪽 118 m 긴 변에 워커 상가 띠도 길도 없어 1층이 회색 맨벽
        //   k 3, 높이 BB_H ~ DT_TH m, 바닥 상자 BB_A m² 이상, 변 BB_L m 이상, 앞 0.5 ~ 6 m가 다른 건물,차도 밖이면 도심 칸(유리,간판,차양)과 같게. 변마다 해시 < BB_P
        // [gpu-a shots-1214-f 창원 5] 도심 칸 그대로는 50 ~ 120 m에서 어두운 유리 띠(가게로 안 읽힘): 이 규칙 변(bbE)만 큰 매장 1층으로
        //   밝은 진열 유리(BBGLASS), 빈 가게 없음, 칸마다 차양, 간판 2.8 ~ BB_SIGN m, 변 전체 밝은 처마 띠(BB_SIGN ~ + 0.5 m, 변 양끝 0.2 m 안쪽). 다른 도심 변은 그대로
        let bbE = false;
        if (!dt && BBM && b.k === 3 && hh >= BB_H && hh < DT_TH && L0 >= BB_L && (b.x1 - b.x0) * (b.z1 - b.z0) >= BB_A && hash(mx * 0.83 - 7, mz * 1.29 + 2) < BB_P && clearBB(b, mx, mz, nx, nz)) dt = bbE = true;
        if (!dt && !onRoad) continue;
        if (dt ? mode === 'town' : mode === 'dt' || mode === 'dtx' || mode === 'kiosk' || mode === 'bigbox' || hash(mx * 1.37 + 3, mz * 1.91 - 5) >= 0.75 || hh < 2.8 || hh > 8.5) continue;
        // A low house in a back lane without a registered shop (app-ext/region-shops.js) is a home behind its garden wall (civic-props.js)
        if (!dt && b.k === 2 && !b.open && ![1.5, 3, 4.5, 6].some(d => rd(mx + nx * d, mz + nz * d, 0, 3, 1, 1))) continue;
        if (dt) dtEdges++;
        const g0 = g, yaw = Matan2(nx, nz), sb = Mmax(1, Mround(L0 / 4.5)), w = L0 / sb;
        // 로컬 (a: 변 방향, d: 벽 앞, y) → 항목. 상자 로컬 x = (nz, −nx)(정면에서 본 오른쪽), z = 바깥. 글자 판도 같은 축이라 x 배율은 늘 양수(거울 없음)
        const put = (t, ph, a, d, y, s, col, o = {}) => out.push({ t, ph, x: ax + ux * a + nx * d, y, z: az + uz * a + nz * d, yaw, s, col, ...o });
        for (let c = 0; c < sb; c++) {
          // 비탈: 칸마다 제 앞 지반에 섬(변 하나로 재면 윗쪽 칸이 땅에 묻힘)
          const t = (c + 0.5) * w;
          // Road widths can overlap a footprint. Test the centre of each
          // inferred bay, not the whole edge: keep its clear neighbours and
          // the worker's registered shops. Use the awning's road tolerance.
          if (onCarr(ax + ux * t + nx * FRONT, az + uz * t + nz * FRONT)) continue;
          const g = bbE ? g0 : Mmax(g0, Mmin(...[-0.45, 0, 0.45].map(e => H(ax + ux * (t + e * w) + nx * 0.6, az + uz * (t + e * w) + nz * 0.6))));
          const hc = q => hash((ax + ux * t) * (0.71 + q * 0.13) + q, (az + uz * t) * (0.53 + q * 0.07) - q);
          // 도심: 맞벽 건물이 많아 칸 끝이 이웃 건물에 들어가면 그 칸 전체 생략(틀,유리,셔터,간판 바닥 네 모서리, 벽 뒤 0.01, 벽 선 0(이웃 건물 변과 겹친 선), 앞 0.13 m)
          if (dt && [-1, 1].some(e => [-0.01, 0, 0.13, FRONT + 0.06].some(d => inO(b, ax + ux * (t + e * (w - 0.3) / 2) + nx * d, az + uz * (t + e * (w - 0.3) / 2) + nz * d)))) continue;
          // 도심(dt): 밤에 여는 가게 45 %, 빈 가게 10 %(낮,밤 셔터, 유리,차양 없음), 차양 30 %, 낱말 = DT_WORDS
          const vac = dt && !bbE && hc(5) < 0.1, open = !vac && hc(1) < (dt ? 0.45 : 0.15), word = dt ? DT_WORDS[Mround(hc(2) * (DT_WORDS.length - 1))] : Mround(hc(2) * (NW - 1));
          // 간판 띠: 1층 건물은 처마 밑까지, 2층 건물은 층 사이 띠(3.5m까지), 도심은 1층 위 띠 2.8 ~ 3.7 m
          const y0 = g + 2.8, y1 = Mmin(b.top - 0.15, g + (bbE ? BB_SIGN : dt ? 3.7 : hh < 4.5 ? 3.6 : 3.5));
          if (y1 < g + 2.5) continue;
          // 가게 앞(t 2): 서울 가게와 같은 상가 재질 면. 벽에서 FRONT만큼 나와 1층 창과 방범창을 덮고, 뒤의 틀 상자가 옆을 막음
          const f = bbE ? 0 : FRONT;
          if (!bbE) {
            const seed = Mfloor((b.x0 + b.x1) * 6.85 + (b.z0 + b.z1) * 8.65) & 31, bay = Mround(hc(8) * 200) * 2 + c;
            const v1 = vac ? BARE : 1, h = (y1 - g) * v1; // 빈 가게: 빈 간판 판을 남기지 않게 판 아래까지만
            const face = (ph, bay) => put(2, ph, t, f, g + h / 2, [w - 0.36, h, 0], null, { bay, seed, v1 });
            put(0, 0, t, f / 2 - 0.02, g + h / 2 - 0.1, [w - 0.3, h + 0.2, f - 0.04], ALU);
            if (!vac) face(open ? 0 : 2, bayFor(seed, bay, false));
            if (!open) face(vac ? 0 : 1, bayFor(seed, bay, true));
          } else {
            put(0, 0, t, 0.025, g + 1.25, [w - 0.3, 2.5, 0.05], ALU);
            put(0, open ? 0 : 2, t, 0.055, g + 1.2, [w - 0.5, 2.2, 0.04], BBGLASS);
            if (!open) put(0, 1, t, 0.065, g + 1.25, [w - 0.32, 2.5, 0.06], SHUT);
          }
          if (dt) dtCells++, vac && dtVacant++;
          // 차양: 깊이 1.1 → 0.6 → 없음
          const jj = jeju && mx >= jeju[0] && mx <= jeju[2] && mz >= jeju[1] && mz <= jeju[3];
          const ac = jj ? JEJU_AWN[Mround(hc(4) * 3)] : AWN[Mround(hc(4) * 4)], th = 0.35;
          if (jj) put(0, 0, t, f + 0.04, g + 0.25, [w - 0.3, 0.5, 0.06], BASALT[Mround(hc(7) * 2)]);
          for (const dp of dt && !bbE && (vac || hc(6) >= 0.3) ? [] : [1.1, 0.6]) {
            const fy = g + 2.75 - dp * Msin(th), ends = [-1, 1].map(e => [ax + ux * (t + e * (w - 0.4) / 2) + nx * (f + dp + 0.05), az + uz * (t + e * (w - 0.4) / 2) + nz * (f + dp + 0.05)]);
            if (ends.some(([x, z]) => onCarr(x, z) || inO(b, x, z)) || fy - 0.25 < g + 2.1) continue;
            put(0, 0, t, f + dp / 2 * Mcos(th) + 0.02, g + 2.75 - dp / 2 * Msin(th), [w - 0.4, 0.05, dp], ac, { p: th });
            put(0, 0, t, f + dp * Mcos(th) + 0.02, fy - 0.125, [w - 0.4, 0.25, 0.03], ac);
            break;
          }
          // 간판 자리(t 1, 판 가운데와 크기). 빈 가게는 간판을 뗀 채로 둠
          if (!vac && y1 - y0 >= 0.5) put(1, 0, t, f + 0.02, (y0 + y1) / 2, [w - 0.3, y1 - y0, 0], null, { g: word });
        }
        if (bbE && b.top - g > BB_SIGN + 0.8) put(0, 0, L0 / 2, 0.09, g + BB_SIGN + 0.25, [L0 - 0.4, 0.5, 0.16], BBFASCIA);
      }
    }
    // [gpu-a shots-1213-t 광주 5] 띠 칸 아래 전면(mode 'strip','full'): 지방 워커 상가 띠는 칸마다 같은 회색 셔터,유리 무늬라 블록마다 똑같았음.
    //   shop-fronts 칸(셔터 함 = 칸 가운데 벽 위, 폭 w − 0.4, 밑 = 띠 윗끝 − 1.8; 유리문 = 칸 한쪽)을 그대로 다시 세고, 빈 가게(낮 셔터) 칸은 뺌.
    //   칸 해시 40 %: 통유리 앞(굽도리 0.45 m 타일색 + 알루미늄,흰,갈색 틀 세로살 1.3 m 간격), 25 %: 타일 벽 + 창 하나(1.2 × 1.0 m), 35 %: 그대로(워커 무늬).
    //   유리는 덧대지 않는다: 검은 판이 가게 셰이더의 진짜 유리와 가게 안을 가려 거리의 창이 새까맣게 보였다.
    //   문 자리(문 가운데 ±0.6 m)는 비움. 벽 앞 0.02 ~ 0.08 m(셔터 함 0 ~ 0.26 m 아래, 밤 셔터 0.1 m 뒤). 밤에 셔터 내리는 칸의 유리는 낮만(ph 2)
    let stripCells = 0;
    const stripV = [0, 0];
    if ((mode === 'full' || mode === 'fullk' || mode === 'fullb' || mode === 'strip') && shop && SF()) {
      const sfi = yield* SF().placeSteps({ shop, rd, bAt, H, ter: ter || (() => true), rm: [], tx, tz, kr: true });
      const doors = sfi.filter(it => it.t === 0 && it.s[2] < 0), shut = sfi.filter(it => it.t === 1 && it.ph !== 2);
      let k = 0;
      for (const hs of sfi) {
        if (hs.t !== 0 || hs.s[2] < 0 || hs.stair) continue; // a stairway to the floors above has no shop front
        if (++k % 32 === 0) yield;
        const yaw = hs.yaw, ux = Mcos(yaw), uz = -Msin(yaw), nx = Msin(yaw), nz = Mcos(yaw), w = hs.s[0] + 0.4, top = hs.y;
        const sh = shut.find(q => Mhypot(q.x - hs.x, q.z - hs.z) < 1e-3 && Math.abs(q.yaw - yaw) < 1e-6);
        if (sh && sh.ph === 0) continue;
        const hc = i => hash(hs.x * (0.37 + i * 0.11) + i * 3, hs.z * (0.59 + i * 0.05) - i), r = hc(0);
        if (r >= 0.65) continue;
        const g = Mmin(...[-w / 2 + 0.3, 0, w / 2 - 0.3].map(a => H(hs.x + ux * a + nx * 0.2, hs.z + uz * a + nz * 0.2)));
        if (top - g < 1.8) continue;
        const dr = doors.find(q => Mhypot(q.x - hs.x, q.z - hs.z) < w / 2 && Math.abs(q.yaw - yaw) < 1e-6), ad = dr ? (dr.x - hs.x) * ux + (dr.z - hs.z) * uz : null;
        // 문 자리 뺀 구간들
        const segs = ad === null ? [[-w / 2 + 0.2, w / 2 - 0.2]] : [[-w / 2 + 0.2, ad - 0.6], [ad + 0.6, w / 2 - 0.2]];
        // 낮 유리 부품(ph 2)은 hk = 이 칸 셔터의 벽 방향 좌표(public/props/shop-hours.js 가게 열쇠: 셔터와 같은 시각에 열고 닫음)
        const put = (ph, a, d, y, sz, col) => out.push({ t: 0, ph, x: hs.x + ux * a + nx * d, y, z: hs.z + uz * a + nz * d, yaw, s: sz, col, st: 1, ...(ph === 2 ? { hk: hs.x * ux + hs.z * uz } : {}) });
        const tile = TILE[Mround(hc(1) * 5)], fr = FRAME[Mround(hc(2) * 2)], gph = sh ? 2 : 0;
        stripCells++;
        if (r < 0.4) {
          stripV[0]++;
          const gh = top - 0.05 - (g + 0.45);
          for (const [a0, a1] of segs) {
            const l = a1 - a0;
            if (l < 0.6) continue;
            const am = (a0 + a1) / 2;
            put(0, am, 0.05, g + 0.225, [l, 0.45, 0.06], tile);
            const m = Mmax(1, Mround(l / 1.3));
            for (let i = 0; i <= m; i++) put(gph, a0 + l * i / m, 0.06, g + 0.45 + gh / 2, [0.05, gh, 0.05], fr);
          }
        } else {
          stripV[1]++;
          let big = null;
          for (const q of segs) if (q[1] - q[0] >= 1.6 && top - g >= 2.2 && (!big || q[1] - q[0] > big[1] - big[0])) big = q;
          for (const q of segs) {
            const [a0, a1] = q, am = (a0 + a1) / 2, l = a1 - a0, t1 = top - 0.05;
            if (l < 0.6) continue;
            if (q !== big) { put(0, am, 0.04, (g + t1) / 2, [l, t1 - g, 0.04], tile); continue; }
            // The wall stands round the opening, so the shop's own window and room are seen through it.
            const y0 = g + 1, y1 = Mmin(g + 2, t1 - 0.1), ym = (y0 + y1) / 2, side = l / 2 - 0.6;
            put(0, am, 0.04, (g + y0) / 2, [l, y0 - g, 0.04], tile);
            put(0, am, 0.04, (y1 + t1) / 2, [l, t1 - y1, 0.04], tile);
            for (const e of [-1, 1]) {
              put(0, am + e * (0.6 + side / 2), 0.04, ym, [side, y1 - y0, 0.04], tile);
              put(0, am + e * 0.6, 0.065, ym, [0.05, y1 - y0 + 0.1, 0.03], fr);
              put(0, am, 0.065, e < 0 ? y0 : y1, [1.2, 0.05, 0.03], fr);
            }
          }
        }
      }
    }
    placeSteps.last = { dtEdges, dtCells, dtVacant, stripCells, stripV };
    return out;
  }

  // 간판 자리 → props-ext/town-signs.js가 읽는 모양
  const boardOf = it => ({ x: it.x, z: it.z, nx: Msin(it.yaw), nz: Mcos(it.yaw), d: 0, w: it.s[0], y: it.y, h: it.s[1], word: WORDS[it.g] });
  const buildGeometry = () => mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]);
  // 가게 앞 면들의 속성: 배치는 워커 상가 띠와 같음(src/chunk-worker.js shopB). u 정수 = 칸 번호, v = 건물 씨앗 블록 + 0 ~ v1, 법선 y = 칸 폭 / 500.
  //   색 r = −1 − 칸 번호, g = 15: 업종 그림이 없는 가게(src/signs.js roomKind와 같은 약속), 로비나 계단실로 그리지 않음
  const roomArrays = list => {
    const n = list.length, pos = new Float32Array(n * 12), norm = new Float32Array(n * 12), col = new Float32Array(n * 12), uv = new Float32Array(n * 8), idx = new Uint32Array(n * 6);
    list.forEach((it, i) => {
      const rx = Mcos(it.yaw) * it.s[0] / 2, rz = -Msin(it.yaw) * it.s[0] / 2, v0 = (2 + it.seed * 2) * 512 + 16;
      [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(([e, up], k) => {
        const a = i * 12 + k * 3;
        pos.set([it.x + rx * e, it.y + (up - 0.5) * it.s[1], it.z + rz * e], a);
        norm.set([Msin(it.yaw), it.s[0] / 500, Mcos(it.yaw)], a); col.set([-1 - it.bay, 15, 0], a);
        uv.set([it.bay + (e + 1) / 2, v0 + up * it.v1], i * 8 + k * 2);
      });
      idx.set([0, 1, 2, 0, 2, 3].map(k => i * 4 + k), i * 6);
    });
    return { pos, norm, col, uv, idx };
  };
  const MAX = 8000;
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    let view, night = -1, last = [];
    const isNight = () => +(o.streamer.mats?.shop?.emissiveIntensity > 0.8);
    // 게임 시계가 있으면 낮 유리(ph 2)는 연 시각, 셔터(ph 1)는 닫힌 시각에(public/props/shop-hours.js: 이 층 칸은 60 m 안 가게 칸 수로 도심,읍내 시각,
    //   띠 칸 부품 st는 shop-fronts와 같은 도심 시각), 없으면 예전처럼 낮,밤. 시계 15분 단위가 바뀌면 다시 그림
    // 도심 판정 흔적: 가게 칸 틀(t 0, 높이 2.5 m 알루미늄 틀,셔터,유리; 밤에 여는 칸 포함)과 띠 칸 부품(st)
    const OZ = o.manifest?.origin ? oldTownZones(o.manifest.origin) : [], JB = o.manifest?.origin ? jejuBoxXZ(o.manifest.origin) : null;
    const DENSE_PICK = it => it.t === 2 && it.ph !== 1 || it.t === 0 && (it.st || Math.abs(it.s[1] - 2.5) < 1e-9);
    let hb = -1;
    const hbNow = () => { const h = clockHour(); return h === null ? -1 : Mfloor(h * 4); };
    const draw = (placed, rebuilding = false) => {
      const m = api.mesh;
      let n = 0;
      const faces = [];
      night = isNight(); last = placed; hb = hbNow();
      const h = clockHour(), CL = h === null ? null : closingTimes(placed, it => !it.st && (it.ph === 1 || it.ph === 2), DENSE_PICK);
      for (const it of placed) {
        if (it.t === 1 || !it.t && n >= MAX) continue;
        if (it.ph) {
          if (h === null) { if (it.ph !== 2 - night) continue; }
          else { const op = isOpen(h, it.st ? closesAt(shopKey(it), true) : CL.get(it)); if (it.ph === 1 ? op : !op) continue; }
        }
        if (it.t) { faces.push(it); continue; }
        Q.setFromAxisAngle(UP, it.yaw); if (it.p) Q.multiply(QP.setFromAxisAngle(RX, it.p));
        m.setMatrixAt(n, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)));
        m.setColorAt(n++, C.setRGB(...it.col));
      }
      m.count = n;
      // The shared placement pass publishes after onRebuild. A clock change redraws on its own.
      if (n && !rebuilding) uploadTransforms(m, n);
      if (n) m.computeBoundingSphere();
      view?.changed(); // opening hours can swap boxes between placement passes
      drawRooms(faces);
    };
    // 가게 앞: 서울 상가 띠와 같은 재질(안이 들여다보이는 유리, 문, 밤 불빛)
    let rooms = null;
    const drawRooms = list => {
      rooms?.removeFromParent(); rooms?.geometry.dispose(); rooms = null;
      const mat = o.streamer.mats?.shop;
      if (!list.length || !mat) return;
      const g = new THREE.BufferGeometry(), A = roomArrays(list);
      for (const [k, a, n] of [['position', A.pos, 3], ['normal', A.norm, 3], ['color', A.col, 3], ['uv', A.uv, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, n));
      g.setIndex(new THREE.BufferAttribute(A.idx, 1)); g.computeBoundingSphere();
      rooms = new THREE.Mesh(g, mat); rooms.name = 'town-fronts-rooms'; rooms.receiveShadow = true; rooms.matrixAutoUpdate = false;
      o.scene.add(rooms);
    };
    const api = createStreetProps({
      ...o, geometry: buildGeometry(), maxCount: MAX, radius: [220, 140], move: 40, target: 'coll', withShop: true, col: true,
      compute: function* (ctx) {
        if (!isKr(o, ctx)) return [];
        const a = yield* placeSteps({ ...ctx, mode: 'fullb', cover: o.coverAt, jeju: JB });
        return OZ.length ? a.filter(it => !OZ.some(q => it.x >= q.x0 && it.x <= q.x1 && it.z >= q.z0 && it.z <= q.z1 && pip(it.x, it.z, q.P))) : a;
      }, write: () => {},
      onRebuild: placed => { draw(placed, true); places.set('town', placed.filter(it => it.t === 1).map(boardOf)); },
      onDispose: () => { view?.dispose(); places.set('town', []); drawRooms([]); },
    });
    const up = api.update;
    api.update = (dt, p) => {
      up(dt, p);
      if (night >= 0 && (isNight() !== night || hbNow() !== hb)) draw(last);
      // warm() owns the first render. Leave the separate shop interior mesh alone.
      if (!view && api.mesh.frustumCulled && api.mesh.count) view = cullBoxes(o.scene, api.mesh);
    };
    // 메시 이름(gpu-a 촬영,__game 장면 검색용): 틀, 유리, 셔터, 차양 상자. 간판은 floor-signs 메시
    api.mesh.name = 'town-fronts';
    return api;
  };
  return { placeSteps, place: o => run(placeSteps(o)), placeDowntown: o => run(placeSteps({ ...o, mode: 'dt' })), placeDowntownX: o => run(placeSteps({ ...o, mode: 'dtx' })), buildGeometry, roomArrays, create };
}
