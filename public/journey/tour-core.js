// 지역 시티 투어 버스 (DOM 없음, node 테스트 가능). 새 데이터 없음: 이미 있는 사진 명소(photo-data), 맛 지도(food-data),
// 정상 전망(view-data, 정상 자리 view-top), 도시 명소와 공원(city-data 'l', 'p')에서 그 도시 안(도시 영역 regions)이면서
// 도시 중심 TOUR_KM 안인 곳을 모아 종류를 고루(전망,사진 → 먹거리 → 명소 차례로 한 곳씩, 중심에서 가까운 순) 3~5곳 고름.
// 같은 이름(사진 명소이자 전망 지점)은 한 곳. 순서는 한 바퀴 길이가 가장 짧은 고리(5곳 이하라 모든 순서를 봄), 중심에서 가까운 곳이 출발.
// 투어를 고르면 다음 정류장을 지도 목적지로, 정류장 REACH_M 안에 들면 도착(순서와 상관없이), 모두 돌면 완주
export const TOUR_KM = 12, MIN_STOPS = 3, MAX_STOPS = 5, REACH_M = 120;
export const KIND = { m: '🛍️', a: '🖼️', b: '📚', g: '🌳', v: '🏔️', p: '📸', f: '🍲', l: '📍', h: '🏛️', tomb: '🪦', tree: '🌳' };
// The station houses are heritage visits, never passenger stops or transfers.
const OLD_STATIONS = new Set(['대구 구 동촌역사', '경주 구 불국사역사']);

// Keep above-ground buildings and tomb complexes distinct on heritage circuits.
function landmarkKind(name) {
  if (/(은행나무| 숲)$/.test(name)) return 'tree';
  if (OLD_STATIONS.has(name) || /향교|서원|고택|석탑|승탑|보탑|객사/.test(name)) return 'h';
  if (/지석묘군|고분군?|묘소|영릉과 영릉/.test(name)) return 'tomb';
  return 'l';
}

const kmBetween = (la1, lo1, la2, lo2) => Math.hypot((la1 - la2) * 111.0, (lo1 - lo2) * 111.0 * Math.cos(la1 * Math.PI / 180));

// sources: { cities(CITY_DATA.cities), photo(PHOTO_DATA.cities), food(FOOD_DATA.cities), views(VIEW_DATA.views), tops(VIEW_TOP) }
export function buildTours(src, toXZ) {
  const tours = [];
  for (const c of src.cities) {
    // Town arrival pins can move independently of an established tour.
    // Keep its eligibility radius and its original first-stop ordering.
    const regions = c.tourRegion ? [c.tourRegion] : c.regions;
    const lat = c.tourRegion?.[0] ?? c.lat, lon = c.tourRegion?.[1] ?? c.lon;
    const inside = (la, lo) => regions.some(([a, b, r]) => kmBetween(a, b, la, lo) <= r) && kmBetween(lat, lon, la, lo) <= TOUR_KM;
    const seen = new Set(), groups = { v: [], f: [], l: [] };
    const add = (g, name, kind, la, lo) => { if (seen.has(name) || !inside(la, lo)) return; seen.add(name); groups[g].push({ name, kind, la, lo, d: kmBetween(lat, lon, la, lo) }); };
    // 사진 명소 좌표(정류장 근거, 공원 입구 쪽)를 먼저: 같은 이름 전망 지점은 정상 자리 대신 이 자리로 한 번만
    for (const [name, , la, lo] of src.photo.find(p => p.id === c.id)?.spots || []) add('v', name, 'p', la, lo);
    for (const [name, , vla, vlo] of src.views) { const t = src.tops?.[name]; if (t === null) continue; add('v', name, 'v', t ? t[0] : vla, t ? t[1] : vlo); }
    for (const [name, , la, lo] of src.food.find(f => f.id === c.id)?.spots || []) add('f', name, 'f', la, lo);
    for (const [name, kind, la, lo] of c.spots) if (kind === 'l' || kind === 'p') add('l', name, landmarkKind(name), la, lo);
    for (const g of Object.values(groups)) g.sort((a, b) => a.d - b.d);
    const pick = [];
    for (let round = 0; pick.length < MAX_STOPS && round < MAX_STOPS; round++)
      for (const g of ['v', 'f', 'l']) if (groups[g][round] && pick.length < MAX_STOPS) pick.push(groups[g][round]);
    if (pick.length < MIN_STOPS) continue;
    const stops = pick.map(s => { const [x, z] = toXZ(s.la, s.lo); return { name: s.name, kind: s.kind, icon: KIND[s.kind], x, z, d: s.d }; });
    const order = shortestLoop(stops);
    tours.push({ id: c.id, city: c.name, name: `${c.name} 시티 투어`, stops: order, len: loopLen(order) });
  }
  return tours;
}
export const loopLen = s => s.reduce((t, a, i) => { const b = s[(i + 1) % s.length]; return t + Math.hypot(b.x - a.x, b.z - a.z); }, 0);
// 첫 곳(도시 중심에서 가장 가까운 곳)을 고정하고 나머지 순서를 모두 봄
export function shortestLoop(stops) {
  const [first, ...rest] = stops.slice().sort((a, b) => a.d - b.d);
  let best = null, bl = Infinity;
  const perm = (done, left) => {
    if (!left.length) { const l = loopLen(done); if (l < bl - 1e-9) { bl = l; best = done; } return; }
    left.forEach((s, i) => perm([...done, s], left.filter((_, j) => j !== i)));
  };
  perm([first], rest);
  return best;
}

// Numeric indices alone are ambiguous after a route changes. The two routes
// below changed before saves recorded stop names. Prefer the live order unless
// discovery stamps support the old order more strongly.
const BEFORE_STATIONS = {
  대구: ['동인동 찜갈비 골목', '칠성시장', '서문시장', '두류공원'],
  광주: ['사직공원', '대인시장', '말바우시장', '광주 국립아시아문화전당', '남광주시장'],
};
function resume(t, active, saved) {
  if (!t || !Array.isArray(active?.got)) return null;
  const order = t.stops.map(s => s.name);
  const indices = [...new Set(active.got.slice(0, 20).filter(i => Number.isInteger(i) && i >= 0 && i < MAX_STOPS))];
  let previous = Array.isArray(active.order) ? active.order : order;
  const old = BEFORE_STATIONS[t.id];
  if (previous === order && old && indices.every(i => i < old.length)) {
    const stamped = name => saved.spots?.[t.id + '/' + name] || saved.food?.[t.id + '/' + name] || saved.photo?.[t.id + ':' + name];
    const matches = names => indices.filter(i => stamped(names[i])).length;
    if (matches(old) > matches(order)) previous = old;
  }
  const got = [...new Set(indices.map(i => order.indexOf(previous[i])).filter(i => i >= 0))];
  return got.length === order.length ? null : { id: t.id, order, got };
}

export function createTourCore(tours, saved) {
  if (!saved.tour || typeof saved.tour !== 'object' || Array.isArray(saved.tour)) saved.tour = {};
  const S = saved.tour;
  const byId = id => tours.find(t => t.id === id) || null;
  let route, act, paused, savedPaused;

  // Only store the names already visited, in visit order. A renamed or removed
  // stop cannot transfer credit to a different point at the same index.
  function restore() {
    if (!S.done || typeof S.done !== 'object' || Array.isArray(S.done)) S.done = {};
    paused = {};
    if (S.paused && typeof S.paused === 'object' && !Array.isArray(S.paused)) {
      const ids = Object.keys(S.paused);
      const routes = ids.length ? new Map(tours.map(t => [t.id, t])) : null;
      for (const id of ids) {
        const t = routes.get(id), names = S.paused[id];
        if (!t || !Array.isArray(names)) continue;
        // A full save can have every city on hold. Read packed names only.
        const present = n => t.hasStop ? t.hasStop(n) : t.stops.some(s => s.name === n);
        const kept = [...new Set(names.slice(0, MAX_STOPS).filter(present))];
        if (kept.length && kept.length < (t.size ?? t.stops.length)) paused[id] = kept;
      }
    }
    if (Object.keys(paused).length) S.paused = paused;
    else delete S.paused;
    route = S.active ? byId(S.active.id) : null;
    act = S.active = resume(route, S.active, saved);
    if (!act) route = null;
    if (route) delete paused[route.id];
    savedPaused = S.paused ?? null;
  }
  restore();

  // Save-code imports mutate S in place. Refresh only when its records change.
  function active() {
    if (S.active !== act || (S.paused ?? null) !== savedPaused) restore();
    return route;
  }
  function progress(id) {
    const t = active();
    if (t && t.id === id) return act.got.map(i => act.order[i]);
    return Object.hasOwn(paused, id) ? paused[id].slice() : [];
  }
  function stop() {
    const t = active();
    if (t && act.got.length) {
      paused[t.id] = progress(t.id);
      savedPaused = S.paused = paused;
    }
    act = S.active = route = null;
  }
  function start(id) {
    if (active() && route.id === id) return route;
    const t = byId(id); if (!t) return null;
    stop();
    const order = t.stops.map(s => s.name);
    const got = progress(id).map(name => order.indexOf(name));
    delete paused[id];
    if (!Object.keys(paused).length) { delete S.paused; savedPaused = null; }
    act = S.active = { id, order, got };
    route = t;
    return t;
  }
  // 다음 정류장: 마지막으로 닿은 곳 다음부터 고리 순서대로 첫 미도착(아직 없으면 출발점)
  function next() {
    const t = active(); if (!t) return null;
    const n = t.stops.length, last = act.got.length ? act.got[act.got.length - 1] : -1;
    for (let k = 1; k <= n; k++) { const i = (last + k + n) % n; if (!act.got.includes(i)) return { stop: t.stops[i], i }; }
    return null;
  }
  // 돌려줌: null 또는 { tour, stop, i, n: 닿은 수, total, next(다음 정류장 또는 null), done(완주) }
  function step(x, z, now = Date.now()) {
    const t = active(); if (!t) return null;
    const i = t.stops.findIndex((s, j) => !act.got.includes(j) && Math.hypot(s.x - x, s.z - z) < REACH_M);
    if (i < 0) return null;
    act.got.push(i);
    const done = act.got.length === t.stops.length;
    if (done) { S.done[t.id] = now; act = S.active = route = null; }
    return { tour: t, stop: t.stops[i], i, n: done ? t.stops.length : act.got.length, total: t.stops.length, next: done ? null : next(), done };
  }
  return { tours, byId, start, stop, step, next, progress, restore, get active() { return active(); }, get got() { return active() ? act.got.slice() : []; }, get saved() { active(); return S; } };
}
