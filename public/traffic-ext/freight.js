// 지방 화물 교통 구역(Vite 번들 밖, src/traffic/index.js가 지방 도로망이 있을 때 불러 씀). 차종은 public/data/traffic-meta.json agentSpec 9번째 칸 { z }:
//   'port': 컨테이너 트럭. 부산 신항,북항,감만,신선대와 그곳에서 경부고속도로(구서IC~양산~통도사)로 가는 길목(추정 길목 점과 반경, estimated) 안에서만 달리고,
//     그 구역의 지방 고속도로,간선(c 0~2) 간선에서만 나타난다.
//     설, 추석 당일(kr-holidays lunarPhase 2)은 항만 하역을 쉬어 컨테이너 트럭이 없다(명절 항만 운영 안내, 당일 0은 단순화).
//   'site': 레미콘, 덤프트럭. 지방 공사장(public/data/site-veh 덤프트럭 자리 = OSM landuse=construction, scripts/bake-site-vehicles.mjs) 1.5 km 안에서만 달리고,
//     공사장 800 m 안 지방 c2~c4 간선에서만, 낮(7~19시)에만 나타난다.
//   'rural' (2026-12-12): 오래된 125cc 출퇴근,농사용 오토바이(moto 종류, 뒤 짐받이 상자). 플레이어가 군(郡) 지역(korea 스트리머 detectRegion 시군구 이름이 '군'으로
//     끝남)에 있을 때 낮(7~19시)에만 달리고, 지방 c4 이상 도로(마을길, 지방 도로망은 c4까지)에서만 나타난다. 비율은 교통 밀도 곡선을 따르는 6대(추정).
//   'meal' (2026-12-12, V31): 점심,저녁 배달 오토바이(meal 종류, scooter_125 "dlv" 일반 배달통, 상표 없음). 지방 식당가(public/data/meal-hubs.bin,
//     scripts/bake-meal-hubs.mjs: Overture 음식점 간판이 250 m 칸에 20개 이상인 칸) 가까이에서 점심(11~12:30시, 앞뒤 30분 오르내림)과
//     저녁(17:30~20:30시) 배달 시간에만, 플레이어 800 m 안 음식 간판 수(300개면 다)와 시간 무게를 곱한 비율만큼 달리고,
//     식당가 250 m 안 지방 c2~c4 길에서 나타난다. 시간,비율은 추정(배달 주문 자료 없음).
//   'down' (2026-12-12, V42): 견인차(tow), 주정차 단속차(enforce). 지방 시(군 아님) 도심(플레이어 800 m 안 식당가 음식 간판 DOWN_FOOD개 이상, 식당가 자료를
//     도심 밀도로 씀: 서면 467, 대구 348, 춘천 185, 전주 169, 안동 150, 해남(군) 135, 일산 45) 낮(9~19시, 단속,견인 근무 시간 추정)에만 달리고, 식당가 300 m 안 지방 c2~c4 길에서 나타난다. 대수,시간은 추정(단속,견인 기록 없음).
//   'port' trips (2026-12-12, V51): each container truck drives between a container terminal (public/data/port-freight.json terminals,
//     OSM port areas of 10 ha or more: Busan New Port, North Port, Gamman and Sinseondae) and an expressway exit IC on the port
//     corridors (OSM motorway junctions, not JC), scripts/bake-port-freight.mjs. A truck placed on a road goes the way that road
//     points: in to the nearest terminal when the road heads towards it, else out to an IC ahead. Out of a terminal it takes one of the 5 ICs
//     nearest to it (by truck slot and trip number), at the IC it turns back to one of the 2 terminals nearest to it. src/traffic/index.js
//     chooseNextEdge steers it towards the target on c 0..2 roads. All 6 run by day (6~20 h); at night 2 of 6 (the port works
//     around the clock, fewer trucks). Terminal, IC and hours are estimated: there is no per-truck freight data.
// 위치,반경,경로는 추정(estimated)이며 실제 물동량 자료가 아니다.
//   evening home deliveries (2026-12-12, V53): in Busan and Daegu residential areas (public/data/home-hubs.bin, scripts/bake-home-hubs.mjs:
//     250 m cells of apartments and houses, households estimated) from 18 to 22 h the 'meal' delivery bikes also run on the residential
//     streets (c2..c4 within 200 m of a home cell), in a share of HOME_SHARE x (households within 800 m / HOME_FULL, at most 1), and the
//     general box vans and 1 t trucks (kcar_box, truck: evening parcel rounds) run in vanW times their share, 70 % of them start on a
//     residential street (zone 'home': c3 and smaller within 150 m of a home cell) and they lean to those streets (src/traffic/index.js). Hours, shares and households are estimated (no delivery or parcel counts).
//   Sundays and public holidays (lib/shop-hours.js dayType 'rest', holidays from lib/kr-holidays.js): no construction trucks (building
//     sites rest) and no evening parcel rounds (Korean parcel carriers deliver Monday to Saturday); meal delivery bikes still run.
import { dayType } from '../lib/shop-hours.js';
import { LUNAR, sonEomneun, lunarPhase } from '../lib/kr-holidays.js';
import { popKAt, POPK_FULL } from './regional.js';
const DOWN_FOOD = 140, HOME_FULL = 6000, HOME_SHARE = 0.8;
// Sunday or a public holiday, read at most every 5 s (on() is asked per agent), again at once when a check sets __game.weekday
let rdT = -1e9, rdW, rdV = false, rdD = 'wd';
// rain or snow (live or chosen weather), or live snow still lying (weather.snowCover 0.3, about 1.4 cm, after it stops): earthworks stop,
// so no building site trucks (ESTIMATED; road works do the same, roadworks.js)
export const wetWx = (m = globalThis.__game?.weather?.mode, cover = globalThis.__game?.weather?.snowCover ?? 0) => m === 'rain' || m === 'snow' || cover >= .3;
// heat: at 35 C or more, outdoor work stops from 14:00 to 17:00 (고용노동부 폭염 대응 지침: 폭염경보 수준이면 14~17시 옥외작업 중지 권고).
// Temperature: the feels-like weather.feelsC (the guideline reads 체감온도; the game-hour tempC plus the live apparent minus air gap), else
// weather.liveData.tempC (live, moved to the game hour, or the normal estimate)
// 체감 38 C or more (폭염중대경보, 2026 신설): all outdoor work stops except emergencies (고용노동부 2026-05 발표).
// Cold (한파주의보 수준, 체감 -12 C or less): construction and street-cleaning crews start at 09:00 instead of 06:00 (고용노동부 한파 대책
// 2025-11: 작업시간대 06시 -> 09시 조정), so no site trucks or road works before COLD_SHIFT.h (the current temperature stands in for the
// warning, ESTIMATED)
// 눈 오거나 길이 얼면 오토바이 배달을 멈추는 곳이 많다(폭설 때 배달 앱, 가게의 배달 중단 공지 보도, 추정). 거리 장면 배달 기사(npc-places)도 같은 규칙
export const dlvStop = (W = globalThis.__game?.weather) => W?.mode === 'snow' || W?.icy === true;
// 'post' 우편 집배 오토바이: 평일(workDay: 토, 일, 공휴일 쉼: 토요 일반우편 배달은 2014년에 그침) POST_H 시, 눈이나 언 길(dlvStop)엔 쉼(추정).
//   대수: 집배원 1명에 POST_HH 가구 꼴(집배원 약 1만 6천 명, 가구 약 2,200만에서 어림, 추정) x 800 m 안 가구 x 길에 나와 있는 몫 POST_SEEN(추정).
//   가구는 주택가 칸(home-hubs.bin, stats.homeHh)과 시군구 인구 밀도(regional.js popKAt x POPK_FULL x 800 m 원 2.01 km² / 가구당 2.3명) 가운데 큰 값
export const POST_H = [9, 18], POST_HH = 1400, POST_SEEN = 0.5, POP_HH = 2.01 / 2.3;
export const postOn = (h, slot = 0, hh = 0) => h >= POST_H[0] && h < POST_H[1] && workDay() && !dlvStop() && slot < Math.round((hh || 0) / POST_HH * POST_SEEN);
export const HEAT_STOP = { c: 35, h: [14, 17], all: 38 }, COLD_SHIFT = { c: -12, h: 9 };
const feels = () => globalThis.__game?.weather?.feelsC ?? globalThis.__game?.weather?.liveData?.tempC;
// 미세먼지 비상저감조치 날(weather liveData.planDay가 오늘, 요일을 고정한 점검은 __game.dustPlan): 건설공사장 공사시간 변경, 조정
//   (미세먼지 특별법 시행령 10조). 줄이는 폭은 법에 없어 하루 일과 앞뒤 PLAN_CUT시간씩(오전 9시 전, 오후 5시부터 공사장 쉼, 추정)
export const PLAN_CUT = { h: [9, 17] };
export const planOn = (g = globalThis.__game, now = Date.now()) => g?.weekday != null ? !!g.dustPlan : !!g?.weather?.liveData?.planDay && g.weather.liveData.planDay === new Date(now + 9 * 36e5).toISOString().slice(0, 10);
export const planCut = (h, g) => (h < PLAN_CUT.h[0] || h >= PLAN_CUT.h[1]) && planOn(g);
// 아래 heatStop은 날씨(폭염, 한파)와 비상저감조치로 바깥 공사를 쉬는 때를 함께 본다(이름은 그대로)
export const heatStop = (h, t = feels()) => t >= HEAT_STOP.all || t >= HEAT_STOP.c && h >= HEAT_STOP.h[0] && h < HEAT_STOP.h[1] || t <= COLD_SHIFT.c && h < COLD_SHIFT.h || planCut(h);
// 택배 쉬는 날(8월 14일, 고용노동부와 택배업계가 2020년부터 해마다; 우체국 소포위탁배달원도 쉼, SBS Biz 2026-08-11): 저녁 택배 차 없음.
//   요일을 정해 둔 점검(__game.weekday)에서는 아님
export const PARCEL_OFF = ['0814'];
export const parcelOff = (t = Date.now()) => restDay() || (!Number.isInteger(globalThis.__game?.weekday) && PARCEL_OFF.includes(new Date(t + 9 * 36e5).toISOString().slice(5, 10).replace('-', '')));
// 명절 택배 특별관리기간(국토교통부, 설, 추석 앞뒤 4주: 2025 설 1/13~2/7 평시보다 약 9 %, 2026 추석 9/7~10/2 하루 1,930만 상자로 7월 평균 1,840만보다 4.9 %):
//   명절 당일 PARCEL_PEAK.from일 앞부터 to일 뒤까지 저녁 택배 차 몫을 k배(두 해 값 사이, 추정). 요일을 정해 둔 점검에서는 아님
export const PARCEL_PEAK = { from: 18, to: 7, k: 1.07 };
export function parcelPeak(t = Date.now()) {
  if (Number.isInteger(globalThis.__game?.weekday)) return 1;
  const k = new Date(t + 9 * 36e5), y = k.getUTCFullYear(), d0 = Date.UTC(y, k.getUTCMonth(), k.getUTCDate());
  for (const yy of [y - 1, y, y + 1]) for (const md of (LUNAR[yy] || []).slice(0, 2)) { const dd = (d0 - Date.UTC(yy, +md.slice(0, 2) - 1, +md.slice(2))) / 864e5; if (dd >= -PARCEL_PEAK.from && dd <= PARCEL_PEAK.to) return PARCEL_PEAK.k; }
  return 1;
}
// 이삿날 몫(0..1): 이사는 손 없는 날(음력 9, 10, 19, 20, 29, 30일, kr-holidays sonEomneun)과 토요일, 전세 계약이 끝나는 달 끝(마지막
//   사흘)에 몰리고 일요일은 덜하다(이사 업체 예약, 요금 할증 관행; 비율은 추정). 요일을 정해 둔 점검(__game.weekday)에서는 그 요일만 본다
export const MOVE_DAY = { son: 1, sat: .5, sun: .3, end: .5 };
// 시도 이사 빈도: 2025 인구주택총조사(등록센서스) 표 19 1년 전 거주지 기준 이동률(읍면동 경계를 넘은 1세 이상 인구 %, 전국 11.2).
//   세종, 대전(13.4)은 이삿짐 차가 전국보다 2할 많고 울산(9.4), 경남(9.5)은 적다. 플레이어가 선 시도(detectRegion sido)로 고르고 모르면 1
export const MOVE_SIDO = { 서울: 12.7, 부산: 10.5, 대구: 10.2, 인천: 12.0, 광주: 10.2, 대전: 13.4, 울산: 9.4, 세종: 13.4, 경기: 11.2, 강원: 11.3, 충북: 11.7, 충남: 11.6, 전북: 10.9, 전남: 10.1, 경북: 10.1, 경남: 9.5, 제주: 10.4 };
export const MOVE_NAT = 11.2;
export const moveK = sido => (MOVE_SIDO[sido] || MOVE_NAT) / MOVE_NAT;
let mvT = -1e9, mvW, mvV = 0;
export const moveDay = (t = Date.now()) => {
  const w = globalThis.__game?.weekday; if (Math.abs(t - mvT) < 5000 && w === mvW) return mvV; mvT = t; mvW = w;
  if (Number.isInteger(w)) return (mvV = w === 6 ? MOVE_DAY.sat : w === 0 ? MOVE_DAY.sun : 0);
  const k = new Date(t + 9 * 36e5), wd = k.getUTCDay(), last = new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth() + 1, 0)).getUTCDate();
  return (mvV = Math.min(1, (sonEomneun(t) ? MOVE_DAY.son : 0) + (wd === 6 ? MOVE_DAY.sat : wd === 0 ? MOVE_DAY.sun : 0) + (k.getUTCDate() > last - 3 ? MOVE_DAY.end : 0)));
};
// 항만 밖 고속도로 화물: 컨테이너 트레일러('port' 차)는 항만 근처가 아니면 지방 고속도로(c 0)만 달리는 장거리 화물차가 된다. 고속도로 차종은
//   승용차뿐이라 화물이 거의 없었다(전국 차종 구성 화물 25 %, 국토교통부 도로교통량 통계 2025). 낮(6~22시)은 칸 둘 중 하나, 밤과 쉬는 날은
//   칸 여섯 중 하나만(추정: 고속도로 화물차 시간대 자료 없음; 여섯 대가 모두 달리면 천안 부근 경부선 차의 20 %가 트레일러였다. 트랙터 트레일러는
//   화물차 가운데 일부일 뿐이다), 명절 당일은 쉼. HAUL_PORT_R m 안이면 항만 왕복(portTrip)을 그대로.
export const HAUL_PORT_R = 5000;
export const haulOn = (h, slot = 0) => lunarPhase() !== 2 && (h >= 6 && h < 22 && !restDay() ? slot % 2 === 0 : slot % 6 === 0);
export const restDay = () => { const w = globalThis.__game?.weekday, n = Date.now(); if (n - rdT > 5000 || w !== rdW) { rdT = n; rdW = w; rdD = dayType(); rdV = rdD === 'rest'; } return rdV; };
// 평일(토요일도 아님): 우편 집배
export const workDay = () => (restDay(), rdD === 'wd');
export const PORT_LL = [
  // [위도, 경도, 반경 m]: 항만
  [35.075, 128.805, 5000], [35.110, 129.045, 3500], [35.115, 129.085, 3000],
  // 신항 -> 경부(부산외곽,남해2지선 쪽 길목)
  [35.130, 128.880, 3500], [35.200, 128.950, 3500], [35.250, 129.010, 3500],
  // 북항 -> 도시고속도로(수영강 쪽, 서면 도심은 지나지 않음) -> 구서IC -> 경부고속도로 북쪽(양산, 통도사)
  [35.150, 129.110, 2500], [35.200, 129.105, 2500], [35.245, 129.092, 2500], [35.300, 129.060, 3000], [35.340, 129.040, 3000], [35.420, 129.050, 3000], [35.480, 129.070, 3000],
];

export function createFreight({ assetUrl, origin: O, region }) {
  const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
  const PORT = PORT_LL.map(([la, lo, r]) => [...toXZ(la, lo), r]);
  const tiles = new Map(), T = 6000, stats = { siteTiles: 0, sites: 0 };
  let sites = [], px = NaN, pz = NaN, rural = false, siteKeys;
  // 식당가: 1 km 격자 [x, z, n], 처음 쓸 때 한 번 받음
  const MG = new Map(); let mealP = null;
  const loadMeal = () => mealP ??= fetch(assetUrl('data/meal-hubs.bin')).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => {
    if (!b || b.byteLength < 8) return; const v = new DataView(b); if (v.getUint32(0, true) !== 0x4c41454d) return;
    for (let i = 0, n = v.getUint32(4, true); i < n; i++) { const o = 8 + i * 9, x = v.getInt32(o, true), z = v.getInt32(o + 4, true), k = Math.floor(x / 1000) + ',' + Math.floor(z / 1000); (MG.get(k) || MG.set(k, []).get(k)).push([x, z, v.getUint8(o + 8)]); }
    stats.mealHubs = n0(); if (Number.isFinite(px)) stats.mealFood = foodNear(px, pz, 800); }).catch(() => {});
  const n0 = () => { let c = 0; for (const a of MG.values()) c += a.length; return c; };
  const eachHub = (x, z, r, f) => { const g = Math.ceil(r / 1000), X = Math.floor(x / 1000), Z = Math.floor(z / 1000); for (let a = -g; a <= g; a++) for (let b = -g; b <= g; b++) for (const h of MG.get((X + a) + ',' + (Z + b)) || []) if ((h[0] - x) ** 2 + (h[1] - z) ** 2 < r * r) f(h); };
  const foodNear = (x, z, r) => { let n = 0; eachHub(x, z, r, h => { n += h[2]; }); return n; };
  const nearHub = (x, z, r) => { let y = false; eachHub(x, z, r, () => { y = true; }); return y; };
  // 배달 시간 무게 0..1: 점심 11:00~12:30, 저녁 17:30~20:30에 1, 앞뒤 30분 오르내림(점심 주문은 11:30~12:30에 몰림, 추정).
  //   13시 이후 점심 배달이 없으니 지방 시간대 교통량(korea-rush-hours: 아침,저녁 > 13시)도 그대로
  const ramp = (h, a, b) => Math.max(0, Math.min(1, (h - a + 0.5) / 0.5, (b + 0.5 - h) / 0.5));
  const mealW = h => Number.isFinite(h) ? Math.max(ramp(h, 11, 12.5), ramp(h, 17.5, 20.5)) : 0;
  let mealI = 0;
  // [BLDG-A] V53 residential cells: 1 km grid [x, z, households / 20], loaded with the restaurant hubs
  const HG = new Map(); let homeP = null, homeI = 0;
  const loadHome = () => homeP ??= fetch(assetUrl('data/home-hubs.bin')).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => {
    if (!b || b.byteLength < 8) return; const v = new DataView(b); if (v.getUint32(0, true) !== 0x454d4f48) return;
    let n = 0; for (let i = 0, N = v.getUint32(4, true); i < N; i++, n++) { const o = 8 + i * 9, x = v.getInt32(o, true), z = v.getInt32(o + 4, true), k = Math.floor(x / 1000) + ',' + Math.floor(z / 1000); (HG.get(k) || HG.set(k, []).get(k)).push([x, z, v.getUint8(o + 8)]); }
    stats.homeHubs = n; if (Number.isFinite(px)) stats.homeHh = homeNear(px, pz, 800); }).catch(() => {});
  const eachHome = (x, z, r, f) => { const g = Math.ceil(r / 1000), X = Math.floor(x / 1000), Z = Math.floor(z / 1000); for (let a = -g; a <= g; a++) for (let b = -g; b <= g; b++) for (const h of HG.get((X + a) + ',' + (Z + b)) || []) if ((h[0] - x) ** 2 + (h[1] - z) ** 2 < r * r) f(h); };
  const homeNear = (x, z, r) => { let n = 0; eachHome(x, z, r, h => { n += h[2] * 20; }); return n; };
  const nearHome = (x, z, r) => { let y = false; eachHome(x, z, r, () => { y = true; }); return y; };
  // evening weight 0..1: 1 from 18:30 to 21:30, rising from 18:00 and gone at 22:00
  const eveW = h => Number.isFinite(h) ? Math.max(0, Math.min(1, (h - 18) / 0.5, (22 - h) / 0.5)) : 0;
  const homeAt = h => eveW(h) * Math.min(1, (stats.homeHh || 0) / HOME_FULL);
  // a meal bike may go on this road: near a restaurant hub, or by evening near a home cell
  const mealRoad = (x, z) => nearHub(x, z, 400) || homeI > 0 && nearHome(x, z, 300);
  // box vans and 1 t trucks: share multiplier by evening near homes (1 elsewhere)
  // moving trucks (용달, 1 t): by day (9 to 16 h, ramps of an hour) near homes, in moveDay's share (estimated)
  const moveAt = h => Number.isFinite(h) ? moveDay() * moveK(stats.sido) * Math.max(0, Math.min(1, h - 8, 17 - h)) * Math.min(1, (stats.homeHh || 0) / HOME_FULL) : 0;
  const vanW = (kind, h) => (kind === 'kcar_box' || kind === 'truck') ? 1 + 1.5 * (parcelOff() ? 0 : homeAt(h) * parcelPeak()) + (kind === 'truck' ? moveAt(h) : 0) : 1;
  // [BLDG-A] V51 container truck trips: terminals [x, z] and exit ICs [x, z] (public/data/port-freight.json), loaded once
  let TERM = [], ICS = [], pfP = null;
  const loadPort = () => pfP ??= fetch(assetUrl('data/port-freight.json')).then(r => (r.ok ? r.json() : null)).then(j => {
    if (!j) return; TERM = (j.terminals || []).map(([la, lo]) => toXZ(la, lo)); ICS = (j.ics || []).map(([la, lo]) => toXZ(la, lo));
    stats.portTerminals = TERM.length; stats.portIcs = ICS.length; }).catch(() => {});
  const nearestK = (L, x, z, k, skip = 0) => L.map(p => [p, (p[0] - x) ** 2 + (p[1] - z) ** 2]).filter(q => q[1] >= skip * skip).sort((a, b) => a[1] - b[1]).slice(0, k).map(q => q[0]);
  const pick = (L, slot, n) => L.length ? L[Math.floor(((slot * 0.618034 + n * 0.381966 + 0.13) % 1) * L.length)] : null;
  // the trip of container truck ag at (x, z): ag.pT = [tx, tz, out] (out 1: terminal to IC, 0: IC to terminal), ag.pN trips so far.
  //   A new truck (or one placed again, ag.pT null) heading (hx, hz) goes in to the nearest terminal when that is ahead of it, else out
  //   to one of the 5 nearest ICs ahead (any of them when none is ahead; with no heading, by slot and spawn count); within 500 m of
  //   its target it turns round.
  const ahead = (p, x, z, hx, hz) => (p[0] - x) * hx + (p[1] - z) * hz > 0;
  // [BLDG-A] V51 container truck route: metres to the trip target from each node over the open regional c 0..2 edges (backward
  // Dijkstra, one field per target, dropped when the graph changes). On the one-way carriageways a truck that only took the edge
  // heading most towards its target drove away from it half the time (Gamman 52 %); trucks follow the road route as drivers do
  const portFld = new Map();
  function portField(t, edges, nodes) {
    const key = t[0] + ',' + t[1]; let F = portFld.get(key); if (F) return F;
    F = new Map(); portFld.set(key, F);
    const inE = new Map();
    for (const e of edges) {
      if (e.dead || !e.kr || e.c > 2 || e.cf) continue;
      const a = inE.get(e.v); if (a) a.push(e); else inE.set(e.v, [e]);
    }
    if (!inE.size) return F;
    // the target is often past the loaded graph (an IC 4 km off): every node starts at 1.4 x its straight line to the target (a typical
    // road detour factor, estimate), so the field is the best road route to a node plus the rest as the crow flies times 1.4
    const H = [];
    for (const u of inE.keys()) { const n = nodes[u], d0 = 1.4 * Math.hypot(n[0] - t[0], n[1] - t[1]); F.set(u, d0); H.push([d0, u]); }
    H.sort((a, b) => a[0] - b[0]);
    while (H.length) {
      const [d, u] = H[0], last = H.pop();
      if (H.length) { H[0] = last; for (let i = 0; ;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === i) break; [H[i], H[m]] = [H[m], H[i]]; i = m; } }
      if (d > F.get(u)) continue;
      for (const e of inE.get(u) || []) { const nd = d + e.L; if (nd < (F.get(e.u) ?? Infinity)) { F.set(e.u, nd); H.push([nd, e.u]); for (let i = H.length - 1; i; ) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } } }
    }
    return F;
  }
  const portTrip = (ag, x, z, hx = 0, hz = 0) => {
    if (!TERM.length || !ICS.length || !inPort(x, z, HAUL_PORT_R)) return ag.pT = null;
    let t = ag.pT;
    if (t && (t[0] - x) ** 2 + (t[1] - z) ** 2 > 2.5e5) return t;
    const n = ag.pN = (ag.pN || 0) + 1, hd = !t && (hx || hz), t0 = nearestK(TERM, x, z, 1)[0];
    const out = t ? !t[2] : hd ? !ahead(t0, x, z, hx, hz) : ((ag.slot || 0) + (ag.spawnN || 0)) % 2 === 0;
    let L = out ? nearestK(ICS, x, z, 5, 1500) : nearestK(TERM, x, z, 2);
    if (hd) { const A = L.filter(q => ahead(q, x, z, hx, hz)); if (A.length) L = A; }
    const p = pick(L, ag.slot || 0, n);
    return ag.pT = p ? [p[0], p[1], out ? 1 : 0] : null;
  };
  const inPort = (x, z, pad = 0) => PORT.some(([cx, cz, r]) => (x - cx) ** 2 + (z - cz) ** 2 < (r + pad) ** 2);
  const nearSite = (x, z, r) => { for (const s of sites) if ((s[0] - x) ** 2 + (s[1] - z) ** 2 < r * r) return true; return false; };
  // 공사장 자리: site-veh 6 km 타일의 덤프트럭(차종 7), 100 m 안은 하나로
  const load = (X, Z) => {
    if (siteKeys && !siteKeys.has(X + '_' + Z)) return;
    const k = X + ',' + Z; if (tiles.has(k)) return; tiles.set(k, null);
    fetch(assetUrl(`data/site-veh/p_${X}_${Z}.bin`)).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => {
      const out = [];
      if (b) { const v = new DataView(b), n = v.getUint32(4, true), q = T / 4e4; for (let i = 0; i < n; i++) { const o = 8 + i * 6; if (v.getUint8(o + 5) !== 7) continue; const x = X * T + v.getUint16(o, true) * q, z = Z * T + v.getUint16(o + 2, true) * q; if (!out.some(s => (s[0] - x) ** 2 + (s[1] - z) ** 2 < 1e4)) out.push([x, z]); } }
      tiles.set(k, out); sites = [...tiles.values()].filter(Boolean).flat(); stats.siteTiles = [...tiles.values()].filter(Boolean).length; stats.sites = sites.length;
    }).catch(() => tiles.delete(k));
  };
  return {
    stats,
    update(x, z, available) {
      // The traffic manager passes null while the parking index loads. Refresh
      // even at a standstill when it arrives. Standalone callers can omit it.
      if (available === siteKeys && Math.hypot(x - px, z - pz) < 500) return;
      siteKeys = available; px = x; pz = z;
      loadMeal(); loadPort(); loadHome(); stats.mealFood = foodNear(x, z, 800); stats.homeHh = homeNear(x, z, 800);
      const R = region?.(O.lat - z / O.kz, O.lon + x / O.kx); rural = !!R && /군$/.test(R.sigungu || ''); stats.rural = rural; stats.sigungu = R?.sigungu || ''; stats.sido = R?.sido || '';
      if (siteKeys === null) return;
      const X = Math.floor(x / T), Z = Math.floor(z / T);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) load(X + a, Z + b);
      for (const k of tiles.keys()) { const [a, b] = k.split(',').map(Number); if (Math.abs(a - X) > 2 || Math.abs(b - Z) > 2) tiles.delete(k); }
    },
    // 이 구역 차종이 지금 플레이어 근처에서 달릴 수 있는가. 항만은 24시간, 레미콘은 공사 시간(7~19시, 소음 규제에 따른 추정)에만
    // 'meal': 칸(slot)마다 고정 순번이 (시간 무게 x 주변 음식 간판 수/300)보다 작은 오토바이만
    on(z, x, y, h = 12, slot = 0) { return z === 'port' ? (inPort(x, y) ? lunarPhase() !== 2 && (h >= 6 && h < 20 || slot % 3 === 0) : haulOn(h, slot)) : z === 'site' ? h >= 7 && h < 19 && !restDay() && !wetWx() && !heatStop(h) && nearSite(x, y, 1500) : z === 'rural' ? rural && h >= 7 && h < 19 && !dlvStop() /* 눈, 언 길엔 시골 오토바이도 쉼(배달과 같은 규칙, 추정) */ : z === 'meal' ? !dlvStop() && (slot * 0.381966 + 0.1) % 1 < Math.max(mealI = mealW(h) * Math.min(1, (stats.mealFood || 0) / 300), (homeI = homeAt(h)) * HOME_SHARE) : z === 'down' ? !rural && h >= 9 && h < 19 && (stats.mealFood || 0) >= DOWN_FOOD : z === 'post' ? postOn(h, slot, Math.max(stats.homeHh || 0, popKAt(x, y, O) * POPK_FULL * POP_HH)) : true; },
    // 이 간선에서 나타날 수 있는가
    edgeOk(z, e) { return !!e.kr && (z === 'port' ? (inPort(e.mx, e.mz, 1000) ? e.c <= 2 : !e.c) : z === 'site' ? e.c >= 2 && e.c <= 4 && nearSite(e.mx, e.mz, 800) : z === 'rural' ? e.c >= 4 && rural : z === 'meal' ? e.c >= 2 && e.c <= 4 && (nearHub(e.mx, e.mz, 250) || homeI > 0 && nearHome(e.mx, e.mz, 200)) : z === 'home' ? e.c >= 3 && nearHome(e.mx, e.mz, 150) : z === 'down' ? e.c >= 2 && e.c <= 4 && nearHub(e.mx, e.mz, 300) : z === 'post' ? e.c >= 2 && e.c <= 4 && (e.c >= 3 || nearHome(e.mx, e.mz, 200)) : true); },
    inPort, nearSite, nearHub, foodNear, mealW, portTrip, portFld, portField, mealRoad, nearHome, homeNear, eveW, vanW, get homeI() { return homeI; }, homeAt, moveAt, get mealI() { return mealI; }, get sites() { return sites; }, get rural() { return rural; },
  };
}
