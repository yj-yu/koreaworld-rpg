import { uploadTransforms } from '../npc/instance-uploads.js';
import { bikeKey, dressScooter, scooterPaint, scooterStub, takenBikes } from './parked-scooter.js';
import { toGeometry } from './shop-alley-kit.js';
import { levels, patch, tint } from './prop-dress.js';
import * as S from './shop-alley-shapes.js';
const GAP = 0.01, DEEP = 50;
import { sample } from '../props-ext/facade-relief.js';
import { roomSlot, shuttered, shutterKey, stairOf, taken } from '../props-ext/shop-frames.js';
import { gwanakWall } from '../props-ext/gwanak-steps.js';
import { roomOf, WORDS } from '../props-ext/shop-words.js';
import { bared } from '../props-ext/cafe-fronts.js';
import { garages } from '../props-ext/garages.js';
import { coins } from '../props-ext/laundries.js';
import { shopEntry } from '../lib/shop-entries.js';
import { keepClear } from '../app-ext/keep-clear.js';
import { hypot as Mhypot } from '../lib/hyp.js';
import { underRoof } from '../props-ext/market-lanes.js';
import { underArcade } from '../markets/namdaemun-line.js';
import { shopClock, shopQuarter as hbNow, shopKey, isOpen } from './shop-hours.js';
// 상가 1층 앞: 셔터(밤에 닫힌 가게), 유리 출입문, 낮 진열대, 밤 플라스틱 탁자,의자(식당,편의점 앞), 배달 오토바이. 절차적 추정(실측 아님: 업종,영업시간,설비 데이터 없음)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o), 노드 검사는 src/shop-fronts.js가 같은 L로 묶음
// 대상: 워커 상가 띠 면(projecting-signs facesFromShop: 띠 윗끝 st, 바깥 법선), 띠 칸 = 워커 띠 무늬,projecting-signs 차양과 같은 칸 폭 w = L / round(L / 4.5) 한 칸 = 가게 하나
// 가게 종류(칸 가운데 해시): 35% 식당, 12% 편의점,24시간, 53% 소매. 밤 = 상가 재질 발광(environment shopGlow: 낮 0.04, 노을 0.52, 밤 1.15) > 0.8
//   셔터 함(띠 윗끝 −1.8~−1.5m, 차양 밑, 칸 폭 −0.4m)과 유리문(0.95 × 2.1m, 칸 한쪽, 일반 칸 폭 2.6m 이상, 지정된 좁은 출입구 1.85m 이상)은 늘. 밤엔 소매 80%가 셔터를 내림(지면 ~ 함 밑; 게임 시계가 있으면 가게마다 닫는 시각부터, public/props/shop-hours.js)
//   낮: 가게 업종에 맞는 물건(GOODS, 아래), 밤: 식당 45%,편의점 70% 앞 탁자 1~2벌(탁자 + 의자 4, 벽 앞 0.55~2.45m), 식당 40% 앞 배달 오토바이 1~2대(벽과 나란히, 벽 앞 0.75m)
// 지방 청크(kr = manifest에 없는 청크, 원도심 이른 마감,공실 추정): 소매 밤 셔터 95%, 식당 40%도 밤에 셔터(탁자 없음), 편의점 아닌 가게 15%는 빈 가게
//   (낮,밤 모두 셔터, 바랜 색 instanceColor, 진열대,탁자,오토바이 없음). 서울 청크는 그대로
// 생략: 셔터,문은 띠 밑(지면 ~ st − 1.8)이 1.8~3.2m가 아닐 때(경사,높은 띠), 바닥 소품은 바닥 점(네 모서리,가운데 + 바깥 여유 0.3m)이 길(c ≤ 9, 다리 제외) 위,
//   건물 안, 경사(바닥 차 > 0.25m, 공용 groundIndex), sidewalk-boards 입간판 1.2m 안. 그릴 때 facade 소품 충돌 영역(coll.propObstacles: 편의점 정면,캐노피 등) 0.5m 안이면 숨김
// 낮에 내놓는 물건(t 1, ph 2): 슈퍼는 과일 진열대, 꽃집은 양동이 꽃, 옷 가게는 옷걸이 봉, 화장품이나 잡화 가게는 할인 매대. 사무실, 병원, 미용실, 분식집 아닌 식당, 카페 앞은 비운다.
//   분식집은 떡볶이, 튀김, 어묵 조리대. 분식 간판 약 1천 5백, 미용실과 이용원 간판 약 1만 1천(s_*.json)이 대상
// 삼색등(POLE): 미용실, 이용원의 문 쪽 벽 기둥. 문과 함께 배치하고 바닥을 차지하지 않는다. 밤에는 연 가게만 켜진다. 다는 몫(poleShare)은 추정
//   업종 = 그 칸 1층에 붙은 실제 간판 이름(tradeOf), 간판이 없으면 유리 안에 그려진 방(roomOf). 간판은 배치 뒤에 읽히므로 그릴 때 정한다.
//   내놓는 몫(SHARE)과 물건의 모양, 값은 추정
// 메시 4개(낮 DC 3, 밤 4): 0 셔터 함 / 문(거울), 1 셔터(밤), 2 탁자 세트(밤만), 3 오토바이, 그 뒤 GOODS(0, 1과 재질이 같아 prop-levels.js가 한 번에 그림: 드로우 그대로). 거울 = 인스턴스 z 크기 −1(wall-units 방범창 방식)
// [BLDG-B] 보행 쇼핑 거리(npc/regional-crowd.js PED_WALKS, 청주 성안길; gpu-a shots-1215-d sa0~sa4: 차 없는 거리가 그냥 찻길로 보임):
//   ctx.ped(x, z)가 참인 곳(그 원 안 traffic-ext/car-free.json 보행 길 선 7 m 안, 차 없는 거리)은 길로 치지 않아 바닥 소품이 거리 위에 놓이고,
//   그 거리의 가게는 지방 규칙(빈 가게, 일찍 닫는 식당, 밤 셔터 95%) 대신 서울 규칙, 낮에 물건을 더 자주 내놓음(추정). ped 없으면(노드 검사) 예전 그대로
// 닫힌 칸: 상가 벽 셰이더가 셔터를 그린 칸(shop-frames.js shuttered와 같은 규칙, 낮에도 5%)에는 유리문, 진열대, 탁자를 두지 않음
// 계단 입구 칸(shop-frames.js stairOf, 추정): 셔터 함과 셔터를 달지 않고, 유리문은 셰이더가 문 있는 입구로 그린 칸에만. 실제 간판이 그 칸에 있으면 보통 가게로
//   문 색: 창틀이 어두운 가게(셰이더 h8 < .61)는 문도 어둡게(DARK)
// 충돌체 없음(보행 통과). 색은 instanceColor(셔터 함,문 1, 플라스틱 세트,오토바이 색)
// 물건 모양: 과일 진열대, 양동이 꽃, 옷걸이 봉 둘, 할인 매대 둘, 분식 조리대, 틀 없는 강화유리문(물건이 아니라 문: DOOR), 삼색등(POLE), 일반 벽에 덧대는 문틀
export const GOODS = [[S.displayStand], [S.flowerBuckets], [S.clothesRail, { seed: 1 }], [S.clothesRail, { seed: 2 }], [S.bargainTable, { seed: 1 }], [S.bargainTable, { seed: 2 }], [S.snackCounter], [S.patchDoor], [S.salonPole], [S.shopSurround]];
const SURROUND = 4 + GOODS.length - 1;
export const POLE = SURROUND - 1, DOOR = POLE - 1;
// 틀 없는 강화유리문을 단 가게의 몫(추정): 열에 넷. 계단 입구 문은 늘 틀이 있다
export const FRAMELESS = .4;
export const frameless = bay => !!bay && sample(...bay, 107) < FRAMELESS;
// 업종 0 슈퍼, 1 꽃집, 2 옷 가게, 3 잡화, 4 분식: [처음 모양, 모양 수, 물건을 내놓는 몫(추정)]
const SHARE = [[0, 1, .9], [1, 1, .95], [2, 2, .75], [4, 2, .6], [6, 1, .7]];
/** 실제 간판 이름과 분류(cat 1 = 소매) → 업종, 물건을 내놓지 않는 가게는 -1. 편의점, 대형 마트, 큰 체인은 밖에 좌판을 두지 않는다 */
export function tradeOf(name, cat) {
  if (cat === 0) return /분식|떡볶이|어묵|오뎅|튀김/.test(name) && !/이자카야|주점|포차|뷔페|무인/.test(name) ? 4 : -1;
  if (cat !== 1 || /편의점|이마트|롯데마트|하이마트|홈플러스|스마트|올리브영|다이소|유니클로|에잇세컨즈|안경|렌즈|카센터|타이어|애견|펫/.test(name)) return -1;
  if (/꽃집|꽃방|꽃가게|꽃배달|화원|플라워|플로리|화훼/.test(name)) return 1;
  if (/의류|옷|패션|보세|빈티지|구제|[여남]성복|아동복|부티크|양품/.test(name) && !/수선|잡화|신발|가방/.test(name)) return 2;
  if (/(?:가전|전자|전산|가구|복권|로또|공구|폰)마트/.test(name)) return -1;
  if (/문구마트/.test(name)) return 3;
  if (/청과|과일|야채|채소|농산|식자재|식료품|[슈수]퍼|마트|마켓|상회/.test(name) && !/플리마켓|마켓팅/.test(name)) return 0;
  return /화장품|코스메틱|잡화|문구|팬시|신발|구두|양말|가방|모자|소품|액세서리|악세사리|생활용품|완구|그릇|침구|이불/.test(name) ? 3 : -1;
}
/** 삼색등을 다는 몫(추정): 이용원은 거의 다, 이름이 미용실이면 절반 남짓, 헤어숍은 셋에 하나. 미용이 아니면 0 */
export function poleShare(name, cat) {
  if (cat !== 4 || /학원|아카데미|가발|네일|애견|펫|메이크업/.test(name)) return 0;
  return /이용원|이용소|이발|바버/.test(name) ? .95 : /미용실|미장원/.test(name) ? .6 : /헤어/.test(name) ? .35 : 0;
}
const ROOM_TRADE = { 2: 0, 5: 1, 6: 2, 9: 3 };
/** 간판이 없는 칸: 유리 안의 방으로. 이름만 다른 안경점과 양복점(shop-words.js WORDS 차례)은 비운다 */
export function roomTrade(seed, bay) {
  const room = roomOf(seed, bay), word = sample(seed, bay, 43);
  if (room === 8) return word < 1 / WORDS[8].length ? 4 : -1; // 첫 낱말 '분식'
  return room === 9 && Math.floor(word * 5) === 2 || room === 6 && Math.floor(word * 4) === 2 ? -1 : ROOM_TRADE[room] ?? -1;
}

// Things found by place: add(x, z, reach, thing) puts it in every cell within reach, at(x, z) lists what may be that near.
function byPlace(C) {
  const cells = new Map(), NONE = [], key = (i, j) => i * 100003 + j;
  return {
    add(x, z, reach, it) {
      const i1 = Math.floor((x + reach) / C), j0 = Math.floor((z - reach) / C), j1 = Math.floor((z + reach) / C);
      for (let i = Math.floor((x - reach) / C); i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = key(i, j), L = cells.get(k); if (L) L.push(it); else cells.set(k, [it]); }
    },
    at: (x, z) => cells.get(key(Math.floor(x / C), Math.floor(z / C))) || NONE,
  };
}

// The hand approaches 22 cm off centre (doorway.js). There must be room to stand there,
// and for the leaf to swing across the threshold. Sample the street at
// the height of the tenant, not the highest road at these coordinates.
function streetDoor(s, coll) {
  const [x, z, bottom, , , nx, nz] = s;
  let low = Infinity, high = -Infinity;
  for (const u of [-.475, 0, .475]) {
    const X = x + nx * .14 + nz * u, Z = z + nz * .14 - nx * u;
    if (coll.hits({ x: X, z: Z }, .08)) return;
    const y = coll.surfaceAt(X, Z, bottom - 3);
    low = Math.min(low, y); high = Math.max(high, y);
  }
  // The .95 m leaf and its 15 mm sill must fit in one step.
  if (!(high + .015 - low <= .20 && bottom - high >= 2.35 && bottom - high < 5)) return;
  const door = { x: x + nx * .10, z: z + nz * .10, y: high, yaw: Math.atan2(nx, nz) };
  for (const u of [-.22, .34]) {
    const X = door.x + nx * .74 + nz * u, Z = door.z + nz * .74 - nx * u;
    if (coll.hits({ x: X, z: Z }, .31) || coll.inTrafficLane?.(X, Z, high) ||
        Math.abs(high - coll.surfaceAt(X, Z, high)) > .18) return;
  }
  return door;
}

export function make({ THREE, createStreetProps, pip, hash, run, mergeParts, warm, isBldg, groundIndex, facesFromShop, placeBoardsSteps, lin }) {
  const { max: Mmax, min: Mmin, round: Mround, atan2: Matan2 } = Math;
  const PLASTIC = [[0.75, 0.12, 0.1], [0.12, 0.3, 0.7], [0.15, 0.5, 0.25], [0.92, 0.92, 0.9]].map(lin), BIKE = [[0.7, 0.1, 0.08], [0.9, 0.9, 0.88], [0.1, 0.1, 0.12], [0.15, 0.3, 0.6]].map(lin), ONE = [1, 1, 1], DULL = lin([0.86, 0.8, 0.74]), DARK = [0.38, 0.4, 0.42];

  // 반환 [{ t: 메시, ph: 0 늘 / 1 밤 / 2 낮, x, y, z, yaw, s, col, r }], 로컬 +Z = 벽 바깥, +X = 면 방향
  function* placeSteps(ctx) {
    const { shop, rd, bAt, H, ter, rm, tx, tz, kr } = ctx, faces = facesFromShop(shop), out = [];
    const uv = shop.attributes.uv?.array;
    const boards = byPlace(4);
    for (const b of yield* placeBoardsSteps({ ...ctx, faces })) boards.add(b.x, b.z, 1.21, b);
    const G = yield* groundIndex(rm, H, tx, tz);
    const ped = ctx.ped || (() => false), onRoad = (x, z) => rd(x, z, 0.3, 9, 0, 1) && !ped(x, z), inB = (x, z) => { const L = bAt(x, z); for (let i = 0; i < L.length; i++) { const b = L[i]; if (x > b.x0 - .01 && x < b.x1 + .01 && z > b.z0 - .01 && z < b.z1 + .01 && isBldg(b) && pip(x, z, b.pts)) return true; } return false; };
    // [BLDG-B] 보행 쇼핑 거리 소품 자리(ctx.pedSlots, ped-streets.js slotsOf [x, z, r])는 처음부터 차 있음
    // Kept by place: with one long list every prop asked about every other one of the tile. WIDE = more than any radius asked for.
    const occ = byPlace(4), WIDE = 1, hold = o => occ.add(o[0], o[1], o[2] + WIDE, o);
    for (const o of ctx.pedSlots || []) if (o[0] > tx * 500 - 30 && o[0] < tx * 500 + 530 && o[1] > tz * 500 - 30 && o[1] < tz * 500 + 530) hold(o); // 놓인 바닥 소품 원 [x, z, r](칸,면 사이 겹침 방지)
    const porches = [];
    for (const b of ctx.coll || []) if (b.porch) porches.push(b.porch);
    porches.forEach(hold);
    const S7 = Array.from({ length: 7 }, () => [0, 0]); // the points free() asks about, used again for each spot
    const S5 = S7.slice(0, 5); // the first five of them, for the ground test, without a new list each time
    let k = 0, bays = 0;
    for (const f of faces) {
      if (++k % 8 === 0) yield;
      const L = Mhypot(f.bx - f.ax, f.bz - f.az), ux = (f.bx - f.ax) / L, uz = (f.bz - f.az) / L, nx = f.nx, nz = f.nz, yaw = Matan2(nx, nz);
      const entry = L < 2.6 && shopEntry(L, f.ax, f.az, f.bx, f.bz);
      if ((L < 2.4 && !entry) || !ter(f.ax, f.az)) continue;
      const sb = Mmax(1, Mround(L / 4.5)), w = L / sb;
      const forward = ux * nz > uz * nx;
      const flights = gwanakWall(forward ? f.ax : f.bx, forward ? f.az : f.bz, nx, nz, w, sb, f.st - 4.2)
        && new URLSearchParams(globalThis.location?.search).get('relief') !== '0';
      // 로컬 (a: 면 방향, d: 벽 앞) → 세계
      const P = (t, a, d) => [f.ax + ux * (t + a) + nx * d, f.az + uz * (t + a) + nz * d];
      const set = (i, t, a, d) => { S7[i][0] = f.ax + ux * (t + a) + nx * d; S7[i][1] = f.az + uz * (t + a) + nz * d; };
      // 바닥 판정: 사각형(a0~a1, d0~d1) 네 모서리,가운데가 길,건물 밖이고 바깥 여유(d1 + 0.3) 점도 길 밖, 입간판 1.2m 밖 → 바닥 높이(경사면 NaN)
      const free = (t, a0, a1, d0, d1) => {
        set(0, t, a0, d0); set(1, t, a1, d0); set(2, t, a1, d1); set(3, t, a0, d1); set(4, t, (a0 + a1) / 2, (d0 + d1) / 2); set(5, t, a0, d1 + 0.3); set(6, t, a1, d1 + 0.3);
        for (let i = 0; i < 7; i++) if (onRoad(S7[i][0], S7[i][1]) || i < 5 && inB(S7[i][0], S7[i][1])) return NaN;
        for (let i = 0; i < 5; i++) for (let j = 0, B = boards.at(S7[i][0], S7[i][1]); j < B.length; j++) if (Mhypot(B[j].x - S7[i][0], B[j].z - S7[i][1]) < 1.2) return NaN;
        return G(S5);
      };
      for (let j = 0; j < sb; j++) {
        if (++bays % 8 === 0) yield; // a long wall has dozens of shops
        const t = (j + 0.5) * w, [cx, cz] = P(t, 0, 0.2), h = i => hash(cx * (0.71 + i * 0.13) + i, cz * (0.53 + i * 0.07) - i);
        if (porches.length && porches.some(([x, z, r]) => Mhypot(cx - x, cz - z) < r + w / 2)) continue;
        const r = h(0);
        // Use the same bay number and viewer's right as the glass shader,
        // including clockwise faces and the first bay of the next wall.
        const u = (uv?.[(k-1)*8] || 0) + j;
        // The same bay in the numbers of the shop shader (building seed, bay): there the painted shutter is down.
        const v = uv?.[(k-1)*8+1], bay = v >= 512 ? [Math.floor(v / 512) - 1 >> 1, uv[(k-1)*8+2] < uv[(k-1)*8] ? Mround(u) - 2 * j - 1 : Mround(u)] : null;
        // 1 식당, 2 편의점, 0 소매, 3 그 밖(미용실, 사무실, 로비: 바닥 소품 없음). 유리 안에 보이는 방을 따르므로 약국이나 꽃집 앞에 술상이 놓이지 않는다.
        //   실제 상호가 붙어 방이 바뀐 칸은 간판이 나중에 정해져 여기서 알 수 없다(단순화). 칸 번호가 없으면 비율로만
        const seen = bay ? roomOf(...bay) : 0, kind = !bay ? r < .35 ? 1 : r < .47 ? 2 : 0 : seen === 8 ? 1 : seen === 2 ? 2 : r < .31 ? 3 : 0;
        // 식당 비율이 35%에서 17%로 준 만큼 더 자주 놓고, 배달 오토바이는 카페와 빵집 앞에도 세운다
        const often = bay ? 2 : 1;
        const side = (ux*nz - uz*nx < 0 ? -1 : 1) * (Mround(u) & 1 ? -1 : 1);
        // 지방(kr): 빈 가게 vac(편의점 제외 15%, 낮에도 셔터, 바닥 소품 없음), 밤에 닫는 식당 rc(40%, 탁자 없음)
        // [BLDG-B] 보행 쇼핑 거리 앞 칸(ps): 지방 규칙 없음, 진열대 60%
        const ps = ped(...P(t, 0, 1.5)), krF = kr && !ps;
        const vac = krF && kind !== 2 && h(16) < 0.15, rc = krF && kind === 1 && h(17) < 0.4;
        // 벽 발치 지면 = 칸 양끝,가운데 벽 앞 0.2m 바닥 중 최저(경사면은 지형 최저)
        const foot = shop.attributes.position.array[(k-1)*12+1], raised = flights && (forward ? j : sb - 1 - j) >= 2;
        const W = [-w / 2 + 0.3, 0, w / 2 - 0.3].map(a => P(t, a, 0.2)), gw = G(W);
        // A door and its shutter end on the landing, not on the pavement below it.
        const g0 = raised ? foot : gw === gw ? gw : Mmin(...W.map(([x, z]) => H(x, z))), top = f.st - 1.8, hh = top - g0;
        // facesFromShop walks quads in buffer order. A sign can arrive after
        // placement, so read the live set on redraw, including for a roller
        // shutter that has no glass door or goods of its own.
        const slot = bay ? roomSlot((k - 1) * 4, j) : -1;
        const at = (a, d, y, o) => {
          const [x, z] = P(t, a, d);
          out.push({ x, y, z, yaw, rooms: shop.userData, slot, ...o });
        };
        // 바닥 소품 자리(a, d, 반경 r)가 같은 때(ph: 1 밤, 2 낮) 놓인 소품과 안 겹치면 그 원을 등록하고 참
        const room = (a, d, r, ph) => { const [x, z] = P(t, a, d), near = occ.at(x, z); for (let i = 0; i < near.length; i++) { const o = near[i]; if (!(o[3] && ph && o[3] !== ph || Mhypot(o[0] - x, o[1] - z) > o[2] + r)) return false; } hold([x, z, r, ph]); return true; };
        const up = bay && stairOf(w, ...bay, f.st - foot);
        const stair = up ? [cx - nx * .2, cz - nz * .2, w, uv[(k-1)*8+2] > uv[(k-1)*8] ? j : -1, up.leaf] : null;
        if (hh >= 1.8 && hh <= 3.2) {
          at(0, 0, top, { t: 0, ph: 0, s: [w - 0.4, 1, DEEP], col: ONE, stair });
          if (w >= 2.6 || entry) {
            // Match the glass lintel on a sloped street without burying the sill.
            const doorH = Mmin(2.35, Mmax(1.9, foot-g0+(f.st-foot)*2.12/4.2));
            at(side * (w / 2 - 0.8), 0, g0, { t: 0, ph: 0, s: [1,doorH/2.12,-1], col: bay && sample(...bay, 31) < .61 ? DARK : ONE, bay, stair, door: 1,
              shop: vac ? null : [cx, cz, w, h(19), ...P(t, side * (w / 2 - .11), 0), g0 + Mmin(1.5, hh - .5)] });
          }
          if (vac) at(0, 0, g0, { t: 1, ph: 0, s: [w - 0.45, hh, 1], col: DULL, stair });
          else if (!kind && h(2) < (krF ? 0.95 : 0.8) || rc) at(0, 0, g0, { t: 1, ph: 1, s: [w - 0.45, hh, 1], col: ONE, stair });
        }
        if (raised) continue; // do not queue a scooter or goods in a stair run while the fronts load
        let y;
        // In the covered alleys of Gwangjang market the food stalls stand in the middle: no folding tables, motorbikes or goods before the shops.
        if (underRoof(...P(t, 0, 1.5)) || underArcade(...P(t, 0, 1.5))) continue;
        // Leave the 95 cm door and a little elbow room clear up to the kerb.
        let tables = 0;
        if (kind && kind < 3 && !vac && !rc && h(4) < (kind === 1 ? 0.45 * often : 0.7)) for (let i = 0, m = 1 + (w >= 4 && h(5) < 0.5); i < m; i++) {
          const a = -side * (w / 2 - 1.2 - i * 2);
          if (w < 3.55 + i * 2) continue;
          if (Math.abs(a) + 0.95 > w / 2 + 0.4 || (y = free(t, a - 0.95, a + 0.95, 0.55, 2.45)) !== y || !room(a, 1.5, 0.95, 1)) continue; // 세트가 칸 밖 0.4m 넘으면 생략
          at(a, 1.5, y, { t: 2, ph: 1, yaw: yaw + h(6 + i) * 0.6 - 0.3, col: PLASTIC[Mround(h(8) * 3)], r: 160, bay });
          tables++;
        }
        // 배달 오토바이(식당): 문 반대쪽, 벽과 나란히 벽 앞 0.75m(1.8 × 0.7m), 칸이 좁으면 탁자 있을 때 생략
        if ((kind === 1 || bay && (!seen || seen === 11)) && !vac && h(9) < 0.4 * often && (w >= 3.6 || !tables)) for (let i = 0, m = 1 + (h(10) < 0.35); i < m; i++) {
          // The long axis follows the shop wall. Reserve the whole bike, keeping
          // both ends clear of the door even when the second bike is present.
          if (w < 3.45 + i * 1.95) continue;
          const a = -side * (w / 2 - 1.1 - i * 1.95);
          if ((y = free(t, a - 0.95, a + 0.95, 0.31, 1.19)) !== y || !room(a, 0.75, 0.95)) continue;
          at(a, 0.75, y, { t: 3, ph: 0, yaw: yaw + Math.PI / 2 + (h(11 + i) - 0.5) * 0.2, col: BIKE[Mround(h(13 + i) * 3)], r: 200 });
        }
        // 낮 물건 자리: 벽 앞 0.05~0.95m, 칸 가운데. 무엇을 놓을지, 놓을지 말지는 그릴 때 goodsOf가 정한다
        if (!vac && w >= 4.1 && (y = free(t, -0.7, 0.7, 0.05, 0.95)) === y && room(0, 0.5, 0.85, 2)) at(0, 0, y, { t: 1, ph: 2, s: [1, 1, 1], col: ONE, r: 160, bay, w, trade: bay ? roomTrade(...bay) : h(18) * 4 | 0, pick: h(3) * (ps ? .8 : 1) });
      }
    }
    return out;
  }

  // 로컬 지오메트리(y = 0 바닥, +Z 바깥). 거울 부품은 z 반전해서 붙임. lv 0 멀리, 1 일반, 2 디테일
  function buildGeometries(lv = 1) {
    // 0: 셔터 함(폭 1로 늘림) / 유리문 .95 × 2.12 m. 유리는 상가 벽 셰이더가 그리므로 비워 둔다. 1: 셔터(1 × 1로 늘림). 모양은 shop-alley-shapes.js
    // Each copy also carries the other half of its pair inside the wall. The door under a shutter box used to show through the
    // real window openings of the floor above, so the box is stored thin and drawn DEEP times deeper: the door, GAP off the wall, ends up behind that glass.
    const door = S.shape(S.glassDoor, lv);
    for (const v of door.v) v[2] += GAP;
    const G = [toGeometry(THREE, [{ k: S.shape(S.shutterBox, lv), scale: [1, 1, DEEP] }, { k: door, flip: true }]), toGeometry(THREE, S.shape(S.shutter, lv))];
    // 2: 플라스틱 탁자, 의자 넷과 상차림. 의자만 인스턴스 색을 받는다(seatPaint)
    G.push(toGeometry(THREE, [{ k: S.shape(S.eatSet, lv) }]));
    if (lv !== 1) return G;
    return [...G, scooterStub(THREE)];
  }

  const goodsGeometry = (i, lv = 1) => toGeometry(THREE, S.shape(GOODS[i][0], lv, GOODS[i][1]));

  // Only the colourless faces of the table set, its chairs, take the instance colour.
  const seatPaint = mat => patch(mat, 'eat-set', '', [['color_vertex', tint('1. - step(.006, max(color.r, max(color.g, color.b)) - min(color.r, min(color.g, color.b)))')]], sh => {
    // At night the light from the shop window falls on what is there: a white table top catches it, a dark bottle hardly.
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb * 2.8 + .2;');
  });
  const MAX = [3000, 2000, 800, 800, ...GOODS.map(g => g[0] === S.patchDoor ? 1500 : 160)];
  // [gpu-a shots-1214-l 춘천 5] 밤 빛 번짐: 램버트 재질은 밤에 어스름 하늘빛만 받아(가로등 웅덩이는 빛이 아닌 바닥 판) 연 가게 앞 탁자,오토바이와 셔터 함,문이
  //   켜진 가게 면 앞 검은 덩어리로 보였음(빨간 탁자 약 0.016, 선형). 밤(isNight)엔 메시마다 따뜻한 emissive(선형): 탁자,오토바이(연 가게 바로 앞) 0.055, 셔터 함,문,셔터 0.028.
  //   값만 바뀌어 셰이더 다시 짜기 없음, 낮,노을 0. 값은 추정(가게 안 빛의 실측 아님)
  const SPILL = [0.028, 0.028, 0.055, 0.055, ...GOODS.map(() => 0.028)], SPILL_TINT = [1, 0.86, 0.68];
  const POLE_LIGHT = 7; // 밤 배율(추정): 등 안의 빛, 조명 계산을 새로 더하지 않는다
  const create = o => {
    const G = [...buildGeometries(), ...GOODS.map((_, i) => goodsGeometry(i))], M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), SC = new THREE.Vector3(), C = new THREE.Color();
    // Doors, shutters and goods take the same light at night (SPILL): one material, drawn in one call by prop-levels.js.
    const shared = new THREE.MeshLambertMaterial({ vertexColors: true });
    const extra = G.slice(1).map((g, i) => {
      const m = new THREE.InstancedMesh(g, i === 0 || i > 2 ? shared : new THREE.MeshLambertMaterial({ vertexColors: true }), MAX[i + 1]);
      if (i === 1) seatPaint(m.material); else if (i === 2) scooterPaint(m.material);
      m.count = 0; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, C.set(1, 1, 1));
      o.scene.add(m); warm(m);
      return m;
    });
    let all, L = [], hi, night = -1, last = [];
    const isNight = () => +(o.streamer.mats?.shop?.emissiveIntensity > 0.8);
    // facade 소품 충돌 영역(편의점 정면 등) 0.5m 안 항목은 숨김
    // The collider's 32 m grid (boxes with 8 m to spare) holds every box that can be this near; the whole list, 20 ms a redraw in the
    // city centre, only without it
    const blocked = it => (o.coll.nearbyProps?.(it) || o.coll.propObstacles || []).some(b => it.x > b.x0 - 0.5 && it.x < b.x1 + 0.5 && it.z > b.z0 - 0.5 && it.z < b.z1 + 0.5);
    // [gpu-a shots-1213-y 충장로 2, 동성로 2] 게임 시계가 있으면 셔터(t 1, ph 1)는 그 가게가 닫힌 시각에만(public/props/shop-hours.js, 도심 시각), 없으면 예전처럼 밤에
    //   밤 탁자(t 2)는 밤이고 연 시각, 낮 진열대(ph 2)는 낮이고 연 시각. 시계 15분 단위가 바뀌면 다시 그림
    let hb = -1, sb = '', own = 0;
    // Night and share of late shops as the shop shader has them. Shutters painted by it move only when this key does.
    const dusk = () => o.streamer.relief?.night?.value ?? 0, late = () => o.streamer.windowRates?.[3] ?? 1;
    const shadeKey = () => shutterKey(dusk(), late()) + ':' + (o.streamer.relief?.hoursRevision || 0);
    // [BLDG-B] 보행 쇼핑 거리 판정(pedOf): car-free.json + regional-crowd.js pedLines, 실패하면 null(예전 그대로)
    //   + 그 거리 소품 자리(ped-streets.js slotsOf가 포장에 쓰는 거리 전체)
    let pedF = o.shopFrontsPed !== undefined ? o.shopFrontsPed : undefined, pedS = null;
    if (pedF === undefined) {
      const O = o.manifest?.origin;
      if (!O) pedF = null;
      else Promise.all([fetch(new URL('../traffic-ext/car-free.json', import.meta.url)).then(r => (r.ok ? r.json() : null)), fetch(new URL('../traffic-ext/car-free-more.json', import.meta.url)).then(r => (r.ok ? r.json() : null), () => null), import('../npc/regional-crowd.js'), import('./ped-streets.js')])
        .then(([cf, cfm, rc, ps]) => { pedS = ps.slotsOf(); pedF = cf && rc.pedLines ? pedOf(rc.pedLines([...cf.w, ...(cfm?.w || []), ...(cfm?.wMore || [])], O)) : null; }, () => { pedF = null; });
    }
    // Pavement that is laid over the ground later (up to 40 cm): goods, tables and bikes stand on it, not in it.
    const lift = it => {
      const at = globalThis.__game?.surfaceAt;
      if (!at || !it.r) return 0;
      const s = Math.sin(it.yaw), c = Math.cos(it.yaw), d = it.t === 1 ? .5 : 0, up = Mmin(...[-.5, 0, .5].map(a => at(it.x + s * d + c * a, it.z + c * d - s * a, it.y + .5) - it.y));
      return up > 0 && up < .4 ? up : 0;
    };
    // Real signs on the ground floor, by 8 m cell. They load after the shops are laid out, so what stands outside is settled here.
    let signs = 0, look = 0, step = 0, bare = -1;
    let viewer, lastSchedule, schedules = new WeakMap();
    const signMeshes = function* () { for (const g of o.streamer.root?.children || []) for (const c of g.children || []) if (c.userData?.signInfo) yield c.userData.signInfo; };
    // Two streamed streets can swap equally many signs in a single update.
    // Watch the lists without retaining the departed street.
    const drawn = new WeakMap();
    let revision = 0;
    const signsChanged = () => {
      let n = 0;
      for (const list of signMeshes()) {
        if (drawn.get(list) !== revision) return true;
        n += list.length;
      }
      return n !== signs;
    };
    const cell = (x, z) => Math.floor(x / 8) * 65536 + Math.floor(z / 8);
    const floorSigns = fronts => {
      const at = new Map(); signs = 0; revision++;
      for (const list of signMeshes()) {
        drawn.set(list, revision);
        signs += list.length;
        for (const s of list) if (s[7] === 1) {
          const k = cell(s[0], s[1]);
          at.has(k) ? at.get(k).push(s) : at.set(k, [s]);
          if (s.plainShop && viewer && (s[0] - viewer.x) ** 2 + (s[1] - viewer.z) ** 2 <= 96 ** 2) fronts.push(s);
        }
      }
      return at;
    };
    // The real sign nearest to the middle of a bay w wide, or undefined.
    const signOf = (x, z, yaw, w, signs) => {
      const nx = Math.sin(yaw), nz = Math.cos(yaw);
      let sign, near = w / 2;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const s of signs.get(cell(x + a * 8, z + b * 8)) || []) {
        const dx = s[0] - x, dz = s[1] - z, t = Math.abs(dx * nz - dz * nx);
        if (t < near && Math.abs(dx * nx + dz * nz) < 1.2 && s[5] * nx + s[6] * nz > .9) { near = t; sign = s; }
      }
      return sign;
    };
    // A hair salon or barber with a striped pole beside its door.
    const hasPole = (it, signs) => {
      const [x, z, w, pick] = it.shop, s = signOf(x, z, it.yaw, w, signs);
      if (s) return pick < poleShare(s[3], s[4]);
      return !!it.bay && roomOf(...it.bay) === 4 && pick < poleShare(WORDS[4][Math.floor(sample(...it.bay, 43) * WORDS[4].length)], 4);
    };
    // The mesh of what this bay puts out, or -1.
    const goodsOf = (it, signs) => {
      const sign = signOf(it.x, it.z, it.yaw, it.w, signs), trade = sign ? tradeOf(sign[3], sign[4]) : it.trade;
      if (trade < 0) return -1;
      const [first, kinds, share] = SHARE[trade];
      return it.pick < share ? 4 + first + Math.floor(it.pick / share * 7919) % kinds : -1;
    };
    // What stands on the pavement leaves the guide strip and the stairs of the subway free. There is no room to move it back between
    // the strip and the wall, so it stays inside. Places within 120 m are asked 2 ms at a time, again when exits or tiles arrive.
    const clear = o.coll?.kindAt && keepClear(o.scene, o.coll), kept = new WeakMap();
    // points over the footprint: a motorbike and a table set are long, goods stand half a metre off the wall
    const spread = it => it.t === 3 ? [[-.65, 0], [0, 0], [.65, 0]] : it.t === 2 ? [[-.6, 0], [.6, 0]] : [[-.45, .5], [.45, .5]];
    const survey = () => {
      const P = globalThis.__game?.st?.pos, end = performance.now() + 2, v = clear.version;
      let moved = false;
      if (P) for (const it of last) {
        if (!it.r || Mhypot(it.x - P.x, it.z - P.z) > 120 || kept.get(it)?.v === v) continue;
        if (performance.now() > end || o.coll.warmAt?.(it.x, it.z, .3) === false) break;
        const yaw = it.t === 3 ? it.yaw - Math.PI / 2 : it.yaw, s = Math.sin(yaw), c = Math.cos(yaw), r = it.t === 2 ? .45 : .35;
        const hit = spread(it).some(([a, d]) => { const x = it.x + c * a + s * d, z = it.z - s * a + c * d; return clear.tactile(x, z, r) || clear.stairs(x, z, r); });
        moved ||= hit !== !!kept.get(it)?.hit;
        kept.set(it, { v, hit });
      }
      return moved;
    };
    // The bay is the way up to the other floors, unless a real shop has its sign there.
    const wayUp = (it, signs) => {
      if (!it.stair) return false;
      const [x, z, w, index] = it.stair, nx = Math.sin(it.yaw), nz = Math.cos(it.yaw);
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const s of signs.get(cell(x + a * 8, z + b * 8)) || []) {
        const dx = s[0] - x, dz = s[1] - z;
        if (Math.abs(dx * nx + dz * nz) < 1.2 && s[5] * nx + s[6] * nz > .9 && taken(dx * nz - dz * nx + w / 2, w, index)) return false;
      }
      return true;
    };
    const draw = (placed, rebuilding = false) => {
      const n = MAX.map(() => 0), fronts = [], signs = floorSigns(fronts);
      // Index only the glass actually drawn. A wide shop can have several
      // doors, and a sign can disappear when its tile is replaced.
      const entrances = new WeakMap(), landings = [], old = o.scene.userData.shopLandings;
      const frames = [], previous = o.scene.userData.shopFrames;
      function entrance(sign, { x, z, yaw }, y) {
        const nx = Math.sin(yaw), nz = Math.cos(yaw), last = old?.[landings.length];
        const door = last && last.x === x && last.z === z && last.y === y && last.nx === nx && last.nz === nz ? last : { x, y, z, nx, nz };
        landings.push(door);
        if (!sign) return;
        const list = entrances.get(sign);
        if (list) list.push(door); else entrances.set(sign, [door]);
      }
      night = isNight(); last = placed; bare = bared.rev + garages.rev + coins.rev; hb = hbNow(); sb = shadeKey(); own = globalThis.__storefronts?.rev || 0;
      const dark = dusk(), rate = late();
      all.forEach((m, t) => m.material.emissive?.setRGB(...SPILL_TINT.map(c => c * SPILL[t] * night)));
      const { h, t, closesAt } = shopClock();
      // Locally fitted low shops have no room for a shutter housing. Their
      // glass uses the same instance pool and moving hinges as a tall shop.
      const leaves = globalThis.__storefronts?.leaves;
      if (leaves) for (const leaf of leaves) {
        if (n[DOOR] >= MAX[DOOR] || blocked(leaf)) continue;
        const m = all[DOOR], i = n[DOOR]++;
        entrance(leaf.tenant, leaf, leaf.y);
        m.setMatrixAt(i, M4.compose(V.set(leaf.x, leaf.y, leaf.z), Q.setFromAxisAngle(UP, leaf.yaw), SC.set(1, leaf.h / 2.12, 1)));
        m.setColorAt(i, C.setRGB(1, 1, 1));
      }
      for (const it of placed) {
        if (garages.at(it.x, it.z) || globalThis.__storefronts?.guest?.at(it.x, it.z)) continue; // an open work bay with its own shutter and goods, or a motel (props-ext/motels.js)
        const trading = it.rooms?.hours?.get(it.slot);
        const coin = coins.at(it.x, it.z), allNight = trading ?? it.rooms?.open?.has(it.slot); // a coin laundry: lit all night, no shutter
        if (coin && it.t === 1 || allNight && it.t === 1 && it.ph !== 2) continue;
        const open = trading ?? (allNight || h === null || !it.ph || isOpen(h, closesAt(shopKey(it), true)));
        if (h !== null && it.t === 1 && it.ph === 1 ? open : it.ph && (it.ph !== 2 - night || !open)) continue;
        const stairs = !allNight && wayUp(it, signs);
        const shut = trading === false || !allNight && it.bay && shuttered(...it.bay, 0, dark, rate);
        if (it.shop && !stairs && n[POLE] < MAX[POLE] && hasPole(it, signs)) {
          const [cx, cz, , , x, z, y] = it.shop, at = { x, y, z }, i = n[POLE];
          // Lit from inside while the shop is open: the instance colour is all it takes.
          const lit = night && !shut && (allNight || h === null || isOpen(h, closesAt(shopKey({ x: cx, z: cz, yaw: it.yaw }), true))) ? POLE_LIGHT : 1;
          if (!blocked(at)) { n[POLE]++; all[POLE].setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, it.yaw), SC.set(1, 1, 1))); all[POLE].setColorAt(i, C.setRGB(lit, lit, lit)); }
        }
        if (stairs && !(it.door && it.stair[4])) continue;
        if (!stairs && !coin && shut) continue;
        // A front of its own brings its own things for the pavement (props-ext/storefronts.js).
        if (it.r && globalThis.__storefronts?.owns(it.x - Math.sin(it.yaw) * .4, it.z - Math.cos(it.yaw) * .4)) continue;
        if (!it.t && !it.door && bared.at(it.x, it.z)) continue; // converted house: no roller box over the window
        if (kept.get(it)?.hit || it.t === 3 && takenBikes(o.scene).has(bikeKey(it.x, it.z))) continue;
        const bare = it.door && !stairs && frameless(it.bay), k = bare ? DOOR : it.t === 1 && it.ph === 2 ? goodsOf(it, signs) : it.t;
        if (k < 0 || n[k] >= MAX[k] || blocked(it)) continue;
        const m = all[k], i = n[k]++;
        const seat = it.door && !stairs ? globalThis.__storefronts?.sillAt?.(it.x, it.z) : null;
        if (it.door && !stairs) entrance(it.rooms?.tenants?.get(it.slot), it, seat?.y ?? it.y);
        const scale = seat ? SC.set(1, seat.h / 2.12, bare ? 1 : -1) : bare ? SC.set(1, it.s[1], 1) : it.s ? SC.set(...it.s) : SC.set(1, 1, 1);
        m.setMatrixAt(i, M4.compose(V.set(it.x, seat?.y ?? it.y + lift(it), it.z), Q.setFromAxisAngle(UP, it.yaw), scale));
        m.setColorAt(i, C.setRGB(...(bare ? ONE : it.col)));
      }
      // Some real ground-floor tenants are mapped to an ordinary wall.
      // Use the same sign object as the till and the same leaf as low shops.
      // Existing doors and shutters get their usual slots first.
      const api = globalThis.__game?.interact, hour = api?.metroHour?.();
      if (lastSchedule !== api?.shopSchedule) {
        lastSchedule = api?.shopSchedule;
        schedules = new WeakMap();
      }
      if (fronts.length && lastSchedule && Number.isFinite(hour) && o.coll?.surfaceAt && o.coll.hits) {
        const coll = o.coll, custom = globalThis.__storefronts;
        const set = (k, it, sx, sy, light) => {
          const i = n[k]++, m = all[k];
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), SC.set(sx, sy, 1)));
          m.setColorAt(i, C.setRGB(light, light, light));
        };
        const used = byPlace(4);
        for (const d of landings) used.add(d.x, d.z, 1.3, d);
        for (const s of fronts) {
          if (entrances.has(s) || n[SURROUND] >= MAX[SURROUND]) continue;
          const [x, z] = s;
          if (garages.at(x, z) || custom?.guest?.at(x, z) || custom?.owns?.(x, z)) continue;
          if (!schedules.has(s)) schedules.set(s, lastSchedule(s));
          const trades = schedules.get(s);
          if (!trades) continue;
          const open = trades(hour, t), k = open ? DOOR : 1;
          if (n[k] >= MAX[k]) continue;
          const d = streetDoor(s, coll);
          if (!d || blocked(d) || used.at(d.x, d.z).some(a => (a.x - d.x) ** 2 + (a.z - d.z) ** 2 < 1.3 ** 2 && Math.abs(a.y - d.y) < 2.3)) continue;
          used.add(d.x, d.z, 1.3, d);
          // The surround and the slats carry their own depth from the wall.
          // Only the swinging leaf is mounted on the projecting hinge.
          const wall = { x, z, y: d.y, yaw: d.yaw };
          set(SURROUND, wall, 1, 1, open ? night ? 2 : 1 : .48);
          // The frame projects from the wall under the sign, even with the
          // shutter down. Its bounds come from shopSurround.
          frames.push([x, z, d.y - .26, d.y + 2.31, .66, s[5], s[6]]);
          if (open) {
            set(DOOR, d, 1, 1, 1);
            entrance(s, d, d.y);
          } else set(1, wall, 1.02, 2.12, 1);
        }
      }
      all.forEach((m, t) => {
        m.count = n[t];
        // Only the first mesh is published by createStreetProps, and only on a rebuild.
        if (n[t] && (t || !rebuilding)) uploadTransforms(m, n[t]);
        if (n[t]) m.computeBoundingSphere();
        if (t) m.visible = n[t] > 0 || !m.frustumCulled;
      });
      o.scene.userData.shopEntrances = entrances;
      // A clock repaint need not move the stone around the doors.
      if (previous?.length !== frames.length || frames.some((row, i) => row.some((v, j) => v !== previous[i][j]))) o.scene.userData.shopFrames = frames;
      // Repainted glass needs no new pavement layout. Include even unsigned doors.
      if (old?.length !== landings.length || landings.some((d, i) => d !== old[i])) o.scene.userData.shopLandings = landings;
      for (const hand of o.scene.userData?.doorsInUse?.values() || []) hand.restore?.();
    };
    // Repainting the landing and its leaf in different loops can show
    // a single frame of the old handle low in the new stone.
    const changes = globalThis.__storefrontsChanged ||= new Set();
    const align = () => { if (night >= 0 && globalThis.__storefronts?.sills?.size) draw(last); };
    changes.add(align);
    const api = createStreetProps({
      ...o, geometry: G[0], material: shared, maxCount: 6000, radius: [180, 110], move: 40, target: 'shop', ground: true, col: true,
      compute: function* (ctx) { while (pedF === undefined) yield 'wait'; return yield* placeSteps({ ...ctx, kr: !!o.manifest?.chunks && !o.manifest.chunks[ctx.tx + ',' + ctx.tz], ped: pedF || undefined, pedSlots: pedS }); }, write: () => {}, onRebuild: placed => draw(placed, true),
      onDispose: () => { delete o.scene.userData.shopEntrances; delete o.scene.userData.shopLandings; delete o.scene.userData.shopFrames; changes.delete(align); L.forEach(l => l.dispose()); extra.forEach(m => { o.scene.remove(m); m.dispose(); m.geometry.dispose(); m.material.dispose(); }); },
    });
    const up = api.update;
    api.update = (dt, p) => {
      viewer = p;
      up(dt, p);
      const read = (look += dt) > 2 && (bare !== bared.rev + garages.rev + coins.rev || signsChanged()); // signs of a street arrive some time after its shops
      if (look > 2) look = 0;
      const freed = clear && (step += dt) > .25 && (step = 0, survey());
      if (night >= 0 && (freed || read || lastSchedule !== globalThis.__game?.interact?.shopSchedule || isNight() !== night || hbNow() !== hb || shadeKey() !== sb || (globalThis.__storefronts?.rev || 0) !== own)) draw(last);
    }; // 낮,밤이나 시계 15분이 바뀌면 같은 배치로 다시 그림
    api.meshes = all = [api.mesh, ...extra];
    // 메시 이름(gpu-a 촬영,__game 장면 검색용): shop-fronts, shop-fronts-1 … shop-fronts-9(종류 순서, 4부터 GOODS)
    all.forEach((m, i) => { m.name = i ? 'shop-fronts-' + i : 'shop-fronts'; });
    const far = buildGeometries(0);
    L = [...[0, 1, 2].map(i => levels(o.scene, all[i], () => (hi ||= buildGeometries(2))[i], far[i])), ...GOODS.map((_, i) => levels(o.scene, all[4 + i], () => goodsGeometry(i, 2), goodsGeometry(i, 0))), dressScooter(THREE, o.scene, all[3])];
    return api;
  };
  // [BLDG-B] 보행 거리 선 [{ P: [[x, z]...] }] → (x, z)가 어느 선 PED_D m 안이면 참(전체 상자 밖은 바로 거짓), 선 없으면 null
  const PED_D = 7;
  function pedOf(lines) {
    const S = []; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const l of lines || []) for (let i = 1; i < l.P.length; i++) { const [ax, az] = l.P[i - 1], [bx, bz] = l.P[i]; S.push([ax, az, bx, bz]); x0 = Mmin(x0, ax, bx); x1 = Mmax(x1, ax, bx); z0 = Mmin(z0, az, bz); z1 = Mmax(z1, az, bz); }
    if (!S.length) return null;
    // Asked for every shop and every spot on the pavement, with the streets of the whole country in S: only those near the point count.
    const near = new Map(), C = 50, key = (i, j) => i * 100003 + j, D = PED_D + 1;
    for (const s of S) {
      const i1 = Math.floor((Mmax(s[0], s[2]) + D) / C), j0 = Math.floor((Mmin(s[1], s[3]) - D) / C), j1 = Math.floor((Mmax(s[1], s[3]) + D) / C);
      for (let i = Math.floor((Mmin(s[0], s[2]) - D) / C); i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = key(i, j), L = near.get(k); if (L) L.push(s); else near.set(k, [s]); }
    }
    return (x, z) => {
      if (x < x0 - PED_D || x > x1 + PED_D || z < z0 - PED_D || z > z1 + PED_D) return false;
      const L = near.get(key(Math.floor(x / C), Math.floor(z / C)));
      if (L) for (let i = 0; i < L.length; i++) { const s = L[i], ax = s[0], az = s[1], vx = s[2] - ax, vz = s[3] - az, l2 = vx * vx + vz * vz, t = l2 ? Mmax(0, Mmin(1, ((x - ax) * vx + (z - az) * vz) / l2)) : 0; if (Mhypot(ax + vx * t - x, az + vz * t - z) < PED_D) return true; }
      return false;
    };
  }
  return { placeSteps, place: o => run(placeSteps(o)), buildGeometries, create, SPILL, SPILL_TINT, pedOf, PED_D };
}
