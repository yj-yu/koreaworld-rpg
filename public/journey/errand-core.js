// 시장 심부름 배달 (DOM 없음, three 없음, node 테스트 가능): 광역시 전통시장(food-data m) OFFER_R 안을 걸으면 가게 주인의 작은 부탁:
// 같은 도시 다른 곳(city-data 명소,역, food-data 시장,먹거리 골목: 400 m~5 km, 없으면 300 m 넘는 가장 가까운 곳)까지 꾸러미를 제한 시간 안에.
// 맡으면 지도 목적지, 닿으면(ARRIVE_R, 날아서는 안 됨) 보수. 시간이 지나거나 순간이동하면 꾸러미는 시장으로 돌아감(벌 없음).
// 시장마다 하루 한 번(KST 날짜). 꾸러미는 흔한 일반 물건(상호,상표 없음). 시간,보수는 게임 추정
// saved.errands = { done: 횟수, cities: { 도시: 횟수 }, day: { 시장 이름: 날짜 }, best: 가장 빨리 낸 여유(초) }
export const OFFER_R = 80, ARRIVE_R = 40, D_MIN = 400, D_MAX = 5000, D_FALLBACK = 300, PACE = 2.5, SLACK_S = 90, JUMP_M = 200;
export const ERRAND_XP = d => 20 + Math.round(d / 100), ERRAND_WON = d => 300 + Math.round(d / 10) * 10;
// [아이콘, 꾸러미]
export const PARCELS = [['🥬', '채소 상자'], ['🐟', '건어물 꾸러미'], ['🍎', '과일 바구니'], ['🧺', '떡 상자'], ['🫙', '반찬 통'], ['🌶️', '고춧가루 봉지']].map(([icon, name]) => ({ icon, name }));
const DTS = d => Math.round(d / PACE + SLACK_S);

// Pick exactly one pack, only if the town's regular stops are out of range.
// Keep the saved market key independent of how destinations are distributed.
export function fairPage(key) {
  if (/^fair\/경북 /.test(key)) return 'fair-errands-east';
  if (/^fair\/(전남|전북|경남|제주) /.test(key)) return 'fair-errands-south';
  return 'fair-errands';
}

// Keep only the selected stop. Labels also appear inside the HUD's HTML.
export async function fairStop(key, signal, english) {
  if (signal.aborted) return null;
  const page = fairPage(key);
  const url = page === 'fair-errands-east' ? new URL('../data/country/fair-errands-east.json', import.meta.url)
    : page === 'fair-errands-south' ? new URL('../data/country/fair-errands-south.json', import.meta.url)
    : new URL('../data/country/fair-errands.json', import.meta.url);
  const response = await fetch(url, { signal });
  if (signal.aborted || response.status !== 200) return null;
  const row = (await response.json())?.[key];
  if (signal.aborted) return null;
  if (!Array.isArray(row) || row.length !== 4 || !Number.isInteger(row[0]) || !Number.isInteger(row[1])) return null;
  const name = row[english() ? 3 : 2];
  return typeof name === 'string' && name.trim() && name.length <= 96 && !/[<>&\x00-\x1f]/.test(name)
    ? [row[0], row[1], name] : null;
}

// places: { 도시: { markets: [[x, z, 이름]], dests: [[x, z, 이름]] } }
export function createErrands(saved, places, rnd = () => Math.random(), lookup) {
  if (!saved.errands || typeof saved.errands !== 'object' || Array.isArray(saved.errands)) saved.errands = {};
  const S = saved.errands;
  for (const k of ['cities', 'day']) if (!S[k] || typeof S[k] !== 'object' || Array.isArray(S[k])) S[k] = {};
  if (!Number.isInteger(S.done) || S.done < 0) S.done = 0;
  let job = null, last = null;
  // 지금 걷는 시장(도시 안, OFFER_R 안, 오늘 아직), 없으면 null
  function marketAt(city, x, z, day) {
    const P = places[city]; if (!P) return null;
    let best = null, bd = OFFER_R;
    for (const m of P.markets) { const d = Math.hypot(m[0] - x, m[1] - z); if (d < bd && S.day[m[2]] !== day) { bd = d; best = m; } }
    return best;
  }
  function destFor(city, m) {
    const P = places[city]; if (!P) return null;
    const all = P.dests.filter(t => t[2] !== m[2]).map(t => [t, Math.hypot(t[0] - m[0], t[1] - m[1])]);
    const mid = all.filter(([, d]) => d >= D_MIN && d <= D_MAX);
    if (mid.length) { const [t, d] = mid[Math.min(mid.length - 1, Math.floor(rnd() * mid.length))]; return { t, d }; }
    const far = all.filter(([, d]) => d > D_FALLBACK).sort((a, b) => a[1] - b[1])[0];
    return far ? { t: far[0], d: far[1] } : null;
  }
  let visit;
  function leave() {
    visit?.controller.abort();
    visit = null;
    offerK = offerV = null;
  }
  function nearby(key) {
    if (!lookup) return;
    if (!visit) {
      const request = visit = { key, controller: new AbortController() };
      lookup(key, request.controller.signal).then(stop => {
        if (visit === request) request.stop = stop;
      }).catch(() => {}); // Offline: retry on the next visit, not every poll.
    }
    return visit.stop;
  }
  // An open five-day stall can be outside the town's discovery circle.
  // Use its own county, never the nearest city across a boundary. Keep
  // only the offer, not the market, its traders or streamed geometry.
  function fairOffer(market, cities, x, z, day) {
    const city = market.sido + ' ' + market.county.split(' ')[0];
    const key = ['fair', city, market.town, market.name].join('/');
    if (visit && visit.key !== key) leave();
    if (S.day[key] === day) return null;
    if (offerK === key && offerV.day === day) return offerV;
    const stops = cities.find(c => c.id === city)?.spots;
    if (!stops) return null;
    const choices = [];
    for (const { name, x: tx, z: tz } of stops) {
      if (name === market.name) continue;
      const d = Math.hypot(tx - x, tz - z);
      if (d >= D_MIN && d <= D_MAX) choices.push({ t: [tx, tz, name], d });
    }
    if (!choices.length) {
      const t = nearby(key);
      if (!t) return null;
      const d = Math.hypot(t[0] - x, t[1] - z);
      if (!(d >= D_MIN && d <= D_MAX)) return null;
      choices.push({ t, d });
    }
    const dst = choices[Math.min(choices.length - 1, Math.floor(rnd() * choices.length))];
    offerK = key;
    offerV = { ...parcel(city, market.name, dst), key, day };
    return offerV;
  }
  function parcel(city, from, dst) {
    const p = PARCELS[Math.min(PARCELS.length - 1, Math.floor(rnd() * PARCELS.length))];
    return { city, from, to: dst.t[2], x: dst.t[0], z: dst.t[1], d: dst.d, limit: DTS(dst.d), parcel: p, xp: ERRAND_XP(dst.d), won: ERRAND_WON(dst.d) };
  }
  // 부탁 하나(맡기 전 보여 줄 것). 같은 시장에 서 있는 동안은 같은 부탁
  let offerK = null, offerV = null;
  function offer(city, x, z, day, market, cities) {
    if (job) return null;
    const m = marketAt(city, x, z, day);
    if (!m && market) {
      const current = fairOffer(market, cities, x, z, day);
      if (!current) offerK = offerV = null;
      return current;
    }
    if (visit) leave();
    if (!m) { offerK = offerV = null; return null; }
    const k = m[2] + day;
    if (offerK === k) return offerV;
    const dst = destFor(city, m);
    if (!dst) { offerK = offerV = null; return null; }
    offerK = k; offerV = { ...parcel(city, m[2], dst), day };
    return offerV;
  }
  function accept(o, now, day) {
    if (job || !o || o !== offerV || o.day !== day || S.day[o.key || o.from] === day) return null;
    leave();
    S.day[o.key || o.from] = day;
    job = { ...o, t: now, until: now + o.limit * 1000 };
    return job;
  }
  // o: { x, z, fly, now }. 돌려줌 null 또는 { type: done|late|lost, job, left(초) }
  function step(o) {
    const jump = last && Math.hypot(o.x - last[0], o.z - last[1]) > JUMP_M; last = [o.x, o.z];
    if (!job) return null;
    if (jump) { const j = job; job = null; return { type: 'lost', job: j }; }
    if (o.now > job.until) { const j = job; job = null; return { type: 'late', job: j }; }
    if (!o.fly && Math.hypot(job.x - o.x, job.z - o.z) < ARRIVE_R) {
      const j = job, left = Math.round((j.until - o.now) / 1000); job = null;
      S.done++; S.cities[j.city] = (Number.isInteger(S.cities[j.city]) ? S.cities[j.city] : 0) + 1;
      const rec = !Number.isInteger(S.best) || left > S.best; if (rec) S.best = left;
      return { type: 'done', job: j, left, first: S.cities[j.city] === 1 };
    }
    return null;
  }
  function cancel() {
    const previous = job;
    leave();
    job = null;
    return previous;
  }
  const cities = () => Object.keys(S.cities).filter(k => Number.isInteger(S.cities[k]) && S.cities[k] > 0);
  return { offer, accept, step, cancel, leave, cities, get job() { return job; }, saved: S };
}
