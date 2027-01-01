// [BLDG-B] Regional night life: Friday and Saturday nights in the regional downtowns (shared by public/npc/regional-crowd.js for the
// walking crowd and public/traffic-ext/regional.js for taxis; out of the bundle).
// Downtown points and radii are ESTIMATED (the middle of each nightlife district from public maps, not a measured footfall), and so are
// the levels: on those nights the walking crowd is lifted to NIGHT_PED of the plain-street 18:00 peak (1.4: a downtown's own weekday
// evening peak, regional-crowd.js DOWN_WD at 18:00, held through the night out; it was 0.8, below the downtown's 19:00 crowd, so the
// night emptied the streets: gpu-a shots-1213-y, Chungjang-ro and Dongseong-ro on a Friday at 21:00) and every taxi of the
// fleet runs, until 01:00, fading out by 01:30. The day is the real weekday (KST); __game.weekday (0 Sunday .. 6 Saturday) overrides
// it for checks, as __game.hour does the hour.
// [BLDG-B] The other evenings (Sunday to Thursday) get a smaller lift, EVE_W of the night weight from 19:00 to 23:00 (eveTime).
import { lifeWeekday } from '../lib/kr-holidays.js';
import { gameNow } from '../lib/game-day.js';
export const NIGHT_SPOTS = [
  // [name, lat, lon, full radius m, options: { lamps: 0 } keeps the downtown lamp layer out]
  ['Seomyeon', 35.1565, 129.0590, 450],
  ['Dongseong-ro', 35.8690, 128.5960, 450],
  ['Chungjang-ro', 35.1480, 126.9170, 400],
  ['Eunhaeng-dong', 36.3285, 127.4280, 400],
  // [BLDG-B] Ulsan Samsan-dong and Changwon Sangnam-dong nightlife districts (gpu-a shots-1214-c: 0 to 3 citizens and 0 to 2 taxis
  // within 80 m at 21:00; the shot points 35.5372..35.5405,129.3365..129.3395 and 35.2215..35.2245,128.6795..128.6825; middle and
  // radius ESTIMATED from public maps). lamps 0: no downtown lamp layer here (props/downtown-lamps.js; their c3 streets have lamps
  // since the Ulsan and Changwon street lamp patch, and the street south east of the Samsan middle stays lamp-free)
  ['Samsan-dong', 35.5390, 129.3385, 400, { lamps: 0 }],
  ['Sangnam-dong', 35.2230, 128.6810, 400, { lamps: 0 }],
  // [BLDG-B] Mid-size city centres (gpu-a shots-1214-n: Gimhae downtown 1, 6 and 7 street lamps within 80 m at 20:00 at 35.23455,128.88271
  // / 35.23427,128.88126 / 35.23454,128.88007; Jinju 0 to 2 citizens within 80 m by Jinjuseong): for each city the 500 m chunk with the
  // most retail + leisure capacity (public/korea/cp_*.bin, building archetype estimates; 3 x 3 chunks summed) within 2.5 km of its old
  // centre, the middle weighted by that capacity. Taken where the 3 x 3 sum is 15000 or more and the chunk's own retail 1500 or more
  // (Seomyeon 31374, Dongseong-ro 35429 by the same count, both found at their spots; Gumi and Andong fall below and stay out).
  // Gimhae: between that middle (35.2298,128.8804) and the shot street, radius 500, so both are inside. ESTIMATED middles and radii.
  ['Gimhae', 35.2320, 128.8810, 500],
  ['Jinju', 35.1941, 128.0816, 400],
  ['Pohang', 36.0179, 129.3551, 400],
  // [BLDG-B] Pohang's Jukdo market and Yeongildae beach front (gpu-a shots-1214-v, 20:00: 2 citizens and 5 lamps within 80 m at
  // 36.0350,129.3650 and 36.0358,129.3642 on Jukdo-ro by the market; few cars and strollers on the beach road 36.0568,129.3772).
  // Not from the capacity rule above (Pohang's capacity middle is the spot before): Jukdo between the OSM marketplace (way 172241993,
  // middle 36.03503,129.36782, ODbL) and those shot points; Yeongildae on the beach road by the beach front cafes. ESTIMATED.
  ['Jukdo', 36.0352, 129.3665, 400],
  ['Yeongildae', 36.0565, 129.3770, 400],
  ['Cheonan', 36.8300, 127.1386, 400],
  ['Cheongju', 36.6353, 127.4868, 400],
  ['Jeonju', 35.8200, 127.1455, 400],
  ['Suncheon', 34.9548, 127.5196, 400],
  ['Mokpo', 34.8022, 126.4270, 400],
  ['Wonju', 37.3518, 127.9457, 400],
  ['Gangneung', 37.7574, 128.8972, 400],
  ['Gyeongju', 35.8456, 129.2128, 400],
  ['Iksan', 35.9378, 126.9482, 400],
  ['Gunsan', 35.9835, 126.7150, 400],
  ['Yeosu', 34.7613, 127.6664, 400],
  ['Chuncheon', 37.8795, 127.7288, 400],
  // [BLDG-B] Jeju city (lead request 2026-12-13: evening crowds in the old town and Nohyeong-dong). The capacity rule above (cp_ tiles,
  // 3 x 3 retail + leisure): the old town's best chunk within 1.2 km of Gwandeokjeong has its middle at 33.5133,126.5262 (Dongmun market,
  // Chilseong-ro, Jungang-ro; 3 x 3 sum 14970, retail 3067), here a little west toward Chilseong-ro; Shin-Jeju's at 33.4864,126.4880
  // (sum 20474, retail 3656, Yeon-dong), here between that and the Nohyeong junction so both are inside. ESTIMATED middles and radii
  ['Jeju old town', 33.5130, 126.5250, 450],
  ['Nohyeong-dong', 33.4860, 126.4850, 550],
  // [BLDG-B] Busan's evening beach fronts (lead request after gpu-a 1215: Gwangalli and Haeundae at 20 h read as black slabs, few strollers;
  // Yeongildae above is already one). Middles on the beach front between the promenade line (public/props/promenades.json) and the
  // street behind it (Gwangalli: the line's middle 35.15371,129.11940; Haeundae: the line by 35.15881,129.16028 and Gunam-ro). ESTIMATED
  ['Gwangalli', 35.1540, 129.1190, 500],
  ['Haeundae', 35.1600, 129.1600, 500],
];
// fades to nothing NIGHT_FADE m beyond the full radius
// [BLDG-B] EVE_W: the other evenings (Sunday to Thursday) at a lower level, as a share of the night weight (ESTIMATED: half way to the
// Friday crowd, half the taxis), see eveTime
export const EVE_W = 0.5;
export const NIGHT_FADE = 350, NIGHT_PED = 1.4, NIGHT_TAXI = 1, NIGHT_RANK = 0.6;
// 크리스마스 이브, 섣달그믐 밤: 번화가 인파가 보통 금요일 밤보다 많다 (해마다 경찰 인파 관리 대상, 배율은 추정). 새벽 6시 전은 전날 밤으로 본다.
// 요일을 고정한 점검(__game.weekday)에서는 1
export const NIGHT_EVE = { '1224': 1.3, '1231': 1.3 };
// 12월 송년회 철: 나머지 12월 밤도 NIGHT_DEC (서울 심야 22~02시 택시 영업 건수 2024년 11월 46,160 -> 12월 50,838건 +10.1%, 서울시 연말 심야
//   교통대책 2025-12; 번화가 밤 인파도 같은 비로 봄, 추정)
export const NIGHT_DEC = 1.1;
export const nightEve = (t = Date.now()) => { if (Number.isInteger(globalThis.__game?.weekday)) return 1; const d = new Date(t + 3 * 36e5); return NIGHT_EVE[String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0')] || (d.getUTCMonth() === 11 ? NIGHT_DEC : 1); };
// 12월 31일 밤 도시철도 연장 운행: 서울 1~9호선 막차 종착 1월 1일 02:00, 부산 1~4호선 최대 2시간 연장 (2025-12-31 서울시, 부산교통공사 발표).
//   해마다 하던 일이라 다른 도시도 같은 어림 (추정). 막차 시각(시, 24 넘으면 다음 날)을 돌려준다, 아니면 0
export const NYE_METRO = 26.1;
export const nyeMetro = (t = Date.now()) => { if (Number.isInteger(globalThis.__game?.weekday)) return 0; return new Date(t + 3 * 36e5).toISOString().slice(5, 10) === '12-31' ? NYE_METRO : 0; };
export const kstDay = (t = Date.now()) => new Date(t + 9 * 36e5).getUTCDay();
// 공휴일은 주말처럼 (다음 날도 쉬면 토요일, 아니면 일요일), 쉬는 날 앞 평일은 금요일처럼 본다 (lib/kr-holidays.js lifeWeekday)
// The street services ask about ten times a frame. A calendar answer holds for one Korean day (turning over `late` ms after midnight).
export const perDay = (fn, late = 0) => { let day, v; return (t = gameNow()) => /* 31차: 게임 날짜 */ { const d = Math.floor((t + 9 * 36e5 - late) / 864e5); if (d !== day) { v = fn(t); day = d; } return v; }; };
const dayType = perDay(lifeWeekday);
export const weekday = () => { const w = globalThis.__game?.weekday; return Number.isInteger(w) ? w : dayType(); };
// 0..1 by hour on day wd: Friday and Saturday from 19:30 (full at 20:30) to midnight, and the small hours after them (Saturday and
// Sunday) full to 01:00, nothing after 01:30
export function nightTime(h, wd) {
  if (!Number.isFinite(h)) return 0;
  h = ((h % 24) + 24) % 24;
  if ((wd === 5 || wd === 6) && h >= 19.5) return Math.min(1, h - 19.5);
  if ((wd === 6 || wd === 0) && h < 1.5) return h < 1 ? 1 : 1 - (h - 1) / 0.5;
  return 0;
}
// [BLDG-B] 0..1 by hour on the other evenings (Sunday to Thursday, wd 0..4; holidays and their eves follow lifeWeekday): from 19:00,
// full 20:00 to 22:00, gone by 23:00 (after-work dinners and drinks; the late fares after 23:00 are taxi-demand.js, any night)
export function eveTime(h, wd) {
  if (!Number.isFinite(h) || !(wd >= 0 && wd <= 4)) return 0;
  h = ((h % 24) + 24) % 24;
  return h < 19 || h >= 23 ? 0 : h < 20 ? h - 19 : h <= 22 ? 1 : 23 - h;
}
// toXZ(lat, lon) -> [x, z]; at(x, z, h, wd) -> { w: 0..1 (time x place), name } of the nearest downtown in reach; [BLDG-B] wn: the
// Friday and Saturday night part of w only (the taxi rank fare boost, regional.js: on the other evenings people go home by metro and bus
// before 23:00, the late fares are taxi-demand.js)
export function createNightlife(toXZ) {
  const S = NIGHT_SPOTS.map(([name, la, lo, r]) => { const [x, z] = toXZ(la, lo); return { name, x, z, r }; });
  function at(x, z, h, wd = weekday()) {
    const tn = nightTime(h, wd), t = Math.max(tn, EVE_W * eveTime(h, wd));
    if (!t) return { w: 0, wn: 0, name: null };
    let w = 0, name = null;
    for (const s of S) { const d = Math.hypot(s.x - x, s.z - z), p = d <= s.r ? 1 : Math.max(0, 1 - (d - s.r) / NIGHT_FADE); if (p > w) { w = p; name = s.name; } }
    return { w: w * t, wn: w * tn, name: w ? name : null };
  }
  return { at, spots: S };
}
