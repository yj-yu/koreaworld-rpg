import { open as openPlace, roomId, friends, seatedAt } from '../online/place.js';
import { unpack } from '../lib/groceries.js';
import { hotShelf, marketShelves, regularAt } from './market-stock.js';
import { createFriendsTable } from './friends-table.js';
import { loadRoom } from '../ui/room-transition.js';
import { hypot } from '../lib/hyp.js';
import { visitOffer, visitor } from '../lib/visitor.js';
import * as shopHours from '../lib/shop-hours.js';
import { cityRules, signPatterns } from '../lib/city-rules.js';
import { emptiedKey } from '../lib/emptied-zones.js';
import { isMeal, mealBoard, mealPrice } from '../lib/meal-options.js';
import { REGIONS, transitAt } from '../lib/kr-life-economy.js';
import { kpassAdd, kpassRefund, kpassCat, kpassHome } from '../lib/kpass.js';
import { ageFareOf, flatBusAt, sggOf } from '../lib/age-fare.js';
import { outShare, outFare } from '../lib/taxi-out.js';
import { LUNAR, isRestDay, lunarLate, metroService } from '../lib/kr-holidays.js';
import { railGate, railTotal } from '../lib/rail-fare.js';
import { termDay } from '../lib/sun-times.js';
import { cinemaWon } from '../lib/cinema-fare.js';
import { clinicWon } from '../lib/clinic-copay.js';
import { chunaPaid, chunaShown, chunaWon } from '../lib/chuna.js';
import { hospitalWon, outpatientOpen } from '../lib/hospital-tier.js';
import { VISIT_ER, erWon, gradeAt } from '../lib/er-copay.js';
import { dentalShown, dentalWon, scalePaid } from '../lib/dental-copay.js';
import { vaccinePaid, vaccinePrice, vaccineShown } from '../lib/vaccine-log.js';
import { rxHas, rxPaid, rxWon } from '../lib/prescription.js';
import { postWon } from '../lib/post-rates.js';
import { createPostOffice } from './post-office.js';
import { createLibraryDesk } from './library-desk.js';
import { logSpend } from '../lib/spend-log.js';
import { LOTTO, lottoDrawOf, lottoNet, lottoOnSale, lottoPrize, lottoRank } from '../lib/lotto.js';
import { groundEv, restEv, restFront } from '../lib/ev-charge.js';
import { selfStation } from '../lib/fuel-self.js';
import { AIR_COST, services } from './air-service.js';
import { createShopDoor } from './shop-door.js';
import { atShopDoor, shopAtFront, createDoorway, doorOf, orderShaders, roomStage, shadersReady, warmView, ZOOM } from './doorway.js';
import { createStreetView, lightAt, openGlass } from './street-view.js';
import { createStreetLive, SILL } from './street-live.js';
import { streetCleaners } from './street-cleaners.js';
import { createLoose } from './loose.js';
import { sayAt, facing } from '../npc/speech-bubble.js';
import { createKnock, SHOP } from './knock.js';
import { createHands, shopUmbrella, shopWeather, THINGS, GYM, spotOf } from './hands.js';
import { createContact } from './contact.js';
import { createVault } from './vault.js';
import { createRail } from './rail.js';
export { restEv };
export { lunarLate };
const { busEtaMin, crowdDayMul, eventMul, dayType, hoursFor, inCore, roadKmh, isOpenAt, LUNCH, lunchOf, martOff, martRuleOf, subKind, weeklyOff } = shopHours;
// 차에 맞는 연료(J.fuelPrice.kind: 1톤 탑차 경유, 택시 LPG, 나머지 휘발유)와 그 시도 평균값
// 셀프 주유소(J.fuelPrice.self): 이름에 셀프가 있거나 이름 해시가 share 안이면 셀프(평균 - gap x (1 - share)), 아니면 직원 주유(평균 + gap x share). LPG는 직원만
export { selfStation } from '../lib/fuel-self.js'; /* 주유소 사람(npc/npc-places.js)도 같은 규칙 */
export const fuelOf = (FP, vid, sido, name) => {
  const k = FP.kind?.[vid] ?? 'gas', t = k === 'gas' ? { all: FP.gas, region: FP.region } : FP[k], p = t.region?.[sido] ?? t.all, S = FP.self;
  if (!S || name == null || !S.kinds.includes(k)) return { k, p, self: false };
  const self = selfStation(S, name); return { k, p: Math.round(self ? p - S.gap * (1 - S.share) : p + S.gap * S.share), self };
}; // lib/kr-holidays.js (trains.js 광역 전동차 심야 연장도 씀)
// 표(J.taxiRegion, J.transitRegion)에 없는 비수도권 시도는 생활 경제 모형(kr-life-economy.js REGIONS, 휴대폰과 같은 값, 추정)으로
const ECO_BY = Object.fromEntries(Object.values(REGIONS).filter(r => !r.transit?.distSub && r.id !== 'national').map(r => [r.label, r.transit]));
// 외식 물가 비: 지방 모드에서 그 시도 mealIdx / 서울 mealIdx (kr-life-economy.js, 휴대폰 생활비와 같은 값, 추정). 식당 메뉴판, 밥 먹기 값에 곱함
// 지역 집값 비 (kr-life-economy.js REGIONS rentIdx, 서울 1): 부동산의 원룸 월세 시세
const RENT_BY = Object.fromEntries(Object.values(REGIONS).filter(r => r.id !== 'gangnam').map(r => [r.label, r.rentIdx]));
const MEAL_BY = Object.fromEntries(Object.values(REGIONS).filter(r => r.id !== 'national' && r.id !== 'gangnam').map(r => [r.label, (r.mealIdx || 1) / (REGIONS.seoul.mealIdx || 1)]));
// 개인서비스 값 시도 비(서울 1): by[시도] = [세탁, 숙박, 이용, 미용, 목욕](참가격 2026-07). 종류와 메뉴 이름으로 항목을 고르고, 나머지 종류는 숙박 뺀 네 비의 기하평균. 표에 없으면 null
export const svcRatio = (by, sd, k, name = '') => { const a = by?.[sd], s = by?.['서울']; if (!a || !s || !sd || sd === '서울') return null; const q = i => a[i] / s[i];
  const i = /^(laundry|tailor)$/.test(k) ? 0 : k === 'stay' || k === 'inn' ? 1 : k === 'bath' || k === 'jjim' ? 4 : k === 'hair' ? (/남자|남성|이발/.test(name) ? 2 : 3) : -1;
  return i >= 0 ? q(i) : Math.exp([0, 2, 3, 4].reduce((t, j) => t + Math.log(q(j)), 0) / 4); };
const ecoTaxi = t => t && { base: t.taxiBase, baseM: t.taxiBaseM, stepM: t.taxiStepM, night: t.night || [[22, 23, 1.2], [23, 24, t.nightPeak || 1.2], [0, 2, t.nightPeak || 1.2], [2, 4, 1.2]] };
// A passer-by can be closer than the tap or stool, or still hold the
// interaction from the last step. Keep conversation on the aisle side.
export function mealSpot(out, ready) {
  const tap = out.find(c => c.sk === 'water');
  let target = tap;
  if (ready) {
    for (const c of out) if (c.kind === 'seat' && (!target || c.d < target.d)) target = c;
    if (tap && target !== tap) tap.low = 1;
  }
  if (target && target.d < target.r / 2) target.low = -1;
}

// Sweep one component of a step past the chairs. The other component
// can slide. Use the same 36 cm minimum as the guest aisles. A seated
// person needs shoulder room too, just outside the 44 cm bump distance.
export function pastChairs(seats, occupied, axis, from, side, step) {
  const dir = Math.sign(step);
  let distance = Math.abs(step);
  for (let i = 0; i < seats.length; i++) {
    const ahead = (seats[i][axis] - from) * dir;
    if (ahead <= 0 || ahead >= distance + .46) continue;
    const across = seats[i][1 - axis] - side;
    if (Math.abs(across) >= .46) continue;
    const radius = occupied?.(i) ? .46 : .36;
    if (Math.abs(across) >= radius) continue;
    const edge = ahead - Math.sqrt(radius * radius - across * across);
    if (edge <= 0) return 0;
    if (edge < distance) distance = edge;
  }
  return dir * distance;
}

// Walk from the doorway, then down a clear aisle. Only run on entry.
// Keep the same shoulder clearance as step() plus room for a first stride.
export function shopEntry(room, people) {
  const [x, z] = room.door;
  // Leave the karaoke centre table on the left and retain the approach to the screen.
  if (room.kind === 'kara') return [x + 1, z - .8];
  let start = x, best = 0;
  for (const offset of [0, 1, -1, -1.3, 1.3, 1.65, -1.65, 2.3, -2.3]) {
    const u = x + offset;
    if (Math.abs(u) > room.W / 2 - .35) continue;
    let depth = 2.65;
    for (const [l, f, r, b] of room.solid) {
      if (f > z + .32) continue;
      if (b > z - .32 && l < Math.max(x, u) + .32 && r > Math.min(x, u) - .32) { depth = 0; break; }
      if (l < u + .32 && r > u - .32) depth = Math.min(depth, z - b - .32);
    }
    for (const [sx, sz] of room.seats)
      if (Math.abs(sx - u) < .65 && sz < z + .65) depth = Math.min(depth, z - sz - .65);
    const advance = depth - .75;
    if (advance > best && !people?.taken(u, z - advance)) {
      start = u; best = advance;
      if (advance >= 1.3) break;
    }
  }
  return [start, z - best];
}

// The service offered on the sign determines the menu. Keep the parent shop
// category and the actual branch name on the citizen's receipt.
export function serviceMenu(c, J, buy, atm) {
  const k = c.sk, menu = k === 'laundry' && shopHours.laundryService ? shopHours.laundryService(c.name) : subKind(k, J, c.name);
  if (k === 'bank' && !J.menu[menu]) return { menu, rows: [atm()] };
  // Convenience store OTC sales use the same 24-hour branch as the door.
  const id = k === 'conv' ? shopHours.shopClockId(c) : c.name + '@' + Math.round(c.x) + ',' + Math.round(c.z);
  const rows = buy(J.menu[menu] ? menu : J.menu[k] ? k : 'conv', c.icon, id, k, c.name);
  if (menu === 'post') rows.push(atm());
  return { menu, rows };
}

// An entrance canopy and a main roof can belong to the same office.
// Resolve the authored stop through the live collider, including DEM shifts.
export function roofStop(coll, x, z, gy) {
  let top = coll.roofAt(x, z, Infinity);
  let lift = coll.lastRoof?.roofLift;
  if (lift === false) {
    // An overhanging roof can hide a lower entrance in the same column.
    // Only an explicit lift within the street zone can serve that door.
    // Never infer a ride from the height of the overhead structure.
    const low = coll.lastRoof.low;
    if (!(low > gy)) return;
    top = coll.roofAt(x, z, Math.min(gy + 15, low), 0);
    lift = coll.lastRoof?.roofLift;
    if (!lift) return;
  }
  if (lift) {
    const { x, z, floors } = lift;
    const rise = coll.lastRoof.liftRise;
    const at = rise == null ? undefined : top + rise;
    const roof = coll.roofAt(x, z, at ?? Infinity);
    if (at != null && Math.abs(roof - at) > .05) return;
    // An entrance can serve a lower terrace. Require a positive rise
    // to its authored stop, never a walk-up from beneath the deck.
    const distance = rise > 0 && lift.level != null ? 8 : 15;
    if (coll.lastRoof?.roofLift !== lift || !(roof > gy + distance && roof < gy + 400)) return;
    return { x, z, top: roof, n: floors };
  }
  if (top > gy + 15 && top < gy + 400) return { top, n: Math.round((top - gy) / 3) };
}

// E 키 도시 상호작용 (편의점,카페,식당,ATM,약국, 벤치,공중전화,음수대,운동기구,한강 라면, 지하철 개찰구, 버스 대기 승차, 따릉이, 택시, 보행자 버튼)
// Vite 번들 밖 모듈: 처음 걸을 때 한 번 받습니다. three.js를 쓰지 않고 장면의 기존 메시(InstancedMesh 행렬, 간판 signInfo)와 교통 데이터만 읽습니다.
// 표,문구,가격은 data/city-interact.json (가격은 대표 예시값, 실제 가게 가격 아님). 다른 모듈은 register({ near(x, z) }) 로 후보를 더할 수 있습니다.
// Use the same trade and rounded shop key for a walker at the door
// and for its window. No opening hours are inferred for a name-only plate.
export function shopTrades(J, rules = () => J) {
  const { shopRe, catRe } = signPatterns(J); // 이름만으로 모를 때 간판 분류(cat)와 이름 정규식으로 가게 종류
  function tradeOf(s) {
    // Keep first-match priority without unpacking every candidate
    // on each nearby sign scan. The last menu is the catch-all.
    let choice = 0;
    while (shopRe[choice][1] && !shopRe[choice][1].test(s[3])) choice++;
    let [kind, re, icon, verb] = shopRe[choice];
    if (s[4] === 0 && J.notFood?.includes(kind)) [kind, re, icon, verb] = shopRe.at(-1); // 음식점 간판(cat 0)인데 이름만 갤러리 같은 곳은 식당
    if (!re) { const bc = catRe.find(([w, c]) => c === s[4] && w.test(s[3])); if (bc) [kind, re, icon, verb] = shopRe.find(r => r[0] === bc[2]); } // 생활 서비스 'OO스튜디오'는 사진관, 교육 분류의 이름 모를 간판은 대개 학원
    return { kind, k: re || s[4] === 0 ? kind : 'info', icon, verb };
  }
  // Resolve the sign once on entering the street. The clock may change
  // while we stand still, including past midnight or through a day off.
  function shopSchedule(sign, fallback) {
    const k = sign ? tradeOf(sign).k : fallback, id = sign ? shopHours.signClockId(sign) : '';
    if (emptiedKey(id)) return () => false; // also offices, which have no hours of their own
    if (!k || k === 'info') return null;
    return (h, t) => isOpenAt(k, h, rules(k), t, id);
  }
  return { shopRe, tradeOf, shopSchedule };
}

export async function createCityInteract(g) {
  const D = document, table = await cityRules(), T = table.t;
  const { shopRe, tradeOf, shopSchedule } = shopTrades(table, k => acadJ(k));
  // The phone and passers-by share the menu. Only this shop needs display rows.
  const J = { ...table, shelf: { ...table.shelf } };
  marketShelves(J);
  const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? ''), won = n => n.toLocaleString() + '원';
  const el = (tag, cls, txt, par) => { const e = D.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; par?.appendChild(e); return e; };
  D.head.appendChild(Object.assign(D.createElement('link'), { rel: 'stylesheet', href: new URL('interact/city-interact.css', D.baseURI).href }));

  const prompt = el('button', 'ci-prompt', null, D.body), panel = el('div', 'ci-panel', null, D.body);
  // The same button can change from a bed to a wardrobe during a single tap.
  // A fresh scan of the same piece of furniture still accepts the press.
  const homeTarget = () => cur?.kind === 'home' && cur.inRoom ? cur.s ?? cur.label : null;
  let pressedHome = null;
  prompt.onpointerdown = () => { pressedHome = homeTarget(); };
  const cancelHomePress = () => { if (pressedHome) pressedHome = false; };
  prompt.onpointercancel = cancelHomePress;
  prompt.onclick = e => {
    const target = pressedHome; pressedHome = null;
    if (e?.detail && target !== homeTarget()) return;
    use();
  };
  panel.onclick = e => { if (e.target === panel) close(); };
  const providers = [], st = g.st;
  // 몸으로 하는 일: 손이 물건에 닿고(hands.js) 사람과 부딪히면 서로 밀린다(contact.js). 다른 모듈은 __game.hands, __game.contact로 쓴다
  const hands = createHands(g), contact = createContact(g), vault = createVault(g), rail = createRail(g);
  if (window.__game) { window.__game.hands = hands; window.__game.contact = contact; window.__game.vault = vault; }
  // 말을 걸면 그 사람 쪽으로 돌아 가볍게 고개를 숙이고, 한마디 할 때마다 손짓을 한다
  let talker = null;
  function talking() {
    const N = g.npc?.(), u = N?.talkingTo || null; if (u === talker) return; talker = u; st.inTalk = !!u; if (!u || inside) return;
    const a = N.active?.find(x => x?.npc?.uuid === u) || N.crowd?.find?.(x => x?.npc?.uuid === u); if (!a || a.shv?.fall) return;
    hands.look(a); hands.react('greet_bow', { seconds: 1.3 });
  }
  globalThis.addEventListener?.('koop:face-talk', e => { if (e.detail === talker) hands.react('talk_hand', { seconds: 2.4 }); });
  let held = null, basket = [], liftBack = null, cur = null, scanT = 0, open = false, waitBus = null, crossL = null, boostT = 0, seatAt = null;

  // 돈: 퀘스트 지갑(J 패널의 won) 하나만 씁니다. addWon이 있으면 그걸로 결제합니다.
  const balance = q => q.stats?.().won ?? 0;
  // 나이별 교통카드 요금 (J.fare.age): 깃든 시민의 나이로 어린이(6~12), 청소년(13~18), 만 65세 이상 도시철도 무임(노인복지법), 만 6세 미만 무료.
  //   깃들지 않은 나의 캐릭터는 어른 요금. 돌려줌 { n, say } 또는 null(어른 요금)
  const ageFare = (kind, { sido, sgg } = fareArea()) => {
    // 계산은 lib/age-fare.js (휴대폰 지하철 앱과 같은 표, 시도별 어르신 무임 나이와 어린이 무료 포함)
    const r = ageFareOf(J.fare.age, kind, g.npc?.()?.life?.n?.age, sido, Date.now(), sgg);
    return r ? { cat:r.cat, n: r.n, say: fmt(globalThis.__i18n?.tr?.(T['fare_' + r.cat]) ?? T['fare_' + r.cat], { n: r.n.toLocaleString() }) } : null; // 틀을 먼저 번역하고 채운다
  };
  // 택시 요금표: 서울(J.fare)이 기본, 지방 도시(교통이 지방 모드일 때)는 그 시도 값(J.taxiRegion[시도])으로 덮음
  /* 시군구: 전국 시군 중심점과 면적(data/gov/korea-gov.json, 처음 지방에서 필요할 때 한 번 받음, lib/age-fare.js sggOf), 받기 전에는 korea-stream 지역 중심점 */
  let SGU = null, sguL = false;
  const govUnits = () => { if (!SGU && !sguL) { sguL = true; fetch(new URL('data/gov/korea-gov.json', D.baseURI)).then(r => r.json()).then(j => { SGU = j.units; }, () => {}); } return SGU; };
  // A tagged regional stop identifies both fare tables. Untagged stops and
  // metro gates keep the existing position estimate, computed once per quote.
  function fareArea(stop) {
    if (!g.traffic?.()?.regional) return { sido: null, sgg: null };
    const key = stop?.fareArea ?? (stop && g.traffic()?.boarding?.fareAreaAt?.(stop));
    const tag = typeof key === 'string' && /^([가-힣]{2})\|([가-힣]+[시군구](?: [가-힣]+구)?)$/.exec(key);
    if (tag && (Object.hasOwn(ECO_BY, tag[1]) || J.transitRegion?.[tag[1]]?.bus != null)) {
      return { sido: tag[1], sgg: tag[2] };
    }
    const [la, lo] = g.toLL(st.pos.x, st.pos.z);
    const region = g.streamer?.korea?.detectRegion?.(la, lo);
    const units = govUnits();
    return { sido: region?.sido ?? null, sgg: units ? sggOf(units, la, lo) : region?.sigungu ?? null };
  }
  const regionSido = p => {
    if (!g.traffic?.()?.regional) return null;
    const [la, lo] = g.toLL(p.x, p.z);
    return g.streamer?.korea?.detectRegion?.(la, lo)?.sido ?? null;
  };
  const taxiFare = p => {
    const S = { base: J.fare.taxiBase, baseM: J.fare.taxiBaseM, stepM: J.fare.taxiStepM, night: J.fare.night };
    const sd = regionSido(p);
    return sd ? { ...S, ...(J.taxiRegion?.[sd] || ecoTaxi(transitAt(ECO_BY[sd])) || {}) } : S;
  };
  // 131 날씨 안내의 지역 이름: 지금 있는 시도(지도 시도 경계), 서울 안이나 모르면 서울 (날씨도 실황은 그 자리 값)
  const hereSido = () => { try { const [la, lo] = g.toLL(st.pos.x, st.pos.z); return g.streamer?.korea?.detectRegion?.(la, lo)?.sido || '서울'; } catch { return '서울'; } };
  // 지방 도시의 시내버스, 도시철도 어른 카드 요금 (J.transitRegion[시도]). 서울 모드나 표에 없는 도는 null (서울 값을 씀)
  const transitFare = (kind, sd = regionSido(st.pos)) => { return J.transitRegion?.[sd]?.[kind] ?? transitAt(ECO_BY[sd])?.[kind === 'bus' ? 'bus' : 'sub'] ?? null; };
  // 통합환승할인 (J.fare.xfer): 내린 시각부터 실제 시간 30분(21~07시 60분) 안에 다시 타면 기본운임 차액만, 4번까지. 지방은 시도 규칙(xfer.region)
  //   방금 내린 번호의 버스를 다시 타면 할인이 없다. chain인 부산은 사이에 다른 것을 탔어도 이미 탄 번호면 없다. nos: 이어진 환승에서 탄 버스 번호
  let xfer = null, rideOn = false, busLeg = null;
  const xferOf = (f, subway=false, no, sido = regionSido(st.pos)) => {
    const X = { ...J.fare.xfer, ...J.fare.xfer.region?.[sido] }, h = hourNow(), dt = xfer ? Date.now() - xfer.t : -1, win = (h >= X.night[0] || h < X.night[1] ? X.nightMin : X.min) * 6e4;
    const id = subway || no == null ? null : String(no), nos = xfer?.nos || [], same = subway ? xfer?.metro : id != null && (X.chain ? nos.includes(id) : !xfer?.metro && nos.at(-1) === id);
    const ok = dt >= 0 && dt <= win && !same && xfer.k < X.max, list = [...(ok ? nos : []), ...(id != null ? [id] : [])];
    return ok ? { n: Math.max(0, f - xfer.paid), k: xfer.k + 1, m: Math.round(dt / 6e4), base: Math.max(f, xfer.paid), f, nos: list } : { n: f, k: 0, base: f, f, nos: list };
  };
  // 서울 버스 종류별 어른 카드 요금(J.fare.busKind, 서울시 2023-08-12 조정: 간선, 지선 1,500, 광역 3,000, 마을 1,200원): 탈 때 온 버스 번호로.
  //   광역은 9로 시작하는 네 자리, 마을버스는 '구 이름 + 두 자리'(종로01 등). 나이 요금, 심야, 조조, 지방은 그대로 둠(단순화)
  const seoulBusFare = no => { const n = String(no ?? '').trim(), K = J.fare.busKind || {}; return /^9\d{3}$/.test(n) ? K.metro : /^[가-힣]+\d{1,2}(-\d)?$/.test(n) ? K.village : null; };
  const xferSay = x => x.k ? fmt(T.xferOn, { k: x.k, m: x.m }) : '';
  // 도시철도 거리비례 추가운임(J.fare.dist): 운임 거리 km에 대해 기본 거리를 넘은 몫을 구간마다 add원. 승차할 때 냄
  const distExtra = (km, add = 100, D = J.fare.dist) => {
    if (!D || !(km > D.base)) return 0;
    let n = 0, from = D.base;
    for (const [to, step] of D.steps) { if (km <= from) break; n += Math.ceil((Math.min(km, to) - from) / step); from = to; }
    return n * add;
  };
  // K-패스(lib/kpass.js): 탄 요금을 이달 기록에 더하고, 달이 바뀐 첫 승차 때 지난달 환급(정률형, 모두의 카드 중 큰 쪽)을 지갑에 넣는다
  const KP_KEY = 'seoulworld-rpg.kpass.v1';
  const kpRide = async (n, sido = regionSido(st.pos)) => {
    let s0 = null; try { s0 = JSON.parse(localStorage.getItem(KP_KEY)); } catch {}
    const { s, done } = kpassAdd(s0, n, hourNow(), sido ?? '서울');
    try { localStorage.setItem(KP_KEY, JSON.stringify(s)); } catch {}
    if (!done) return;
    const n0 = g.npc?.()?.life?.n, home = kpassHome(n0), r = kpassRefund(done, kpassCat(+n0?.age, done, home), home), q = await g.quests();
    if (r.won > 0 && q.addWon) { q.addWon(r.won); g.toast(fmt(globalThis.__i18n?.tr?.(T.kpass) ?? T.kpass, { k: r.n, n: r.won.toLocaleString() })); }
  };
  // 기차 운임(lib/rail-fare.js): 깃든 사람의 나이, 쉬는 날, KTX 기관사 근무
  const rider = () => ({ age: g.npc?.()?.life?.n?.age ?? null, rest: isRestDay(), crew: globalThis.__koopDuty?.role === 'ktx' });
  // 열차에 탄 때 알림: 다음 역과 종점까지의 운임. names: 앞으로 설 역 이름, stops: 그 역들의 노선 안 차례(첫째가 탄 역)
  function railTell(line, stops, names) {
    const o = rider(), w = b => railTotal([[line, stops[0], b]], o).toLocaleString();
    if (stops.length > 1) g.toast(fmt(stops.length > 2 ? T.railBoard : T.railLast, { a: names[1], n: w(stops[1]), b: names.at(-1), m: w(stops.at(-1)) }), true);
  }
  async function railExit(ticket, active) {
    const n = railTotal(ticket.rides || [], rider()) - ticket.paidExtra;
    if (n <= 0) return active();
    const all = (n + ticket.paidExtra).toLocaleString(); let left = null;
    // 돈이 모자라면 있는 만큼만 받고 내보낸다 (역 안에 갇히지 않게, 시내버스와 같은 게임적 허용)
    if (!await pay(n, fmt(T.railExit, { f: all, n: n.toLocaleString() }), active, null, null, (_, funds) => (left = funds, true), true)
      && (left == null || !await pay(left, fmt(T.railPoor, { f: all, n: left.toLocaleString() }), active, null, null, null, true))) return false;
    ticket.paidExtra += n;
    return true;
  }
  // 지방 역 개찰구에 처음 설 때 모듈과 그 도시 표를 받는다 (서울에서는 받지 않음). metroRun: 탄 역에서 내린 역까지 시각표 분
  let krMetro = null, krMetroP = null;
  const krTimes = station => { if (station?.regional) krMetroP ||= import('../journey/metro-times.js').then(m => { krMetro = m; }, () => {}); return station?.regional ? krMetro : null; };
  const krGate = (station, h, late) => krTimes(station)?.gateAt(station, h, late) || null;
  const metroRun = (from, to) => krTimes(from)?.rideMinutes(from, to) ?? null;
  function metroQuote(station, towards) {
    // The lowest rail fare is paid here, the rest at the exit (railExit). No K-Pass
    // credit or urban transfer discount on an intercity ticket.
    if (station.intercity) {
      // Crew can enter a shared station without a deposit. Non-KTX legs are still due at exit.
      const { age, crew } = rider();
      return { s: station.name, sf: crew ? 0 : railGate(age) };
    }
    const s = station.labelName ?? station.name, h = hourNow(), service = metroService(h);
    const [h0, h1x] = regionSido(st.pos) && J.subwayHKr ? J.subwayHKr.h : service.type === 'wd' ? J.subwayH : J.subwayHWe || J.subwayH;
    const nye = !Number.isInteger(globalThis.__game?.weekday) && J.subwayNye && new Date(service.noon).toISOString().slice(5, 10) === '12-31';
    const h1 = Math.max(h1x, nye ? J.subwayNye.h1 : 0, !regionSido(st.pos) && service.lunar ? J.subwayLunar?.h1 || 0 : 0);
    const hm = v => String(v % 24 | 0).padStart(2, '0') + ':' + String(Math.round(v % 1 * 60)).padStart(2, '0');
    // 서울 도시철도는 대략 05:30 첫차, 평일 01:00 막차(2022-06 연장 운행), 토, 일, 공휴일은 자정 막차 (노선,역마다 다름). 그 사이에는 개찰구가 닫혀 탈 수 없다
    // 지방 도시철도(부산, 대구, 대전, 광주)는 그 역의 실제 첫차와 막차(journey/metro-times.js, 도시철도 표준데이터). 표가 오기 전이나 없는 역은 위 어림
    const face = towards?.regional && krTimes(station)?.platformAt(station, towards, h, nye ? J.subwayNye.h1 : 0);
    const kr = face || krGate(station, h, nye ? J.subwayNye.h1 : 0);
    if (kr ? kr.shut : h >= h1 - 24 && h < h0) return { closed: fmt(T.subwayOff, { a: hm(kr ? kr.first / 60 : h0), b: hm(kr ? kr.last / 60 : h1) }) };
    // 조조할인: 오전 6시 30분 전 승차는 기본운임 20 % 할인 (지하철 1,550원 -> 1,240원, 2025-06-28). 첫 승차 여부는 따지지 않는 단순화
    // 지방 도시철도는 그 시도 요금 (조조할인은 수도권 제도라 뺌), 구간 요금이 있는 곳(J.fare.distRegion)은 내릴 때 2구간 차액
    const rf = transitFare('subway'), af = ageFare('subway'), ez = !af && rf == null && h < J.earlyH, xs = xferOf(af ? af.n : ez ? J.fare.early.subway : rf ?? J.fare.subway,true), sf = xs.n;
    const D = rf != null ? J.fare.distRegion?.[regionSido(st.pos)] : J.fare.dist;
    const add = !D ? 0 : !af ? D.add?.adult : af.n === 0 ? 0 : af.cat === 'child' ? D.add?.child : D.add?.youth;
    return { s, sf, xs, D, add, hint:xferSay(xs) || (af ? af.say : ez ? T.early : '') };
  }
  async function metroEnter(station, active) {
    const { closed, s, sf, xs, D, add } = metroQuote(station);
    if (closed) { g.toast(closed); return null; }
    const receipt = fmt(T.gate, { n:sf.toLocaleString(), s });
    if (station.intercity) {
      return await pay(sf, receipt, active) ? { origin:station, paidExtra:sf } : null;
    }
    if (!await pay(sf, receipt, active)) return null;
    kpRide(sf);
    // 내리는 개찰구에서 환승 시간을 다시 잰다(metroExit). 개찰구를 거치지 않고 끝난 여행은 탄 시각 그대로
    const leg = xfer = { t:Date.now(), paid:xs.base, k:xs.k, metro:true, nos:xs.nos };
    return { origin:station, D, add, paidExtra:0, leg };
  }
  // 시내버스 요금: 서울은 노선 종류, 심야, 조조할인, 지방은 시도와 시군 요금, 환승할인과 나이 할인까지. 탈 때 문 안 단말기에서 낸다(traffic-ext/bus-boarding.js)
  function busQuote(no, stop) {
    const area = fareArea(stop), { sido, sgg } = area;
    // 지방 도시는 그 시도 시내버스 카드 요금 (서울 심야 N버스, 조조할인은 수도권 제도라 뺌). free: 시군 버스 전면 무료(fare.age.freeBus)
    const rf = transitFare('bus', sido), h = hourNow(), [n0, n1] = J.busNightH, nt = rf == null && h >= n0 && h < n1, af = ageFare(nt ? 'busNight' : 'bus', area), ez = !af && !nt && rf == null && h >= n1 && h < J.earlyH, fw = flatBusAt(J.fare.age.freeBus, sgg), free = fw === 0;
    const std = rf == null && !nt && !af && !ez && fw == null, kind = std ? seoulBusFare(no) : null;
    const xs = xferOf(free ? 0 : fw != null ? Math.min(fw, af ? af.n : fw) : af ? af.n : nt ? J.fare.busNight : ez ? J.fare.early.bus : kind || (rf ?? J.fare.bus), false, no, sido);
    return { nt, af, ez, fw, free, std, xs, fare: xs.n, sido };
  }
  async function busEnter(no, active, coach, stop) {
    // 고속, 시외, 공항버스: 거리, 나이, 시각으로 셈한 운임 { n, night }(bus-net.js coachQuote). 환승할인과 K-패스가 없다
    if (coach) { let broke = false; const ok = await pay(coach.n, fmt(coach.night ? T.coachNight : T.busBoard, { n: coach.n.toLocaleString() }), active, null, null, () => (broke = true)); if (!ok && broke) g.toast(T.busPoor); return ok || broke; }
    const { fare, xs, sido } = busQuote(no, stop); let broke = false;
    // 처음 시작한 사람은 지갑이 비어 있다. 예전처럼 탈 수는 있게 기사님이 태워 준다(게임적 허용, 환승할인과 K-패스 적립은 없음)
    if (!await pay(fare, fmt(T.busBoard, { n: fare.toLocaleString() }), active, null, null, () => (broke = true))) {
      if (broke) g.toast(T.busPoor);
      return broke;
    }
    kpRide(fare, sido); busLeg = { paid: xs.base, k: xs.k, nos: xs.nos };
    return true;
  }
  // The exit reader knows the real last stop, including after a transfer.
  async function metroExit(ticket, dest, active) {
    const { origin, D, add } = ticket;
    if (origin.intercity) return railExit(ticket, active);
    const km = ticket.metres == null ? hypot(dest.x-origin.x, dest.z-origin.z)/1000*(J.fare.dist?.k || 1) : ticket.metres/1000;
    const extra = D ? distExtra(km, add, D) - ticket.paidExtra : 0;
    if (extra > 0) {
      if (!await pay(extra, fmt(T.subExtra, { n:extra.toLocaleString(), km:Math.round(km) }), active)) return false;
      ticket.paidExtra += extra;
    } else if (!active()) return false;
    if (ticket.leg && xfer === ticket.leg) xfer.t = Date.now();
    return true;
  }
  const pay = async (n, okMsg, active, receipt, paid, short, tell) => {
    const owner = receipt && g.npc?.()?.life, claim = owner?.manual;
    const shopName = receipt && (receipt[2] || inside?.c?.name);
    let q;
    try { q = await g.quests(); } catch {}
    if (receipt && g.npc?.()?.life !== owner) return false;
    const packet = receipt?.[0] === 'conv' && inside?.room.kind === 'conv' && receipt[1].some(heatable);
    if (!q || (!q.addWon && (packet || okMsg?.startsWith('🚇')))) { g.toast(globalThis.__i18n?.tr?.(T.payUnavailable) ?? T.payUnavailable); return false; }
    if (active && !active()) return false;
    // 지갑(addWon, 휴대폰 결제와 공용)이 아직 없으면 무료로 둡니다
    if (q.addWon) {
      const funds = balance(q);
      if (funds < n && short?.(n - funds, funds)) return false;
      if (funds < n || q.addWon(-n) === false) { g.toast(fmt(T.poor, { n: n.toLocaleString() })); return false; }
    }
    if (q.addWon) { const c = inside?.c || cur; logSpend(c?.icon || (okMsg?.startsWith?.('🚌') ? '🚌' : okMsg?.startsWith?.('🚇') ? '🚇' : '💳'), shopName || c?.name || c?.label || (okMsg?.startsWith?.('🚌') || okMsg?.startsWith?.('🚇') ? T.spendTransit : ''), n); } // 최근 결제 내역: 가게 이름(카드 이용 내역처럼)
    sfx(n === J.fare.subway || n === J.fare.bus || n === J.fare.busNight || n === J.fare.early.subway || n === J.fare.early.bus || Object.values(J.transitRegion || {}).some(v => v.bus === n || v.subway === n) || okMsg?.startsWith?.('🚇') || okMsg?.startsWith?.('🚌') ? 'tap' : 'pay');
    if (okMsg) g.toast(okMsg, tell); // tell: 큰돈이라 메시지를 줄여도 보인다 (ui/messages.js)
    if (q.addWon && n > 0 && receipt) {
      if (receipt[0] === 'conv' && receipt[1].includes(umbrellaItem)) umbrella.paid();
      const G = globalThis.__game;
      const food = receipt[0] === 'mart' && unpack(G?.life?.state, G?.manifest?.worldId,
        owner ? owner.n?.uuid : 'me', receipt[3]);
      const regular = receipt[0] === inside?.c.sk && inside.c.name === shopName &&
        regularAt(G, owner, inside.c, J)?.paid(receipt[1]);
      if (food && !regular) G.life.save?.();
      if (packet) heater().paid(receipt[1]);
      paid?.('paid');
      if (packet) G?.life?.save?.();
      claim?.(receipt[0],receipt[1],shopName,n);
      const feed = globalThis.__game?.nationsim;
      if (feed && receipt[1].some(name => isMeal(receipt[0],name))) feed.observe?.('meal');
    }
    return true;
  };

  // 장면 소품(InstancedMesh, rooftop-props) 중 상호작용 가능한 슬롯
  // 이름으로 장면을 매번 뒤지지 않게 찾은 메시를 기억한다(장면에서 빠지면 다시, 못 찾으면 30번에 한 번 다시)
  const objC = new Map();
  const objNamed = (n, step = 1) => {
    let c = objC.get(n);
    if (!c || (c.m ? !c.m.parent : (c.miss += step) > 30)) objC.set(n, c = { m: g.scene.getObjectByName(n), miss: 0 });
    return c.m;
  };
  // 길에 놓인 물건: 줍고, 던지고, 발에 차인다 (loose.js)
  const loose = createLoose({ st, g, coll: g.coll, hands, find: n => (g.scene ? objNamed(n, 7) : null), T: { toss: '던지기', bin: '쓰레기통에 버리기', shoot: '슛', scored: '🏀 골인!' } });
  const cleaners = streetCleaners(g, loose, (title, sub, rows) => show(title, sub, rows, null, 'ci-cleaner'));
  const knock = createKnock({ st, g, coll: g.coll, hands }); // 가게 앞 간판, 상자, 봉투, 킥보드: 부딪히면 흔들리고 넘어진다
  if (window.__game) window.__game.loose = loose, window.__game.knock = knock, window.__game.openShop = (x, z, y) => shopFor(x, z, y, true);
  // 넘어진 간판이나 상자는 그 가게 사람이 나와 다시 세운다. 처음 넘어졌을 때 받는다 (shopkeeper.js)
  let keeper = null, keeperMod = null;
  const shopFor = (x, z, y, customer = false) => {
    const out = [], p = { x, z, y };
    shopNear(x, z, out, false, false, p);
    return shopAtFront(out, p, g.scene?.userData, isOpen, customer);
  };
  // 가게 것이 아니거나 아무도 나오지 않으면 지나가던 사람이 세운다 (npc/street-scenes.js)
  const passers = o => { g.npc?.()?.scenes?.fallen?.(o, knock); }, heard = o => { if (!keeper.fell(o)) passers(o); };
  knock.down = o => { if (!SHOP.has(o.part) || !g.THREE) passers(o); else if (keeper) heard(o); else keeperMod ||= import('./shopkeeper.js').then(m => { keeper = m.createShopkeeper({ THREE: g.THREE, st, knock, coll: g.coll, shopAt: shopFor }); if (window.__game) window.__game.shopkeeper = keeper; heard(o); }, () => { keeperMod = null; }); };
  const counters = J.slots.filter(([name]) => name === 'market-stall-awning');
  const slotNear = (x, z, out) => {
    const h = hourNow();
    streetPropsNear(J.slots, objNamed, x, z, out, h, st.pos.y);
    const stalls = g.scene.userData?.myeongdongStalls?.(x,z);
    if (stalls) streetPropsNear(counters, () => stalls, x, z, out, h, st.pos.y);
  };
  // 실제 상호 간판(signs.js userData.signInfo = [[x, z, yBottom, name, cat], ...])
  const noGlass = []; // An empty door list keeps the sign approach without taking a nearby leaf.
  const shopNear = (x, z, out, drive, stroll, probe) => {
    const R = stroll ? 22 : drive ? 14 : 5, R1 = R + 1;
    for (const grp of g.streamer.root?.children || []) for (const o of grp.children) if (o.userData.signInfo) shopsOn(o.userData.signInfo, false);
    // 자료에 상호가 없어 업종만 적은 간판(props-ext/shop-words.js: 국밥, 커피 ...)도 같은 가게로 연다
    if (!stroll) shopsOn(globalThis.__floorSigns?.shops || [], true);
    function shopsOn(info, word) {
      for (const s of info) {
        const dx = s[0] - x, dz = s[1] - z;
        if (dx > R1 || dx < -R1 || dz > R1 || dz < -R1) continue; // far signs only (a box 1 m wider than the circle), the distance test below decides
        const d = hypot(dx, dz);
        // Ground signs can sit directly below a roof stop. Meal searches use the walker's location.
        const signY = s.entryY ?? s[2], dy = signY - (probe ? probe.y : st.pos.y);
        if (d > R || dy > 7 || (stroll ? s[7] !== 1 : dy < -7)) continue;
        if (probe && s[7] != null && s[7] !== 1) continue;
        const { kind, k, icon, verb } = tradeOf(s);
        if (drive && !J.drive.includes(kind)) continue;
        if (word && k === 'info') continue;
        const clockId = shopHours.signClockId(s);
        if (stroll) {
          const room = J.rooms[k];
          if ((room === 'rest' || room === 'cafe') && isOpen(k, {clockId}))
            out.push({name:s[3],sk:k,x:s[0],z:s[1],d,nx:s[5],nz:s[6],clockId});
          continue;
        }
        // An upper tenant may share a registered entrance. Without one,
        // its sign must never commandeer a ground-floor shop's glass.
        const doors = !drive && s[7] >= 1 ? g.scene?.userData?.shopEntrances?.get(s) : undefined;
        const entrance = !probe && s[7] === 1 && doors ? atShopDoor(doors, st.pos) : undefined;
        const shop = { kind: 'shop', sk: k, clockId, x: s[0], z: s[1], d, r: drive ? 14 : 5, name: s[3], word, cat: s[4], signY, nx: s[5], nz: s[6], entrance, icon: k === 'info' ? '🏬' : icon, label: s[3] + ' ' + (k === 'info' ? T.info : verb) };
        if (s[7] === 1) shop.groundFloor = true;
        if (Number.isFinite(s.floorY)) shop.floorY = s.floorY;
        // The handle controls selection. A press farther back still uses this tenant's glass.
        if (doors) shop.doors = doors;
        else if (!drive && s[7] > 1) shop.doors = noGlass;
        out.push(shop);
      }
    }
  };
  // 정류장,신호는 서울 전체(수천 개)라 64m 칸 격자로 둘레 3x3 칸만 본다. 목록 길이가 바뀌면(전국 교통이 신호를 더함) 다시 만든다.
  const gridC = {};
  const near64 = (A, k, x, z, xz) => {
    if (!A?.length) return [];
    let c = gridC[k];
    if (!c || c.A !== A || c.n !== A.length) {
      c = gridC[k] = { A, n: A.length, m: new Map() };
      for (const a of A) { const [ax, az] = xz(a), key = Math.floor(ax / 64) * 65536 + Math.floor(az / 64), l = c.m.get(key); l ? l.push(a) : c.m.set(key, [a]); }
    }
    const out = [], gx = Math.floor(x / 64), gz = Math.floor(z / 64);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = c.m.get((gx + a) * 65536 + gz + b); if (l) out.push(...l); }
    return out;
  };
  const transitNear = (x, z, out) => {
    const sw = g.subway()?.getNearestStation?.(x, z, 14);
    if (sw && !g.subway().walkable) out.push({ kind: 'subway', x, z, d: sw.dist, r: 14, s: sw.station, icon: '🚇', label: fmt(T.tmAt || T.subway, { s: sw.station.labelName ?? sw.station.name }) }); // 동사가 앞: 좁은 폰에서 말줄임은 역 이름 쪽
    const tr = g.traffic(), G = tr?.graph;
    for (const b of near64(G?.busStops, 'bs', x, z, b => [b.x, b.z])) {
      const d = hypot(b.x - x, b.z - z);
      if (d < 9) out.push({ kind: 'bus', x: b.x, z: b.z, d, r: 9, s: b, icon: '🚏', label: fmt(T.busStop, { s: b.name }) });
    }
    for (const L of near64(G?.lights, 'lt', x, z, L => [L[0], L[1]])) {
      const d = hypot(L[0] - x, L[1] - z), R = (L[7] || 12) * 0.5 + 7;
      if (d < R && d > R - 9) out.push({ kind: 'cross', x, z, d: 6 + (R - d) * 0.1, r: R, L, icon: '🚦', label: T.cross, low: 1 });
    }
  };
  // 전기차를 몰고 충전소(traffic-ext/fuel-stations.js 지방 OSM 충전 칸) 12 m 안: 급속충전(J.evCharge, 배터리는 app-ext/fleet.js BATT)
  const evNear = (x, z, out) => {
    const c = st.car, E = J.evCharge; if (!E || !c) return;
    // 내연기관 차: 고속도로 휴게소에는 주유소도 있다(휴게소 주유소, 값은 그 시도 평균으로 둠, 추정). 가게 간판 주유소와 같은 메뉴
    if (!c.ev) { const r = restEv(g.scene?.userData?.restLots, x, z); if (r) out.push({ kind: 'shop', sk: 'fuel', x: r.x, z: r.z, d: r.d, r: r.d + 1, name: T.restFuel, cat: 4, icon: '⛽', label: T.restFuel + ' ' + (shopRe.find(([k]) => k === 'fuel')?.[3] ?? '') }); return; }
    const b = globalThis.__game?.fuelStationsOsm?.evNear?.(x, z, 12) || restEv(g.scene?.userData?.restLots, x, z)
      || groundEv(g, x, z, 12, c.pos.y);
    if (!b) return;
    const { kW, p } = b.bays >= 3 ? E.fast : E.std;
    const run = b.pad ? () => {
      const before = c.batt;
      const active = () => st.mode === 'drive' && st.car === c && c.ev && c.batt === before
        && groundEv(g, c.pos.x, c.pos.z, 12, c.pos.y)?.pad === b.pad;
      if (charging || !active()) return Promise.resolve(false);
      charging = true;
      return evCharge(kW, p, .8, active).finally(() => { charging = false; });
    } : () => evCharge(kW, p);
    out.push({ kind: 'ev', x: b.x, z: b.z, d: b.d, r: b.rest ? b.d + 1 : 12, icon: '🔌', name: T.evName, label: fmt(T.evAt, { kw: kW }), run });
  };
  // 비행기, 헬기: 공항에서 급유와 정비, 다른 곳에서는 급유차(./air-service.js)
  const airNear = out => {
    qRef ??= (g.quests().then(q => { qRef = q; }).catch(() => {}), 0);
    const c = st.car, s = services(c, qRef?.addWon ? balance(qRef) : Infinity)[0]; if (!s) return;
    const ship = c.vid === 'fishing_boat', fuel = s.kind === 'fuel', n = Math.round(s.amount).toLocaleString();
    const label = fmt(T[(fuel ? s.field ? 'airFuel' : ship ? 'seaTruck' : 'airTruck' : ship ? 'seaFix' : 'airFix') + (s.won ? '' : 'Free')], { l: n, w: s.won.toLocaleString() });
    out.push({ kind: 'air' + s.kind, x: c.pos.x, z: c.pos.z, d: 0, r: 9, icon: fuel ? '⛽' : '🔧', name: s.field?.name || (ship ? T.seaName : T.airTruckName), label, run: () => pay(s.won).then(ok => {
      if (!ok) return false;
      if (fuel) {
        c.fuel = Math.min(c.tank, c.fuel + s.amount);
        try { const K = 'seoulworld-rpg.fuel-by.v1', o = JSON.parse(localStorage.getItem(K) || '{}') || {}; o[c.vid] = +c.fuel.toFixed(2); localStorage.setItem(K, JSON.stringify(o)); } catch {}
        g.toast(fmt(ship ? T.seaFuelDone : T.airFuelDone, { l: n, p: Math.round(c.fuel / c.tank * 100) })); pop('⛽');
      } else { c.hp = Math.min(100, (c.hp ?? 100) + s.amount); g.toast(fmt(ship ? T.seaFixDone : T.airFixDone, { p: Math.round(c.hp) })); pop('🔧'); }
      return true;
    }) });
  };
  let charging = false;
  const evCharge = (kW, p, fast = 0.8, active) => {
    const c = st.car, cap = c?.cap ?? 80, b = Number.isFinite(c?.batt) ? c.batt : cap * fast, need = cap * fast - b, B = Math.round(fast * 100);
    if (!c) return Promise.resolve(false);
    if (need < 1) { g.toast(fmt(T.evFull, { b: B })); return Promise.resolve(false); }
    const w = Math.round(need * p / 10) * 10;
    return pay(w, undefined, active).then(ok => {
      if (!ok) return false;
      c.batt = b + need; try { const K = 'seoulworld-rpg.batt-by.v1', o = JSON.parse(localStorage.getItem(K) || '{}') || {}; o[c.vid || 'suv_ev'] = +c.batt.toFixed(2); localStorage.setItem(K, JSON.stringify(o)); } catch {}
      const kq = Math.min(kW, c.maxKW || kW); /* 차가 받는 최대 출력(app-ext/fleet.js BATT_BY)이 충전기보다 낮으면 그만큼 느림 */ g.toast(fmt(T.evDone, { k: need.toFixed(1), m: Math.max(1, Math.round(need / kq * 60)), kw: kq, p: p.toLocaleString(), b: B })); pop('🔌'); return true;
    });
  };
  // 옥상 정차점이 없는 일반 건물은 기존대로 층고를 3m로 추정한다.
  const liftNear = (x, z, out) => {
    const gy = st.pos.y;
    // 엘리베이터로 올라온 옥상이면 내려가기
    if (liftBack && gy > g.heightAt(x, z) + 8) {
      if (hypot(liftBack.x - x, liftBack.z - z) < 70) out.push({ kind: 'down', x, z, d: 4, r: 5, icon: '🛗', label: T.liftDown, low: 1 });
      return;
    }
    if (gy > g.heightAt(x, z) + 1) return;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, dx = Math.sin(a), dz = Math.cos(a);
      const px = x + dx * 1.6, pz = z + dz * 1.6, stop = roofStop(g.coll, px, pz, gy);
      if (!stop) continue;
      if (stop.x == null) {
        const ix = x + dx * 4, iz = z + dz * 4;
        const inner = Math.abs(g.coll.roofAt(ix, iz, Infinity) - stop.top) < 0.5;
        stop.x = inner ? ix : px;
        stop.z = inner ? iz : pz;
      }
      out.push({ kind: 'lift', ...stop, from: [x, z], d: 3, r: 4, icon: '🛗', label: fmt(T.lift, { n: stop.n }), low: 1 });
      return;
    }
  };
  // 고속도로 휴게소 건물 앞 차양 아래: 먹거리 매장(J.menu.restFood, 한국도로공사 2026-08 주요 메뉴 평균값, 전국 같은 값). 24시간으로 둠(추정)
  const restFoodNear = (x, z, out) => { const r = restFront(g.scene?.userData?.restLots, x, z); if (r) out.push({ kind: 'restFood', x: r.x, z: r.z, d: r.d, r: 9, icon: '🥮', label: T.restFood }); };
  // 걸어서 닿는 어선: 타고 몰 수 있다(app-ext/fleet-boat.js)
  const boatNear = (x, z, out) => { const b = globalThis.__game?.fleet?.boatNear?.(); if (b && !b.aboard) out.push({ kind: 'boat', x: b.x, z: b.z, d: Math.min(b.d, 3), r: 9, icon: '🚤', name: T.seaName, label: T.seaBoard, run: () => { globalThis.__game?.toggleCar?.(); return Promise.resolve(true); } }); };
  // 배 위의 자리(traffic-ext/moving-solids.js 의 b.spots): 키, 의자, 매표 등
  const spot = {}, deckNear = (x, z, out) => {
    const S = g.coll?.solids; if (!S) return;
    for (const b of S.list) if (b.on && b.spots && hypot(x - b.x, z - b.z) < b.reach + 2) for (const s of b.spots) {
      S.place(b, s.at, spot); const d = hypot(x - spot.x, z - spot.z);
      if (d < (s.r || 1.2) && Math.abs(st.pos.y - spot.y) < 1.3) out.push({ kind: 'deck', x: spot.x, z: spot.z, d, r: s.r || 1.2, icon: s.icon, name: s.name, label: s.label, run: () => Promise.resolve(s.run()).then(() => true) });
    }
  };
  function homeNear(x, z, out) {
    const world = globalThis.__game;
    if (world?.st === st) world.life?.nearHomes?.(x, z, out);
  }
  providers.push({ near: deckNear }, { near: boatNear }, { near: slotNear }, { near: shopNear }, { near: transitNear }, { near: liftNear }, { near: restFoodNear }, { near: loose.near }, cleaners, { near: knock.near }, { near: homeNear });

  // Sample the road where the player would board. A bridge can cross
  // directly over the walking path. Use the same step as surfaceAt.
  const canHail = p => {
    const r = g.streamer.nearestRoad(p.x, p.z, 9);
    if (!r) return false;
    const y = g.coll?.roadAt?.(r.x, r.z, Infinity, p.y);
    return !Number.isFinite(y) || Math.abs(y - p.y) <= 2.8;
  };

  let lastPh = null, qRef = null;
  // A visit clears its prompt immediately. The hand button and the city
  // scan at different rates. Don't hand that gap to a parked car, even
  // when the wallet declines the purchase before the next frame.
  let checking;
  function holdOffer() {
    const same = visitor({ G: () => g }), { x, z } = st.pos, trip = st.activityTrip;
    checking = () => same() && st.activityTrip === trip && st.mode === 'walk' &&
      !st.seat && !inside && !st.home?.active && hypot(st.pos.x - x, st.pos.z - z) < 1;
  }
  // Homes and halls share street coordinates. A prompt belongs to the
  // room that offered it, even between the door crossing and the next scan.
  const activeHome = () => st.home?.active ? st.home : null;
  let scannedHome = null;
  function scan(home) {
    checking = null;
    if (entering || leaving) return;
    if (home !== scannedHome) { held = null; cancelHomePress(); scannedHome = home; }
    const outside = !home && !inside;
    if (seatAt && !open) seatAt.waitScan = false;
    const p = st.pos, out = [];
    // 주문창을 닫거나 한 발 물러나도 같은 방문이다.
    if (stallVisit && hypot(p.x-stallVisit.x,p.z-stallVisit.z)>5) stallVisit = null;
    if (home) { if (!open) home.near(out); } // 우리 집 3D 실내(public/home): 가구 후보만
    else if (inside) {
      if (till?.busy) { out.push({ kind: 'till', d: -9, r: 1, low: -9, icon: till.prompt?.icon, label: till.prompt?.label || '', run: till.press }); held = null; }
      else if (!open && !seatAt) { inside.near(out); atCounter(out); }
      if (seatAt && till?.order?.ready) out.push({ kind: 'pickup', d: -1, r: 1, icon: '☕', label: T.pickupGo, run: stand });
      // 실내 자리에 앉으면 그 자리에서 주문(식당 밥, 카페 음료), PC 게임, 미용실 머리하기
      const rk = inside.room.kind, c = inside.c;
      if (rk === 'conv') atWindow(out);
      if (!open && seatAt && rk === 'book') out.push({ kind: 'read', d: 0, r: 1, icon: '📖', label: T.seatRead });
      if (!open && hairDue?.shop === c.name && rk === 'hair' && inSalonChair()) out.push({ kind: 'hairdo', d: -1, r: 1, icon: '💇', label: T.salonGo, run: hairGo });
      else if (!open && seatAt && !seatAt.lean && /^(rest|cafe|pc|hair)$/.test(rk) && (rk !== 'hair' || inSalonChair())) {
        const paired = !!(T.seatOrderTalk && inside.people?.tableTalk?.(true));
        const label = rk === 'pc' ? T.seatPc : rk === 'hair' ? T.seatHair : paired ? T.seatOrderTalk : T.seatOrder;
        out.push({ kind: 'shop', sk: c.sk, clockId: c.clockId, name: c.name, cat: c.cat, x: c.x, z: c.z, word: c.word, inRoom: 1, d: 0, r: 1, icon: c.icon, label, paired });
      }
    }
    else if (st.mode === 'drive' && !open && st.car) { if (globalThis.__game?.fleet?.isAircraft || globalThis.__game?.fleet?.isBoat) { airNear(out); if (globalThis.__game.fleet.isBoat && !st.car.wrecked) out.push({ kind: 'helm', x: st.car.pos.x, z: st.car.pos.z, d: 1, r: 9, icon: '🚶', name: T.seaName, label: T.seaWalk, run: () => Promise.resolve(globalThis.__game.fleet.leaveHelm()) }); } else { shopNear(st.car.pos.x, st.car.pos.z, out, 1); evNear(st.car.pos.x, st.car.pos.z, out); } }
    if (outside && st.mode === 'walk' && !g.traffic()?.riding && !open && !seatAt) {
      for (const pr of providers) try { pr.near(p.x, p.z, out); } catch {}
      // 아무것도 없을 때만 길가 택시. 가장 싼 요금도 못 내거나 역 안내가 떠 있으면(같은 E 키) 띄우지 않는다
      qRef ??= (g.quests().then(q => { qRef = q; }).catch(() => {}), 0);
      const broke = !qRef || (qRef.addWon && balance(qRef) < J.fare.taxiBase), metro = D.getElementById('seoul-metro-prompt')?.style.display === 'block';
      if (!out.length && !broke && !metro && canHail(p)) out.push({ kind: 'taxi', x: p.x, z: p.z, d: 8, r: 9, icon: '🚕', label: T.taxi, low: 2 });
    }
    out.sort((a, b) => (a.low || 0) - (b.low || 0) || a.d - b.d);
    // 14차 비평: 지금 할 일의 목표 가게 앞에서는 그 가게가 E를 먼저 받고, 옥상 엘리베이터는 띄우지 않는다
    //   (목표 앞에서 E가 엘리베이터 14번 중 4번, 카페 목표에서 옆 버거집 1번)
    //   목표 가게 간판은 9 m 안이면 잡는다 (보도 쪽 서는 자리가 벽에 밀려 몇 m 어긋나도)
    // 16차: 간판 없는 목록 가게 자리가 건물 안이면(큰 건물 한가운데, 순간이동은 건물 밖으로 밀어냄) 그 건물 둘레 24 m 안에서 받는다
    const inB = (x, z) => { const r = g.coll?.roofAt?.(x, z, Infinity); return Number.isFinite(r) && r > (p.y || 0) + 3; };
    const lg = outside && st.mode === 'walk' && !open && g.npc?.()?.life?.goal, lin = lg?.shop && lg.sx == null && inB(lg.x, lg.z), gR = lin ? 24 : 9, ng = lg?.shop && hypot(lg.x - p.x, lg.z - p.z) < gR + 3;
    let gs = ng && out.find(c => c.kind === 'shop' && c.name === lg.name && c.d <= c.r);
    if (ng && !gs && lg.sx != null) { const o2 = []; shopNear(lg.sx, lg.sz, o2); gs = o2.find(c => c.name === lg.name && hypot(c.x - lg.sx, c.z - lg.sz) < .5); if (gs) { gs.d = hypot(gs.x - p.x, gs.z - p.z); gs.r = 9; if (gs.d > 9) gs = null; else out.push(gs); } }
    // 15차 비평: 순간이동 직후처럼 목표 가게 간판 메시가 아직 없으면(느린 기기는 20초 넘게 걸림) 목표가 기억하는 간판 자리(간판 전이면 가게 목록 자리)로 E를 받는다
    const gx = lg?.sx ?? lg?.x, gz = lg?.sz ?? lg?.z;
    // A remembered street goal has no elevation and cannot establish a shop on a roof.
    if (ng && !gs && lg.cat != null && hypot(gx - p.x, gz - p.z) <= gR && !out.some(c => c.kind === 'down')) {
      const e = shopRe.find(r => r[0] === lg.shop) || shopRe.at(-1);
      out.push(gs = { kind: 'shop', sk: lg.shop, clockId: lg.clockId, x: gx, z: gz, d: hypot(gx - p.x, gz - p.z), r: gR, name: lg.name, cat: lg.cat, icon: e[2], label: lg.name + ' ' + e[3] });
    }
    // 15차 비평: 목표 가게 앞에서 택시 승강장이 E를 가져갔다 (20번 중 2번). 엘리베이터처럼 택시도 띄우지 않는다
    if (lg?.shop && hypot(lg.x - p.x, lg.z - p.z) < gR + 3) for (let i = out.length; i--;) if (out[i].kind === 'lift' || out[i].kind === 'taxi') out.splice(i, 1);
    cur = gs || out.find(c => c.d <= c.r) || null;
    // 붙는 안내: 보던 대상(같은 종류, 같은 문구)이 아직 닿는 거리면 더 가까운 같은 급 대상이 잠깐 끼어도 바꾸지 않는다.
    //   가게 표지 목록이 한 번 비어 택시 안내로 바뀌던 깜빡임도, 1.5m 안에 서 있으면 1.5초 동안은 보던 가게를 지킨다.
    const now = performance.now(), keep = held && out.find(c => c.kind === held.c.kind && c.label === held.c.label && c.homeId === held.c.homeId && c.d <= c.r * 1.25);
    // A fixed 55 cm dead band can make another floor permanently
    // unreachable when the two signs project less than 55 cm apart.
    const nearer = keep && cur && (inside
      ? keep.kind === 'seat' && cur.kind === 'seat' || keep.kind === 'exit' && cur.kind !== 'exit' || cur.kind === 'exit' && cur.d + .3 < keep.d
      : (keep.kind === 'shop' || keep.kind === 'street') && (cur.kind === 'shop' || cur.kind === 'street') &&
        cur.d + Math.min(.55, .2*hypot(cur.x-keep.x,cur.z-keep.z)) < keep.d);
    if (gs) {} else if (keep && !nearer && (keep.low || 0) <= (cur?.low || 0)) cur = keep;
    else if (held && !keep && outside && (cur?.low > 0 || !cur) && held.c.kind === 'shop' && now - held.t < 1500 && hypot(p.x - held.x, p.y - held.y, p.z - held.z) < 1.5) cur = held.c;
    // Signs at one entrance can be staggered by less than a walker's width.
    // At the wall take the lowest board. Step back to reach the upper ones.
    // Keep the original anchors for goals, companions and receipts.
    if (outside && !gs && st.mode === 'walk' && cur?.kind === 'shop' && cur.signY != null && out.length > 1) {
      let stack;
      for (const c of out) {
        if (c.kind !== 'shop' || c.signY == null || c.signY === cur.signY) continue;
        // Keep exact stacks even on old signs without normals. For offset
        // boards require the same facade and a separate row of lettering.
        if (c.x === cur.x && c.z === cur.z ||
            c.nx * cur.nx + c.nz * cur.nz > .98 && Math.abs(c.signY - cur.signY) >= .5 &&
            hypot(c.x - cur.x, c.z - cur.z) <= .25) (stack ??= [cur]).push(c);
      }
      if (stack) {
        stack.sort((a, b) => a.signY - b.signY);
        // Leave the first metre at the doorway. Split the remaining
        // reach evenly, with 15 cm of hysteresis at each boundary.
        const step = (cur.r - 1) / stack.length, d = stack[0].d - 1, i = stack.indexOf(keep);
        if (i >= 0 && d >= i * step - .15 && d <= (i + 1) * step + .15) cur = keep;
        else cur = stack[Math.max(0, Math.min(stack.length - 1, Math.floor(d / step)))];
      }
    }
    // An upstairs sign can be nearer than the ground-floor door. A
    // walking pair only takes priority when both are safely at that door.
    const walker = outside && cur?.kind === 'shop' && g.npc()?.life?.lastWalk;
    const doorStop = walker && !walker.entered && walker.shop;
    let pair = doorStop && out.find(c => c.kind === 'shop' && c.name === doorStop.name &&
      c.x === doorStop.x && c.z === doorStop.z && c.d <= c.r && g.npc()?.takeCompanion?.(c,true));
    if (pair) cur = pair;
    if (st.activityTrip && !inside && !open && !seatAt) {
      try {
        const action = st.activityTrip.select(out); // also cancels a street arrival on room entry
        if (outside && action) { if (pair !== action) pair = null; cur = action; cur.activity = true; }
      }
      catch (err) { st.activityTrip = null; console.warn('[activity]', err); }
    }
    if (cur && (!held || held.c !== cur || keep)) held = { c: cur, t: cur === held?.c ? held.t : now, x: p.x, y: p.y, z: p.z }; else if (!cur) held = null;
    if (keep) held.t = now;
    // Right at the handle the ground-floor tenant wins over a closer
    // board. Leave the normal choice in held for the walk back out.
    if (outside && !gs && !pair && st.mode === 'walk' && cur?.kind === 'shop') {
      const front = out.find(c => c.kind === 'shop' && c.entrance && c.d <= c.r && J.rooms[c.sk] && !shopLimit(c.sk) && isOpen(c.sk, c));
      if (front) cur = front;
    }
    // 걷는 NPC가 바로 옆이면 낮은 우선순위(택시,보행자 버튼)는 NPC 대화에 양보
    const n = g.npc()?.nearest;
    if (cur?.low > 0 && n && hypot(n.x - p.x, n.z - p.z) < 3) cur = null;
    // The dock already has a free exit. Keep the key binding and show
    // the prompt if the dock is folded or the bill needs to be visible.
    const duplicate = cur?.kind === 'exit' && cur.label === T.exit &&
      D.getElementById('ci-ui')?.classList.contains('mini') === false;
    const door = cur?.kind === 'shop' && !inside && J.rooms[cur.sk];
    const action = door && (shopLimit(cur.sk) ? T.info : isOpen(cur.sk, cur) ? (pair ? T.enterTogether : T.enterShop) : T.shopHours);
    const familiar = cur?.central && T.stallAgain && stallOrder(cur, g.npc?.()?.life, true);
    const ph = !cur || duplicate || cur.kind === 'till' && !cur.label ? '' : cur.kind === 'home'
      ? '<kbd>E</kbd><span>' + esc(cur.label.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '')) + '</span>'
      : '<kbd>E</kbd>' + cur.icon + ' ' + (door
      ? '<span data-ps data-ko data-n="' + esc(cur.name) + '">' + esc(cur.name) + '</span> <strong>' + esc(action) + '</strong>' : !familiar && cur.kind === 'shop' && cur.label.startsWith(cur.name + ' ') ? '<span data-ps data-ko data-n="' + esc(cur.name) + '">' + esc(cur.name) + '</span> <span>' + esc(cur.label.slice(cur.name.length + 1)) + '</span>' : esc(familiar || cur.label)); // 17차: 가게 이름과 동사를 따로 옮긴다 ('🏬 타임커넥트 정보 보기'). 29차: data-n 원래 이름 (F 단추가 같은 읽기를 쓴다, public/ui/nearby.js caption)
    if (ph !== lastPh) {
      lastPh = ph;
      prompt.classList.toggle('ci-store', !!door);
      prompt.classList.toggle('ci-family', cur?.icon === '👪');
      prompt.classList.toggle('ci-table', !!cur?.paired);
      prompt.style.display = ph ? 'block' : 'none';
      if (ph) prompt.innerHTML = ph;
    }
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');

  // 공용 패널: 제목, 부제, 버튼 목록, 링크
  let openAt = null; // 창을 연 자리: 순간이동이나 탈것으로 멀리(40 m) 가면 창을 닫는다 (택시 목록이 다른 동네까지 따라오던 것)
  async function show(title, sub, rows, link, cardClass = '') {
    open = true; openAt = [st.pos.x, st.pos.z]; panel.innerHTML = ''; panel.classList.remove('ci-side');
    const card = el('div', cardClass ? 'ci-card ' + cardClass : 'ci-card', null, panel), hd = el('div', 'ci-hd', null, card);
    el('b', null, title, hd);
    const bal = el('span', 'ci-bal', '', hd);
    g.quests().then(q => { bal.textContent = fmt(T.bal, { n: balance(q).toLocaleString() }); });
    if (sub) for (const t of [].concat(sub)) el('p', 'ci-sub', t, card); // 여러 줄은 배열로: 줄마다 따로 번역된다
    const list = el('div', 'ci-list', null, card);
    // A priced choice can be reviewed before paying. Free actions still run immediately.
    const confirm = el('button', 'ci-confirm', '', card);
    confirm.hidden = true;
    let busy = false;
    for (const [txt, price, fn, ask] of rows) {
      const b = el('button', 'ci-row', null, list);
      el('span', null, txt, b); if (price != null) el('em', null, typeof price === 'number' ? won(price) : price, b);
      const run = async () => {
        // 같은 결제창에서 연속 터치해도 한 번만 처리한다. 기다리는 동안 닫힌 창은 다시 열지 않는다.
        if (busy || !card.parentNode) return;
        busy = true;
        try {
          const ok = await fn();
          if (card.parentNode) { if (ok !== false) close(); else show(title, sub, rows, link, cardClass); }
        } finally { busy = false; }
      };
      if (typeof price === 'number' && price > 0) {
        b.setAttribute('aria-pressed', 'false');
        b.onclick = () => {
          for (const row of list.querySelectorAll('[aria-pressed]')) row.setAttribute('aria-pressed', String(row === b));
          confirm.hidden = false;
          confirm.textContent = ask || won(price) + ' 결제하기';
          confirm.onclick = run;
        };
      } else b.onclick = run;
    }
    const ft = el('div', 'ci-ft', null, card);
    ft.append(confirm);
    if (link) el('button', 'ci-info', T.naver, ft).onclick = () => placeInfo(link, title);
    el('button', 'ci-x', T.close, ft).onclick = close;
    D.exitPointerLock?.();
  }
  function close() {
    panel.classList.remove('ci-song-list', 'ci-side'); open = false; panel.innerHTML = ''; panel.style.display = ''; closeInfo();
    // The menu hid the chair's action. A repeat press in this gap must
    // not stand the diner up and cancel an unserved order.
    if (inside && seatAt) { seatAt.waitScan = true; scanT = 0; }
  }
  // Same order as the minimap and NPCs. A free walk keeps ticking within a sky preset.
  const hourNow = () => {
    const game = globalThis.__game, fixed = game?.hour;
    if (fixed != null && +fixed >= 0) return +fixed % 24;
    const sim = g.npc?.()?.simH;
    const h = Number.isFinite(sim) ? sim : typeof game?.clockH === 'function' ? game.clockH() : game?.clockH;
    return Number.isFinite(h) && h >= 0 ? h % 24 : J.todH[g.env.tod] ?? 12;
  };
  // 택시 도로 속도(km/h): 쉬는 날(토, 일, 공휴일)이면 휴일 값, 평일이면 출퇴근 시간대 값 또는 평일 평균 (J.taxiSpeed)
  const taxiKmh = (h, core = false) => roadKmh(J.taxiSpeed, h, Date.now(), core); /* lib/shop-hours.js roadKmh: 휴일, 출퇴근, 여름 휴가 절정 */
  // 요일마다 다른 업종(은행, 의원, 약국 등)은 lib/shop-hours.js가 openDay에서 고른다
  // 학원은 시도 조례의 교습 끝 시각까지(J.acadEnd, 지방 모드의 그 시도만; 서울과 표에 없는 곳은 open.acad 그대로)
  const acadJ = k => { const e = k === 'acad' && J.acadEnd?.h?.[regionSido(st.pos)]; return e && J.open?.acad ? { ...J, open: { ...J.open, acad: [J.open.acad[0], e] } } : J; };
  const isOpen = (k, c) => isOpenAt(k, hourNow(), acadJ(k), undefined, c ? shopHours.shopClockId(c) : '');
  // 철 음식(J.season: 이름 -> [처음 달, 마지막 달], 해를 넘을 수 있음)은 그 철에만 판다. 달은 실제 KST 달
  const fluOn = (t = Date.now()) => { const F = J.flu, d = new Date(t + 9 * 36e5).toISOString().slice(0, 10); return !!F && d >= F.from && d <= F.until; };
  const wxOk = name => { const w = J.wxItem?.[name]; return !Array.isArray(w) || w.includes(shopWeather(g)?.mode); }; // 날씨 따라 내놓는 물건(J.wxItem): 비, 눈 오는 날 일회용 우산
  // 철 값은 [처음 달, 마지막 달], 날짜 ['MMDD', 'MMDD'] (크리스마스 케이크처럼 며칠만 파는 것), 또는 ['L', 앞 날, 뒤 날, 명절 번호]: 설날이나 추석(lib/kr-holidays.js LUNAR)에서 며칠 (명절 선물세트). 번호 0이면 설날만 (정월대보름은 설날 + 14일)
  const lunarNear = (t, a, b, i) => { const d = new Date(t + 9 * 36e5), y = d.getUTCFullYear(), now = Date.UTC(y, d.getUTCMonth(), d.getUTCDate()); return [y, y + 1].some(Y => (LUNAR[Y] || []).slice(i == null ? 0 : i, i == null ? 2 : i + 1).some(md => { const g = (now - Date.UTC(Y, +md.slice(0, 2) - 1, +md.slice(2))) / 864e5; return g >= a && g <= b; })); };
  // ['T', 절기, 앞 날, 뒤 날]: 그 해 절기(lib/sun-times.js termDay, 태양 황경) 날짜에서 며칠 (동지 팥죽)
  const termNear = (t, n, a, b) => { const d = new Date(t + 9 * 36e5), y = d.getUTCFullYear(), md = termDay(y, n); if (!md) return false; const g = (Date.UTC(y, d.getUTCMonth(), d.getUTCDate()) - Date.UTC(y, +md.slice(0, 2) - 1, +md.slice(2))) / 864e5; return g >= a && g <= b; };
  const inSeason = (name, t = Date.now()) => { const r = J.season?.[name]; if (!Array.isArray(r)) return true; if (r[0] === 'L') return lunarNear(t, r[1], r[2], r[3]); if (r[0] === 'T') return termNear(t, r[1], r[2], r[3]); const d = new Date(t + 9 * 36e5), m = typeof r[0] === 'string' ? String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0') : d.getUTCMonth() + 1; return r[0] <= r[1] ? m >= r[0] && m <= r[1] : m >= r[0] || m <= r[1]; };
  // 청소년보호법 (만 19세 미만, 깃든 시민의 나이): 술은 팔지 않고(J.minor.drinks), PC방, 노래방은 22시부터 9시까지 출입 금지
  const minor = () => { const a = +g.npc?.()?.life?.n?.age; return a >= 0 && a < 19; };
  const noDrink = name => !(minor() && J.minor?.drinks?.includes(name));
  // 계산대, 자리와 벽의 메뉴판에 같은 가게의 같은 지역 가격을 쓴다. 가게 좌표는 실내에서도 고정이다.
  function menuAt(c) {
    const mk = MEAL_BY[regionSido(c)] ?? 1, board = mealBoard(J, c.sk, c.name);
    const items = board && board.filter(([n]) => noDrink(n) && inSeason(n)).map(([n, pr]) => [n, mealPrice(pr, mk)]);
    return { mk, items, specialty: board && board !== J.board[c.sk] };
  }
  // 로또 6/45 (lib/lotto.js): 산 복권은 회차(추첨 시각)별로 저장, 추첨이 지난 뒤 판매점에서 당첨 확인. 등수는 실제 확률로 굴림
  const LT_KEY = 'seoulworld-rpg.lotto.v1';
  const ltGet = () => { try { const a = JSON.parse(localStorage.getItem(LT_KEY)); return Array.isArray(a) ? a : []; } catch { return []; } };
  const ltSet = a => { try { localStorage.setItem(LT_KEY, JSON.stringify(a)); } catch {} };
  const ltDay = d => { const k = new Date(d + 9 * 36e5); return (k.getUTCMonth() + 1) + '/' + k.getUTCDate(); };
  const lottoShop = (c, link) => {
    const now = Date.now(), tix = ltGet(), due = tix.filter(x => x.d <= now), wait = tix.filter(x => x.d > now), rows = [];
    if (due.length) { const n = due.reduce((a, x) => a + x.n, 0); rows.push([fmt(T.lottoCheck, { n }), null, async () => {
      ltSet(wait); let best = 0, won = 0;
      for (let i = 0; i < n; i++) { const r = lottoRank(Math.random()); if (r) { won += lottoNet(lottoPrize(r)); if (!best || r < best) best = r; } }
      if (won) { const q = await g.quests(); q.addWon?.(won); sfx('chime'); g.toast(fmt(T.lottoWin, { r: best, w: won.toLocaleString() })); } else g.toast(fmt(T.lottoLose, { n }));
      return true; }]); }
    const buyN = n => async () => {
      const t = Date.now();
      if (minor()) { g.toast(T.lottoMinor); return false; }
      if (!lottoOnSale(t)) { g.toast(T.lottoStop); return false; }
      const d = lottoDrawOf(t), a = ltGet(), had = a.filter(x => x.d === d).reduce((s, x) => s + x.n, 0);
      if ((had + n) * LOTTO.price > LOTTO.limit) { g.toast(T.lottoLimit); return false; }
      if (!await pay(n * LOTTO.price, '')) return false;
      a.push({ d, n }); ltSet(a); g.toast(fmt(T.lottoBought, { n, d: ltDay(d) })); return true;
    };
    rows.push([T.lottoBuy1, LOTTO.price, buyN(1)], [T.lottoBuy5, 5 * LOTTO.price, buyN(5)]);
    const sub = [T.lottoSub, ...(wait.length ? [fmt(T.lottoWait, { n: wait.reduce((a, x) => a + x.n, 0), d: ltDay(wait[0].d) })] : [])];
    return show(c.icon + ' ' + c.name, sub, rows, link);
  };
  // 의원, 한의원 본인부담금(lib/clinic-copay.js): 해마다 바뀌는 진찰료, 토요일, 휴일, 밤 가산, 65세 이상 정액제 구간. 생계급여로 지내는 시민은 의료급여 값
  let onAid = null; import('../god/body.js').then(m => { onAid = m.onLivelihood; }, () => {});
  const agePrice = (name, n, id) => { const p = g.npc?.()?.life?.n, who = { age: +p?.age, aid: !!p && !!onAid?.(p), h: hourNow() }, w = clinicWon(name, who) ?? rxWon(name, who) ?? cinemaWon(name, who) ?? hospitalWon(name, id, who) ?? (name === VISIT_ER ? erWon(gradeAt(id, st.pos.x, st.pos.z, g.traffic?.()?.dispatch?.bases?.('hospital')), { ...who, name: id, mild: true }) : null) ?? dentalWon(name, id, who) ?? chunaWon(name, who) ?? vaccinePrice(name, patient()) ?? postWon(name, regionSido(st.pos)); return w ?? n; };
  // 예방접종(lib/vaccine-log.js): 깃든 시민의 나이, 성별, 형편으로 대상과 값을 가른다
  const patient = () => { const p = g.npc?.()?.life?.n; return { id: rxId(), age: +p?.age, female: /여/.test(p?.sex || ''), aid: !!p && !!onAid?.(p) }; };
  const shotTold = name => { const r = vaccinePaid(name, patient()); if (r) g.toast(r.next ? fmt(globalThis.__i18n?.tr?.(T.shotNext) ?? T.shotNext, { d: r.next }) : T.shotDone, true); };
  // 국가건강검진(J.checkup, 국민건강보험공단 일반건강검진): 만 20세 이상, 2년마다 출생 연도 짝홀이 그해와 같은 사람(사무직 기준), 본인부담 없음.
  //   깃든 시민의 나이로 출생 연도를 어림(생일 모름, 단순화). 그해 받았으면 다시 안 보임
  const CK_KEY = 'seoulworld-rpg.checkup.v1', yNow = () => new Date(Date.now() + 9 * 36e5).getUTCFullYear();
  const checkOk = name => { const C = J.checkup; if (!C || name !== C.name) return true; const a = +g.npc?.()?.life?.n?.age; if (!(a >= C.minAge)) return false; let d = null; try { d = JSON.parse(localStorage.getItem(CK_KEY)); } catch {} return (yNow() - a) % 2 === yNow() % 2 && d?.[g.npc?.()?.life?.n?.uuid] !== yNow(); };
  // 의원 진료를 받으면 처방전, 약국에서 한 번 쓴다(lib/prescription.js). 누른 일의 답이라 알림 예산에 걸리지 않게 true
  const rxId = () => g.npc?.()?.life?.n?.uuid || 'me';
  const umbrellaItem = '일회용 우산', umbrella = shopUmbrella(g, J.wxItem?.[umbrellaItem], rxId);
  // 우체국 창구, 우체통(post-office.js): 부친 우편은 근무일로 세어 닿고, 등기는 배달되면 알린다
  const post = createPostOffice({ who: rxId, sido: () => regionSido(st.pos), hour: () => hourNow() % 24, say: s => g.toast(s, true), pay: (n, s) => pay(n, s, null, null, null, null, true), T });
  setInterval(post.tick, 5000)?.unref?.();
  // 도서관(library-desk.js): 빌린 책은 반납일까지 돌려준다. 늦으면 그 일수만큼 못 빌린다
  const library = createLibraryDesk({ who: rxId, say: s => g.toast(s, true), T, isOpen, showShop: c => act.shop(c) });
  setInterval(library.tick, 5000)?.unref?.();
  const checkDone = name => { if (post.sent(name)) return; shotTold(name); if (rxPaid(name, rxId())) g.toast(T.rxGot, true); if (scalePaid(name, rxId())) g.toast(T.scaleUsed, true); const left = chunaPaid(name, rxId()); if (left != null) g.toast(left ? fmt(globalThis.__i18n?.tr?.(T.chunaLeft) ?? T.chunaLeft, { n: left }) : T.chunaOut, true); if (name !== J.checkup?.name) return; try { const d = JSON.parse(localStorage.getItem(CK_KEY)) || {}; d[g.npc?.()?.life?.n?.uuid || 'me'] = yNow(); localStorage.setItem(CK_KEY, JSON.stringify(d)); } catch {} };
  // 지방 개인서비스 값(J.svcRegion.kinds: 미용, 목욕, 세탁, 노래방 등): 서울 값 x 그 시도 외식 물가 비(MEAL_BY, 추정). 공공 요금, 진료비, 물건 값은 그대로
  //   시도 표(J.svcRegion.by: 참가격 개인서비스요금 2026-07 [세탁, 숙박, 이용, 미용, 목욕])가 있으면 그 비(svcRatio), 없으면 외식 물가 비
  // 종량제 봉투: 시도 값(J.bagRegion, 참가격 공공요금 2026-07) x 묶음 장수. 서울 모드와 표에 없는 곳은 서울 값
  const bagWon = (name, n) => { const B = J.bagRegion; if (!B || name !== B.name) return n; const w = B.by?.[regionSido(st.pos)] ?? B.by?.['서울']; return w > 0 ? w * (B.n || 1) : n; };
  const svcWon = (k, n, name = '') => { if (!J.svcRegion?.kinds?.includes(k)) return n; const sd = regionSido(st.pos), r = svcRatio(J.svcRegion.by, sd, k, name) ?? MEAL_BY[sd] ?? 1; return r === 1 || !(n > 0) ? n : Math.max(500, Math.round(n * r / 100) * 100); };
  // 안전상비약(J.otcMed): 24시간 편의점만, 만 12세 미만 안 됨
  const otcOk = (name, id) => { const O = J.otcMed; if (!O?.names.includes(name)) return true; const a = +g.npc?.()?.life?.n?.age, s = hoursFor('conv', J, undefined, id); return !(a >= 0 && a < O.minAge) && (s === undefined || !!s && s[0] === 0 && s[1] >= 24); }; // 표에 시간이 없으면 24시간 편의점
  // 선불 음료와 계산대 식사도 결제한 시민이 직접 받는다.
  let serving = 0;
  function later(fx, icon, name, at, ticket) {
    const meal = fx === 'eat' || fx === 'boost', owner = g.npc?.()?.life;
    if (meal) serving++;
    setTimeout(() => {
      if (meal) serving--;
      if (meal && owner !== g.npc?.()?.life) return;
      ticket?.('served'); effect(fx, icon, name, at);
    }, 1500);
  }
  // 좌석을 쓰지 않는 명동8길의 주문. 결제와 수령이 모두 끝나야 같은 매대에서만 기억한다.
  let stallHistory, stallVisit;
  function stallOrder(c, owner, preview = false) {
    const G = globalThis.__game, world = G?.manifest?.worldId;
    if (!c.central || !world || owner && !owner.n?.uuid) return;
    const body = owner?.n?.uuid || 'me';
    const key = JSON.stringify([world, body, Math.round(c.x*10), Math.round(c.z*10)]);
    // 생활 모듈이 늦게 도착할 때도 같은 몸의 저장 칸을 쓴다.
    const store = 'seoulworld-rpg.life.v1';
    const state = () => {
      if (G.life?.state) return G.life.state;
      try { return JSON.parse(localStorage.getItem(store) || '{}'); } catch {}
    };
    const orders = sv => Array.isArray(sv?.stallOrders) ? sv.stallOrders.slice(0,4).filter(r =>
      Array.isArray(r) && r.length === 2 && typeof r[0] === 'string' && typeof r[1] === 'string') : [];
    // 안내가 보일 때 저장소를 매번 읽지 않는다. 몸이나 기록이 바뀌거나 메뉴를 열면 갱신한다.
    const source = G.life?.state ? G.life.state.stallOrders ?? null : undefined;
    if (!preview || stallHistory?.body !== body || stallHistory.world !== world || stallHistory.source !== source) {
      stallHistory = { world, body, source, list: orders(state()) };
    }
    const last = stallHistory.list.find(r => r[0] === key)?.[1];
    if (preview) {
      const label = last && J.menu.street?.some(([name]) => name === last) && inSeason(last) && wxOk(last)
        ? T.stallAgain[last] : null;
      // 첫 접근 때 기억한 주문만 인사로 이어진다. 방금 받은 음식은 다음 방문부터.
      stallVisit ||= { x:c.x, z:c.z, key, pending:!!label };
      if (stallVisit.pending && (stallVisit.key !== key || !label || g.npc?.()?.greetStall?.(c))) stallVisit.pending = false;
      return label;
    }
    return {
      last,
      ticket(dish) {
        let paid = false;
        return step => {
          if (step === 'paid') paid = true;
          if (!paid || step !== 'served' || g.npc?.()?.life !== owner || G.manifest?.worldId !== world) return;
          const sv = state();
          if (!sv || typeof sv !== 'object' || Array.isArray(sv)) return;
          sv.stallOrders = [[key,dish], ...orders(sv).filter(r => r[0] !== key)].slice(0,4);
          stallHistory = null;
          // 생활 모듈이 있으면 바로 뒤의 koop:act가 함께 저장한다.
          if (!G.life?.state) try { localStorage.setItem(store,JSON.stringify(sv)); } catch {}
        };
      }
    };
  }
  // A new purchase belongs to the same branch, body and room that offered it.
  // Check after waiting for the wallet, before taking any money. Already served
  // meals use settle(), including at closing time.
  function shopOffer(c) {
    const present = visitor({ st, G: () => g });
    const buyer = currentBuyer(), who = g.npc?.()?.life, body = who?.n?.uuid, room = inside, seat = seatAt, mode = st.mode;
    return { shop: true, check: () =>
      present() && buyer() && who === g.npc?.()?.life && body === who?.n?.uuid && inside === room && seatAt === seat && st.mode === mode &&
      (room ? room.arrival === st.tpFrom : c.r == null || hypot(st.pos.x - c.x, st.pos.z - c.z) <= c.r &&
        (c.signY == null || Math.abs(c.signY - st.pos.y) <= 7) && !g.traffic?.()?.riding) &&
      !shopLimit(c.sk) && isOpen(c.sk, c) };
  }
  function cardCheck(offer) {
    const card = panel.firstChild;
    return () => {
      if (card !== panel.firstChild) return false;
      if (offer.check()) return true;
      if (offer.shop) close();
      return false;
    };
  }
  const buy = (k, icon, id = '', kind = k, shopName, active) => (k === 'conv' && globalThis.__game?.weather?.winter
    ? [...(J.menu[k] || []), ...globalThis.__game.weather.winter.goods().filter(([n]) => !J.menu[k]?.some(([existing]) => existing === n))]
    : J.menu[k] || []).filter(([name]) => inSeason(name) && wxOk(name) && noDrink(name) && checkOk(name) && otcOk(name, id)).filter(([name]) => k !== 'dent' || dentalShown(name, rxId(), +g.npc?.()?.life?.n?.age)).filter(([name]) => k !== 'kmed' || chunaShown(name, rxId())).filter(([name]) => vaccineShown(name, patient())).filter(([name]) => k !== 'er' || !J.erInfo.day.includes(name) || outpatientOpen(hourNow(), dayType())).map(([name, n0, fx]) => [name, svcWon(k, agePrice(name, bagWon(name, n0), id), name), fx]).map(([name, n, use]) => [name, n, async () => {
    // An errand buys a packet to take home. Even a carton ordered
    // directly at the till is still sealed when it changes hands.
    const sealed = kind === 'mart' || (kind === 'conv' && inside?.room.kind === 'conv' && heatable(name));
    const fx = sealed && use === 'eat' ? null : use;
    const at = kind === 'cafe' ? seatAt : undefined, ticket = at ? inside?.people?.ticket?.(name) : active?.ticket?.(name);
    const label = kind === 'street' && shopName ? fmt(shopName, {s:name}) : shopName;
    if (fx === 'bowl') return bowlGame(n, icon, name, kind, label);
    const t = inside && (!active || active.shop) && kind === inside.c.sk && live(), r = inside;
    if (t) { // over the counter: the rest goes on without the panel
      if (t.busy) return true; if (t.pending) { g.toast(globalThis.__i18n?.tr?.(T.waitMeal) ?? T.waitMeal); return true; }
      const paid = (extra, valid, record = ticket) => pay(n + (extra || 0), fmt(T.paid, { i: icon, name, n: (n + (extra || 0)).toLocaleString() }), () => (!valid || valid()) && (!active || active.check()), [kind, [name], label, kind === 'mart' ? [[name, n]] : null], record), goods = J.shelf[r.room.kind] || r.room.kind === 'bakery';
      if (r.room.kind === 'cafe' || r.room.kind === 'ski') {
        // 계산대에서는 아직 자리가 없다. 실제 결제한 그 잔이 탁자에 놓여야 기존 자리 장부에 남는다.
        const owner = g.npc?.()?.life, id = owner?.n?.uuid, world = window.__game?.manifest?.worldId;
        const same = () => owner === g.npc?.()?.life && id === owner?.n?.uuid && world === window.__game?.manifest?.worldId;
        let charged = false;
        t.cafe({ name, price: n, dessert: /케이크|빙수/.test(name), good: r.room.kind === 'ski' && !/핫초코|커피/.test(name) ? { id: 'meal-tray', colour: null } : null,
          confirm: (current, approved) => paid(0, () => current() && inside === r && same(), () => { approved(); charged = true; }),
          taken() { if (!same()) { charged = false; return; } drank(name); effect(fx || 'eat', icon, name); },
          seated() {
            if (!charged) return;
            charged = false;
            if (inside !== r || !same()) return;
            const stamp = r.people?.ticket?.(name);
            stamp?.('paid'); stamp?.('served');
          }
        });
      } else t.sale({ items: goods ? [[name, n]] : [], sum: n, fetch: true, bagless: true,
        confirm: (extra, current, approved) => paid(extra, current, status => { approved(); ticket?.(status); })
      }).then(ok => { if (ok) { checkDone(name); drank(name); if (fx) later(fx, icon, undefined, at, ticket); } });
      return true;
    }
    const ok = await pay(n, fmt(T.paid, { i: icon, name, n: n.toLocaleString() }), active && cardCheck(active), [kind, [name], label, kind === 'mart' ? [[name, n]] : null], ticket, active?.short);
    if (ok) { checkDone(name); drank(name); }
    if (ok && fx) later(fx, icon, undefined, at, ticket);
    return ok;
  }]);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  // 자리에서 주문: 장부(tab)에 적고, 홀 직원이 와서 받아 가고 조리 뒤 가져온다(직원이 없는 가게는 잠시 뒤). 음식이 오면 먹기 효과(생활 욕구)
  // 술 마신 뒤 운전(도로교통법 44조, 혈중알코올농도 0.03 % 이상 운전 금지): 마신 뒤 J.dui.ms(실제 5분, 게임 약 3시간, 추정) 안에 차를 몰면 한 번 경고
  let drankAt = 0, duiWarned = false;
  const drank = name => { globalThis.__game?.weather?.winter?.equip?.(name); if (J.minor?.drinks?.includes(name)) { drankAt = Date.now(); duiWarned = false; } };
  const duiCheck = () => { if (drankAt && !duiWarned && st.mode === 'drive' && Date.now() - drankAt < (J.dui?.ms ?? 3e5)) { duiWarned = true; g.toast(T.duiWarn); } };
  setInterval(duiCheck, 2000)?.unref?.();
  // 음주단속 검문(traffic-ext/roadworks.js)이 묻는다: 마신 뒤 J.dui.ms 안인가
  if (globalThis.__game) globalThis.__game.drankRecent = () => !!drankAt && Date.now() - drankAt < (J.dui?.ms ?? 3e5);
  const total = (tab, received) => tab.reduce((sum, row) => sum + (received && !row.served ? 0 : row.price), 0);
  async function orderSeat(n, pr, c, offer) {
    const r = inside; if (!r || !seatAt || r.paying) return;
    const at = seatAt, ticket = r.people?.ticket?.(isMeal(c.sk, n) ? n : null);
    const card = panel.firstChild, owner = g.npc?.()?.life;
    let q;
    try { q = await g.quests(); } catch {}
    if (card !== panel.firstChild || r !== inside || seatAt !== at || r.paying || owner !== g.npc?.()?.life || !offer.check()) return;
    if (!q?.addWon) { g.toast(T.payUnavailable); return false; }
    const need = total(r.tab) + pr;
    if (balance(q) < need) { g.toast(fmt(T.poor, { n: need.toLocaleString() })); return false; }
    const row = { name: n, price: pr, ticket, served: false };
    r.pending++; r.tab.push(row); sfx('tap'); g.toast(fmt(T.ordered, { s: n }));
    const o = r.room.group.position, sx = seatAt.x - o.x, sz = seatAt.z - o.z;
    const done = (here = true) => {
      if (inside !== r || row.served || !r.tab.includes(row)) return;
      r.pending--;
      if (!here || seatAt !== at) {
        r.tab.splice(r.tab.indexOf(row), 1); g.toast(T.tabSkipped); return;
      }
      row.served = true; drank(n); ticket?.('served');
      effect('eat', c.icon, n, at);
    };
    if (!r.people?.orderFor?.(sx, sz, done)) row.timer = setTimeout(done, 9000);
  }
  // Cancel the unserved part when the diner gets up. A new seat can order
  // immediately, even at the same table. Keep every plate already received.
  function cancelUnserved(r = inside) {
    if (!r?.pending) return;
    for (const row of r.tab) if (!row.served) clearTimeout(row.timer);
    r.tab = r.tab.filter(row => row.served);
    // A final bill already explains the partial charge on the way out.
    if (r === inside) r.pending = 0;
    if (r === inside || !r.tab.length) g.toast(T.tabSkipped);
  }
  // 서빙을 기다리는 동안은 원래 몸으로 남는다. 계산대, 문 앞, 빙의가 겹쳐도 같은 정산을 기다린다.
  const bills = new Set();
  function beforeBody() {
    if (entering && !inside) entering.cancel = true;
    if (serving || inside?.pending || till?.pending || till?.busy) {
      g.toast(globalThis.__i18n?.tr?.(T.waitMeal) ?? T.waitMeal);
      return false;
    }
    if (inside?.tab.length) settle(inside);
    if (bills.size) return Promise.all(bills).then(ok => ok.every(Boolean));
  }
  function settle(r) {
    if (r.paying) return r.paying;
    if (r.pending && inside === r) { g.toast(T.waitMeal); return false; }
    const w = total(r.tab), receipt = [r.c.sk, r.tab.map(t => t.name), r.c.name];
    const bill = pay(w, fmt(r.pending ? T.tabPartial : T.tabPaid, { w: won(w) }), null, receipt, step => { for (const row of r.tab) row.ticket?.(step); }).then(ok => {
      if (ok) { r.tab.length = 0; if (inside === r) r.people?.thank?.(); }
      return ok;
    }).finally(() => { bills.delete(bill); r.paying = null; });
    bills.add(bill); return r.paying = bill;
  }
  // 혼자 사는 시민의 일과 묶음은 자정에 바뀐다. 멀티나 고정 시각에서는
  // 현실의 한국 날짜를 쓰고, 창을 다시 열어도 오늘 일한 시민을 기억한다.
  const shifts = new WeakSet(), payKey = 'seoulworld-rpg.workday.v1';
  let paidToday;
  function shift() {
    const life = g.npc?.()?.life;
    if (life?.done && globalThis.__game?.hour == null)
      return {life,day:life.done,paid:shifts.has(life.done),record:() => shifts.add(life.done)};
    const day = Math.floor((Date.now() + 9 * 36e5) / 864e5), id = life?.n?.uuid || 'me';
    if (paidToday?.day !== day) paidToday = {day,ids:[]};
    try {
      const saved = JSON.parse(localStorage.getItem(payKey));
      if (saved?.day === day && Array.isArray(saved.ids)) paidToday = saved;
    } catch {}
    return {life,day,paid:paidToday.ids.includes(id),record:() => {
      paidToday.ids.push(id);
      try { localStorage.setItem(payKey,JSON.stringify(paidToday)); } catch {}
    }};
  }
  // 인력사무소(J.dayLabor): 새벽에 일감을 받아 현장에서 하루 일하면 노임에서 소개 수수료와 고용보험을 떼고 지갑에, 시계는 일 끝 시각으로
  const EDU_KEY = 'seoulworld-rpg.safety-edu.v1', eduOk = () => { try { return localStorage.getItem(EDU_KEY) === '1'; } catch { return true; } };
  const dayLabor = (c, link) => {
    const L = J.dayLabor, offer = shift();
    const f = Math.round(L.wage * L.fee), e = Math.round(L.wage * L.ei), n = Math.floor((L.wage - f - e) / 10) * 10;
    const reason = (work,h) => {
      const age = +work.life?.n?.age;
      if (work.paid) return T.jobsPaid;
      if (age >= 0 && age < L.minAge) return T.jobsMinor;
      if (/rain|storm|snow/.test(shopWeather(g)?.mode || '')) return T.jobsRain;
      if (shopWeather(g)?.feelsC >= L.heatRest[3]) return T.jobsHeatStop; /* 체감 38도 이상(폭염중대경보 수준)은 바깥 공사를 멈춤: traffic-ext/freight.js HEAT_STOP.all과 같은 값 */
      return h >= L.h[0] && h < L.h[1] ? null : T.jobsEarly;
    };
    const why = reason(offer,hourNow());
    const rows = [[T.jobsAsk, null, () => { g.toast(why || (eduOk() ? T.jobsEarly : T.jobsEdu)); return true; }]];
    // 처음이면 건설업 기초안전보건교육(4시간)을 먼저: 이수증은 이 기기에 남김
    if (!eduOk() && !(+offer.life?.n?.age < L.minAge)) rows.push([T.jobsEduGo, null, () => { try { localStorage.setItem(EDU_KEY, '1'); } catch {} g.npc?.()?.advClock?.(L.eduMin); g.toast(T.jobsEduDone); return true; }]);
    else if (!why) rows.push([fmt(globalThis.__i18n?.tr?.(T.jobsGo) ?? T.jobsGo, { n: n.toLocaleString() }), null, async () => {
      const q = await g.quests(), work = shift(), h = hourNow();
      if (work.life !== offer.life || work.day !== offer.day) return true;
      const blocked = reason(work,h);
      if (blocked) { g.toast(blocked); return true; }
      if (!q?.addWon || q.addWon(n) === false) { g.toast(T.jobsRetry); return true; }
      work.record();
      g.npc?.()?.advClock?.(Math.round((L.back - h) * 60));
      g.toast(fmt(globalThis.__i18n?.tr?.(T.jobsDone) ?? T.jobsDone, { n: n.toLocaleString(), w: L.wage.toLocaleString(), f: f.toLocaleString(), e: e.toLocaleString() }));
      if (shopWeather(g)?.feelsC >= L.heatRest[0]) g.toast(T.jobsHeat); else if (shopWeather(g)?.feelsC <= L.coldStart[0]) g.toast(T.jobsCold); /* 한파(체감 -12도 이하): 현장 일은 9시부터(freight.js COLD_SHIFT와 같음), 끝 시각과 일당은 그대로(단순화) */ /* 폭염작업 휴식(산업안전보건기준에 관한 규칙, 2025-07-17): 체감 33도 이상이면 2시간마다 20분 쉼, 일당은 그대로 */
      return true;
    }]);
    return show(c.icon + ' ' + c.name, '', rows, link);
  };
  // 구매 뒤 효과: 머리 위로 떠오르는 그림, 걸음 빨라짐, 아바타 꾸미기, 차 수리, 노래, 사진 플래시, 영화(암전)
  function effect(fx, icon, track, at = seatAt) {
    const fr = fx === 'fuel' ? regionSido(st.pos) ?? '서울' : '', fo = fuelOf(J.fuelPrice, st.car?.vid, fr, (inside?.c || cur)?.name ?? ''), fp = fo.p, I = globalThis.__i18n, fk = J.fuelPrice.kindKo[fo.k], fkn = I?.tr?.(fk) ?? fk, fT = fo.self ? T.fuel : T.fuelFull; // 그 시도 그 연료 평균값
    const fw = fx === 'fuel' && Number.isFinite(track) ? track : J.menu.fuel[0][1]; // 가득 넣기는 낸 값(track), 아니면 메뉴 5만 원
    const hairdo = fx === 'cut' || fx === 'dye' ? fx : null; if (hairdo) fx = 'wardrobe'; // paid at the hairdresser's: interact/salon.js
    const say = fx === 'fuel' ? fmt(I?.tr?.(fT) ?? fT, { k: fkn, l: (fw / fp).toFixed(1), p: fp.toLocaleString(), r: I?.on ? I.en(fr) : fr }) : T[fx]; // 주유: 산 금액 / 시도 휘발유 평균값 = 넣은 리터
    dispatchEvent(new CustomEvent('koop:act', { detail: { fx, icon, k: (inside?.c || cur)?.sk } })); // 나의 생활(public/life) 욕구, 기분
    if ((fx === 'eat' || fx === 'boost') && inside && seatAt && seatAt === at) { const o = inside.room.group.position; inside.room.serve?.(seatAt.x - o.x, seatAt.z - o.z, seatAt.yaw - (J.seatYaw ?? 0), track); seatAt.dish = dishNames().indexOf(track) + 1; }
    work(fx);
    if (fx === 'game' && inside && seatAt) pop('🎮');
    if (fx === 'eat' || fx === 'heal' || fx === 'wash' || fx === 'gift') { pop(fx === 'eat' ? icon : fx === 'heal' ? '💚' : fx === 'wash' ? '✨' : '💐'); g.toast(say); return; }
    if (fx === 'boost' || fx === 'fit') { boostT = 120; st.walkMul = 1.3; pop('⚡'); g.toast(fx === 'fit' ? say : T.boost); return; }
    if (hairdo && inside?.room.kind === 'hair' && inside.room.mirror) { hairDue = { fx: hairdo, shop: inside.c.name }; if (inSalonChair()) hairGo(); else g.toast(I?.tr?.(T.salonSeat) ?? T.salonSeat); return; }
    if (fx === 'wardrobe') { g.toast(say); g.avatar()?.toggleWardrobe?.(true); return; }
    if (fx === 'repair' || fx === 'fuel') {
      const c = st.car;
      if (fx === 'repair') { c.hp = 100; c.wrecked = false; }
      // 산 리터만큼 연료통에(app-ext/fleet.js FUEL). 통에 안 들어가는 만큼은 넣지 않고 그 값은 돌려받음(주유기는 넣은 만큼만 계산)
      if (fx === 'fuel' && c) {
        const tk = c.tank ?? 50, f0 = Number.isFinite(c.fuel) ? c.fuel : tk, l = Math.max(0, Math.min(fw / fp, tk - f0)), back = Math.floor((fw - l * fp) / 10) * 10;
        c.fuel = f0 + l; try { const K = 'seoulworld-rpg.fuel-by.v1', o = JSON.parse(localStorage.getItem(K) || '{}') || {}; o[c.vid || 'sedan_c'] = +c.fuel.toFixed(2); localStorage.setItem(K, JSON.stringify(o)); } catch {}
        if (back > 0) g.quests?.().then(q => q?.addWon?.(back), () => {});
        g.toast(fmt(I?.tr?.(fT) ?? fT, { k: fkn, l: l.toFixed(1), p: fp.toLocaleString(), r: I?.on ? I.en(fr) : fr }) + ' ' + fmt(I?.tr?.(T.fuelTank) ?? T.fuelTank, { f: c.fuel.toFixed(0), t: tk }) + (back > 0 ? ' ' + fmt(I?.tr?.(T.fuelBack) ?? T.fuelBack, { w: back.toLocaleString() }) : '')); pop('⛽'); return;
      }
      g.toast(say); pop(fx === 'fuel' ? '⛽' : '🔧'); return;
    }
    if (fx === 'song' && inside?.room.kind === 'kara') return singGame(track);
    if (fx === 'song') { song(); g.toast(fmt(say, { s: 70 + Math.floor(Math.random() * 31) })); return; }
    if (fx === 'game') { if (inside?.room.kind === 'pc') return aimGame(); g.toast(pick(say)); return; }
    if (fx === 'flash') { flashSnd(); flash.classList.add('on'); setTimeout(() => flash.classList.remove('on'), 120); g.toast(say); return; }
    if (fx === 'fade') { fade.classList.add('on'); setTimeout(() => { fade.classList.remove('on'); g.toast(say); }, 2200); return; }
    g.toast(say || '');
  }
  // 노래방 미니게임: 자작곡 멜로디 음표가 오른쪽에서 흘러오면 선에 닿을 때 Space,클릭,터치. 맞힌 음은 그 음높이로 소리 나고 끝에 점수
  const tone = (f, len, vol = 0.12, type = 'triangle', at = 0) => { try { ac ||= globalThis.__koopAC ||= new AudioContext(); const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + 0.02); v.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len + 0.02); } catch {} };
  // 노래방 이용권은 방을 나갔다가 다시 들어와도 같은 플레이 동안 남는다.
  let karaLeft = 0, stopSong = null;
  function songMenu() {
    if (inside?.room.kind !== 'kara' || stopSong || open) return;
    const room = inside, [[, one], [, pack]] = J.menu.kara;
    const play = async (track, count, cost) => {
      const card = panel.firstChild, active = () => room === inside && card === panel.firstChild && open && !stopSong;
      if (!active()) return;
      if (cost) {
        if (!await pay(cost, null, active)) return false;
        karaLeft += count;
      }
      if (!active()) return;
      karaLeft--;
      effect('song', '🎤', track);
    };
    const cost = karaLeft ? 0 : one;
    const rows = J.songs.map(s => [s.title, cost || null, () => play(s, 1, cost)]);
    if (!karaLeft) rows.push([T.karaPack, pack, () => play(pick(J.songs), 4, pack)]);
    const sub = [karaLeft ? fmt(T.karaLeft, { n: karaLeft }) : T.karaStart, T.karaKeep];
    const { name, x, z, sk } = room.c;
    show(T.karaPick, sub, rows, naver(name, x, z, sk));
    panel.classList.add('ci-song-list');
  }
  function singGame(S = pick(J.songs)) {
    const singer = g.npc?.()?.life;
    const BEAT = S.beat, notes = []; let tt = 2;
    S.notes.forEach(([m, b], i) => { notes.push({ t: tt, m, f: 440 * 2 ** ((m - 69) / 12), s: S.lyr.split(' ')[i] || '', hit: 0 }); tt += b * BEAT; });
    const END = tt + 1.2, wrap = el('div', 'ci-game ci-kara', null, D.body), cv = el('canvas', null, null, wrap), hud = el('div', 'ci-game-hud', '', wrap);
    const x = cv.getContext('2d'); let W = 0, H = 0, t0 = performance.now(), done = false, raf = 0, beatN = -1, pts = 0, judge = '', jt = 0, timer;
    const quit = el('button', 'ci-x', T.close, wrap);
    quit.onclick = () => done ? clear() : end();
    hud.textContent = fmt(D.body.classList.contains('mb-touch') ? '{t}  음표가 노란 선에 닿을 때 화면을 누르세요' : T.karaHud, { t: S.title });
    // 회전이나 안내 줄바꿈으로 바뀐 연주 영역만 다음 그리기 전에 갱신한다.
    let resized = true;
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { resized = true; }) : null;
    observer?.observe(cv);
    const focus = active => globalThis.dispatchEvent?.(new CustomEvent('koop:music-focus', { detail: { reason: 'sing', active } }));
    focus(true);
    stopSong = clear;
    function stopInput() {
      observer?.disconnect(); cv.onpointerdown = null;
      cancelAnimationFrame(raf); D.removeEventListener('keydown', key, true);
    }
    function clear() {
      clearTimeout(timer); stopInput();
      wrap.remove(); stopSong = null; focus(false);
    }
    const lo = Math.min(...S.notes.map(n => n[0])), hi = Math.max(...S.notes.map(n => n[0])), Y = m => H * 0.68 - (m - lo) / Math.max(1, hi - lo) * H * 0.45;
    const press = () => { if (done) return; const now = (performance.now() - t0) / 1000; let best = null;
      for (const n of notes) if (!n.hit && Math.abs(n.t - now) < 0.32 && (!best || Math.abs(n.t - now) < Math.abs(best.t - now))) best = n;
      if (!best) { judge = T.karaMiss; jt = now; return; } const e = Math.abs(best.t - now); best.hit = e < 0.13 ? 2 : 1; pts += best.hit; judge = best.hit > 1 ? T.karaPerfect : T.karaGood; jt = now; tone(best.f, BEAT * 0.9, 0.16, 'sine'); tone(best.f * 2, BEAT * 0.5, 0.03, 'triangle'); };
    const key = e => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); press(); } else if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } };
    D.addEventListener('keydown', key, true); cv.onpointerdown = press;
    function end() { if (done) return; done = true; stopInput();
      const sc = Math.max(40, Math.min(100, Math.round(40 + 60 * pts / (notes.length * 2)))); hud.textContent = fmt(T.karaEnd, { n: sc, t: S.title });
      if (sc >= 90) song(); else sfx('pay');
      timer = setTimeout(() => { clear(); g.toast(fmt(T.song, { s: sc })); if (karaLeft) songMenu(); }, 3000); }
    const loop = () => {
      const now = (performance.now() - t0) / 1000;
      if (now >= END) {
        if (pts && singer && singer === g.npc?.()?.life) globalThis.__game?.life?.sang?.();
        return end();
      }
      if (resized || !observer) {
        const w = cv.clientWidth, h = cv.clientHeight;
        if (w > 0 && h > 0) {
          if (w !== W) W = cv.width = w;
          if (h !== H) H = cv.height = h;
          resized = false;
        }
      }
      const HX = W * 0.22, PX = W * 0.28;
      const b = Math.floor(now / BEAT); if (b !== beatN && now > 0.5) { beatN = b; tone(b % 4 ? 110 : 82.4, 0.12, b % 4 ? 0.05 : 0.09, 'sine'); } // 반주 박자
      const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#1e1b4b'); gr.addColorStop(1, '#831843'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(253,224,71,.9)'; x.fillRect(HX - 2, H * 0.15, 4, H * 0.6);
      x.font = `bold ${Math.max(14, Math.round(H * 0.045))}px Pretendard Variable, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let i = 0; i < notes.length; i++) { const n = notes[i], nx = HX + (n.t - now) * PX, w = Math.max(18, ((notes[i + 1]?.t ?? n.t + BEAT) - n.t) * PX - 6); if (nx + w < 0 || nx > W) continue;
        x.fillStyle = n.hit === 2 ? '#fde047' : n.hit ? '#a7f3d0' : n.t < now - 0.32 ? 'rgba(255,255,255,.25)' : '#f0abfc'; x.fillRect(nx, Y(n.m) - 9, w, 18); x.fillStyle = '#fff'; x.fillText(n.s, nx + 14, Y(n.m) - 26); }
      const char = Math.min(Math.max(16, H * 0.06), W * 0.91 / notes.length);
      x.font = `bold ${Math.floor(char)}px Pretendard Variable, sans-serif`; const lx = (W - notes.length * char) / 2;
      notes.forEach((n, i) => { x.fillStyle = n.t <= now ? '#38bdf8' : '#fff'; x.fillText(n.s, lx + (i + 0.5) * char, H * 0.88); });
      if (now - jt < 0.5) { x.fillStyle = '#fde047'; x.font = `bold ${Math.round(H * 0.055)}px Pretendard Variable, sans-serif`; x.fillText(judge, HX, H * 0.78); }
      raf = requestAnimationFrame(loop);
    };
    sfx('chime'); raf = requestAnimationFrame(loop);
  }
  // Prepare both the lane and the rules before paying. A second press
  // can close or replace this card while the network or wallet is slow.
  let laneFiles, laneRetry = 0;
  async function bowlGame(n, icon, name, kind, label) {
    const card = panel.firstChild, owner = g.npc?.()?.life, who = owner?.n?.uuid, arrival = st.tpFrom;
    const here = () => open && card === panel.firstChild && !stopSong && st.mode === 'walk' &&
      !g.traffic?.()?.riding && st.tpFrom === arrival && g.npc?.()?.life === owner && owner?.n?.uuid === who &&
      hypot(st.pos.x - openAt[0], st.pos.z - openAt[1]) <= 5;
    // show() keeps a failed purchase open. Discard a stale visit instead.
    if (!here()) return true;
    let start;
    try {
      // The browser may remember a failed request. Refresh only on a manual retry.
      laneFiles ||= (laneRetry ? Promise.all(['game', 'core'].map(part =>
        import(new URL('./bowl-' + part + '.js?retry=' + laneRetry, import.meta.url).href))) :
        Promise.all([import('./bowl-game.js'), import('./bowl-core.js')])).catch(e => {
          laneFiles = null; laneRetry++; throw e;
        });
      const [lane, rules] = await laneFiles;
      if (!here()) return true;
      start = lane.prepareBowling(D, rules);
    } catch {
      if (!here()) return true;
      g.toast(T.shopRetry, true);
      return false;
    }
    if (!await pay(n, fmt(T.paid, { i: icon, name, n: n.toLocaleString() }), here, [kind, [name], label])) return !here();
    const game = start({ sound: sfx, tone, done(n, finished) {
      stopSong = null;
      if (finished) {
        boostT = 120; st.walkMul = 1.3; pop('🎳');
        dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'fun', icon, k: kind } }));
      }
      g.toast(fmt(finished ? T.bowl : T.bowlStop, { n }));
    } });
    stopSong = game.close;
    dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'bowl', icon, k: kind } }));
    work('bowl');
    return true;
  }
  // PC방 미니게임: 20초 동안 나타났다 줄어드는 과녁 맞히기(마우스,터치), 최고 기록은 이 기기에 저장
  function aimGame() {
    const wrap = el('div', 'ci-game', null, D.body), cv = el('canvas', null, null, wrap), hud = el('div', 'ci-game-hud', '', wrap);
    const x = cv.getContext('2d'), KEY = 'seoulworld-rpg.ci.aim', best = +(() => { try { return localStorage.getItem(KEY); } catch { return 0; } })() || 0, DUR = 20;
    let W = 0, H = 0, tg = [], hit = 0, miss = 0, t0 = performance.now(), last = t0, spawn = 0, done = false, raf = 0, timer;
    const fit = () => {
      const w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h || (w === W && h === H)) return;
      for (const q of tg) { q.x *= w / W; q.y *= h / H; }
      W = cv.width = w; H = cv.height = h;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(cv);
    const quit = el('button', 'ci-x', T.close, wrap);
    quit.onclick = () => end();
    const end = () => { if (done) return; done = true; observer.disconnect(); quit.disabled = true; cancelAnimationFrame(raf); if (hit > best) try { localStorage.setItem(KEY, hit); } catch {}
      const tier = T.aimTier[Math.min(T.aimTier.length - 1, Math.floor(hit / 7))];
      hud.textContent = fmt(T.aimEnd, { n: hit, m: miss, r: tier, b: Math.max(best, hit) }); sfx(hit >= 21 ? 'chime' : 'pay');
      timer = setTimeout(() => { clear(); g.toast(fmt(T.aimToast, { n: hit, r: tier })); }, 2600); };
    // 노래와 같은 자리에 올려 두어 Esc가 메뉴 대신 게임을 끝내고, E가 화면 아래 자리의 주문창을 열지 않는다.
    const clear = () => { clearTimeout(timer); done = true; observer.disconnect(); cancelAnimationFrame(raf); wrap.remove(); D.removeEventListener('keydown', esc, true); stopSong = null; };
    stopSong = clear;
    const esc = e => { e.stopPropagation(); if (e.code === 'Escape') { e.preventDefault(); end(); } };
    D.addEventListener('keydown', esc, true);
    cv.onpointerdown = e => { if (done) return; const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      const i = tg.findIndex(q => hypot(q.x - px, q.y - py) < q.r); if (i >= 0) { tg.splice(i, 1); hit++; sfx('tap'); } else miss++; };
    const loop = now => {
      const dt = (now - last) / 1000, el2 = (now - t0) / 1000; last = now;
      if (el2 >= DUR) return end();
      if ((spawn -= dt) <= 0) { spawn = Math.max(0.35, 0.9 - el2 * 0.03); const R = Math.min(W, H) * 0.07; tg.push({ x: R + Math.random() * (W - 2 * R), y: R + 40 + Math.random() * (H - 2 * R - 40), r: R, life: 1.6 }); }
      tg = tg.filter(q => (q.life -= dt) > 0); for (const q of tg) q.r = Math.min(W, H) * 0.07 * Math.min(1, q.life / 1.2);
      const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0b1020'); gr.addColorStop(1, '#142d41'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      x.strokeStyle = 'rgba(80,200,255,.08)'; for (let i = 0; i < W; i += 40) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
      for (const q of tg) for (const [k, c] of [[1, '#ff4d6d'], [0.66, '#fff'], [0.33, '#ff4d6d']]) { x.fillStyle = c; x.beginPath(); x.arc(q.x, q.y, q.r * k, 0, 7); x.fill(); }
      hud.textContent = fmt(T.aimHud, { n: hit, s: Math.ceil(DUR - el2), b: best });
      raf = requestAnimationFrame(loop);
    };
    sfx('chime'); raf = requestAnimationFrame(loop);
  }
  const flashSnd = () => { if (globalThis.__koopSfx?.cue?.('shutter', .6, undefined, undefined, { own: true })) return; try { ac ||= globalThis.__koopAC ||= new AudioContext(); const n = ac.createBufferSource(), b = ac.createBuffer(1, 4800, 48000), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) * 0.3; n.buffer = b; n.connect(ac.destination); n.start(); } catch {} };
  const pop = icon => { const e = el('div', 'ci-pop', icon, D.body); setTimeout(() => e.remove(), 1600); };
  // 효과음(WebAudio, 소리 파일 0): [주파수, 시작초, 길이초, 파형] 목록
  let ac = null;
  const SFX = {
    tap: [[1960, 0, 0.09, 'square']], pay: [[2093, 0, 0.1], [2637, 0.1, 0.22]], chime: [[1319, 0, 0.45], [1047, 0.42, 0.7]],
    lift: [[1175, 0, 0.9]], beep: [[2350, 0, 0.09, 'square']], buzz: [0, .28, .56].map(t => [92, t, .2, 'square']), steam: Array.from({ length: 14 }, (_, i) => [2900 + (i * 733 % 1900), i * .09, .16, 'sawtooth']), door: [[660, 0, 0.12, 'sine'], [880, 0.08, 0.14, 'sine']],
    song: [392, 440, 494, 523, 587, 523, 494, 440, 392, 523].map((f, i) => [f, i * 0.28, 0.26]),
  };
  const REC = { tap: 'kiosk_tap', pay: 'card_pay', chime: 'shop_chime', lift: 'lift_ding', door: 'shop_door' }; // 녹음(public/sfx), 없으면 아래 합성음
  function sfx(k) {
    if (REC[k] && globalThis.__koopSfx?.cue?.(REC[k], .5, undefined, undefined, { own: true })) return;
    if (k === 'song' && globalThis.__koopSfx?.cue?.('note', .45, undefined, undefined, { own: true })) { for (const [f, t0] of SFX.song.slice(1)) globalThis.__koopSfx?.cue?.('note', .45, undefined, undefined, { own: true, delay: t0, rate: f / 262.4 }); return; } // 첫 음은 도(262 Hz)
    try {
      ac ||= globalThis.__koopAC ||= new AudioContext(); if (ac.state === 'suspended') ac.resume();
      for (const [f, t0, len, type = 'triangle'] of SFX[k] || []) {
        const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + t0;
        o.type = type; o.frequency.value = f; v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(type === 'square' ? 0.05 : type === 'sawtooth' ? 0.006 : 0.12, t + 0.02); v.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
      }
    } catch {}
  }
  const song = () => sfx('song');
  const atm = () => ['🏧 ' + T.atm, null, async () => { g.toast(fmt(T.atmMsg, { n: balance(await g.quests()).toLocaleString() })); }];
  // 가게 정보: 네이버 모바일 플레이스(m.place.naver.com)는 iframe 안에 열려서 게임 안 작은 창으로 보여 줍니다. 좌표를 같이 넘겨 가까운 지점이 먼저 나옵니다.
  //   x,y(경도,위도) + 거리순(sortingOrder=distance)이면 같은 이름 체인도 이 지점이 맨 위에 옵니다.
  //   간판 자료 이름이 사업자 등록명이거나 잘린 경우 네이버에 없을 수 있어, 창 위에 '근처 같은 업종' 검색을 함께 둡니다.
  const cleanName = n => n.replace(/\(주\)|㈜|주식회사|\(유\)|유한회사/g, '').replace(/([가-힣])[A-Za-z0-9]$/, '$1').trim();
  const naver = (name, x, z, kind) => { const [lat, lon] = g.toLL(x, z); return { q: cleanName(name), kw: J.near[kind] || J.near.info, lat, lon }; };
  const placeUrl = (L, q) => `https://m.place.naver.com/place/list?query=${encodeURIComponent(q)}&x=${L.lon.toFixed(5)}&y=${L.lat.toFixed(5)}&level=top&sortingOrder=distance`;
  const infoWin = el('div', 'ci-win', null, D.body);
  function placeInfo(L, title) {
    infoWin.innerHTML = ''; infoWin.classList.add('on'); panel.classList.add('ci-left');
    const hd = el('div', 'ci-win-hd', null, infoWin);
    el('b', null, title, hd);
    const a = el('a', null, T.newWin, hd); a.target = '_blank'; a.rel = 'noopener';
    el('button', 'ci-x2', '✕', hd).onclick = closeInfo;
    const tabs = el('div', 'ci-win-tabs', null, infoWin), f = D.createElement('iframe');
    const go = (q, b) => { f.src = a.href = placeUrl(L, q); for (const x of tabs.children) x.classList.toggle('on', x === b); };
    const b1 = el('button', null, T.thisShop, tabs), b2 = el('button', null, fmt(T.nearKind, { k: L.kw }), tabs);
    b1.onclick = () => go(L.q, b1); b2.onclick = () => go(L.kw, b2);
    el('span', null, T.notFound, tabs);
    infoWin.appendChild(f); go(L.q, b1);
    D.exitPointerLock?.();
  }
  function closeInfo() { panel.classList.remove('ci-left'); infoWin.classList.remove('on'); infoWin.innerHTML = ''; }

  function shopLimit(k) {
    if (minor() && k === 'pub') return T.minorPub;
    if (!minor()) return;
    if (J.minor?.night && J.minor.nightKinds?.includes(k)) {
      const h = hourNow(), [a,b] = J.minor.night;
      if (h >= a || h < b) return fmt(T.minorNight, {a,b});
    }
    return k === 'stay' ? T.minorStay : k === 'vape' ? T.minorVape : null;
  }
  // 종류별 동작
  const act = {
    shop(c) {
      const k = c.sk, link = c.word ? null : naver(c.name, c.x, c.z, k);
      const limit = shopLimit(k);
      if (limit) return show(c.icon + ' ' + c.name, limit, [], link);
      if (!c.inRoom && J.rooms[k] && isOpen(k, c)) return enter(c);
      if (c.inRoom && k === 'kara') return songMenu();
      if (k === 'info') { placeInfo(link, '🏬 ' + c.name); return show('🏬 ' + c.name, J.cat[c.cat] || '', [], link); }
      // The till still accepts payment for a served meal after the kitchen closes.
      if (c.inRoom && !seatAt && inside?.tab.length) {
        const r = inside, tab = r.tab, w = total(tab);
        return show(c.icon + ' ' + c.name, tab.map(t => (t.served ? '' : '⏳ ') + t.name + ' ' + won(t.price)),
          [[fmt(T.tabPay, { n: tab.length }), w, () => { if (inside !== r || !tab.length) return true; const t = live(); if (!t) return settle(r); t.sale({ items: [], sum: w, confirm: () => settle(r) }); return true; }]], link);
      }
      if (!isOpen(k, c)) { const id = shopHours.shopClockId(c); const ok = J.open[subKind(k, J, c.name)] || J.open[k], s = hoursFor(k, acadJ(k), undefined, id), lb = lunchOf(k, undefined, id), hn = hourNow(); if (s && lb && hn >= lb[0] && hn < lb[1] && hn >= s[0] && hn < s[1]) return show(c.icon + ' ' + c.name, fmt(LUNCH[k] ? T.closedLunch : T.closedBreak, { a: lb[0], b: lb[1] }), [], link); if (emptiedKey(id)) return show(c.icon + ' ' + c.name, T.closedEmptied, [], link); return show(c.icon + ' ' + c.name, s === null && martOff(subKind(k, J, c.name), undefined, undefined, id) ? fmt(T.closedMart, { d: martRuleOf(id).say, a: ok[0], b: ok[1] % 24 }) : s === null && weeklyOff(k, id) ? fmt(T.closedWeekly, { a: ok[0], b: ok[1] % 24 }) : s === null ? fmt(T.closedDay, { a: ok[0], b: ok[1] % 24 }) : fmt(T.closed, { a: s[0], b: s[1] % 24 }), k === 'lib' ? library.returnRow(c, true) : [], link); }
      const offer = shopOffer(c);
      const meal0 = J.meal[k], E = window.__game?.econ, ec = E?.shopLine?.(c); // 경제 시뮬레이션: 외식 물가 지수와 가게 추정치
      // 식당 안: 자리에 앉아 메뉴판에서 고르면 홀 직원이 주문을 받고 음식을 가져온다. 돈은 다 먹고 계산대에서 (한국 식당 대부분이 후불)
      const tab = inside?.tab, { mk, items, specialty } = meal0 ? menuAt(c) : {};
      const talk = c.inRoom && seatAt && inside?.people?.tableTalk?.();
      if (c.inRoom && items && seatAt && inside) {
        const sub = [mk === 1 ? T.boardSub : T.boardSubKr,
          ...(tab.length ? [fmt(T.tabNow, { n: tab.length, w: won(total(tab)) })] : [])];
        const dish = inside.people?.usual?.(), i = items.findIndex(([n]) => n === dish);
        if (i >= 0) {
          if (!tab.length) sub.unshift(fmt(T.usualDish, { s: dish }));
          if (i) items.unshift(...items.splice(i, 1)); // keep today's price and order on a second look
        }
        const rows = items.map(([n, pr]) => [n, pr, () => orderSeat(n, pr, c, offer)]);
        if (talk) rows.splice(1,0,talk);
        return show(c.icon + ' ' + c.name, sub, rows, link);
      }
      if (meal0) {
        // 전문점의 계산대에서도 같은 메뉴를 고른다. 업종만 아는 가게는 기존 외식 지수로 한 끼를 어림한다.
        const rows = specialty ? items : [[meal0[0], mealPrice(Math.round(meal0[1] * (E?.px?.('FOOD') || 1) / 100) * 100, mk)]];
        return show(c.icon + ' ' + c.name, [T.mealSub, ...(ec ? [ec] : [])], rows.map(([n, pr]) => [n, pr, () =>
          pay(pr, fmt(T.paid, { i: c.icon, name: c.name, n: pr.toLocaleString() }), cardCheck(offer), [k, [n], c.name]).then(ok => {
            if (ok) { drank(n); later('eat', c.icon, n); }
            return ok;
          })]), link);
      }
      // 학원, 교습소: 수강 상담 (2025 초중고 사교육비 조사, 교육부와 국가데이터처 2026-03-12: 참여 학생 월평균 초 51.2만, 중 63.2만, 고 79.3만 원)
      // 태권도, 합기도 같은 도장도 같은 상담 (수강료는 추정)
      if (k === 'lotto') return lottoShop(c, link);
      if (k === 'jobs') return dayLabor(c, link);
      if (k === 'worship') { const r = J.worshipAdvice.rows.find(([w]) => new RegExp(w).test(c.name)); return show(c.icon + ' ' + c.name, '', [[T.worAsk, null, () => { g.toast(T[r?.[1] || 'worChurch']); return true; }]], link); } // 교회, 성당, 사찰: 흔한 예배, 미사 때와 둘러보는 예절
      if (k === 'pro') { const r = J.proAdvice.rows.find(([w]) => new RegExp(w).test(c.name)); return show(c.icon + ' ' + c.name, '', [[T.proAsk, null, () => { g.toast(T[r?.[1] || 'proLaw']); return true; }]], link); } // 세무, 법무, 노무, 변호사 사무소: 이름에 맞는 안내 한 줄
      if (k === 'gallery') return show(c.icon + ' ' + c.name, '', [[T.galleryAsk, null, () => { g.toast(T.gallerySee); return true; }]], link); // 화랑, 박물관: 대개 무료, 월요일 휴관이 많음(WEEKLY)
      if (k === 'acad' || k === 'dojo' || k === 'travel' || k === 'pcfix' || k === 'interior' || k === 'furn' || k === 'elec' || k === 'counsel' || k === 'aid' || k === 'rentcar') return show(c.icon + ' ' + c.name, '', [[T[k + 'Ask'], null, () => { g.toast(T[k + 'Cost']); return true; }]], link);
      // 부동산: 원룸 월세 시세 (J.rentRef 서울 평균 x 그 지역 집값 비 rentIdx, 모형 추정)
      if (k === 'realty') { const sd = regionSido(st.pos), R = J.rentRef, ri = sd ? RENT_BY[sd] ?? .65 : R.gangnamGu.includes(g.guAt(c.x, c.z)) ? REGIONS.gangnam.rentIdx : REGIONS.seoul.rentIdx; return show(c.icon + ' ' + c.name, '', [[T.realtyAsk, null, () => { g.toast(fmt(T.realtyRent, { v: Math.round(R.seoulMan * ri) })); return true; }], [T.realtyTipAsk, null, () => { g.toast(T.realtyTip); return true; }]], link); }
      const purchase = (menu, icon, id, kind, name) => buy(menu, icon, id, kind, name, offer);
      const { menu: mk2, rows } = serviceMenu(c, J, purchase, atm);
      if ((k === 'stay' || k === 'inn') && rows[0]?.[1] > 0 && !shopLimit('stay')) {
        const price = rows[0][1];
        rows.push(['객실 예약과 입퇴실', null, async () => {
          const body = rxId(), from = st.tpFrom, x = st.pos.x, z = st.pos.z;
          const here = () => open && !inside && !entering && !st.metro && st.mode === 'walk' &&
            st.tpFrom === from && body === rxId() && !shopLimit('stay') &&
            isOpen(k, c) && Math.hypot(st.pos.x - x, st.pos.z - z) < 3;
          const card = panel.firstChild;
          const { desk } = await import('../journey/lodging/desk.js');
          if (card !== panel.firstChild || !here()) return;
          desk({ shop:c, price, hour:hourNow, here, show, say:t => g.toast(t),
            enter:room => { close(); return enter(room); },
            pay:async (amount, valid) => {
              const current = panel.firstChild;
              const q = await g.quests().catch(() => null);
              if (!q?.addWon || !valid() || panel.firstChild !== current) return false;
              return pay(amount, '', () => panel.firstChild === current && valid(), [k, [c.name], c.name]);
            } });
        }]);
      }
      if (k === 'hosp' && mk2 === 'hosp') rows.push([T.hospAsk, null, () => { g.toast(T.hospTip); return true; }]); // 달빛어린이병원, 119 병원 안내, 경증 응급실 90 %
      if (k === 'hosp' && (mk2 === 'hosp' || mk2 === 'er') && fluOn()) rows.push([T.fluAsk, null, () => { g.toast(T.fluTip); return true; }]); // 인플루엔자 유행주의보 기간(J.flu, 질병관리청)
      if (k === 'pharm' && rxHas(rxId())) rows.unshift(...purchase('rx', c.icon, '', k, c.name)); // 쓸 수 있는 처방전이 있을 때만
      if (k === 'pharm') rows.push([T.pharmAsk, null, () => { g.toast(T.pharmTip); return true; }]); // 처방전 사용기간(흔히 3일), 공공심야약국(NIGHT_PHARM)
      if (k === 'lib') rows.splice(0, rows.length, ...library.rows(c, rows), [T.libAsk, null, () => { g.toast(T.libTip); return true; }]); // 책이음 서비스(국립중앙도서관), 흔한 대출 규칙
      if (k === 'civic') rows.push([T.civicAsk, null, () => { g.toast(T.civicTip); return true; }]); // 주민등록법: 전입신고 14일 안
      if (k === 'civic') { const fc = shopWeather(g)?.feelsC; if (fc >= 33 || fc <= -12) rows.push([fc >= 33 ? T.civicHeatAsk : T.civicColdAsk, null, () => { g.toast(fc >= 33 ? T.civicHeat : T.civicCold); dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'shelter', icon: fc >= 33 ? '🧊' : '♨️' } })); return true; }]); } /* 쉼터에서 쉬면 깃든 시민 기운 +10 (life.json acts.shelter) */ // 체감 33도 이상, -12도 이하인 날: 행정복지센터는 무더위쉼터, 한파쉼터 (전국 무더위쉼터 약 9만 3천 곳, 2026 보도)
      if (k === 'bank' && mk2 !== 'post') rows.push([T.bankAsk, null, () => { g.toast(T.bankTip); return true; }]); // 전기통신금융사기: 지급정지 요청
      if (k === 'fuel' && st.car?.tank > 0 && Number.isFinite(st.car.fuel) && st.car.tank - st.car.fuel >= 1) { // 가득 넣기: 연료통에 들어갈 만큼, 그 값(원 단위)만
        const fp = fuelOf(J.fuelPrice, st.car.vid, regionSido(st.pos) ?? '서울', c.name ?? '').p, l = st.car.tank - st.car.fuel, w = Math.round(l * fp);
        rows.unshift([fmt(T.fuelFill, { l: l.toFixed(0) }), w, () => pay(w, fmt(T.paid, { i: c.icon, name: fmt(T.fuelFill, { l: l.toFixed(0) }), n: w.toLocaleString() })).then(ok => { if (ok) setTimeout(() => effect('fuel', c.icon, w), 1500); return ok; })]);
      }
      if (k === 'fuel' && AIR_COST[st.car?.vid]) { const m = st.car.vid === 'fishing_boat' ? T.seaNoFuel : T.airNoFuel; rows.splice(0, rows.length, [m, null, () => { g.toast(m); return true; }]); } // 세워 둔 기체와 배: 공항과 항구에서
      if (k === 'fuel' && st.mode === 'drive' && st.car?.ev) rows.splice(0, rows.length, [T.evNoFuel, null, () => { g.toast(T.evNoFuel); return true; }]); // 전기차: 기름, 엔진오일 없음
      if (k === 'car') rows.push([T.carAsk, null, () => { g.toast(T.carTip); return true; }]); // 자동차관리법 정기검사(비사업용 승용 4년 뒤 2년마다, 지연 과태료 4만 원부터)
      if (k === 'cycle') rows.push([T.cycleAsk, null, () => { g.toast(T.cycleTip); return true; }]); // 도로교통법: 자전거 안전모(2018, 벌칙 없음), 개인형 이동장치 면허와 안전모(2021-05)
      if (k === 'mobile') rows.push([T.mobileAsk, null, () => { g.toast(T.mobileTip); return true; }]); // 단말기유통법 폐지(2025-07-22) 뒤 지원금과 선택약정 25 %
      if (c.inRoom && basket.length) { const w = basket.reduce((a, b) => a + b[1], 0), n = basket.length; rows.unshift([fmt(T.basketPay, { n }), w, () => pay(w, fmt(T.basketPaid, { n, w: w.toLocaleString() }), cardCheck(offer), [k, basket.map(t => t[0]), c.name, basket.slice()]).then(ok => { if (ok) { const sealed = k === 'conv' && basket.every(([item]) => heatable(item)); basket = []; if (!sealed && k !== 'stat' && k !== 'mart') setTimeout(() => effect({ book: 'read', flower: 'gift', pharm: 'heal' }[k] || 'eat', c.icon), 1500); } return ok; })]); }
      if (k === 'conv') rows.push(atm(), ['💳 ' + T.charge, null, async () => { g.toast(fmt(T.chargeMsg, { n: balance(await g.quests()).toLocaleString() })); }]);
      // Offer last time's drink only if it is still on today's menu.
      const drink = k === 'cafe' && c.inRoom && seatAt && inside?.people?.usual?.();
      const usual = drink ? rows.findIndex(([name]) => name === drink) : -1;
      if (usual > 0) rows.unshift(...rows.splice(usual,1));
      if (talk) rows.splice(1,0,talk);
      { const k0 = c.inRoom && live() && inside.people.crew.keeper; if (k0?.c) rows.push([T.talkStaff, null, () => { k0.talkT = 6; g.npc?.()?.openDrawer?.(k0.c.uuid); return true; }]); }
      const heading = usual >= 0 ? fmt(T.usualDish,{s:drink}) : J.cat[c.cat] || '';
      return show(c.icon + ' ' + c.name, [heading + (ec ? ', ' + ec : ''), ...(mk2 === 'post' ? post.lines() : k === 'lib' ? library.lines() : [])], rows, link);
    },
    conv: c => show(c.icon + ' ' + fmt(T.conv, { s: g.guAt(c.x, c.z) || '' }), '', [...buy('conv', c.icon), atm()]),
    ramen: c => show(c.icon + ' ' + c.label, '', buy('ramen', c.icon)),
    // 쉬어 가기: 한국도로공사 2023~2025 7월 고속도로 사망자 83 %가 졸음, 전방 주시 태만(뉴시스 2026-07-07), 2시간 넘게 몰았으면 휴게소, 졸음쉼터에서 쉬라고 권함.
    //   깃든 시민 기운 +15(life.json acts.reststop)
    restFood: c => show(c.icon + ' ' + T.restFoodName, T.restFoodSub, [...buy('restFood', c.icon), [T.restBreak, null, () => { g.toast(T.restBreakTip); dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'reststop', icon: '😌' } })); return true; }]]),
    down() {
      const b = liftBack; liftBack = null; fade.classList.add('on');
      setTimeout(() => { st.pos.set(b.x, g.heightAt(b.x, b.z), b.z); st.vy = 0; fade.classList.remove('on'); sfx('lift'); g.toast(T.liftDownGo); }, 1000);
    },
    street(c) {
      // 지갑을 기다리는 사이 마감하거나, 장면을 떠나거나, 매대가 철수하면 주문도 닫는다.
      const owner = g.npc?.()?.life;
      const atStall = () => {
        const near = [];
        if (!inside && st.mode === 'walk' && g.npc?.()?.life === owner) slotNear(st.pos.x, st.pos.z, near);
        if (near.some(p => p.kind === 'street' && p.central === c.central && p.x === c.x && p.z === c.z && p.d <= p.r * 1.25)) return true;
        close();
        if (T.stallGone) g.toast(globalThis.__i18n?.tr?.(T.stallGone) ?? T.stallGone);
        return false;
      };
      if (!atStall()) return;
      const hours = shopHours.streetStallHours?.(c.x, c.z);
      const clock = h => String(Math.floor(h)).padStart(2, '0') + (h % 1 ? ':30' : ':00');
      const sub = hours && T.stallSub ? [fmt(T.stallSub, { a: clock(hours[0]), b: clock(hours[1]) })] : [];
      const order = stallOrder(c, owner);
      const label = c.central && T.stallReceipt || T.stallFood || c.label;
      // 거절된 메뉴를 계속 권하지 않는다. 손가락 아래의 메뉴 순서와 영업시간은 그대로 둔다.
      const hoursLines = sub.length;
      const rows = buy('street', c.icon, '', 'street', label, {check:atStall, ticket:order?.ticket, short: c.central ? offer : null});
      function offer(missing, funds) {
        const alt = rows.find(([dish, price]) => price <= funds && inSeason(dish) && wxOk(dish));
        const message = alt ? T.stallOffer : T.stallShort;
        if (!message) return false;
        sub.splice(0, sub.length - hoursLines, fmt(message, {n:missing.toLocaleString(), s:alt?.[0]}));
        return true;
      }
      const i = rows.findIndex(([dish]) => dish === order?.last);
      if (i >= 0) {
        if (i > 0) rows.unshift(...rows.splice(i,1));
        // 곁에 있는 산책 동행만 알아본다. 실내 동석이나 추가 주문을 약속하지 않는다.
        const pair = g.npc?.()?.takeCompanion?.(c,true);
        sub.unshift(fmt(pair && T.stallPair || T.usualDish, {s:order.last}));
      }
      return show(c.icon + ' ' + c.label, sub, rows);
    },
    bell: () => sayAt(pick(T.bell), facing, g.toast, true, 'bell'),
    // 실내 소품: ATM, 번호표, 러닝머신, 역기
    spot(c) {
      if (c.sk === 'atm') return show('🏧 ATM', '', [atm()]);
      if (c.sk === 'shelf') { // 진열대: 고른 물건은 장바구니로, 계산은 계산대에서
        const [title, items] = J.shelf[inside.room.kind][c.si];
        if (live()) { // straight from the shelf into the hand, and back again
          const o = inside.room.group.position, x = st.pos.x - o.x, z = st.pos.z - o.z, i18 = s => globalThis.__i18n?.tr?.(s) ?? s;
          const rows = () => [...items.map(([name, n]) => [name, won(n), () => { basket.push([name, n]); sfx('tap'); till?.pick(x, z); open_(); return false; }]), ...[...new Set(basket.map(b => b[0]))].map(name => [fmt(i18(T.putBack), { s: i18(name) }), null, () => { const i = basket.findLastIndex(b => b[0] === name); if (i >= 0) basket.splice(i, 1); sfx('tap'); till?.pick(x, z); open_(); return false; }])];
          const open_ = () => { show(title, basket.length ? fmt(i18(T.basketNow), { n: basket.length, w: basketSum().toLocaleString() }) : T.basketLive, rows()); panel.classList.add('ci-side'); };
          return open_();
        }
        return show(title, T.basketSub, items.map(([name, n]) => [name, n, () => { basket.push([name, n]); sfx('tap'); g.toast(fmt(T.basketAdd, { s: name, n: basket.length })); return false; }]));
      }
      if (c.sk === 'ticket') { sfx('tap'); return g.toast(fmt(T.ticketMsg, { n: 100 + Math.floor(Math.random() * 300), w: 1 + Math.floor(Math.random() * 6) })); }
      if (c.sk === 'water') return pour(c);
      if (c.sk === 'fit') { sfx('door'); return effect('wardrobe'); }
      if (c.sk === 'booth' || c.sk === 'wash') { // 사진 부스(3, 2, 1 찰칵), 코인 세탁기(돌아가는 동안 화면 암전)
        const n = J.spotFare[c.sk];
        return show(c.icon + ' ' + T['sp_' + c.sk], T[c.sk + 'Sub'], [[T[c.sk + 'Go'], n, () => pay(n, '').then(ok => {
          if (ok && c.sk === 'booth') [3, 2, 1].forEach((k, i) => setTimeout(() => { sfx('tap'); g.toast(String(k)); }, 600 + i * 800)), setTimeout(() => { effect('flash'); pop('🖼️'); }, 3000);
          if (ok && c.sk === 'wash') effect('fade');
          return ok;
        })]]);
      }
      if (c.sk === 'run' || c.sk === 'lift' || c.sk === 'stretch') { pop(c.icon); return effect('fit', c.icon); }
    },
    lift(c) {
      fade.classList.add('on');
      liftBack = { x: c.from[0], z: c.from[1] };
      setTimeout(() => { st.pos.set(c.x, c.top + 0.05, c.z); st.vy = 0; st.onGround = true; fade.classList.remove('on'); sfx('lift'); g.toast(fmt(T.liftGo, { n: c.n })); }, 1000);
    },
    subway(c) {
      const { closed, sf, hint } = metroQuote(c.s);
      const name = c.s.labelName ?? c.s.name;
      return show('🚇 ' + fmt(T.subway, { s:name }), closed || [T.stairs, hint, won(sf)].filter(Boolean).join(' / '), [
        [T.routeMap, null, () => g.subway()?.toggleModal?.(true)],
        ...buy('vend', '🥤').map(r => ['🥤 ' + T.vend + ': ' + r[0], r[1], r[2]]),
        atm(),
      ]);
    },
    bus(c) {
      const { nt, af, ez, fw, free: fb, std, xs, fare, sido } = busQuote(undefined, c.s.regionalStop ?? c.s);
      const tr = g.traffic(), rows = [];
      // 노선마다 이 정류장으로 다가오는 가장 가까운 버스 (지나가서 멀어지는 버스는 뺀다: 진행 방향 motion[7], [8]과 정류장 쪽의 내적. 30 m 안은 정차 중으로 봄)
      const near = new Map();
      for (const ag of tr?.agents || []) if (ag.active && ag.isBus) {
        const M = ag.motion, dx = c.x - M[4], dz = c.z - M[6], d = hypot(dx, dz);
        if (d >= 900 || d > 30 && dx * M[7] + dz * M[8] < 0) continue;
        const o = near.get(ag.lineNo); if (!o || d < o[0]) near.set(ag.lineNo, [d, ag]);
      }
      for (const [d, ag] of near.values()) {
        { rows.push([d, fmt(globalThis.__i18n?.tr?.(T.busEta) ?? T.busEta, { no: ag.showNo ?? ag.lineNo, name: ag.showName ?? ag.lineName, m: busEtaMin(J.busSpeed, d, ag.showNo ?? ag.lineNo, !!sido, J.taxiSpeed), d: Math.round(d) })]); } // 틀을 먼저 번역하고 채운다. 노선 종류 평균 운행속도(J.busSpeed, lib/shop-hours busEtaMin)
      }
      rows.sort((a, b) => a[0] - b[0]);
      // 서울 시내버스는 대략 04:00 첫차, 00:30~01:00 막차. 그 사이에는 심야버스(N, 교통카드 2,500원)만 다닌다.
      // 단순화: 교통 시뮬은 노선을 바꾸지 않으므로 이 시간에는 도착 목록 대신 안내를 보이고 심야 요금을 받는다
      const sub = nt ? [T.busNight, af?.say, xferSay(xs)].filter(Boolean) : [fb && T.busFree, fw > 0 && T.busFlat?.replace('{n}', fw), xferSay(xs), !fb && af?.say, ez && T.early, ...(rows.length ? rows.slice(0, 4).map(r => r[1]) : [T.busNone])].filter(Boolean); // 줄마다 따로
      return show('🚏 ' + fmt(T.busStop, { s: c.s.name }), sub, [['🚌 ' + fmt(T.busWait, { n: fare.toLocaleString() }), null, () => { if (tr?.boarding) return void tr.boarding.wait(); waitBus = { x: st.pos.x, z: st.pos.z, xs, std, sido }; g.toast(T.busWaiting); }]]);
    },
    taxi() {
      // 서울 중형택시 심야 할증(2022-12 시행): 22~23시, 02~04시 20 %, 23~02시 40 %. 100원 단위
      // 지방 도시에서는 그 시도의 중형택시 요금과 심야 할증 (J.taxiRegion, 표에 없는 도는 서울 값)
      const p = st.pos, F = taxiFare(p), h = hourNow() % 24, nk = F.night.find(([a, b]) => a <= h && h < b)?.[2] || 1, U = govUnits(), OC = J.fare.outCity; let anyOut = false;
      // 행선지: 깃든 사람의 집, 일터, 지금 소원 장소, 최근 찾은 곳(검색), 그다음 이름난 곳. 1 km 안(서 있는 곳 포함)은 걸어가면 되므로 뺀다
      const me = g.npc?.()?.life?.n, an = me?.anchors || {}, ll = a => a && Number.isFinite(+a.lat) ? g.toXZ(+a.lat, +a.lon) : null, P = (T.taxiPl || []).map(t => globalThis.__i18n?.tr?.(t) ?? t), L0 = []; // 머리말은 먼저 번역 (장소 이름과 한 줄이라 화면 번역기가 놓친다)
      const add = (nm, xz) => xz && L0.push([nm, xz[0], xz[1]]);
      add(P[0], ll(an.home)); add(P[1], ll(an.work)); // 집, 일터 주소는 길어서 화면 번역기가 순서를 뒤섞으므로 이름만
      const w = globalThis.__game?.wishAt; if (w && Number.isFinite(w.x)) add(P[2] + (w.label ? ': ' + w.label : ''), [w.x, w.z]);
      try { const r = JSON.parse(localStorage.getItem('seoulworld_recent_tp_v1'))?.[0]; if (r && Number.isFinite(+r[3])) add(P[3] + ': ' + r[0], [+r[3], +r[4]]); } catch {}
      for (const [name, lat, lon] of J.taxi) add(name, g.toXZ(lat, lon));
      const rows = L0.map(([name, x, z]) => {
        const m = hypot(x - p.x, z - p.z) * 1.3; if (m < 1e3) return null;
        // 시계외 할증(lib/taxi-out.js): 탄 시도 밖을 달리는 몫만 20 % 더 (심야와 합해 최대 60 %, 서울에서 광명은 아님)
        const sh = U && OC ? outShare(U, g.toLL(p.x, p.z), g.toLL(x, z), OC.exempt) : 0; if (sh > 0) anyOut = true;
        const n = outFare(F.base + Math.max(0, Math.ceil((m - F.baseM) / F.stepM)) * J.fare.taxiStep, nk, sh, OC);
        // 걸리는 시간: 잡는 데 4분 + 도로 거리 / 그 시각 도로 속도(J.taxiSpeed, 서울시 2024 통행속도: 평일 퇴근길이 가장 느림). 시민 시계를 그만큼 앞당긴다
        const t = Math.round(4 + m / 1e3 / taxiKmh(h, inCore(J.taxiSpeed, ...g.toLL(x, z)) || inCore(J.taxiSpeed, ...g.toLL(p.x, p.z))) * 60); /* 도심(사대문 안)을 오가면 더 느림 */
        return ['🚕 ' + name, n, async () => { // 잡은 택시도 부른 택시처럼 길가로 달려오고, 요금은 내릴 때 낸다 (phone/phone.js callTaxi)
          const ph = await g.phone?.()?.catch?.(() => null), q = await g.quests().catch(() => null); if (ph?.callTaxi && q?.addWon) return ph.callTaxi({ name, x, z }, { fare: n, min: t, q }) === true;
          const ok = await pay(n); if (ok) ride(x, z, fmt(T.taxiGo, { d: name, km: (m / 1e3).toFixed(1), t, n: n.toLocaleString() }), t); return ok;
        }, '택시 부르기'];
      }).filter(Boolean);
      return show(T.taxiT, [nk > 1 && fmt(T.taxiNight, { p: Math.round(nk * 100 - 100) }), anyOut && T.taxiOut].filter(Boolean), rows);
    },
    bike(c) {
      const ph = g.phone?.();
      if (ph) return ph.then(p => p.go('bike'));
      g.toast(T.bikeNo);
    },
    post: () => post.drop(),
    cross(c) { crossL = c.L; g.toast(T.crossWait); },
    phone: c => show('☎️ ' + c.label, '', J.phone.map(([name, k]) => [name, null, () => {
      const msg = k === 'time' ? fmt(T.time, { h: hourNow() % 24, m: String(new Date().getMinutes()).padStart(2, '0') }) : k === 'wx' ? fmt(globalThis.__i18n?.tr?.(T.wx) ?? T.wx, { w: (w => globalThis.__i18n?.tr?.(w) ?? w)(T.wxN[shopWeather(g)?.mode] || T.wxN.clear), s: hereSido() }) /* 틀과 날씨 낱말을 먼저 번역하고 채운다 */ : T[k];
      g.toast(msg);
    }])),
    loose: c => { void loose.pick(c.thing); }, toss: () => { void loose.toss(); }, upright: c => { void knock.stand(c.thing); },
    seat: c => sit(c, T.seat), lean: c => sit(c, T.lean, 1), exit: leave,
    read: () => { pop('📖'); effect('read'); },
    game: () => g.toast(fmt(T.game, { r: T.gameR[Math.floor(Math.random() * 3)] })),
  };
  for (const k of ['drink', 'locker', 'gym', 'shade', 'guard']) act[k] ??= () => g.toast(T[k]);

  // 택시: 화면을 어둡게 했다가 목적지 길가로 이동
  const fade = el('div', 'ci-fade', null, D.body), flash = el('div', 'ci-fade ci-flash', null, D.body);
  function ride(x, z, msg, min = 0) {
    fade.classList.add('on');
    setTimeout(async () => {
      // The player stands there at once, the rest only fills the place in. A file that fails or never answers must not keep the screen black.
      try { const r = g.streamer.nearestRoad(x, z, 60); await Promise.race([g.teleport(r ? r.x + 3 : x, r ? r.z + 3 : z), new Promise(k => setTimeout(k, 12000))]); }
      catch (e) { console.warn('[taxi]', e); }
      if (min) g.npc?.()?.advClock?.(min); fade.classList.remove('on'); g.toast(msg); }, 900);
  }

  // 앉기: walking.js가 st.seat()가 true인 동안 이동,중력을 건너뜁니다. 움직이거나 점프하면 일어납니다.
  const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
  // walking.js가 매 프레임 st.seat(dt)를 부르고, true면 기본 걷기를 건너뜁니다(앉음, 실내 걷기)
  const control = dt => { const own = steer(dt); inside?.outlook?.toStreet(); return own; }; // from here on the frame is about the street
  control.walks = () => !!inside && !seatAt && !inside.out2; // on their own feet in a shop: npc/room-reacts.js
  // Who comes in for somebody on the floor, or for the player: npc/room-help.js
  control.indoor = () => { const r = inside; if (!r || r.out2) return null; const { W, D, solid, door, group } = r.room; return { kind: 'shop', where: r.c?.sk === 'bank' ? { type: 'store' } : null, o: group.position, W, D, solid, door, call: r.street, scene: r.scene, layer: r.layer, out: leave }; };
  const lostSeat = s => st.seat !== control || st.mode !== 'walk' || s.arrival !== st.tpFrom || s.owner !== g.npc?.()?.life?.n?.uuid;
  function movement() {
    let mask = 0;
    for (let i = 0; i < MOVE.length; ++i) if (g.keys.has(MOVE[i])) mask |= 1 << i;
    return mask;
  }
  function wantsToStand(s) {
    // Ignore only the directions held on approach, until each is released.
    const now = movement();
    s.held &= now;
    return now !== s.held;
  }
  const steer = dt => {
    if (entering && !inside && entryCancelled(entering)) door.release();
    if (door.step(dt)) return true;
    // A trip accepted indoors (search, taxi, random trip) ends the visit at the destination, not back at this door.
    if (inside && inside.arrival !== st.tpFrom) exit();
    if (inside) { const R = inside.room, o = R.group.position; R.update?.(performance.now() / 1000, st.pos.x - o.x, st.pos.z - o.z); inside.tick(dt); atTill(dt || 1 / 60); }
    // Outdoor travel replaces tpFrom only after the player accepts the trip.
    // Release the old seat before it can move the player back to the bench.
    // 바깥 자리에는 몸이 옮겨 가며 앉고, 움직이려 하면 먼저 일어선다 (실내 자리는 바로)
    if (seatAt && lostSeat(seatAt)) stand();
    else if (seatAt && !seatAt.leave && wantsToStand(seatAt)) {
      if (seatAt.path) seatAt.leave = Math.max(.05, seatAt.t);
      else stand();
    }
    if (inside) {
      // 앉을 때와 일어날 때 시선도 상체를 따라간다.
      const target = seatAt?.seatHeight != null ? seatAt.seatHeight + .54 : 1.6;
      control.focusY = target + ((control.focusY ?? 1.6) - target) * Math.exp(-10 * (dt || 1 / 60));
    }
    if (seatAt?.seatReady && !seatAt.seatReady(true)) stand();
    if (seatAt?.path) return lower(dt || 1 / 60);
    if (seatAt) {
      g.velVec?.set(0, 0, 0);
      st.pos.set(seatAt.x, seatAt.y, seatAt.z);
      st.yaw = seatAt.yaw; st.vy = 0; st.onGround = true;
      inside?.clampCamera(seatAt.x, seatAt.z);
      return true;
    }
    if (inside) return walkIn(dt || 1 / 60);
    st.seat = null; return false;
  };
  // Goods, the till and the drink in the player's hands (interact/till.js). Only with the realistic people and somebody at the
  // counter. Without them the panels below do all of it.
  let till = null, tillMod = null, tillFor = null, tillGo = null, carry, buyer;
  Object.defineProperty(control, 'hands', { get: () => till?.hands || null });
  const live = () => till && !seatAt && inside?.people?.live ? till : null;
  function currentBuyer() {
    const id = rxId(), world = window.__game?.manifest?.worldId, save = window.__game?.life?.state;
    return () => id === rxId() && world === window.__game?.manifest?.worldId && (!save || save === window.__game?.life?.state);
  }
  // Keep only the order and its start time in the save. Check the clock
  // while visiting this shop. No timer can ring in a different branch.
  const heatable = name => J.waterMenu?.some(row => row[4] === name);
  const packets = {};
  function heater() {
    const r = inside;
    if (r.hot?.same()) return r.hot;
    const G = globalThis.__game, state = G?.life?.state || packets;
    const same = currentBuyer(), owner = g.npc?.()?.life;
    r.ready = r.cooking = null;
    r.room.hotMeal?.();
    return r.hot = {
      same: () => same() && owner === g.npc?.()?.life,
      ...hotShelf(state, G?.manifest?.worldId || '', rxId(), r.c, J.waterMenu)
    };
  }
  function atWindow(out) {
    const r = inside, shelf = heater(), meal = shelf.current(), seat = seatAt;
    mealSpot(out, meal?.ready);
    if (!meal) {
      if (r.cooking) { r.cooking = r.ready = null; r.room.hotMeal?.(); }
      return;
    }
    const { dish, ready, icon } = meal;
    r.cooking = dish;
    if (ready && r.ready !== dish) {
      r.ready = dish;
      sfx('chime'); g.toast(fmt(T.waterReady, { s: dish.name }));
    }
    const here = ready && seat && !seat.leave && (!seat.path || seat.t === 1);
    const o = r.room.group.position;
    r.room.hotMeal?.(dish.name, ready, here && { x: seat.x - o.x, z: seat.z - o.z, yaw: seat.yaw - (J.seatYaw ?? 0) });
    if (!open && here) out.push({ kind: 'slurp', d: 0, r: 1, icon, label: T.slurp, run() {
      if (inside !== r || seatAt !== seat || seat.leave || !shelf.same()) return;
      if (!shelf.eat(dish, globalThis.__game?.life?.save)) return;
      r.cooking = r.ready = null;
      effect('eat', icon, dish.name);
      scanT = 0;
    } });
  }
  function pour(c) {
    const r = inside, shelf = heater(), meal = shelf.current();
    if (meal) return g.toast(fmt(meal.ready ? T.waterReady : T.waterWait, { s: meal.dish.name }));
    const offer = shopOffer(r.c);
    return show(c.icon + ' ' + T.sp_water, T.waterSub, J.waterMenu.map(([name, n,,, item]) => {
      const paid = shelf.left(item) > 0, pack = !paid && basket.find(b => b[0] === item);
      const price = paid ? 0 : pack ? pack[1] : n;
      return [name, price, () => {
        const active = cardCheck(offer);
        const valid = () => active() && !shelf.current() && paid === (shelf.left(item) > 0) && (!pack || basket.includes(pack));
        const start = () => {
          if (!shelf.prepare(item)) return;
          if (pack) basket.splice(basket.indexOf(pack), 1);
          if (paid) till?.opened(item);
          sfx('tap'); g.toast(fmt(T.waterWait, { s: item })); scanT = 0;
        };
        if (!paid) return pay(price, '', valid, ['conv', [item], r.c.name], start);
        if (valid()) { start(); globalThis.__game?.life?.save?.(); }
      }];
    }));
  }
  function atTill(dt) {
    if (st.gesture == null || st.gesture === '') st.gesture = 'calm'; // no stretching or scratching in a shop
    if (tillFor !== inside && inside.people?.live) {
      const r = tillFor = inside; tillMod ||= import(new URL('interact/till.js', D.baseURI).href + retry).catch(e => { tillMod = null; console.warn('till', e); });
      Promise.all([tillMod, roomMod]).then(([m, rooms]) => {
        if (!m || inside !== r || !r.people?.crew?.F) return; const tr = s => globalThis.__i18n?.tr?.(s) ?? s;
        // A body switch can close this room before the next street frame.
        buyer = currentBuyer();
        carry ||= m.carryHome(st);
        carry(0);
        till = m.createTill({ heatable, THREE: g.THREE, layer: rooms.LAYER, room: r.room, kind: r.room.kind, st, crew: () => r.people?.crew, basket: () => basket, T, tr, fmt: (s, o) => fmt(tr(s), o), sfx, toast: s => g.toast(s), buzz: () => { try { navigator.vibrate?.([180, 90, 180]); } catch {} }, poke: () => { scanT = 0; }, warm: o => { const R = globalThis.__game?.renderer; R?.compileAsync?.(o, g.camera, o.parent)?.catch?.(() => {}); },
          serve(name) { const o = r.room.group.position; if (seatAt && inside === r) { r.room.serve?.(seatAt.x - o.x, seatAt.z - o.z, seatAt.yaw - (J.seatYaw ?? 0), name); seatAt.dish = dishNames().indexOf(name) + 1; work('boost'); } } });
      });
    }
    tillGo = null; if (!till) return; const o = inside.room.group.position;
    if (till.busy && MOVE.some(k => g.keys.has(k))) till.moved();
    tillGo = till.update(dt, st.pos.x - o.x, st.pos.z - o.z, !!seatAt);
  }
  // Walking in the shop: the player's own way, or the last step up to the counter for them.
  function walkIn(dt) {
    if (!till?.busy) return inside.step(dt); const r = inside, k = g.keys, had = k.has('KeyW'), yaw = st.camYaw;
    if (!tillGo) { const own = MOVE.filter(m => k.delete(m)), ok = r.step(dt); for (const m of own) k.add(m); return ok; }
    st.camYaw = tillGo.yaw - Math.PI; k.add('KeyW'); const run = k.delete('ShiftLeft'), ok = r.step(Math.min(dt, tillGo.d / 2.2)); if (!had) k.delete('KeyW'); if (run) k.add('ShiftLeft');
    st.camYaw = yaw; if (inside === r) r.clampCamera(st.pos.x, st.pos.z); return ok;
  }
  // Bought goods stay in the hand for a while in the street. The one thing eaten or drunk there is a gesture only.
  function outOfShop(dt) {
    const goods = till?.leave();
    till = tillFor = null; if (st.gesture === 'calm') st.gesture = '';
    carry?.(dt, goods, buyer);
    buyer = null;
  }
  // One thing at a time at the counter: the till before the people around it, and in short words.
  function atCounter(out) {
    const t = live(); if (!t) return; let at = out.find(c => c.kind === 'shop'); const way = out.find(c => c.kind === 'exit'), kind = inside.room.kind, o = inside.room.group.position;
    if (at && (st.pos.x - o.x - t.F.x) * t.F.n[0] + (st.pos.z - o.z - t.F.z) * t.F.n[1] > .45) { out.splice(out.indexOf(at), 1); at = null; } // behind the counter
    const shelf = out.some(c => c.sk === 'shelf' && c.d < 1.1); if (at && at.d < 1.5 || shelf) for (const c of out) if (c.kind === 'talk') c.low = 1;
    if (at && t.order?.ready) { at.low = -2; at.icon = '☕'; at.label = T.pickup; at.run = () => t.pickup(); }
    else if (at && t.pending) out.splice(out.indexOf(at), 1);
    else if (at && basket.length && isOpen(at.sk, at)) { at.icon = '🧾'; at.label = fmt(globalThis.__i18n?.tr?.(T.payGoods) ?? T.payGoods, { n: basket.length, w: basketSum().toLocaleString() }); at.run = payBasket; }
    else if (at) at.label = /^(cafe|bakery|ski)$/.test(kind) ? T.orderShort : /^(kara|pc)$/.test(kind) ? at.label : T.askShort;
    if (way && basket.length) { t.unpaid(); way.label = T.exitLeave; } else if (!basket.length) t.again();
  }
  const basketSum = () => basket.reduce((a, b) => a + b[1], 0);
  function payBasket() {
    const t = live(), r = inside, w = basketSum(), n = basket.length, names = basket.map(b => b[0]); if (!t || !n) return;
    const offer = shopOffer(r.c);
    const cart = basket, same = currentBuyer();
    const empty = () => { if (basket === cart) basket = []; };
    t.sale({
      items: cart.slice(),
      confirm: (bag, current, approved) => pay(w + bag, fmt(T.basketPaid, { n, w: (w + bag).toLocaleString() }),
        () => current() && offer.check(), [r.c.sk, names, r.c.name, cart.slice()], () => { approved(); empty(); })
    }).then(ok => { if (ok && same()) { empty(); goodsFx(names, r); } });
  }
  // What a purchase does for the one who made it, once, by what it is
  function goodsFx(names, r) { if (r.room.kind === 'stat' || r.room.kind === 'mart' || (r.room.kind === 'conv' && names.every(heatable))) return; for (const n of names) drank(n); const fx = r.room.kind === 'pharm' ? 'heal' : r.room.kind === 'flower' ? 'gift' : r.room.kind === 'book' ? 'read' : 'eat'; later(fx, r.c.icon); }
  // 자리 앞까지 걸어가 돌아서고 엉덩이를 내린다. 일어설 때는 거꾸로. t: 앉은 정도 0..1, 앞뒤 0.34 m (추정)
  const SIT = .62, RISE = .48, FRONT = .34;
  function lower(dt) {
    const s = seatAt, p = st.pos, fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), ax = s.x + fx * FRONT, az = s.z + fz * FRONT, dx = ax - p.x, dz = az - p.z, d = hypot(dx, dz), turn = (to, k) => { const e = Math.atan2(Math.sin(to - st.yaw), Math.cos(to - st.yaw)); st.yaw += e * (1 - Math.exp(-k * dt)); return Math.abs(e); };
    let v = 0; s.age += dt;
    if (s.path === 'walk') {
      if (s.leave) { stand(); st.seat = null; return false; }
      if (d > .07 && s.age < 2.6) { v = Math.min(1.25, .4 + d * 2.4); p.x += dx / d * Math.min(d, v * dt); p.z += dz / d * Math.min(d, v * dt); turn(d > .7 ? Math.atan2(dx, dz) : s.yaw, d > .7 ? 9 : 7); g.velVec?.set(dx / d * v, 0, dz / d * v); st.walkPhase += dt * v * 1.7; }
      else { g.velVec?.set(0, 0, 0); if (turn(s.yaw, 12) < .22 || s.age > 3.2) { s.path = 'sit'; s.t = 0; s.from = { x: p.x, z: p.z }; } }
    } else {
      s.t = s.leave ? s.t - dt / RISE : Math.min(1, s.t + dt / SIT); if (s.leave && s.t <= 0) { p.set(ax, s.y, az); stand(); st.seat = null; return false; }
      const k = s.t * s.t * (3 - 2 * s.t), o = s.leave ? { x: ax, z: az } : s.from; p.set(o.x + (s.x - o.x) * k, s.y, o.z + (s.z - o.z) * k); turn(s.yaw, 14); g.velVec?.set(0, 0, 0);
      if (s.t === 1 && !s.leave && Math.abs(st.yaw - s.yaw) < .002) st.yaw = s.yaw;
      if (s.t === 1 && !s.said) { s.said = true; globalThis.__koopSfx?.cue?.('switch', .12, undefined, undefined, { rate: .5 }); }
    }
    st.vy = 0; st.onGround = true; const who = g.getPerson(); who?.position.copy(p); who?.rotation.set(0, st.yaw, 0); return true;
  }
  // 앉아서 하는 일(먹기, 마시기, 노래, 게임). 실제 비율 몸(public/people/player.js)만 읽는다
  let busy = null;
  const SEAT_WORK = { eat: ['eat', 26], boost: ['sip', 14], game: ['type', 12], song: ['sing', 20] };
  const SITTING = { do: 'hands_lap' }; // before the hairdresser's mirror: no hand in the face, no turning about
  Object.defineProperty(control, 'doing', { get: () => door.doing || salon && SITTING || (busy && busy.seat === seatAt && performance.now() < busy.end ? busy : (busy = null)) });
  function work(fx) { const w = SEAT_WORK[fx]; if (w && inside && seatAt) busy = { do: w[0], end: performance.now() + w[1] * 1e3, seat: seatAt }; }
  // What friends playing together see of it (online/place.js): the seat, the work of the hands and the dish on the table
  const dishNames = () => { const r = inside; return r ? r.names ||= (r.room.kind === 'rest' ? menuAt(r.c).items : J.menu[r.room.kind] || []).map(m => m[0]) : []; };
  control.netPose = () => (seatAt && !seatAt.lean && (!seatAt.path || seatAt.path === 'sit') ? { sit: seatAt.seatHeight || .45, do: control.doing?.do, dish: seatAt.dish } : null);
  function stand() {
    salon?.end(); inside?.people?.stand?.();
    if (!seatAt) return;
    cancelUnserved();
    if (inside?.room.kind === 'conv') inside.room.hotMeal?.();
    seatAt = null;
    // A seated order cannot turn into a counter purchase on the way out.
    cur = held = lastPh = null; scanT = 0; prompt.style.display = 'none';
  }
  // A paid cut or colour waits until the player sits before a mirror. The chairs there are higher than those of the waiting corner.
  let salon = null, hairDue = null, salonP = null;
  const inSalonChair = () => !!seatAt && seatAt.seatHeight > .55;
  async function hairGo() {
    const at = seatAt, due = hairDue, r = inside; if (!due || salon || salonP) return;
    try {
      salonP = import(new URL('interact/salon.js', D.baseURI).href + retry); const m = await salonP; if (at !== seatAt || r !== inside || open) return;
      const tr = t => globalThis.__i18n?.tr?.(t) ?? t, o = r.room.group.position;
      const s = await m.openSalon({ D, camera: g.camera, room: r.room, dye: due.fx === 'dye', sex: g.avatar()?.profile?.body, seat: { x: at.x - o.x, z: at.z - o.z, yaw: at.yaw, h: at.seatHeight }, avatar: g.avatar(), people: r.people, T, tr, toast: g.toast, cue: (n, v, rate) => globalThis.__koopSfx?.cue?.(n, v, undefined, undefined, { rate }), done: changed => { salon = null; open = false; scanT = 0; if (changed) hairDue = null; } });
      if (!s) { hairDue = null; g.avatar()?.toggleWardrobe?.(true); return; } salon = s; open = true; openAt = [st.pos.x, st.pos.z]; if (at !== seatAt || r !== inside) s.end();
    } catch (e) { console.warn('salon', e); hairDue = null; g.avatar()?.toggleWardrobe?.(true); } finally { salonP = null; }
  }
  function sit(c, msg, lean) {
    if (c.seatReady && (inside || st.seat || !c.seatReady(false))) { scanT = 0; return; }
    // A prompt from the previous street can survive until the next scan.
    if (!inside && c.r != null && hypot(c.x - st.pos.x, c.z - st.pos.z) > c.r + .1) { scanT = 0; return; }
    if (inside && !lean && seatedAt(c.x - inside.room.group.position.x, c.z - inside.room.group.position.z)) { scanT = 0; g.toast(globalThis.__i18n?.tr?.(T.seatBusy) ?? T.seatBusy); return; }
    if (inside?.people?.sit && !lean) {
      const o = inside.room.group.position;
      if (!inside.people.sit(c.x - o.x, c.z - o.z)) { scanT = 0; if (T.seatBusy) g.toast(globalThis.__i18n?.tr?.(T.seatBusy) ?? T.seatBusy); return; }
    }
    if (seatAt) cancelUnserved();
    seatAt = { x: c.x, z: c.z, y: c.y, seatHeight: c.seatHeight, yaw: c.yaw + (J.seatYaw ?? 0), lean, arrival: st.tpFrom,
      owner: g.npc?.()?.life?.n?.uuid, held: movement(), waitScan: !!inside };
    if (c.seatReady) seatAt.seatReady = c.seatReady;
    if (!inside) hands.stop(); // 멀리서 부른 자리(여행 등)는 예전처럼 바로 앉는다
    if (!inside && hypot(c.x - st.pos.x, c.z - st.pos.z) < 3.5) { Object.assign(seatAt, { path: 'walk', t: 0, age: 0, leave: 0 }); }
    st.seat = control;
    g.toast(msg);
  }

  // 실내 공용 화면(바깥 전용 버튼, 키 숨기기와 나가기 줄): public/interact/indoor-ui.js
  let indP = null, retry = '';
  const indoor = () => (indP ||= import(new URL('interact/indoor-ui.js', D.baseURI).href + retry).then(m => m.indoorUi({ D, cls: 'ci-inside', id: 'ci-ui', active: () => !!inside, isBusy: () => open, toast: m2 => g.toast(m2), noOut: T.noOut })));
  // 가게 안: 실내 방을 문 앞에 만들고 카메라를 실내 레이어만 보게 합니다
  const diners = new Map(), teams = new Map(); // Nearby tables and staff between visits in this world.
  let inside = null, roomMod = null, peopleMod = null, peopleIn = false, shopStaff;
  // A missing optional module should only affect this visit. Browsers
  // remember a failed import by URL even after the connection recovers.
  const loadPeople = () => peopleMod ||= import(new URL('interact/shop-people.js', D.baseURI).href + retry).catch(() => {
    retry = '?retry=' + Date.now();
    peopleMod = null;
    return null;
  }).then(m => { peopleIn = !!m; return m; });
  // 들어가는 0.5초 동안 한 번 더 누르면 가게가 두 번 만들어져, 나간 뒤에도 카메라가 실내 층만 보고(검은 화면) 그리기가 실내에 묶이던 문제가 있었다.
  // 그래서 들어가는 중에는 다시 들어가지 않고, 바깥 카메라 층과 원래 그리기 함수는 실내가 아닐 때 한 번만 기억한다.
  let entering = null, baseMask = null, baseRender = null, leaving = false;
  // Even a trip across the pavement can finish while the shop loads.
  const entryCancelled = job => job.cancel || job.arrival !== st.tpFrom;
  const door = createDoorway({ D, g, st, leaf: createShopDoor({ THREE: g.THREE }) });
  const idle = f => (globalThis.requestIdleCallback || (f => setTimeout(f, 200)))(f, { timeout: 2500 });
  // What the room of shop c is made from. real: its people come from the street's people (shop-people.js).
  // The people drawn in the street now, who come along into the room (people/stage.js)
  let stageNow = null; const crowd = () => g.avatar?.()?.realistic && stageNow?.() || null;
  const lowRooms = () => /[?&]lowspec=1/.test(location.search) || !!globalThis.matchMedia?.('(pointer: coarse)').matches;
  const roomWish = (c, real) => { const kind = J.rooms[c.sk]; return { shop: c, kind, stock: J.shelf[kind], pick: regularAt(globalThis.__game, g.npc?.()?.life, c, J)?.pick, menu: J.menu[kind] || J.menu[c.sk], hour: hourNow(), low: lowRooms(), real, board: kind === 'rest' ? menuAt(c).items : undefined }; };
  const roomsOf = mod => rooms?.mod === mod ? rooms : (g.avatar?.()?.realistic && import('../people/stage.js').then(m => { stageNow = m.stageNow; }, () => {}), rooms = Object.assign(mod.createRoomsAhead({
    make: w => mod.buildInterior(g.THREE, w.kind, w.shop.name, w.menu, w.shop.sk, { ...w, weather: shopWeather(g), later: true }),
    order: room => orderShaders(window.__game?.renderer, room.stage = roomStage(g.THREE, room, mod.LAYER), g.camera, mod.LAYER, [g.getPerson()], crowd()),
  }), { mod }));
  // Fetch what every room needs as soon as a shop door is close. The room of the shop the player stands at is then made ahead,
  // so that the door opens without a wait. A failed fetch is tried again at the door.
  let warmed = 0, rooms = null; const warmKinds = new Set(), readyKinds = new Set();
  function warmUp() {
    if (warmed === 1 || inside || entering || !g.THREE) return;
    const c = cur?.kind === 'shop' && J.rooms[cur.sk] ? cur : null;
    if (warmed === 0) {
      const p = st.pos; let near = !!c;
      if (!near) search: for (const t of g.streamer?.root?.children || []) for (const o of t.children) for (const s of o.userData.signInfo || [])
        if (s[7] === 1 && Math.abs(s[0] - p.x) < 12 && Math.abs(s[1] - p.z) < 12) { near = true; break search; }
      if (!near) return;
      warmed = 1;
      idle(() => Promise.all([roomMod ||= import(new URL('interact/interiors.js', D.baseURI).href + retry), loadPeople(), indoor()]).catch(() => {
        retry = '?retry=' + Date.now(); roomMod = indP = null;
      }).finally(() => { warmed = 2; }));
    } else if (c && !warmKinds.has(J.rooms[c.sk])) {
      const kind = J.rooms[c.sk]; warmKinds.add(kind);
      Promise.resolve(roomMod).then(async mod => { if (!mod) return; await mod.ready?.(kind); roomsOf(mod); readyKinds.add(kind); }).catch(() => {});
    }
  }
  // Both car doors and shop doors move the same walking body.
  const carDoorBusy = () => !!window.__game?.cj?.busy;
  function roomAhead(dt) {
    if (!rooms || inside || entering) return;
    const c = st.mode === 'walk' && cur?.kind === 'shop' && !cur.inRoom && readyKinds.has(J.rooms[cur.sk]) ? cur : null, none = /[?&]npc=0(?:&|$)/.test(location.search);
    // The first citizens may still be on their way: whether the room has people is known only then.
    try { rooms.step(dt || 1 / 60, c, st.pos, c => (none || peopleIn) && isOpen(c.sk, c) ? roomWish(c, !none) : null); }
    catch (e) { console.warn('[shop] room ahead', e); rooms = null; }
  }
  async function enter(c) {
    if (inside || entering || carDoorBusy()) return;
    if (seatAt) stand();
    entering = { x: st.pos.x, z: st.pos.z, arrival: st.tpFrom, ready: false };
    const job = enter0(c);
    try {
      // The steps to the door cover the usual wait. Only a slow download still needs the waiting screen.
      const late = await Promise.race([job.then(() => false), new Promise(r => setTimeout(r, 1800, true))]);
      if (late && !entering.ready && !entryCancelled(entering)) await loadRoom('shop', c.name || '가게', () => job);
      await job;
    } catch (error) {
      if (inside?.c === c) exit();
      if (baseMask != null) { g.camera.layers.mask = baseMask; baseMask = baseRender = null; }
      // Browsers cache failed module imports under the same URL.
      retry = '?retry=' + Date.now();
      roomMod = peopleMod = rooms = null; // also one that never answered
      indP?.catch(() => { indP = null; });
      g.toast(T.shopRetry);
      console.warn('[shop]', error);
    } finally { entering = null; scanT = 0; if (!inside) { D.body.classList.remove('ci-door'); door.release(); if (st.seat === control) st.seat = null; } door.reveal(); door.push(false); }
  }
  async function enter0(c) {
    // Capture a valid walk before the passage and lazy imports. Recheck the
    // couple at the door once the room can actually offer them a table.
    // Cut the street interval at the door. A first shader compile is not a longer outing.
    const arrivalTime = {at: Date.now(), h: hourNow()};
    const mine = entering, host = g.npc?.(), walk = host?.life?.lastWalk;
    const admission = walk && host.takeCompanion?.(c,true) ? {walk, at:Date.now(), control} : null;
    // 입장 중 시민 모델이 불러와지는 경우에도 문을 통과한 뒤 같은 명단과 외모를 쓴다.
    const loading = g.npc?.() || (!/[?&]npc=0(?:&|$)/.test(location.search) && window.__game?.ensureNpc?.().catch(() => null));
    const real = !!loading, lowDev = lowRooms();
    // Up to the door while everything loads. The hand stays on the door until the room is ready.
    const at = door.front(doorOf(c, st.pos), c), outside = { camYaw: st.camYaw, camPitch: st.camPitch, camDist: st.camDist, yaw: st.yaw };
    st.seat = control; prompt.style.display = 'none'; lastPh = null;
    // Stop work on the room as soon as the guided walk is interrupted.
    const walked = door.approach(at).then(async ok => {
      if (!ok) mine.cancel = true;
      const game = globalThis.__game, winter = game?.weather?.winter;
      if (ok && entering === mine && winter?.depth > .2 && !entryCancelled(mine)) {
        game.hands?.react?.('sleeve', { seconds: .66, still: true });
        await new Promise(done => setTimeout(done, 660));
        if (entering !== mine || entryCancelled(mine)) return false;
        winter.shake?.();
        game.hands?.react?.('bounce', { seconds: .48, still: true });
        await new Promise(done => setTimeout(done, 480));
      }
      return ok && entering === mine && !entryCancelled(mine);
    });
    const [mod, spm] = await Promise.all([roomMod ||= import(new URL('interact/interiors.js', D.baseURI).href + retry), real ? loadPeople() : null, indoor()]);
    await Promise.race([mod.ready?.(J.rooms[c.sk]), new Promise(f => setTimeout(f, 2500))]);   // chairs and breads from a file; the room does without them
    // A body swap, boarded bus or teleport can precede the first lazy import.
    const gone = () => entering !== mine || entryCancelled(mine) || carDoorBusy() || st.mode !== 'walk' || st.home?.active || g.traffic?.()?.riding ||
      hypot(st.pos.x - mine.x, st.pos.z - mine.z) > 7 || shopLimit(c.sk) || !isOpen(c.sk, c); // entering !== mine: called off on the waiting screen
    if (gone()) return;
    const THREE = g.THREE, kind = J.rooms[c.sk], room = await roomsOf(mod).take(roomWish(c, real && !!spm), gone);
    if (!room) return;
    // The room stands inside the building, clear of the pavement, so that nobody outside walks round an unseen customer.
    const ox = at.x - at.nx * 7.4, oz = at.z - at.nz * 7.4;
    const floor = Number.isFinite(c.floorY) ? c.floorY : -Infinity;
    let y = floor; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) y = Math.max(y, g.heightAt(ox + a * room.W / 2, oz + b * room.D / 2));
    const { scene: rs, sun } = room.stage || roomStage(THREE, room, mod.LAYER);
    room.group.position.set(ox, y, oz); room.group.updateMatrixWorld(true);
    sun.position.add(room.group.position); sun.target.position.copy(room.group.position); rs.add(sun.target);
    const cam = g.camera, GR = window.__game?.renderer;
    let people = null, closed = false;
    // Reserve seats against the other players already at this shop.
    // Publish our own visit only after the room has finished loading.
    const online = { id: roomId('shop' + (c.sk || kind), c.name || '', c.x, c.z), scene: rs, layer: mod.LAYER, o: { x: ox, y, z: oz }, at: { x: c.x, z: c.z } };
    function attachPeople(N) {
      if (!spm || !N?.ready || !N.pool || people) return;
      shopStaff = spm.shopStaff;
      people = spm.shopPeople({ occupied: seatAt, diners, teams, arrivalTime, online, G: window.__game || g, N, room, O: room.group.position, shop: c, admission, name: c.name, kind, sk: c.sk, J, hourNow, T, fmt, THREE, LAYER: mod.LAYER, low: lowDev, dayMul: crowdDayMul(J.crowd?.[c.sk] ? c.sk : kind, J.crowd) * eventMul(J.crowd?.event?.[c.sk] ? c.sk : kind, J.crowd, (window.__game || g).news?.crowd?.(at.x, at.z, 1)) });
      const guests = N.guests;
      if (people && guests?.length && !inside) N.nearAv?.arriving?.(guests, () => !closed && !inside && N.guests === guests && !gone());
    }
    room.assist = (x, z) => inside?.people?.crew?.assist(x, z);
    attachPeople(g.npc?.());
    if (spm && !people) Promise.resolve(loading).then(async n => {
      await n?.readyPromise;
      if (closed || g.npc?.() !== n) return;
      attachPeople(n);
      if (inside?.room === room) inside.people = people;
    }).catch(e => console.warn('shop people', e));
    const scrap = () => {
      // The companion claimed a seat for this walk before the shaders were ready.
      // Cancelling at the door must leave that invitation available.
      if (admission && walk.entered) delete walk.entered;
      closed = true; people?.dispose(); rs.remove(room.group); room.dispose();
    };
    // 셰이더 미리 컴파일: 실내 재질을 문까지 걷는 동안 백그라운드로 컴파일해 둔다(KHR_parallel_shader_compile)
    if (GR?.compile) try {
      await crowd()?.light?.();
      const order = orderShaders(GR, { scene: rs }, cam, mod.LAYER, [g.getPerson()], crowd()); let step, t = performance.now();
      while (!(step = order.next()).done && !gone()) if (performance.now() - t > 6) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); }
      // A first visitor may wait for some seconds here, behind the waiting screen. Drawn earlier, the picture and the whole page would stop instead.
      await shadersReady(GR, step.done ? step.value : [], 60000, gone);
    } catch (e) { console.warn('[shop] warm up', e); }
    mine.ready = true;
    if (!await walked || gone()) { scrap(); return; }
    await door.pull();
    if (gone()) { scrap(); return; }
    // The door gives way: a short dip, under which the street is looked at once more and the room takes its place.
    D.body.classList.add('ci-door'); sfx(kind === 'conv' ? 'chime' : 'door');
    await door.cover();
    const street = createStreetView({ THREE, LAYER: mod.LAYER, renderer: GR, aim: door.aim, doc: D, warm: () => {
      const eye = cam.clone(false); eye.layers.mask = baseMask ?? 1; eye.position.set(lookout.eye[0], lookout.eye[1] + 1.6, lookout.eye[2]); eye.rotation.set(0, at.heading + Math.PI, 0); eye.fov = 90;
      return warmView(THREE, GR, g.scene, eye);
    } });
    // The window can be upstairs. Keep the feet at the street door for the return trip.
    const sill = Math.max(st.pos.y, floor);
    const lookout = { eye: [st.pos.x, sill, st.pos.z], rise: sill - st.pos.y, yaw: at.heading }, sky = () => (shopWeather(g)?.mode ?? '') + ' ' + (g.env?.tod ?? '');
    const mask0 = baseMask ?? cam.layers.mask; let outlook = null;
    // The real street, drawn anew in every picture. The WebGPU renderer composes its picture differently and keeps the single shot.
    if (GR?.isWebGLRenderer && GR.clearDepth && openGlass(room)) {
      const w = at.door || (at.known ? c : { x: st.pos.x - at.nx * .9, z: st.pos.z - at.nz * .9 });
      outlook = createStreetLive({ THREE, renderer: GR, camera: cam, person: () => g.getPerson(), scene: g.scene, room, layer: mod.LAYER, mask: mask0, heading: at.heading, bright: () => 1 + .3 * lightAt(hourNow()), // estimate: by day the street outshines a room
        front: { x: ox, y, z: oz + room.D / 2 + .06 }, out: { x: w.x + at.nx * SILL, y: sill, z: w.z + at.nz * SILL } });
    } else if (GR && (room.openFront || kind === 'cafe' || kind === 'rest') && await street.capture(lookout, hourNow(), sky())) street.attach(room);
    if (gone()) { scrap(); street.drop(); return; }
    door.release(); door.shut();
    const ent = { x: st.pos.x, y: st.pos.y, z: st.pos.z }, arrival = st.tpFrom;
    if (baseMask == null) baseMask = cam.layers.mask; if (!baseRender && GR && !GR.render.__ci) baseRender = GR.render;
    const mask = baseMask, person = g.getPerson(), R0 = GR?.render?.__ci ? baseRender : GR?.render;
    person.traverse(o => o.layers.enable(mod.LAYER));
    cam.layers.set(mod.LAYER);
    if (GR && R0) GR.render = Object.assign(function (sc, camera) { // 바깥 장면을 그리라 하면 실내 장면(사람 포함)을 대신 그린다
      if (sc !== g.scene || door.looking || outlook && (outlook.drawing || camera !== cam)) return R0.call(GR, sc, camera); // looking: the street picture is being renewed
      const indoors = () => { const p = g.getPerson(), par = p?.parent; if (p) rs.add(p); R0.call(GR, rs, camera); if (p && par) par.add(p); };
      if (outlook) outlook.render(() => R0.call(GR, sc, camera), indoors); else indoors();
    }, { __ci: 1 });
    // Outside this picture the game sees the street: what it leaves out as unseen has to be unseen through the windows
    if (outlook) { st.window = outlook.seen; g.scene.userData.outlook = outlook; } // people/levels.js, npc/npc.js
    const hw = room.W / 2 - 0.35, hd = room.D / 2 - 0.35;
    let windowT = 0;
    // The clerk asks customers not to come behind the counter. Whoever already is there can walk out.
    const staffSide = (x, z) => tillFor?.room === room && !!till?.behind(x, z) && !till.behind(lx, lz) && (till.told(), true);
    const hit = (x, z) => Math.abs(x) > hw || Math.abs(z) > hd || room.solid.some(([a, b, c2, d2]) => x > a - 0.3 && x < c2 + 0.3 && z > b - 0.3 && z < d2 + 0.3) || staffSide(x, z);
    // Arrive in the doorway and walk on to the clear spot. Any movement key takes over at once.
    let goal = shopEntry(room, people), heldIn = false, [lx, lz] = room.door;
    if (hit(lx, lz) || !globalThis.requestAnimationFrame) { [lx, lz] = goal; goal = null; } else lz = Math.max(goal[1], lz - .35);
    const chairs = kind === 'rest' || kind === 'cafe' ? room.seats : null;
    function stride(vx, vz, dt) {
      const px = lx, pz = lz;
      const dx = chairs ? pastChairs(chairs, people?.occupiedChair, 0, lx, lz, vx * dt) : vx * dt;
      if (!hit(lx + dx, lz)) lx += dx;
      const dz = chairs ? pastChairs(chairs, people?.occupiedChair, 1, lz, lx, vz * dt) : vz * dt;
      if (!hit(lx, lz + dz)) lz += dz;
      // Feet stop at a chair even when the player is still holding forward.
      if (chairs && dt > 0) g.velVec.set((lx - px) / dt, 0, (lz - pz) / dt);
      else g.velVec.set(vx, 0, vz);
    }
    // Friends of the same shop: the sign's own spot on the map is the same on every device
    const company = openPlace(online);
    const mates = createFriendsTable({ room, dishes: dishNames, seat: () => seatAt && !seatAt.lean ? { x: seatAt.x - ox, z: seatAt.z - oz } : null, giveUp: () => { stand(); g.toast(globalThis.__i18n?.tr?.(T.seatBusy) ?? T.seatBusy); } });
    // The chair nearest to a friend on the same table says so
    const tables = room.seatTables, tableMate = (x, z) => { const list = friends(); if (!list.length) return null; const i = room.seats.findIndex(s => s[0] === x && s[1] === z);
      const f = list.find(f => f.sit && room.seats.some((s, k) => hypot(s[0] - f.x, s[1] - f.z) < .3 && (tables ? tables[k] === tables[i] : hypot(s[0] - x, s[1] - z) < 1.8))); return f ? fmt(globalThis.__i18n?.tr?.('{n}님과 같은 식탁에 앉기') ?? '{n}님과 같은 식탁에 앉기', { n: f.name }) : null; };
    const goalHere = () => { const l = g.npc?.()?.life; return !!l?.goal?.shop && l.goal.name === c.name && !l.done?.has(l.k); };
    inside = {
      c, room, people, at, outlook, arrival, scene: rs, layer: mod.LAYER, street: ent, tab: [], pending: 0, cw: room.counter.length ? [ox + room.counter[0], oz + room.counter[1]] : null,
      tick(dt) {
        if ((windowT += dt || 1/60) >= 2) { windowT = 0; if (street.mesh) { street.keep(lookout, hourNow(), sky(), mask).catch(() => {}); } }
        if (people) {
          const o = room.group.position, sx = seatAt ? seatAt.x - o.x : lx, sz = seatAt ? seatAt.z - o.z : lz;
          people.update(Math.min(dt || 1 / 60, 0.25), sx, sz);
          people.label(g.camera, sx, sz);
        }
        mates.update(dt || 1 / 60);
      },
      near(out) {
        const L = (x, z) => hypot(lx - x, lz - z);
        people?.near(lx, lz, out);
        const owe = total(inside.tab, true);
        if (L(...room.door) < 1.4) out.push({ kind: 'exit', d: L(...room.door), r: 1.4, icon: '🚪', label: owe ? fmt(T.exitPay, { w: won(owe) }) : T.exit });
        // 15차 비평: 목표 가게 안에서는 '말 걸기'만 떠서 칸을 끝낼 수 없었다. 이 가게가 지금 일과의 목표면 계산대 주문이 E를 먼저 받는다 (low -1)
        if (room.counter.length && L(...room.counter) < 1.8) out.push({ kind: 'shop', sk: c.sk, clockId: c.clockId, name: c.name, cat: c.cat, x: c.x, z: c.z, word: c.word, inRoom: 1, d: L(...room.counter), r: 1.8, low: goalHere() ? -1 : 0, icon: kind === 'kara' ? '🎤' : c.icon, label: T[kind === 'kara' ? 'singHere' : kind === 'pc' ? 'pcHere' : 'order'] });
        c.desks?.(room, lx, lz, out, till); // the counters of whoever opened the room: a ski house sells passes and hires out gear
        for (const [sx, sz, k2, icon, si] of room.spots || []) if (L(sx, sz) < 1.2) out.push({ kind: 'spot', sk: k2, si, d: L(sx, sz), r: 1.2, icon, label: T['sp_' + k2] });
        for (const [sx, sz, yaw, seatHeight] of room.seats) if (L(sx, sz) < 1.1 && !people?.taken(sx, sz) && !seatedAt(sx, sz)) out.push({ kind: 'seat', x: ox + sx, z: oz + sz, y, seatHeight, yaw, d: L(sx, sz), r: 1.1, icon: '🪑', label: tableMate(sx, sz) || people?.seatLabel?.(sx, sz) || T.sitIn });
      },
      step(dt) {
        if (hypot(st.pos.x - ox - lx, st.pos.z - oz - lz) > 1.5 || st.mode !== 'walk') { exit(); return false; }
        const k = g.keys, f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), sd = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
        const sp = k.has('ShiftLeft') ? 3.6 : 2.2;
        g.velVec.set(0, 0, 0);
        const out = this.out2;
        // Holding forward follows the aisle. Releasing it stops the
        // approach, and holding it past the last step keeps a full stride.
        if (goal) {
          if (sd || f < 0 || (heldIn && !f) || (f && hypot(goal[0] - lx, goal[1] - lz) <= sp * dt)) goal = null;
          else if (f) heldIn = true;
        }
        const to = out || goal;
        if (to) {
          const dx = to[0] - lx, dz = to[1] - lz, d = hypot(dx, dz), v = Math.min(out ? 2.4 : f ? sp : 1.5, d / dt), vx = d ? dx / d * v : 0, vz = d ? dz / d * v : 0;
          const px = lx, pz = lz;
          stride(vx, vz, dt);
          if (d < .05 || hypot(lx - px, lz - pz) < v * dt * .2) { goal = null; g.velVec.set(0, 0, 0); }
          const face = out ? 0 : d > .4 ? Math.atan2(dx, dz) : st.yaw, e = face - st.yaw; st.yaw += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 12);
          if (out) { const c = Math.PI - st.camYaw; st.camYaw += Math.atan2(Math.sin(c), Math.cos(c)) * Math.min(1, dt * 7); st.camPitch += (.16 - st.camPitch) * Math.min(1, dt * 5); }
        } else if (f || sd) {
          const a = st.camYaw + Math.PI - Math.atan2(sd, f), go = sp * (g.npc?.()?.room?.ease(Math.sin(a), Math.cos(a)) ?? 1), vx = Math.sin(a) * go, vz = Math.cos(a) * go; // people in the way: npc/room-reacts.js
          stride(vx, vz, dt);
          const d = a - st.yaw; st.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 12);
        }
        st.pos.set(ox + lx, y, oz + lz); st.vy = 0; st.onGround = true;
        const pr = g.getPerson(); pr.position.copy(st.pos); pr.rotation.set(0, st.yaw, 0);
        this.clampCamera(st.pos.x, st.pos.z);
        return true;
      },
      // 앉은 동안에도 현재 자리와 시선에서 벽까지의 거리로 제한한다.
      // The picture indoors is door.view(). st.camDist only carries the wheel and the pinch there.
      clampCamera() { if (!(st.camDist > 0)) st.camDist = ZOOM; },
      out(walking) {
        // Only a room we crossed into can change the table list.
        people?.depart?.();
        company(); mates.dispose(); people?.dispose(); outlook?.toRoom(); if (outlook) st.window = g.scene.userData.outlook = null;
        if (GR && R0) GR.render = R0; baseMask = baseRender = null; globalThis.__game?.weather?.winter?.enter(); rs.remove(room.group); street.drop(); room.dispose(); cam.layers.mask = mask; closed = true;
        if (arrival !== st.tpFrom) { st.camDist = outside.camDist; return; } // already somewhere else
        st.pos.set(ent.x, ent.y, ent.z);
        Object.assign(st, outside, walking ? { yaw: at.heading, camYaw: at.heading + Math.PI } : null); // on foot: facing the street, the camera behind
      },
    };
    // Every room opens at +Z. The outdoor heading can face the door.
    st.camYaw = 0; st.camPitch = .16; st.yaw = Math.PI; st.camDist = ZOOM;
    st.pos.set(ox + lx, y, oz + lz);
    inside.clampCamera(st.pos.x, st.pos.z);
    globalThis.__game?.weather?.winter?.enter(rs,mod.LAYER,st.pos);
    st.seat = control; D.body.classList.add('ci-inside');
    D.getElementById('mini')?.setAttribute('aria-label', (globalThis.__i18n?.tr ?? String)('위치와 이동 정보'));
    const buttons = [['x', T.inOut, () => leave()], ['', T.inPhone, () => { for (const t of ['keydown', 'keyup']) D.body.dispatchEvent(new KeyboardEvent(t, { code: 'KeyI', key: 'i', bubbles: true })); }]];
    if (kind === 'kara') buttons.splice(1, 0, ['ci-select', T.karaPick, songMenu]);
    (await indoor()).draw(['', c.name], buttons);
    if (kind === 'kara') songMenu();
    // The first picture of the room uploads its geometry. Show it once it is drawn.
    await door.frame();
    door.reveal();
    setTimeout(() => { D.body.classList.remove('ci-door'); }, 700);
    setTimeout(() => {
      if (inside?.room !== room) return;
      if (kind === 'pc') g.toast(T.pcIn); g.toast(people?.welcome?.() || fmt(T.welcome, { s: c.name })); }, 120);
  }
  // Out through the door: up to it, a push, the same short dip, and two steps onto the pavement.
  async function leave() {
    const r = inside; if (!r || leaving) return;
    leaving = true;
    try {
      if (open) close();
      if (seatAt) stand();
      prompt.style.display = 'none'; lastPh = null;
      D.body.classList.add('ci-door'); sfx('door');
      const o = r.room.group.position, near = hypot(st.pos.x - o.x - r.room.door[0], st.pos.z - o.z - r.room.door[1]) < 2.2;
      if (near && globalThis.requestAnimationFrame) { r.out2 = [r.room.door[0], r.room.D / 2 - .4]; door.push(true); await new Promise(f => setTimeout(f, 340)); }
      await door.cover();
      if (inside !== r) return;
      exit(true);
      st.seat = control; door.stepOut(r.at);
      await door.frame();
    } finally { leaving = false; door.push(false); door.reveal(); D.body.classList.remove('ci-door'); }
  }
  function exit(walking) {
    if (!inside) return;
    stopSong?.();
    if (inside.room.kind === 'kara') close();
    if (open) close();
    cur = held = lastPh = null; scanT = 0; prompt.style.display = 'none';
    salon?.end();
    const r = inside; inside = null; seatAt = null; control.focusY = undefined; r.out(walking === true); D.body.classList.remove('ci-inside');
    D.getElementById('mini')?.setAttribute('aria-label', (globalThis.__i18n?.tr ?? String)('전국 지도'));
    // 계산 안 하고 나가면 문 앞에서 계산한 것으로 (먹튀는 두지 않는다). 돈이 모자라면 다음에 달라는 말
    cancelUnserved(r);
    if (r.tab.length) settle(r).then(ok => { if (!ok) g.toast(T.tabShort); });
    if (basket.length) { basket = []; setTimeout(() => g.toast(T.basketDrop), 900); }
    if (walking === true) return;
    D.body.classList.remove('ci-door'); door.push(false); sfx('door'); door.cover(0).then(() => door.reveal());
  }
  // 앉은 자세: 아바타 골격(Quaternius UpperLeg/LowerLeg) 또는 기본 인형 다리를 굽힙니다. avatar.update 뒤에 불려야 합니다.
  const bones = new WeakMap();
  function pose() {
    const p = g.getPerson();
    if (!p) return;
    if (seatAt.path === 'walk' || seatAt.leave) return;          // 아직 서 있거나 일어서는 중
    const { y, lean, seatHeight } = seatAt, { x, z } = seatAt.path ? st.pos : seatAt, yaw = seatAt.path ? st.yaw : seatAt.yaw;
    p.rotation.set(0, yaw, 0);
    if (lean) { p.position.set(x, y - .1, z); return; }
    // 골격이 직접 골반을 내린다. 캐릭터 전체까지 내리면 의자를 뚫고 바닥에 앉는다.
    const av = g.avatar?.();
    if (av?.ready && av.sit && p.children.some(o => o.visible && o.name === 'seoul-quaternius-avatar')) {
      p.position.set(x, y, z);
      av.sit(seatHeight);
      return;
    }
    p.position.set(x, y + (seatHeight == null ? 0 : seatHeight - .42) - (J.seatDrop ?? .42), z);
    let b = bones.get(p);
    if (!b) bones.set(p, b = ['UpperLeg.L', 'UpperLeg.R', 'LowerLeg.L', 'LowerLeg.R'].map(n => p.getObjectByName(n)));
    if (b[0]) { b[0].rotation.x = b[1].rotation.x = J.sitHip ?? -1.45; b[2].rotation.x = b[3].rotation.x = J.sitKnee ?? 1.5; }
    const u = p.userData; if (u.ll) { u.ll.rotation.x = u.rl.rotation.x = -1.5; }
  }

  function use() {
    if (st.metro) return st.metro.action();
    if (st.stay) return true; // 실려 가거나 유치장, 응급실에 있다: 자기 카드가 E를 받는다 (life/carried.js, life/stay-room.js)
    if (entering || leaving || stopSong || inside && g.npc?.()?.open) return true;
    if (open) { close(); return true; }
    if (scannedHome !== activeHome()) return true;
    if (!scannedHome && !inside && (checking?.() || st.activityTrip?.pending?.() || globalThis.__game?.visit?.settling)) return true;
    if (seatAt && lostSeat(seatAt)) { stand(); return true; }
    if (seatAt?.waitScan) return true; // sitting down or returning from the menu
    if (seatAt && !cur) { if (seatAt.path) seatAt.leave ||= Math.max(.05, seatAt.t); else stand(); return true; }
    if (!cur) return !!inside || !!st.home?.active || !!globalThis.__game?.visit?.reservesKey;
    if (cur.kind === 'till') { till?.press(); return true; } // the prompt stays: a press only hurries or answers
    // A rhythm game keeps the displayed action between beats. Recheck both
    // the round and the visitor before letting another press reach it.
    const c = cur, repeat = c.kind === 'visit' && c.repeatWhile;
    if (repeat && c.run(c) !== false && repeat()) return true;
    cur = null; prompt.style.display = 'none'; lastPh = null;
    if (repeat) { scanT = 0; return true; }
    if (c.kind === 'taxi' && !canHail(st.pos)) return true;
    if (visitOffer(c)) holdOffer();
    if (!inside && !c.run && byHand(c)) return true;
    const result = (c.run || act[c.kind])?.(c);
    if (c.kind === 'home' && c.inRoom && result === false) scanT = 0;
    return true;
  }
  // 길가 물건: 걸어가 손이 닿은 순간에 일이 일어난다. 움직이면 그만둔다. 손댈 곳을 모르는 물건은 false(예전처럼 바로)
  function byHand(c) {
    if (hands.busy) return true;
    const go = () => act[c.kind]?.(c), H = THINGS[c.kind];
    if (c.kind === 'taxi') { hands.react('high_hand', { seconds: 1.5 }); return false; }
    if (c.kind === 'guard') { hands.react('bow', { seconds: 1.9 }); return false; }
    if (c.kind === 'cross') { hands.react('press', { seconds: 1.2 }); globalThis.__koopSfx?.cue?.('kiosk_tap', .35, undefined, undefined, { delay: .5 }); return false; }
    if (c.kind === 'shade') { hands.react('shade', { seconds: 2.4 }); return false; }
    if (c.px == null) return false;
    if (c.kind === 'phone') { // 수화기를 들어 귀에 대고, 메뉴를 닫으면 내려놓는다
      let called = false;
      void hands.do('use_at', spotOf(c, [-.10, 1.36, -.22]), { stand: spotOf(c, [0, 0, .26]), facing: c.yaw + Math.PI, hand: 'shaft', palm: [-1, 0, .1], fingers: [-.2, 1, .2], side: 'L', until: () => called && !open,
        touch: () => { globalThis.__koopSfx?.cue?.('switch', .4); go(); called = true; }, move: (d, t) => { if (t > .15) d.do = 'call'; } });
      return true;
    }
    if (c.kind === 'gym') return exercise(c, go);
    if (!H) return false;
    const s = spotOf(c, [H.stand[0], 0, H.stand[1]]);
    void hands.do(H.do, spotOf(c, H.at), { ...H, stand: s, points: H.tap && { tap: spotOf(c, H.tap) }, sound: null,
      touch: () => { const [n, v] = H.cue; for (let i = 0; i < (H.times || 1); i++) globalThis.__koopSfx?.cue?.(n, v, undefined, undefined, { delay: i * .27 }); setTimeout(go, H.do === 'drink_tap' ? 1400 : (H.hold || 0) * 700); } });
    return true;
  }
  function exercise(c, go) {
    const key = Object.keys(GYM).find(k => c.model?.startsWith(k)), M = GYM[key];
    if (!M) { hands.react('stretch', { seconds: 3.6 }); return false; }
    if (M.seat) { // 눕는 기구: 옆에 서서 걸터앉고 발을 봉 아래에 넣은 뒤 윗몸을 일으킨다
      void hands.do(M.do, spotOf(c, M.seat), { stand: spotOf(c, [M.stand[0], 0, M.stand[1]]), facing: c.yaw + M.turn, points: { bar: spotOf(c, M.bar) }, arg: { up: 1 }, reach: M.on, back: M.off, hold: M.beat * M.times,
        move: (d, t) => { d.arg.up = .5 + .5 * Math.cos(t / M.beat * 2 * Math.PI); } }).then(ok => { if (ok) go(); });
      return true;
    }
    const L = spotOf(c, M.L), R = spotOf(c, M.R), mid = { x: (L.x + R.x) / 2, y: L.y, z: (L.z + R.z) / 2 }, long = M.seconds || M.beat * M.times;
    void hands.do(M.do, mid, { stand: spotOf(c, [M.stand[0], 0, M.stand[1]]), facing: c.yaw + M.turn, points: { L, R }, own: true, arg: { k: M.do === 'waist' ? 1 : 0, lift: M.lift }, reach: .5, back: .3, hold: long,
      move: M.beat && ((d, t) => { d.arg.k = .5 - .5 * Math.cos(t / M.beat * 2 * Math.PI); }) }).then(ok => { if (ok) go(); });
    return true;
  }

  // 공용 Esc 메뉴(src/ui/menu.js): 패널이 열려 있으면 바쁨, 조작 도움말 한 줄
  const ui = window.__game?.ui;
  ui?.addBusy?.(() => !!stopSong || open || infoWin.classList.contains('on')); ui?.addHelp?.(T.helpT, T.help);
  // 관광지에서 할 수 있는 일과 구조물 (public/sites): 가까이 가면 그곳 파일만 받는다
  let sites = null;
  import('../sites/index.js').then(m => { sites = m.createSites(g, { register: p => providers.push(p), pay, show, sfx, hour: hourNow }); if (window.__game) window.__game.sites = sites; }).catch(e => console.warn('[sites]', e));
  // The activity app and wishes use the same first matching sign rule and menu.
  function activityShop(kind) {
    const key = kind === 'bowl' ? 'sport' : kind, rule = shopRe.find(r => r[0] === key);
    return rule?.[1] && (name => rule[1].test(name) && shopRe.find(r => !r[1] || r[1].test(name)) === rule &&
      subKind(key, J, name) === kind);
  }
  // A wish looks farther than a door prompt, and only when the player asks.
  // Compare each entrance with its own ground and keep the sign's opening hours.
  function findOpenShop(kind) {
    const accepts = activityShop(kind);
    if (!accepts || shopLimit(kind)) return;
    let nearest;
    function check(signs) {
      for (const s of signs) {
        const [x, z, y, name] = s, dx = x - st.pos.x, dz = z - st.pos.z;
        if (dx * dx + dz * dz > 800 * 800 || !accepts(name)) continue;
        const d = hypot(dx, dz);
        if (nearest && nearest.d <= d || Math.abs((s.entryY ?? y) - g.heightAt(x, z)) > 7) continue;
        if (isOpen(kind, { name, x: s.pinX ?? x, z: s.pinZ ?? z })) nearest = { name, x, z, d };
      }
    }
    for (const group of g.streamer?.root?.children || []) for (const mesh of group.children) {
      if (mesh.userData?.signInfo) check(mesh.userData.signInfo);
    }
    if (globalThis.__floorSigns?.shops) check(globalThis.__floorSigns.shops);
    return nearest;
  }
  return {
    metroQuote, metroRun, metroEnter, metroExit, railTell, busQuote, busEnter, metroHour:hourNow,
    register: p => providers.push(p), show,
    activityShop, findOpenShop,
    mealStops(x,z) {
      const out = [];
      shopNear(x,z,out,false,true);
      return out.sort((a,b) => a.d-b.d);
    },
    shopSchedule,
    // Recheck a previously offered branch without re-scanning signs or storing a callback on it.
    isShopOpen: shop => isOpen(shop.sk, shop),
    shopWorkers() {
      if (!shopStaff || !teams.size && !inside?.people) return;
      const ids = shopStaff(teams, (window.__game || g).manifest?.worldId, hourNow());
      inside?.people?.reserveStaff(ids);
      return ids;
    },
    get open() { return open || infoWin.classList.contains('on'); }, get current() { return scannedHome === activeHome() ? cur : null; },
    get checkingOffer() { return scannedHome !== activeHome() || !!checking?.(); },
    use, close, beforeBody, run: c => (c.run || act[c.kind])?.(c), exitRoom: () => { stand(); exit(); }, get inside() { return !!inside; }, get floor() { return inside?.room; }, room: () => inside && { name: inside.c.name, sk: inside.c.sk, counter: inside.cw }, people: () => inside?.people?.info(), peopleNear: (x, z) => { const o = []; inside?.people?.near(x, z, o); return o; },
    critic: async () => (await indoor()).critic(['.ci-prompt', '#ci-prompt', '#life-pill']), // run: 다른 모듈,테스트가 상호작용 하나를 바로 실행
    update(dt) {
      sites?.step(dt); window.__game?.places?.step?.(dt);
      if (!inside) door.tick(dt); hands.step(dt); contact.step(dt); vault.step(); rail.step(dt, !!inside || !!st.home?.active || !!st.stay || !!st.metro); loose.step(dt, !!inside || !!st.home?.active || !!st.stay); knock.step(dt, !!inside || !!st.home?.active || !!st.stay || !!st.metro); keeper?.step(dt, !!inside || !!st.home?.active || !!st.stay || !!st.metro); talking();
      cleaners.step(dt, inside || st.home?.active || st.stay || st.metro, open);
      if (st.metro || st.stay) { st.rainHands = null; cur = waitBus = null; prompt.style.display = 'none'; lastPh = null; rooms?.drop(); return; }
      if (inside && st.mode !== 'walk') exit();
      if (!inside) outOfShop(dt);
      st.rainHands = inside ? null : umbrella.outside();
      roomAhead(dt);
      inside?.outlook?.toRoom(); if (!door.afterCamera() && inside) { door.view(inside.room, dt, control.focusY); salon?.view(g.camera, dt || 1 / 60, g.getPerson()); }
      // 안전장치: 실내가 아닌데 그리기가 실내에 묶여 있거나 카메라가 실내 층만 보면 바깥으로 되돌린다
      if (!inside && !entering) { const GR = window.__game?.renderer; if (GR?.render?.__ci && baseRender) GR.render = baseRender; if (baseMask != null) { g.camera.layers.mask = baseMask; baseMask = baseRender = null; } }
      const home = activeHome();
      if ((scanT -= dt) <= 0 || home !== scannedHome) { scanT = 0.15; scan(home); if (warmed !== 1) warmUp();
        const rd = !!g.traffic?.()?.riding; if (rideOn && !rd && busLeg) { xfer = { ...busLeg, t: Date.now() }; busLeg = null; } rideOn = rd; if (open && !inside && openAt && hypot(st.pos.x - openAt[0], st.pos.z - openAt[1]) > 40) close(); }
      if (seatAt) pose();
      if (boostT > 0 && (boostT -= dt) <= 0) st.walkMul = 1;
      if (waitBus) {
        const tr = g.traffic();
        if (hypot(st.pos.x - waitBus.x, st.pos.z - waitBus.z) > 3 || st.mode !== 'walk') waitBus = null;
        else if (tr?.nearestBus?.(st.pos, 16)) { const nb = tr.nearestBus(st.pos, 16), no = nb?.showNo ?? nb?.lineNo, sido = waitBus.sido, xs = xferOf((waitBus.std ? seoulBusFare(no) : null) || waitBus.xs.f, false, no, sido), f = xs.n; waitBus = null; pay(f).then(ok => { if (ok && tr.toggleBusRide()) { kpRide(f, sido); busLeg = { paid: xs.base, k: xs.k, nos: xs.nos }; g.toast(fmt(T.busBoard, { n: f.toLocaleString() })); } }); }
      }
      if (crossL) {
        const p = st.pos, L = crossL;
        if (hypot(L[0] - p.x, L[1] - p.z) > (L[7] || 12) + 20) crossL = null;
        else if (g.npc()?.pedGo?.(p.x, p.z, L[0] - p.x, L[1] - p.z)) { crossL = null; g.toast(T.crossGo); }
      }
    },
  };
}

export function streetPropsNear(slots, objNamed, x, z, out, hour, y) {
  for (const [name, kind, r, ox, oz, label, icon, seat] of slots) {
    const m = objNamed(name);
    if (!m?.count || !(m.visible || m.streetBatch?.visible)) continue;
    const a = m.instanceMatrix.array;
    for (let i = 0; i < m.count; i++) {
      const o = i * 16, px = a[o + 12], pz = a[o + 14], d = hypot(px - x, pz - z);
      if (d > r + 1.5) continue;
      // 매대 뒤 상인이 선 자리에서는 손님용 주문 안내를 띄우지 않는다.
      if (m.name === 'myeongdong-central' && (x-px) * a[o + 8] + (z-pz) * a[o + 10] < 0) continue;
      if (kind === 'street' && (Math.abs(a[o + 13] - y) > 2.5 ||
        hour != null && shopHours.streetStallOpen?.(px, pz, hour) === false)) continue;
      // 로컬 (ox, oz)를 월드로: 행렬 첫 열 = 로컬 x축, 셋째 열 = 로컬 z축 (회전만, 스케일 1 가정)
      const wx = px + a[o] * ox + a[o + 8] * oz, wz = pz + a[o + 2] * ox + a[o + 10] * oz;
      const point = { kind, x: wx, z: wz, px, pz, model: name, y: a[o + 13], yaw: Math.atan2(a[o + 8], a[o + 10]), d: hypot(wx - x, wz - z), r, label, icon };
      if (seat) point.seatHeight = seat; // 좌판 높이(m): 모델에서 잰 값
      if (m.name === 'myeongdong-central') point.central = true;
      out.push(point);
    }
  }
}
