// 전국 한국 생활비, 지역 물가, 교통 요금, 환승할인, 계절 광열비 및 생활 상태 복원 단위 검증
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  REGIONS, detectRegion, seasonalUtility, housingShareOf,
  calcTransitFare, calcTaxiFare, scaleMealPrice, calcDeliveryTip, calcHomeDeposit, calcKtxFare,
} from '../public/lib/kr-life-economy.js';
import { monthOf, settleWallet } from '../public/god/body.js';
import { activityNeeds, hydrateLifeState } from '../public/life/life.js';

// 같은 식비를 냈는데 시간을 넘긴 집밥만 간식으로 계산되지 않도록 검사한다.
{
  const { acts } = JSON.parse(fs.readFileSync('public/data/life.json', 'utf8'));
  const snack = activityNeeds(acts, 'eat', { w: .8 });
  const home = activityNeeds(acts, 'eat', { w: .8, fullMeal: true });
  assert.deepEqual(home, { ...snack, hun: acts.offmeal[0].hun });
  assert.equal(snack.hun, acts.eat[0].hun * .8);
  assert.ok(snack.hun < home.hun);
  assert.deepEqual(activityNeeds(acts, 'eat', { w: .8 }), snack);
}

// 1) 전국 지역 판별: 지명 문자열 및 위경도 좌표
assert.equal(detectRegion('서울특별시 강남구 역삼동').id, 'gangnam');
assert.equal(detectRegion('마포구 망원동').id, 'seoul');
assert.equal(detectRegion('부산광역시 해운대구').id, 'busan');
assert.equal(detectRegion('대구 동성로').id, 'daegu');
assert.equal(detectRegion('대전광역시 유성구').id, 'daejeon');
assert.equal(detectRegion('광주송정역').id, 'gwangju');
assert.equal(detectRegion('제주특별자치도 서귀포시').id, 'jeju');
assert.equal(detectRegion('강원특별자치도 강릉시').id, 'gangwon');
assert.equal(detectRegion('전북특별자치도 전주시').id, 'jeonbuk');
assert.equal(detectRegion('경기도 성남시 판교').id, 'gyeonggi');
assert.equal(detectRegion('').id, 'national');

assert.equal(detectRegion({ lat: 37.498, lon: 127.028 }).id, 'gangnam');
assert.equal(detectRegion({ lat: 37.5665, lon: 126.978 }).id, 'seoul');
assert.equal(detectRegion({ lat: 35.158, lon: 129.16 }).id, 'busan');
assert.equal(detectRegion({ lat: 33.499, lon: 126.531 }).id, 'jeju');
assert.equal(detectRegion({ lat: 37.752, lon: 128.876 }).id, 'gangwon');

// 2) 지역별 생활비, 주거비 비중, 계절 광열비(난방비, 냉방비)
const wGangwon = seasonalUtility(1, 'gangwon', 2);
const wJeju = seasonalUtility(1, 'jeju', 2);
const sBusan = seasonalUtility(8, 'busan', 2);
const mSpring = seasonalUtility(5, 'seoul', 2);
assert.equal(wGangwon.season, 'winter');
assert.ok(wGangwon.extraWon > wJeju.extraWon && wJeju.extraWon > 0, '겨울 난방비는 한랭 지역(강원)이 난지(제주)보다 높다');
assert.equal(sBusan.season, 'summer');
assert.ok(sBusan.extraWon > 0, '여름 냉방비 추가분');
assert.equal(mSpring.extraWon, 0, '봄철 추가 광열비 0');
// 난방은 10~4월, 달별 난방도일 비(1월 > 3월 > 4월 > 0), 한 해 합은 33만 원 어림(2.3인, 보통 기후)
{
  const u = m => seasonalUtility(m, 'national', 2.3).extraWon, yr = [1, 2, 3, 4, 10, 11, 12].reduce((a, m) => a + u(m), 0);
  assert.ok(u(1) > u(3) && u(3) > u(4) && u(4) > 0 && u(10) > 0 && u(6) === 0 && u(9) === 0, [1, 3, 4, 10].map(u).join());
  assert.ok(Math.abs(yr - 330000) < 5000, 'year ' + yr);
}

assert.ok(housingShareOf(REGIONS.gangnam, '월세') > housingShareOf(REGIONS.seoul, '월세'));
assert.ok(housingShareOf(REGIONS.seoul, '월세') > housingShareOf(REGIONS.seoul, '전세'));
assert.ok(housingShareOf(REGIONS.seoul, '전세') > housingShareOf(REGIONS.seoul, '자가'));

const baseCitizen = { uuid: 'c1', age: 38, occupation: '사무원', family_type: '혼자 거주', sim: { wageMan: 500 } };
const jan = Date.UTC(2026, 0, 15, 3);
const apr = Date.UTC(2026, 4, 15, 3); // 봄(5월): 난방이 끝난 달 (4월은 이제 난방도일만큼 조금)
const mGangnamJan = monthOf({ ...baseCitizen, districtShort: '강남구' }, jan);
// 생활비는 달마다 사람마다 다르므로(god/body.js SPEND_SD) 300명의 평균으로 견준다
const meanC = (districtShort, t) => { let s = 0; for (let i = 0; i < 300; i++) s += monthOf({ ...baseCitizen, uuid: 'c' + i, districtShort }, t).C; return s / 300; };
const mSeoulApr = monthOf({ ...baseCitizen, districtShort: '마포구' }, apr);
assert.ok(meanC('강남구', jan) > meanC('마포구', apr) && meanC('마포구', apr) > meanC('전주시', apr), '생활비: 강남 겨울 > 서울 봄 > 전북 봄');
assert.ok(mGangnamJan.util.extraWon > 0 && mSeoulApr.util.extraWon === 0);

const meanOut = (n, t) => { let s = 0; for (let i = 0; i < 300; i++) s += settleWallet({ ...baseCitizen, ...n, uuid: 'c' + i }, 9000000, 24 * 10, t).out; return s / 300; };
assert.ok(meanOut({ districtShort: '강남구', housing_type: '월세' }, jan) > meanOut({ districtShort: '전주시', housing_type: '자가' }, apr), '강남 월세 겨울 지출이 전북 자가 봄 지출보다 크다');

// 3) 대중교통 지역 요금, 조조할인, 통합환승할인
const seoulEarly = calcTransitFare({ mode: 'sub', km: 5, region: REGIONS.seoul, hour: 6.0 });
assert.equal(seoulEarly.early, true);
assert.equal(seoulEarly.fare, 1240, '서울 지하철 조조할인 20% (1,550 -> 1,240원)');

const busanSub = calcTransitFare({ mode: 'sub', km: 5, region: REGIONS.busan, hour: 10 });
const gwangjuSub = calcTransitFare({ mode: 'sub', km: 5, region: REGIONS.gwangju, hour: 10 });
const jejuBus = calcTransitFare({ mode: 'bus', km: 5, region: REGIONS.jeju, hour: 10 });
assert.equal(busanSub.fare, 1600);
assert.equal(gwangjuSub.fare, 1250, '광주 도시철도 교통카드 1,250원 (1,400원은 현금, city-interact.json transitRegion과 같게)');
assert.equal(jejuBus.fare, 1150);

const t0 = 1_700_000_000_000;
const leg1 = calcTransitFare({ mode: 'bus', km: 4, region: REGIONS.seoul, hour: 14, nowMs: t0 });
assert.equal(leg1.fare, 1500);
assert.equal(leg1.transfer, false);
// 주간 20분 뒤 버스 -> 지하철 환승 (차액 50원만 결제)
const leg2 = calcTransitFare({ mode: 'sub', km: 8, region: REGIONS.seoul, hour: 14.3, prevTap: leg1.nextTap, nowMs: t0 + 20 * 60e3 });
assert.equal(leg2.transfer, true);
assert.equal(leg2.fare, 50, '버스(1,500) -> 지하철(1,550) 10km 이내 환승 시 차액 50원');
assert.equal(leg2.saved, 1500);
// 주간 45분 뒤에는 환승 만료 (30분 초과)
const legExpired = calcTransitFare({ mode: 'sub', km: 5, region: REGIONS.seoul, hour: 15, prevTap: leg1.nextTap, nowMs: t0 + 45 * 60e3 });
assert.equal(legExpired.transfer, false);
assert.equal(legExpired.fare, 1550);
// 야간(22시) 45분 뒤에는 환승 유효 (60분 이내)
const legNight = calcTransitFare({ mode: 'sub', km: 5, region: REGIONS.seoul, hour: 22.5, prevTap: leg1.nextTap, nowMs: t0 + 45 * 60e3 });
assert.equal(legNight.transfer, true);
assert.equal(legNight.fare, 50);
// 환승 최대 4회 제한
let tap = leg1.nextTap;
for (let i = 0; i < 4; i++) {
  const r = calcTransitFare({ mode: 'bus', km: 2, region: REGIONS.seoul, hour: 14, prevTap: tap, nowMs: t0 + (i + 1) * 5 * 60e3 });
  assert.equal(r.transfer, true);
  tap = r.nextTap;
}
const fifth = calcTransitFare({ mode: 'bus', km: 2, region: REGIONS.seoul, hour: 14, prevTap: tap, nowMs: t0 + 25 * 60e3 });
assert.equal(fifth.transfer, false, '5번째 환승은 기본요금 재부과');
assert.equal(fifth.fare, 1500);

// 4) 지역별 택시 요금, 심야할증 구간, 번호판 지역명
const txSeoulDay = calcTaxiFare({ distM: 4000, region: REGIONS.seoul, hour: 14 });
const txSeoul22 = calcTaxiFare({ distM: 4000, region: REGIONS.seoul, hour: 22.5 });
const txSeoul00 = calcTaxiFare({ distM: 4000, region: REGIONS.seoul, hour: 0.5 });
assert.equal(txSeoulDay.platePrefix, '서울');
assert.equal(txSeoulDay.nightRate, 1);
assert.equal(txSeoul22.nightRate, 1.2);
assert.equal(txSeoul00.nightRate, 1.4);
assert.ok(txSeoul00.fare > txSeoul22.fare && txSeoul22.fare > txSeoulDay.fare);

const txBusan = calcTaxiFare({ distM: 4000, region: REGIONS.busan, hour: 0.5 });
const txJeju = calcTaxiFare({ distM: 4000, region: REGIONS.jeju, hour: 14 });
assert.equal(txBusan.platePrefix, '부산');
assert.equal(txBusan.nightRate, 1.3, '부산 고시 심야 할증 0~2시 30% (city-interact.json taxiRegion night)');
assert.equal(txJeju.platePrefix, '제주');
assert.ok(txJeju.base < txSeoulDay.base);

// 5) 외식, 편의점, 저가커피, 배달팁, 보증금, KTX 지역 가격 계층
assert.ok(scaleMealPrice(10000, REGIONS.gangnam) > scaleMealPrice(10000, REGIONS.seoul));
assert.ok(scaleMealPrice(10000, REGIONS.seoul) > scaleMealPrice(10000, REGIONS.jeonbuk));
assert.ok(scaleMealPrice(10000, REGIONS.jeju) < scaleMealPrice(10000, REGIONS.seoul), '참가격 2026-08: 제주 8개 메뉴도 서울보다 쌈(기하평균 0.94)');
assert.equal(REGIONS.chungbuk.mealIdx, .85); assert.equal(REGIONS.daejeon.mealIdx, .94);
assert.ok(calcDeliveryTip(300, REGIONS.seoul) < calcDeliveryTip(1000, REGIONS.seoul));
assert.ok(calcDeliveryTip(1000, REGIONS.seoul) < calcDeliveryTip(2000, REGIONS.seoul));
assert.ok(calcHomeDeposit(30, REGIONS.gangnam) > calcHomeDeposit(30, REGIONS.seoul));
assert.ok(calcHomeDeposit(30, REGIONS.seoul) > calcHomeDeposit(30, REGIONS.busan));
assert.ok(calcHomeDeposit(30, REGIONS.busan) > calcHomeDeposit(30, REGIONS.gyeongbuk));
assert.equal(calcKtxFare(10), 8400);
assert.ok(calcKtxFare(400) >= 50000 && calcKtxFare(400) <= 65000);

const phoneJson = JSON.parse(fs.readFileSync('public/data/phone.json', 'utf8'));
const matchMenu = name => phoneJson.menu.find(m => !m[0] || new RegExp(m[0], 'i').test(name));
assert.equal(matchMenu('GS25 역삼점')[2], '편의점');
assert.equal(matchMenu('CU 서면점')[2], '편의점');
assert.equal(matchMenu('메가커피 강남점')[2], '저가커피');
assert.equal(matchMenu('스타벅스 광화문점')[2], '카페');
assert.ok(matchMenu('메가커피 강남점')[3][0][1] < matchMenu('스타벅스 광화문점')[3][0][1], '저가커피가 일반 카페보다 저렴하다');

// 6) life.js 부분 저장 복원 회귀 검사 (undefined.toFixed 방지)
const needs = ['hun', 'ene', 'fun', 'soc', 'hyg'];
const def = {
  n: Object.fromEntries(needs.map(k => [k, 80])),
  ml: {}, sk: {}, asp: null, ast: 0, hp: 0, perk: [],
  cnt: { eatK: [], talkU: [] },
  room: { w: 0, f: 0, it: [['bed', 0, 5, 0]] },
  log: [], day: '2026-12-13', owned: { w: [0], f: [0] },
};
const hydrated = hydrateLifeState(def, { n: { hun: 11, ene: NaN }, sk: { cook: 320 } }, needs);
assert.equal(hydrated.n.hun, 11);
for (const k of needs) assert.ok(Number.isFinite(hydrated.n[k]), `need ${k} must stay finite`);
assert.deepEqual(hydrated.cnt, { eatK: [], talkU: [] });
assert.deepEqual(hydrated.owned, { w: [0], f: [0] });
assert.equal(hydrated.sk.cook, 320);

console.log('[PASS] life-economy-realism');
// 경북(2025-12-10), 경남(2026-07-01) 중형택시 인상 반영
assert.deepEqual([REGIONS.gyeongbuk.transit.taxiBase, REGIONS.gyeongbuk.transit.taxiBaseM, REGIONS.gyeongbuk.transit.taxiStepM], [4500, 1700, 128]);
assert.deepEqual([REGIONS.gyeongnam.transit.taxiBase, REGIONS.gyeongnam.transit.taxiStepM], [4600, 128]);
assert.equal(calcTaxiFare({ distM: 1000, region: REGIONS.gyeongbuk, hour: 12 }).fare, 4500);
console.log('[PASS] 경북 경남 택시');
// 지방 시내버스 인상(전북 2025-08, 충북 2024-11: 카드 1,650원), 전북 택시 134 m
assert.equal(REGIONS.jeonbuk.transit.bus, 1650); assert.equal(REGIONS.chungbuk.transit.bus, 1650); assert.equal(REGIONS.jeonbuk.transit.taxiStepM, 134);
console.log('[PASS] 전북 충북 버스');
assert.deepEqual([REGIONS.sejong.transit.taxiBase, REGIONS.sejong.transit.taxiStepM], [4000, 97], '세종 택시 2024-08');
assert.equal(REGIONS.jeonnam.transit.bus, 1600, '전남 시 지역 시내버스 2026-07');
assert.equal(REGIONS.gyeongnam.transit.bus, 1650, '창원 2025-08');
