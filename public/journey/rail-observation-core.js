// 역 현장 관찰 여행: 방문·단서·다음 목적지·배지 상태를 DOM 없이 관리한다.
// saved는 게임 저장 객체의 railObservation 필드에 그대로 넣을 수 있는 JSON 형태다.
export const OBSERVATION_VERSION = 2;
const CLUE_KINDS = ['platform', 'neighborhood', 'landscape'];
const ROUTE_BADGES = ['철길의 시작', '강변의 창', '산마을 기록', '항구의 시간', '옛 역사의 흔적', '생활선 탐방', '환승의 기억', '느린 여행자', '전국 철도 수첩'];
const BADGE_NAMES = [...ROUTE_BADGES, '다시 찾은 역', '단서 수집가', '노선 길잡이', '전국 철도 도감'];

const clean = value => String(value ?? '').trim();
const idOf = (route, station, kind) => `${route.id}:${station.i}:${kind}`;

function clueText(station, kind, route) {
  const name = station.name.replace(/역$/, '');
  const text = {
    platform: `${name}역 승강장의 안내 표지와 선로 방향을 확인해 보세요.`,
    neighborhood: `${name}역 밖으로 이어지는 생활권의 표정과 역 앞 동선을 살펴보세요.`,
    landscape: `${name}역 주변에서 철길과 지형이 만나는 방향을 관찰해 보세요.`,
  }[kind];
  return `${text} · ${route.name}`;
}

function makeRoutes(data, stations) {
  const lines = (data?.lines || []).slice(0, 9).filter(row => Array.isArray(row) && Array.isArray(row[2]));
  return lines.map(([id, name, stopIds], index) => ({
    id: clean(id || `rail-${index + 1}`),
    name: clean(name || id || `철도 코스 ${index + 1}`),
    index,
    stops: stopIds.map(i => stations[i]).filter(Boolean),
  })).filter(route => route.stops.length >= 2);
}

function defaultSaved() {
  return { version: OBSERVATION_VERSION, visits: {}, clues: {}, choices: {}, choiceHistory: [], arrivals: [], revisits: {}, badges: {}, current: null };
}

function copySaved(input) {
  const s = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  return {
    version: OBSERVATION_VERSION,
    visits: { ...(s.visits || {}) },
    clues: { ...(s.clues || {}) },
    choices: { ...(s.choices || {}) },
    choiceHistory: Array.isArray(s.choiceHistory) ? s.choiceHistory.slice(-64) : [],
    arrivals: Array.isArray(s.arrivals) ? s.arrivals.slice(-64) : [],
    revisits: { ...(s.revisits || {}) },
    badges: { ...(s.badges || {}) },
    current: s.current || null,
  };
}

export function seedRailVisits(saved = {}, stamps = {}) {
  const next = copySaved(saved);
  if (!stamps || typeof stamps !== 'object' || Array.isArray(stamps)) return next;
  for (const [name, at] of Object.entries(stamps)) {
    if (name && at && !next.visits[name]) next.visits[name] = at;
  }
  return next;
}

export function createRailObservations(data, saved = {}) {
  if (!data || !Array.isArray(data.stations) || !Array.isArray(data.lines)) throw Error('철도 관찰 자료가 없습니다');
  const stations = data.stations.map((s, i) => Array.isArray(s)
    ? ({ i, name: clean(s[0]), lat: s[1], lon: s[2] })
    : ({ i, name: clean(s?.name), lat: s?.lat, lon: s?.lon })).filter(s => s.name);
  const routes = makeRoutes(data, stations);
  if (!routes.length) throw Error('관찰 코스가 없습니다');
  const byName = new Map(stations.map(s => [s.name, s]));
  const state = copySaved(saved);
  const allClues = [];
  const routeFor = new Map();
  for (const route of routes) {
    for (const station of route.stops) {
      const s = byName.get(station.name) || stations[station.i];
      if (!s) continue;
      if (!routeFor.has(s.name)) routeFor.set(s.name, []);
      routeFor.get(s.name).push(route);
      for (const kind of CLUE_KINDS) allClues.push({ id: idOf(route, s, kind), routeId: route.id, route, station: s, kind, text: clueText(s, kind, route) });
    }
  }
  const clueById = new Map(allClues.map(c => [c.id, c]));
  const stationRoutes = name => routeFor.get(name) || [];
  const pendingFor = name => allClues.filter(c => c.station.name === name && !state.clues[c.id]);
  const destinationOptions = name => {
    const out = [], seen = new Set();
    for (const route of stationRoutes(name)) {
      const at = route.stops.findIndex(s => s.name === name);
      for (const offset of [-2, -1, 1, 2]) {
        const s = route.stops[at + offset];
        if (!s || seen.has(s.name) || s.name === name) continue;
        seen.add(s.name); out.push({ id: `${route.id}:${s.name}`, station: s.name, routeId: route.id, direction: offset > 0 ? 'next' : 'previous' });
      }
    }
    return out.slice(0, 6);
  };
  const progress = () => ({
    stations: Object.keys(state.visits).length,
    clues: Object.keys(state.clues).length,
    totalClues: allClues.length,
    revisits: Object.keys(state.revisits).length,
    choices: state.choiceHistory.length,
    badges: Object.keys(state.badges).length,
    totalBadges: BADGE_NAMES.length,
  });
  const award = () => {
    for (const route of routes) {
      const stops = route.stops.map(s => s.name);
      if (stops.length >= 2 && stops.every(name => state.visits[name])) state.badges[route.id] ||= { name: ROUTE_BADGES[route.index] || `${route.name} 기록`, at: Date.now(), routeId: route.id };
    }
    if (Object.keys(state.revisits).length) state.badges.revisit ||= { name: '다시 찾은 역', at: Date.now() };
    if (Object.keys(state.clues).length >= 9) state.badges.scout ||= { name: '단서 수집가', at: Date.now() };
    if (state.choiceHistory.length >= 3) state.badges.navigator ||= { name: '노선 길잡이', at: Date.now() };
    if (allClues.length && allClues.every(c => state.clues[c.id])) state.badges.complete ||= { name: '전국 철도 도감', at: Date.now() };
  };
  const visit = (name, now = Date.now()) => {
    const station = byName.get(clean(name));
    if (!station) throw Error('알 수 없는 역입니다');
    const first = !state.visits[station.name];
    state.visits[station.name] = state.visits[station.name] || now || 1;
    if (!first) state.revisits[station.name] = (state.revisits[station.name] || 0) + 1;
    state.arrivals.push({ station: station.name, at: now || Date.now(), first });
    if (state.arrivals.length > 64) state.arrivals.splice(0, state.arrivals.length - 64);
    state.current = station.name;
    award();
    return { first, station, revisit: !first, pending: pendingFor(station.name), destinations: destinationOptions(station.name), progress: progress() };
  };
  const observe = (clueId, now = Date.now()) => {
    const clue = clueById.get(clueId);
    if (!clue) throw Error('알 수 없는 관찰 단서입니다');
    if (!state.visits[clue.station.name]) throw Error('먼저 역에 방문해야 합니다');
    const duplicate = !!state.clues[clue.id];
    state.clues[clue.id] = state.clues[clue.id] || now || 1;
    award();
    return { clue, duplicate, newlyCollected: !duplicate, progress: progress(), badges: Object.values(state.badges) };
  };
  const chooseDestination = (from, destinationId) => {
    const source = clean(from);
    if (!state.visits[source]) throw Error('먼저 역에 방문해야 합니다');
    const options = destinationOptions(source);
    const option = options.find(o => o.id === destinationId);
    if (!option) throw Error('선택할 수 없는 다음 목적지입니다');
    const choice = { ...option, from: source, at: Date.now() };
    state.choices[source] = choice;
    state.choiceHistory.push(choice);
    if (state.choiceHistory.length > 64) state.choiceHistory.splice(0, state.choiceHistory.length - 64);
    award();
    return { from: clean(from), ...option, pending: pendingFor(option.station), progress: progress() };
  };
  const routeProgress = routeId => {
    const route = routes.find(r => r.id === routeId);
    if (!route) throw Error('알 수 없는 철도 코스입니다');
    const stops = route.stops.map(s => s.name);
    const clues = allClues.filter(c => c.routeId === route.id);
    const visited = stops.filter(name => state.visits[name]).length;
    const found = clues.filter(c => state.clues[c.id]).length;
    return { id: route.id, name: route.name, stops: stops.length, visited, clues: found, totalClues: clues.length, complete: visited === stops.length && found === clues.length, badge: state.badges[route.id]?.name || null };
  };
  const catalogue = () => routes.map(route => routeProgress(route.id));
  const stationReport = name => {
    const station = byName.get(clean(name));
    if (!station) throw Error('알 수 없는 역입니다');
    const clues = allClues.filter(c => c.station.name === station.name);
    return { station, visited: !!state.visits[station.name], revisits: state.revisits[station.name] || 0, clues: clues.map(c => ({ id: c.id, kind: c.kind, text: c.text, collected: !!state.clues[c.id] })), destinations: destinationOptions(station.name) };
  };
  const missed = name => ({ station: clean(name), clues: pendingFor(clean(name)), destinations: destinationOptions(clean(name)), progress: progress() });
  const missedStations = () => stations.filter(station => state.visits[station.name] && pendingFor(station.name).length)
    .map(station => ({ name: station.name, clues: pendingFor(station.name).length, revisits: state.revisits[station.name] || 0 }));
  const nextAction = () => {
    const missed = missedStations();
    if (missed.length) return { kind: 'revisit', station: missed[0].name, clues: missed[0].clues, reason: '놓친 단서를 다시 관찰하세요.' };
    for (const route of routes) {
      const station = route.stops.find(s => !state.visits[s.name]);
      if (station) return { kind: 'visit', station: station.name, routeId: route.id, route: route.name, reason: '다음 역에 도착해 현장 단서를 수집하세요.' };
    }
    return { kind: 'complete', station: state.current, reason: '모든 코스와 단서를 완성했습니다.' };
  };
  const journeySummary = () => {
    const p = progress();
    return { courses: catalogue(), stations: p.stations, clues: p.clues, totalClues: p.totalClues,
      completion: p.totalClues ? Math.round((p.clues / p.totalClues) * 100) : 0, next: nextAction() };
  };
  const serialize = () => JSON.parse(JSON.stringify(state));
  return Object.freeze({ routes, stations, allClues, visit, observe, chooseDestination, missed, missedStations, nextAction, journeySummary, routeProgress, catalogue, stationReport, progress, get saved() { return serialize(); }, get current() { return state.current; } });
}

export { BADGE_NAMES, CLUE_KINDS, ROUTE_BADGES };

