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
  return got.length === order.length ? null : { id: t.id, order, got: arrivalOrder(t.id, got), direction: active.direction === -1 ? -1 : 1 };
}

const isLink = id => typeof id === 'string' && id.startsWith('district:link:');

// A trip across a provincial boundary starts at either end of a completed
// local link. Save validation also runs offline, without the district packs.
export function localDepartures(done) {
  const towns = new Map();
  for (const id of Object.keys(done)) {
    if (!isLink(id)) continue;
    const pair = id.slice('district:link:'.length).split(' ↔ ');
    if (pair.length !== 2 || pair[0] === pair[1] || !pair.every(s => /^[가-힣]+ [가-힣]+$/.test(s))) continue;
    if (pair[0].split(' ')[0] !== pair[1].split(' ')[0]) continue;
    for (const town of pair) towns.set(town, id);
  }
  return towns;
}

// Only a consecutive prefix survives a changed schedule or imported save.
function arrivalOrder(id, got) {
  if (!isLink(id)) return got;
  const gap = got.findIndex((index, i) => index !== i);
  return gap < 0 ? got : got.slice(0, gap);
}

const isDistrict = id => typeof id === 'string' && id.startsWith('district:');
const segmentKey = (from, to, size) => {
  if (from < 0 || to < 0 || from >= size || to >= size) return null;
  return from < to ? from + ':' + to : to + ':' + from;
};

export function createTourCore(tours, saved, resolveDistrict) {
  if (!saved.tour || typeof saved.tour !== 'object' || Array.isArray(saved.tour)) saved.tour = {};
  const S = saved.tour;
  const byId = id => tours.find(t => t.id === id) || null;
  let route, act, paused, savedPaused, loading, revision = 0;

  // Extra walks unlock after the local circuit, whichever catalogue supplied
  // it. Unlike ordinary tours, these pay once per city, including on import.
  let linkId, keys, departure, prerequisite;
  function permitted(id) {
    if (isLink(id)) {
      if (linkId !== id) {
        linkId = id;
        const towns = id.slice('district:link:'.length).split(' ↔ ');
        departure = towns.length === 2 && towns[0].split(' ')[0] !== towns[1].split(' ')[0] ? towns[0] : null;
        prerequisite = null;
        keys = towns.map(city => 'district:walk:' + city);
      }
      if (departure) {
        if (Object.hasOwn(S.done, id)) return false;
        // Arrival polls only need an own-property check after the first lookup.
        if (!prerequisite || !Object.hasOwn(S.done, prerequisite)) prerequisite = localDepartures(S.done).get(departure);
        return !!prerequisite;
      }
      return keys.length === 2 && !Object.hasOwn(S.done, id) &&
        (Object.hasOwn(S.done, keys[0]) || Object.hasOwn(S.done, keys[1]));
    }
    if (!isDistrict(id) || !id.startsWith('district:walk:')) return true;
    const city = id.slice('district:walk:'.length);
    return !Object.hasOwn(S.done, id) &&
      (Object.hasOwn(S.done, city) || Object.hasOwn(S.done, 'district:' + city));
  }

  function syncPaused() {
    if (Object.keys(paused).length) S.paused = paused;
    else {
      delete S.paused;
      delete S.pausedDirection;
    }
    savedPaused = S.paused ?? null;
  }

  function boundaryEdge(from, to, size) {
    return segmentKey(from, to, size);
  }

  function closure(id, edge) {
    const value = S.closures?.[id]?.[String(edge)];
    return value === true || value?.closed === true ? value : null;
  }

  function nextIndex() {
    if (!act?.got?.length) return act.direction === -1 ? route.stops.length - 1 : 0;
    const n = route.stops.length, direction = act.direction === -1 ? -1 : 1;
    const last = act.got[act.got.length - 1];
    for (let k = 1; k <= n; k++) {
      const i = (last + direction * k + n * 2) % n;
      if (!act.got.includes(i)) return i;
    }
    return null;
  }

  function detourState() {
    if (!route || !act || !isLink(act.id)) return null;
    const to = nextIndex();
    if (to == null) return null;
    const from = act.got.length ? act.got[act.got.length - 1] : route.stops.length - 1;
    const edge = boundaryEdge(from, to, route.stops.length);
    const blocked = closure(act.id, edge);
    if (!blocked) return null;
    return {
      blocked: true, edge,
      from: route.stops[from]?.name, to: route.stops[to]?.name,
      choices: ['continue', 'reverse'],
      message: '구간이 폐쇄되어 우회 경로를 선택하세요.',
      messageEn: 'This segment is closed. Choose a detour.',
    };
  }

  // District routes are loaded only on selection or active restore. Keep
  // paused names compact and validate against actual stops when resuming.
  function keep(id, names, t) {
    if (!Array.isArray(names) || (!t && !isDistrict(id)) || !permitted(id)) return;
    const present = n => typeof n === 'string' && n.length > 0 &&
      (!t || (t.hasStop ? t.hasStop(n) : t.stops.some(s => s.name === n)));
    const kept = [...new Set(names.slice(0, MAX_STOPS).filter(present))];
    if (kept.length && kept.length < (t ? t.size ?? t.stops.length : MAX_STOPS)) paused[id] = kept;
  }

  function restore() {
    // Retry can be tapped while a district pack is still arriving. A
    // second, failed request must not supersede a successful first one.
    // An import can replace the record with another lap of the same ID.
    if (loading && act && !route && S.active === act && (S.paused ?? null) === savedPaused &&
        loading.done === S.done && permitted(act.id)) return loading.promise;
    const token = ++revision;
    loading?.controller.abort();
    loading = null;
    if (!S.done || typeof S.done !== 'object' || Array.isArray(S.done)) S.done = {};
    paused = {};
    if (S.paused && typeof S.paused === 'object' && !Array.isArray(S.paused)) {
      for (const [id, names] of Object.entries(S.paused)) keep(id, names, byId(id));
    }
    route = null;
    // Track the pending record itself. Polling must not restart its import.
    const entry = act = S.active;
    if (entry) delete paused[entry.id];
    syncPaused();
    function assign(found) {
      if (token !== revision || entry !== S.active) return;
      act = S.active = resume(found, entry, saved);
      if (act && S.pausedDirection?.[act.id] === -1) act.direction = -1;
      route = act ? found : null;
    }
    if (!permitted(entry?.id)) return assign(null);
    if (isDistrict(entry?.id)) {
      // Save-code drafts must preserve the route without requesting data.
      if (!resolveDistrict) return;
      const controller = new AbortController();
      const promise = resolveDistrict(entry.id, controller.signal).then(assign).catch(() => {
        // Offline: retain progress for retry, pause or the next load.
      }).finally(() => {
        if (token === revision) loading = null;
      });
      loading = { done: S.done, promise, controller };
      return promise;
    }
    assign(byId(entry?.id));
  }
  restore();

  // Save-code imports replace records in place.
  function active() {
    if (S.active !== act || (S.paused ?? null) !== savedPaused) restore();
    // Keep the route object identity used by the map while exposing the
    // current hand-off metadata to callers that render an active card.
    if (route && act) {
      route.direction = act.direction === -1 ? -1 : 1;
      route.hub = typeof act.hub === 'string' ? act.hub : null;
    }
    return route;
  }
  function progress(id) {
    active();
    if (act?.id === id && Array.isArray(act.got) && Array.isArray(act.order))
      return act.got.slice(0, MAX_STOPS).map(i => act.order[i]);
    return Object.hasOwn(paused, id) ? paused[id].slice() : [];
  }
  function stop() {
    const t = active();
    if (act) {
      keep(act.id, progress(act.id), t);
      S.pausedDirection ??= {};
      S.pausedDirection[act.id] = act.direction === -1 ? -1 : 1;
      S.pausedHub ??= {};
      if (typeof act.hub === 'string' && act.hub) S.pausedHub[act.id] = act.hub;
      else delete S.pausedHub[act.id];
      syncPaused();
    }
    ++revision;
    loading?.controller.abort();
    loading = null;
    act = S.active = route = null;
  }
  // Cards and dialogs may outlive the state they were rendered from.
  function startIfIdle(id, district) {
    return S.active ? null : start(id, district);
  }
  function start(id, district) {
    if (active() && route.id === id) return route;
    const t = isDistrict(id) && district?.id === id ? district : byId(id);
    if (!t || !permitted(id)) return null;
    stop();
    const order = t.stops.map(s => s.name);
    const got = progress(id).map(name => order.indexOf(name)).filter(i => i >= 0);
    const savedDirection = S.pausedDirection?.[id] === -1 ? -1 : 1;
    delete paused[id];
    syncPaused();
    // A shortened route must not pay completion credit on load.
    act = S.active = {
      id, order, got: got.length === order.length ? [] : (isLink(id) ? got : arrivalOrder(id, got)),
      direction: savedDirection,
      hub: S.pausedHub?.[id] || null,
    };
    if (S.pausedDirection) {
      delete S.pausedDirection[id];
      if (!Object.keys(S.pausedDirection).length) delete S.pausedDirection;
    }
    if (S.pausedHub) {
      delete S.pausedHub[id];
      if (!Object.keys(S.pausedHub).length) delete S.pausedHub;
    }
    route = t;
    return t;
  }
  // 다음 정류장: 마지막으로 닿은 곳 다음부터 고리 순서대로 첫 미도착(아직 없으면 출발점)
  function next() {
    const t = active(); if (!t) return null;
    const i = nextIndex();
    if (i != null) return { stop: t.stops[i], i, direction: act.direction === -1 ? -1 : 1 };
    return null;
  }
  // 돌려줌: null 또는 { tour, stop, i, n: 닿은 수, total, next(다음 정류장 또는 null), done(완주) }
  function step(x, z, now = Date.now()) {
    const t = active(); if (!t) return null;
    if (!permitted(t.id)) { stop(); return null; }
    const detour = detourState();
    if (detour) return { tour: t, ...detour };
    const expected = nextIndex();
    // Most polls are between stops. Skip the circular test outside
    // its bounding square, retaining exact edge and stop-order semantics.
    let i = 0;
    for (; i < t.stops.length; i++) {
      const s = t.stops[i];
      const dx = s.x - x;
      if (Math.abs(dx) >= REACH_M) continue;
      const dz = s.z - z;
      if (Math.abs(dz) < REACH_M && !act.got.includes(i) && Math.hypot(dx, dz) < REACH_M) break;
    }
    if (i === t.stops.length || (isLink(t.id) && i !== expected)) return null;
    act.got.push(i);
    const done = act.got.length === t.stops.length;
    if (done) { S.done[t.id] = now; act = S.active = route = null; }
    return { tour: t, stop: t.stops[i], i, n: done ? t.stops.length : act.got.length, total: t.stops.length, next: done ? null : next(), done };
  }
  function closeSegment(id, edge, closed = true) {
    if (!isLink(id) || !(Number.isInteger(edge) || /^\d+:\d+$/.test(String(edge)))) return null;
    S.closures ??= {};
    S.closures[id] ??= {};
    if (closed) S.closures[id][String(edge)] = { closed: true };
    else delete S.closures[id][String(edge)];
    if (!Object.keys(S.closures[id]).length) delete S.closures[id];
    if (!Object.keys(S.closures).length) delete S.closures;
    return detourState();
  }

  function chooseDetour(id, edge, choice) {
    const state = detourState();
    if (!route || !act || act.id !== id || !state || String(edge) !== state.edge) return null;
    if (choice === 'continue') {
      closeSegment(id, edge, false);
      return next();
    }
    if (choice === 'reverse') {
      closeSegment(id, edge, false);
      act.direction = act.direction === -1 ? 1 : -1;
      S.active.direction = act.direction;
      return next();
    }
    return null;
  }

  // Resume from a visited intermediate hub. The explicit hub is validated
  // against the route and visited ledger so a stale map tap cannot teleport
  // progress or change the active route's direction.
  function resumeAtHub(id, hubName, direction = -1) {
    if (!route || !act || act.id !== id || !isLink(id) || typeof hubName !== 'string') return null;
    const index = route.stops.findIndex(stop => stop.name === hubName);
    if (index < 0 || !act.got.includes(index)) return null;
    act.direction = direction === -1 ? -1 : 1;
    act.hub = hubName;
    S.active.direction = act.direction;
    S.active.hub = hubName;
    return next();
  }

  function reverseAtHub(id) {
    if (!route || !act || act.id !== id || !isLink(id)) return null;
    const hub = act.got.length ? route.stops[act.got[act.got.length - 1]] : null;
    return hub ? resumeAtHub(id, hub.name, act.direction === -1 ? 1 : -1) : null;
  }

  return { tours, byId, start, startIfIdle, stop, step, next, progress, restore,
    closeSegment, chooseDetour, reverseAtHub, resumeAtHub,    get pending() { return !active() && S.active || null; },
    get active() { return active(); }, get got() { return active() ? act.got.slice() : []; }, get saved() { active(); return S; } };
}
