// 광역시 기차 순례(DOM 없음, node 테스트 가능): 하루(한국 시간 날짜, festival-core kstNow, 오늘의 도시 카드와 같은 날) 안에 KTX,SRT 기차 여행(rail-core trip)으로
// 서로 다른 광역시(특별시 포함) HOP_GOAL 곳을 오가면 배지. 기차 여행 한 번마다 도착역이 광역시 역이면 그 도시, 출발역(또는 출발점 HOP_FROM_R 안 광역시 역)도 광역시면 그 도시를 오늘 목록에 더함.
// 날짜가 바뀌면 오늘 목록을 비움. 배지와 보상은 처음 한 번, 다시 해낸 날 수와 가장 많이 간 날 기록은 계속
import { kstNow } from './festival-core.js';

export const HOP_GOAL = 5, HOP_REWARD = [400, 4000], HOP_FROM_R = 20e3;
// 철도 자료(rail-data.js) 역 이름 → 광역시. 인천,세종은 KTX,SRT 역이 없어 빠짐(광명은 경기, 오송은 충북)
export const METRO_OF = {
  서울역: '서울', 용산: '서울', 수서: '서울',
  대전역: '대전', 서대전: '대전', 신탄진: '대전',
  동대구역: '대구', 서대구: '대구', 대구: '대구',
  울산: '울산', 태화강: '울산', 남창: '울산', 북울산: '울산',
  부산역: '부산', 부전: '부산', 사상: '부산', 구포: '부산', 화명: '부산',
  기장: '부산', 신해운대: '부산', 센텀: '부산',
  광주송정역: '광주', 효천: '광주', 서광주: '광주',
};
export const METRO_ORDER = ['서울', '대전', '대구', '울산', '부산', '광주'];

export function createHopper(saved, rail) {
  if (!saved.hop || typeof saved.hop !== 'object' || Array.isArray(saved.hop)) saved.hop = {};
  const H = saved.hop;
  const metroStations = rail.stations.filter(s => METRO_OF[s.name]);
  const cityOf = s => (s ? METRO_OF[s.name] || null : null);
  const byName = n => rail.stations.find(s => s.name === n) || null;
  // 출발: trip 의 출발역이 광역시 역이면 그것, 아니면 출발점 HOP_FROM_R 안 가장 가까운 광역시 역(광명에서 탄 서울 기차 등)
  function fromCity(t, fx, fz) {
    const c = cityOf(byName(t.from)); if (c) return c;
    if (fx == null) return null;
    let b = null, bd = HOP_FROM_R; for (const s of metroStations) { const d = Math.hypot(s.x - fx, s.z - fz); if (d < bd) { bd = d; b = s; } }
    return cityOf(b);
  }
  function today(now = Date.now()) {
    const k = kstNow(now).key;
    if (H.day !== k) { H.day = k; H.cities = []; H.legs = []; }
    if (!Array.isArray(H.cities)) H.cities = []; if (!Array.isArray(H.legs)) H.legs = [];
    return H;
  }
  // 기차 여행 t({ line, from, to, min }) 한 번. 돌려줌 { counted, added: [도시], cities, done(오늘 처음 목표 닿음), first(배지 처음) }
  function onTrip(t, fx, fz, now = Date.now()) {
    const D = today(now), ev = { counted: false, added: [], cities: D.cities, done: false, first: false };
    const to = cityOf(byName(t?.to)); if (!to) return ev;
    const from = fromCity(t, fx, fz), had = D.cities.length >= HOP_GOAL;
    ev.counted = true;
    for (const c of [from, to]) if (c && !D.cities.includes(c)) { D.cities.push(c); ev.added.push(c); }
    D.legs.push([t.from, t.to, t.min || 0]);
    if (D.legs.length > 20) D.legs.splice(0, D.legs.length - 20);
    H.best = Math.max(H.best || 0, D.cities.length);
    if (!had && D.cities.length >= HOP_GOAL) {
      ev.done = true; H.days = (H.days || 0) + 1;
      if (!H.badge) { H.badge = now || 1; ev.first = true; }
    }
    return ev;
  }
  // 다음 기차: 오늘 안 간 광역시 역 가운데 지금 자리에서 바로 기차 여행이 되는(rail.trip 이 받는) 곳, 걸리는 시간(없으면 거리) 짧은 순
  function next(x, z, now = Date.now()) {
    const D = today(now); let b = null;
    for (const s of metroStations) {
      if (D.cities.includes(METRO_OF[s.name])) continue;
      const t = rail.trip(x, z, s.x, s.z); if (!t) continue;
      const cost = t.min || Math.hypot(s.x - x, s.z - z) / 1000;
      if (!b || cost < b.cost) b = { st: s, city: METRO_OF[s.name], trip: t, cost };
    }
    return b;
  }
  const state = (now = Date.now()) => { const D = today(now); return { day: D.day, cities: [...D.cities], legs: D.legs.map(l => [...l]), got: Math.min(D.cities.length, HOP_GOAL), goal: HOP_GOAL, best: H.best || 0, badge: H.badge || 0, days: H.days || 0 }; };
  return { onTrip, next, state, metroStations, fromCity, get saved() { return H; } };
}
