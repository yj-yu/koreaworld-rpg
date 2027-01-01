// 가게 영업시간의 요일 차이 (전국 공통, 추정): city-interact.json open은 평일 시간, openDay.sat는 토요일, openDay.rest는 일요일과
// 공휴일(lib/kr-holidays.js)에 바뀌는 업종만. null이면 그날 쉰다. 은행은 토, 일, 공휴일 휴무, 의원은 토요일 오전만, 약국은
// 일요일과 공휴일 대부분 휴무, 다만 공공심야, 휴일지킴이 약국처럼 날마다 돌아가며 문을 여는 당번 약국이 있다(DUTY). 시각은 게임 시각, 날짜는 게임 날짜(lib/game-day.js, 접속 중이면 실제 KST 날짜).
// openDay.lunar: 설날, 추석 당일에만 더 바뀌는 업종 (동네 식당, 미용실, 옷가게 등은 쉬고 치킨, 빵집, 카페는 짧게; 편의점, PC방은 그대로, 추정).
import { gameNow } from './game-day.js'; // 31차: 가게 날짜 규칙(쉬는 날, 휴무, 당번 약국)도 게임 날짜
import { bokOf, holidayOf, isRestDay, isSuneung, kstDate, lunarEve, lunarPhase, schoolCeremony, summerPeak } from './kr-holidays.js';
import { closesOn, martRule, SUNDAY } from './mart-days.js';
import { bigHospital } from './hospital-tier.js';
import { emptiedKey } from './emptied-zones.js';

// Opening hours use the shop pin, including when only shopsAt is loaded.
// Older sign rows have only the visible entrance. Never use these keys
// to move a door, change a receipt or identify a saved transaction.
const scheduleKey = (name, x, z) => name + '@' + Math.round(x) + ',' + Math.round(z);
export const signClockId = r => scheduleKey(r[3], r.pinX ?? r[0], r.pinZ ?? r[1]);
export const shopClockId = s => s.clockId ?? scheduleKey(s.name, s.sx ?? s.x, s.sz ?? s.z);

// Compile each register once. A shop described as food can have a name
// that also matches a gallery or a flower shop. Use the same fallback
// whether choosing a destination on foot or ordering from its menu.
const tradeLists = new WeakMap();
export function tradeList(J) {
  let re = tradeLists.get(J);
  if (!re) {
    re = J.shop.map(([k, r]) => [k, r && new RegExp(r, 'i')]);
    tradeLists.set(J, re);
  }
  return re;
}
export function kindOf(re, notFood, name, cat) {
  let hit = re.find(([, r]) => !r || r.test(name));
  if (cat === 0 && notFood?.includes(hit?.[0])) hit = re.at(-1);
  return hit && (hit[1] || cat === 0 ? hit[0] : 'info');
}



// 'wd' 평일, 'sat' 토요일, 'rest' 일요일과 공휴일(토요일인 공휴일 포함). __game.weekday(0 일 .. 6 토)가 있으면 그 요일로 본다 (점검용)
// 시내 도로 속도(km/h, city-interact.json taxiSpeed): 쉬는 날이면 휴일 값, 평일이면 출퇴근 시간대 값 또는 평일 평균. 여름 휴가 절정(kr-holidays summerPeak,
//   7/25~8/10)에는 S.summer 배(서울시 2018 휴가 절정 주 보조간선 26.5, 주간선 30.6 km/h, 9월 보통 주 23.3, 25.7의 비 1.165). 택시(개찰구, 휴대폰)가 같이 씀
//   평일 가운데 월요일 아침 7~9시는 S.monAm 배, 명절 연휴 앞 평일(lunarEve)은 하루 내내 S.lunEve 배(서울시 2014 통행속도: 월 아침 24.9, 화~금 26.3~26.8 km/h;
//   2014 추석 연휴 앞 금요일 22.1, 한 해 평균 25.7 km/h, 내손안에서울). __game.weekday로 요일을 정하면 그 요일로
//   금요일은 S.fri [낮, 17~20시] 배, 토요일과 일요일(공휴일) S.wkEnd [토, 일] 배, 달마다 S.month 배(서울시 2016 통행속도: 금 23.1, 월~금 평균 23.54;
//   금 17~19시 19.3, 평일 평균 20.26; 토 24.1, 일 27.3; 1월 25.1 가장 빠르고 11월 23.6 가장 느림, 한 해 24.2 km/h)
//   비 오는 동안(게임 날씨 rain) S.rain [기울기, 상수 km/h]: 맑은 날 속도 x 0.852 + 1.75 (모문기, 이승주 2017 대한토목학회논문집 37(5), 단속류 도시부 도로 전 시간대 회귀)
//   core(출발이나 도착이 서울 도심, 사대문 안 S.coreBox)면 S.core 배(서울시 2016 도심 19.0, 전체 24.2 km/h)
export const inCore = (S, la, lo) => { const b = S?.coreBox; return !!b && la >= b[0] && la <= b[1] && lo >= b[2] && lo <= b[3]; };
// 버스 도착 안내 분(city-interact 정류장): 다가오는 버스까지 곧은 거리 d(m) x 길 굽음(detour, 추정)을 노선 종류 평균 운행속도로.
// 서울 시내버스 2023 평균(정류장 정차 포함, 서울시 분석 2024-09 보도): 전체 18.0, 간선 17.9, 지선 17.1, 광역 24.7 km/h.
// 서울 번호 체계: 9로 시작하는 네 자리 광역, 세 자리 간선, 네 자리 지선. 지방 모드(regional)는 전체 평균(추정)
export function busKind(no, regional = false) { const n = String(no ?? '').trim(); return regional ? 'all' : /^9\d{3}$/.test(n) ? 'metro' : /^\d{3}$/.test(n) ? 'trunk' : /^\d{4}$/.test(n) ? 'branch' : 'all'; }
// R(있으면 city-interact.json taxiSpeed): 비 오는 동안 R.rain 식, 눈과 언 길은 snowRoadK(택시 roadKmh와 같은 날씨 값을 정차 포함 버스 속도에도 그대로, 추정)
export function busEtaMin(S, d, no, regional = false, R = null) { const W = R && globalThis.__game?.weather; let k = (S?.[busKind(no, regional)] ?? S?.all ?? 18); if (W?.mode === 'rain' && R.rain) k = k * R.rain[0] + R.rain[1]; if (R?.snow) k *= snowRoadK(R.snow, W); const v = k / 3.6; return Math.max(1, Math.round(d * (S?.detour ?? 1.2) / v / 60)); }
// 눈(S.snow [약, 중]): 눈이 오는 동안 약, 3 cm 넘게 쌓인 눈(snowCover 1) 위에 오면 중, 눈은 그쳤어도 길이 얼었거나(icy) 쌓여 있으면 약.
//   손영태, 이상화, 임지희 2013(대한교통학회지 31(6), 경기 고속도로 기본구간): 좋은 날보다 약한 눈 13.2 %, 중간 18.6 % 느림. 도시부 값이 없어 그대로 씀(추정)
export const snowRoadK = (k, W = globalThis.__game?.weather) => { if (!k || !W) return 1; const deep = (W.snowCover ?? 0) >= 1; return W.mode === 'snow' ? deep ? k[1] : k[0] : W.icy || deep ? k[0] : 1; };
export function roadKmh(S, h, t = gameNow(), core = false) { if (!S) return 22; const dt = dayType(t), g = globalThis.__game?.weekday, w = Number.isInteger(g) ? g : kstDate(t).wd; let v = dt !== 'wd' ? S.rest : S.peak.find(([a, b]) => a <= h && h < b)?.[2] ?? S.wd;
  if (dt === 'wd' && w === 1 && h >= 7 && h < 9 && S.monAm) v *= S.monAm; if (dt === 'wd' && w === 5 && S.fri) v *= h >= 17 && h < 20 ? S.fri[1] : S.fri[0]; if (dt !== 'wd' && S.wkEnd) v *= dt === 'sat' ? S.wkEnd[0] : S.wkEnd[1]; if (S.month) v *= S.month[kstDate(t).m - 1]; const W = globalThis.__game?.weather; if (S.rain && W?.mode === 'rain') v = v * S.rain[0] + S.rain[1]; if (S.snow) v *= snowRoadK(S.snow, W); if (core && S.core) v *= S.core; if (dt === 'wd' && S.lunEve && lunarEve(t)) v *= S.lunEve; if (S.summer && summerPeak(t)) v *= S.summer; return Math.round(v * 10) / 10; }
export function dayType(t = gameNow(), g = globalThis.__game?.weekday) {
  const w = Number.isInteger(g) ? g : kstDate(t).wd;
  if (w === 0 || (!Number.isInteger(g) && holidayOf(t))) return 'rest';
  return w === 6 ? 'sat' : 'wd';
}
// 명동 노점 시작 시각은 서울신문 2016-06-20(20160620800093), 하절기 마감은 파이낸셜뉴스
// 2023-07-10(202307101002533036) 참고. 동절기 11~2월과 22시 마감은 추정.
// 나머지 시장은 시민 상인 시간(places.json k.vend), 설과 추석 당일은 기존 상인 휴무 규칙을 따른다.
const MARKET_HOURS = [9.5, 21.5];
export function streetStallHours(x, z, t = gameNow()) {
  if (lunarPhase(t) === 2) return null;
  if (!(x >= 510 && x <= 630 && z >= 279 && z <= 650)) return MARKET_HOURS;
  const m = globalThis.__game?.month ?? kstDate(t).m, winter = m <= 2 || m >= 11;
  return [dayType(t) !== 'wd' ? 14 : winter ? 15 : 16, winter ? 22 : 23];
}
globalThis.__koopStallHours = streetStallHours; // app-ext/rooftops.js(import 없는 파일)가 명동 수레 불빛을 끌 때 읽는다
export function streetStallOpen(x, z, h, t = gameNow()) {
  const hours = streetStallHours(x, z, t);
  return !!hours && h >= hours[0] && h < hours[1];
}
// 가게 손님 요일 배율(city-interact.json crowd.dayMul: 업종 -> [평일, 금요일, 토요일, 일요일과 공휴일], 추정): 술집, 노래방은 금토 밤,
// 카페, PC방은 주말에 붐빈다. 시간대 곡선(crowd 업종 값)에 곱한다. 없으면 1
export function crowdDayMul(k, C, t = gameNow(), g = globalThis.__game?.weekday) {
  const D = C?.dayMul?.[k], le = (C?.lunarEve?.[k] && lunarEve(t, g) ? C.lunarEve[k] : 1) * dateMul(k, C, t) * (C?.bok?.[k] && !Number.isInteger(g) && bokOf(t) ? C.bok[k] : 1) * (C?.ceremony?.[k] && !Number.isInteger(g) && schoolCeremony(t, {}) ? C.ceremony[k] : 1); // 설날, 추석 앞 사흘 장보기(crowd.lunarEve), 기념일(crowd.dateMul), 복날(crowd.bok, 치킨, 삼계탕), 추정
  if (!Array.isArray(D)) return le;
  const dt = dayType(t, g), w = Number.isInteger(g) ? g : kstDate(t).wd;
  const ye = C.yearEnd, m = kstDate(t).m, y = ye && m === 12 && dt !== 'rest' ? ye[k] ?? 1 : 1; // 12월 송년회 철(crowd.yearEnd, 일요일과 공휴일 빼고, 추정)
  return (D[dt === 'rest' ? 3 : dt === 'sat' ? 2 : w === 5 ? 1 : 0] ?? 1) * y * le;
}

// 행사 가까운 가게 손님 배율(crowd.event: 업종 -> 최대 배율): v는 그 자리 행사 인파 배율(__game.news.crowd(x, z, 1)), 1 + (v - 1) / 2 (추정)
export function eventMul(k, C, v) { const E = C?.event?.[k]; return Number.isFinite(E) && Number.isFinite(v) && v > 1 ? Math.min(E, 1 + (v - 1) / 2) : 1; }

// 기념일 손님 배율(crowd.dateMul: 업종 -> [['MMDD', 'MMDD', 배율]]): 어버이날 꽃집, 크리스마스 이브 빵집 등 (한국 날짜, 추정)
export function dateMul(k, C, t = gameNow()) {
  const R = C?.dateMul?.[k]; if (!Array.isArray(R)) return 1;
  const d = kstDate(t), md = String(d.m).padStart(2, '0') + String(d.d).padStart(2, '0');
  return R.find(([a, b]) => md >= a && md <= b)?.[2] ?? 1;
}
// 설날, 추석 당일(전날, 다음 날은 아님): 동네 식당, 가게 대부분이 문을 닫는 날. openDay.lunar가 rest 위에 더 닫는다 (추정)
export const lunarDay = (t = gameNow()) => lunarPhase(t) === 2;

// 당번 약국 (휴일지킴이 약국): 일요일과 공휴일에 약국 열 곳 가운데 한두 곳꼴로 돌아가며 연다. 가게 열쇠(id: 이름과 자리)와 날짜로
// 고른다 (몫 DUTY.share, 시간 DUTY.h; 실제 당번표가 아닌 추정)
export const DUTY = { share: 0.15, h: [9, 21] };
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };
export const dutyPharm = (id, t = gameNow()) => !!id && fnv(id + ':' + kstDate(t).key) < DUTY.share;

// 공공도서관은 매주 월요일 휴관으로 둠(수원시 안내: 대부분 월요일, 몇 곳은 금요일, 단순화).
// 정기 휴무: 동네 가게 일부는 한 주에 하루 쉰다 (업종별 몫 share, 요일 [0 일 .. 6 토, 몫]; 가게 열쇠로 고름, 추정: 업종별 휴무 통계 없음).
//   식당, 술집은 일, 월요일이 흔하고 미용실은 월, 화요일, 목욕탕은 월요일이 흔하다는 동네 안내를 따른 어림. 수요일부터 토요일은 정기 휴무 없음
const D_SHOP = [[0, 0.45], [1, 0.4], [2, 0.15]];
export const WEEKLY = {
  share: { lib: 1, gallery: 0.85, food: 0.25, noodle: 0.25, meat: 0.2, snack: 0.25, pub: 0.2, cafe: 0.15, bakery: 0.15, hair: 0.5, bath: 0.6, flower: 0.3, book: 0.2, laundry: 0.2, cloth: 0.1 },
  days: { lib: [[1, 1]], gallery: [[1, 0.8], [0, 0.2]], hair: [[1, 0.45], [2, 0.55]], bath: [[1, 0.7], [2, 0.3]] }, def: D_SHOP,
};
// 그 가게(id)의 정기 휴무 요일(0 ~ 6) 또는 -1
export function weeklyDay(k, id) {
  if (!id || !(fnv(id + ':wk') < (WEEKLY.share[k] || 0))) return -1;
  let w = fnv(id + ':wkd');
  for (const [d, q] of WEEKLY.days[k] || WEEKLY.def) { if (w < q) return d; w -= q; }
  return -1;
}
// 오늘(실제 KST 요일, __game.weekday가 있으면 그 요일) 정기 휴무인가
export function weeklyOff(k, id, t = gameNow(), g = globalThis.__game?.weekday) {
  const d = weeklyDay(k, id); if (d < 0) return false;
  return d === (Number.isInteger(g) ? g : kstDate(t).wd);
}

// 그날의 영업 [시작, 끝] (끝이 24를 넘으면 다음 날 새벽까지), 정해진 시간이 없으면 undefined, 쉬는 날이면 null. id(가게 열쇠)를 주면
// 쉬는 날의 당번 약국은 DUTY.h에 열고, 정기 휴무 가게는 null
// 밤에 닫는 24시간 업종: 편의점 다섯 곳에 한 곳꼴은 심야(0~7시)에 문을 닫는다 (가맹사업법상 심야 영업 단축, 업계 보도의 미영업 점포
// 비율 어림, 추정). 가게 열쇠로 고름
export const NIGHT_OFF = { conv: { share: 0.2, h: [7, 24] } };
// Service clues in the sign select an illustrative fit-out and price list.
// Keep these separate from hours: a repair counter is not a 24-hour laundry.
export function laundryService(name = '') {
  const sign = (name || '').replace(/\s/g, '');
  if (/빨래방|코인|셀프세탁/.test(sign)) return 'coin';
  if (/신발수선|구두.*(수선|병원)/.test(sign)) return 'cobbler';
  if (/수선/.test(sign) && !/세탁|크리닝/.test(sign)) return 'tailor';
  return 'laundry';
}

// 같은 간판 분류 안에서 시간이 다른 곳 (J.byName: 분류 -> [[이름 조각, 시간 분류]]): 은행 분류의 우체국은 우편 창구 시간(post)
export const subKind = (k, J, id = '') => (id && J?.byName?.[k]?.find(([w]) => id.split('@')[0].includes(w))?.[1]) || (k === 'hosp' && id && J?.menu?.er && bigHospital(id) ? 'er' : k);
// 대형마트, 준대규모점포(기업형 슈퍼) 의무휴업: 한 달 두 번, 대부분 둘째, 넷째 일요일이고 대구, 부산, 청주, 서초구 등은 평일 (lib/mart-days.js 시군구 표).
// 가게 열쇠(id: 이름@x,z)의 자리로 시군구를 알고(__game.areaAt), 모르면 일요일. 영업시간 제한 0~10시는 J.open.martBig.
// __game.weekday로 요일을 고정하면 몇째 주인지 몰라 false
export const MART_OFF = { kinds: ['martBig'] };
export function martRuleOf(id = '') {
  const m = /^(.*)@(-?\d+),(-?\d+)$/.exec(id || ''), a = m && globalThis.__game?.areaAt?.(+m[2], +m[3]);
  return a ? martRule(a.sido, a.gu, m[1]) : SUNDAY;
}
export function martOff(k, t = gameNow(), g = globalThis.__game?.weekday, id = '') {
  if (!MART_OFF.kinds.includes(k) || Number.isInteger(g)) return false;
  const d = kstDate(t); return closesOn(martRuleOf(id), d.d, d.wd);
}
// 이름에 '24시'(24h)나 '무인'이 든 가게는 날마다 24시간 (간판에 그렇게 써 붙인 가게: 24시 동물의료센터, 24시 빨래방, 무인 아이스크림 할인점 등).
// 관공서, 도서관은 빼고, 대형마트(영업시간 제한 0~10시와 의무휴업, 법)는 빼고 그대로
// 공공심야약국: 밤 10시부터 다음 날 1시까지 문을 여는 약국(서울 2026 39곳, 365일 28곳; 서울 약국 약 5,000곳의 0.8 %).
//   전국도 같은 몫으로 보고 가게 열쇠로 골라 날마다 문 여는 시간부터 25시(새벽 1시)까지 (추정, 쉬는 날엔 10시부터)
export const NIGHT_PHARM = { share: 0.008, end: 25, restStart: 10 };
export const ALL_DAY = /24시|24h|무인(?!민원)/i;
const ALL_DAY_NOT = ['civic', 'lib', 'martBig'];
export function hoursFor(k, J, t = gameNow(), id = '', g = globalThis.__game?.weekday) {
  if (emptiedKey(id)) return null; // moved out, waiting for demolition
  k = subKind(k, J, id);
  if (id && ALL_DAY.test(id.split('@')[0]) && !ALL_DAY_NOT.includes(k)) return [0, 24];
  if (k === 'pharm' && id && fnv(id + ':npm') < NIGHT_PHARM.share) { const o = J?.openDay?.[dayType(t, g)]?.pharm, b = o === undefined ? J?.open?.pharm : o; return [b ? b[0] : NIGHT_PHARM.restStart, NIGHT_PHARM.end]; }
  if (k === 'pharm' && id && dayType(t, g) === 'rest' && dutyPharm(id, t)) return DUTY.h;
  if (weeklyOff(k, id, t, g)) return null;
  if (martOff(k, t, g, id)) return null;
  if (k === 'bank') { if (bankDay(t, g) === 'late') { const o = J?.open?.bank; return o ? [BANK_DAY.late, o[1]] : o; } }
  if (NIGHT_OFF[k] && id && fnv(id + ':24') < NIGHT_OFF[k].share) return NIGHT_OFF[k].h;
  const m = lunarDay(t) && J?.openDay?.lunar;
  if (m && Object.prototype.hasOwnProperty.call(m, k)) return m[k];
  const hd = !Number.isInteger(g) && holidayOf(t) && J?.openDay?.hol; // 공휴일에만 따로 쉬는 곳(공공도서관: 일요일은 열고 공휴일은 휴관)
  if (hd && Object.prototype.hasOwnProperty.call(hd, k)) return hd[k];
  const o = J?.openDay?.[dayType(t, g)];
  if (o && Object.prototype.hasOwnProperty.call(o, k)) return o[k];
  return J?.open?.[k];
}
// 은행은 12월 31일도 새해 첫 영업일도 여느 평일처럼 연다 (쉬는 것은 증시뿐, 2026-12 연말 영업 안내 보도). 수능 날만 10시에 연다
//   (수험생 출근길 비우기, 은행연합회 해마다 안내). 요일을 정해 둔 점검(__game.weekday)에서는 보지 않음
export const BANK_DAY = { late: 10 };
export const bankDay = (t = gameNow(), g = globalThis.__game?.weekday) => !Number.isInteger(g) && isSuneung(t) ? 'late' : null;
// 증시 연말연시(한국거래소): 12월 31일은 휴장, 그날이 주말이면 그 앞 마지막 평일에 쉰다. 새해 첫 거래일은 한 시간 늦게 10시에 연다
export function stockDay(t = gameNow()) {
  const k = kstDate(t), at = d => Date.UTC(k.y, k.m - 1, d, 3);
  if (isRestDay(at(k.d)) || (k.m !== 12 && k.m !== 1)) return null;
  const [d, end] = k.m === 12 ? [k.d + 1, 31] : [1, k.d - 1];
  for (let i = d; i <= end; i++) if (!isRestDay(at(i))) return null;
  return k.m === 12 ? 'closed' : 'late';
}
// 점심시간: 동네 의원은 평일 13~14시에 진료를 쉰다 (흔한 안내, 추정; 토요일 오전 진료에는 없음)
export const LUNCH = { hosp: [13, 14] };
// 식당 브레이크 타임: 밥집, 고깃집, 면집 셋 중 한 곳꼴은 15~17시에 문을 닫고 저녁 장사를 준비한다 (가게 열쇠로 고름, 추정)
export const BREAK = { kinds: ['food', 'meat', 'noodle'], h: [15, 17], share: 0.3 };
// 그 가게의 그날 쉬는 시간 [시작, 끝] 또는 null
export function lunchOf(k, t = gameNow(), id = '') {
  if (LUNCH[k]) return dayType(t) === 'wd' ? LUNCH[k] : null;
  return id && BREAK.kinds.includes(k) && fnv(id + ':brk') < BREAK.share ? BREAK.h : null;
}
// 게임 시각 h(0 ~ 24)에 열려 있나
export function isOpenAt(k, h, J, t = gameNow(), id = '') {
  const s = hoursFor(k, J, t, id);
  if (s === undefined) return true;
  // 자정을 넘는 영업은 전날 문을 연 가게만 이어 간다. 오늘의 휴무는 오늘 시작할 영업에 적용한다.
  if (h < 6 || h + 24 < J?.open?.[k]?.[1]) {
    const g = globalThis.__game?.weekday;
    const prev = hoursFor(k, J, t - 864e5, id, Number.isInteger(g) ? (g + 6) % 7 : undefined);
    if (h + 24 < prev?.[1]) return true;
  }
  if (s === null) return false;
  const lb = lunchOf(subKind(k, J, id), t, id);
  if (lb && h >= lb[0] && h < lb[1]) return false;
  return h >= s[0] && h < s[1];
}
// 문화가 있는 날(문화체육관광부): 2014년부터 매달 마지막 수요일 17~21시 영화 7,000원. 2026-04 문화가 있는 날을 매주 수요일로 넓히면서
// 영화 할인은 2026-05부터 매달 둘째, 마지막 수요일 17~21시 성인 10,000원, 청소년 8,000원 (MTN 2026-07-15, 매일신문 2026-04-02 보도).
// 규칙: [시작일, 주(2 = 둘째, -1 = 마지막), 시각, 값]. __game.weekday로 요일을 정해 둔 점검에서는 끔
export const CULTURE_DAY = [
  ['2014-01-01', [-1], [17, 21], { adult: 7000, youth: 7000 }],
  ['2026-05-01', [2, -1], [17, 21], { adult: 10000, youth: 8000 }],
];
export function cultureDay(h, t = gameNow(), g = globalThis.__game?.weekday) {
  if (Number.isInteger(g)) return null;
  const k = kstDate(t); if (k.wd !== 3) return null;
  const R = [...CULTURE_DAY].reverse().find(r => k.key >= r[0]) || null;
  if (!R || !(h >= R[2][0] && h < R[2][1])) return null;
  const nth = Math.ceil(k.d / 7), last = k.d + 7 > new Date(Date.UTC(k.y, k.m, 0)).getUTCDate();
  return R[1].some(w => w === -1 ? last : w === nth) ? R[3] : null;
}
