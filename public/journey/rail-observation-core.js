// 역 현장 관찰 여행: 방문·단서·다음 목적지·배지 상태를 DOM 없이 관리한다.
export const OBSERVATION_VERSION = 2;
const CLUE_KINDS = ['platform', 'neighborhood', 'landscape'];
const BADGE_DEFS = [
  { id: 'route-0', name: '철길의 시작', route: 0 }, { id: 'route-1', name: '강변의 창', route: 1 },
  { id: 'route-2', name: '산마을 기록', route: 2 }, { id: 'route-3', name: '항구의 시간', route: 3 },
  { id: 'route-4', name: '옛 역사의 흔적', route: 4 }, { id: 'route-5', name: '생활선 탐방', route: 5 },
  { id: 'route-6', name: '환승의 기억', route: 6 }, { id: 'route-7', name: '느린 여행자', route: 7 },
  { id: 'route-8', name: '전국 철도 수첩', route: 8 },
  { id: 'kind-platform', name: '승강장 관찰자', kind: 'platform', threshold: 3 },
  { id: 'kind-neighborhood', name: '역 앞 생활 기록자', kind: 'neighborhood', threshold: 3 },
  { id: 'kind-landscape', name: '철길과 지형', kind: 'landscape', threshold: 3 },
  { id: 'revisit', name: '다시 찾은 단서', revisits: 3 },
  { id: 'complete', name: '아홉 코스 도감 완성', complete: true },
];
const BADGE_NAMES = BADGE_DEFS.map(b => b.name);
const clean = value => String(value ?? '').trim();
const idOf = (route, station, kind) => route.id + ':' + station.i + ':' + kind;

function clueText(station, kind, route) {
  const name = station.name.replace(/역$/, '');
  const text = {
    platform: name + '역 승강장의 안내 표지와 선로 방향을 확인해 보세요.',
    neighborhood: name + '역 밖으로 이어지는 생활권의 표정과 역 앞 동선을 살펴보세요.',
    landscape: name + '역 주변에서 철길과 지형이 만나는 방향을 관찰해 보세요.',
  }[kind];
  return text + ' · ' + route.name;
}
function makeRoutes(data, stations) {
  const lines = (data?.lines || []).slice(0, 9).filter(row => Array.isArray(row) && Array.isArray(row[2]));
  return lines.map(([id, name, stopIds], index) => ({
    id: clean(id || ('rail-' + (index + 1))), name: clean(name || id || ('철도 코스 ' + (index + 1))),
    index, stops: stopIds.map(i => stations[i]).filter(Boolean),
  })).filter(route => route.stops.length >= 2);
}
function copySaved(input) {
  const s = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  return {
    version: OBSERVATION_VERSION, visits: { ...(s.visits || {}) },
    revisits: Number.isFinite(s.revisits) ? s.revisits : 0,
    clues: { ...(s.clues || {}) }, choices: { ...(s.choices || {}) },
    badges: { ...(s.badges || {}) }, current: s.current || null,
  };
}
export function createRailObservations(data, saved = {}) {
  if (!data || !Array.isArray(data.stations) || !Array.isArray(data.lines)) throw Error('철도 관찰 자료가 없습니다');
  const stations = data.stations.map((s, i) => Array.isArray(s)
    ? ({ i, name: clean(s[0]), lat: s[1], lon: s[2] })
    : ({ i, name: clean(s?.name), lat: s?.lat, lon: s?.lon })).filter(s => s.name);
  const routes = makeRoutes(data, stations);
  if (!routes.length) throw Error('관찰 코스가 없습니다');
  const byName = new Map(stations.map(s => [s.name, s]));
  const state = copySaved(saved), allClues = [], routeFor = new Map();
  for (const route of routes) for (const station of route.stops) {
    const s = byName.get(station.name) || stations[station.i];
    if (!s) continue;
    if (!routeFor.has(s.name)) routeFor.set(s.name, []);
    routeFor.get(s.name).push(route);
    for (const kind of CLUE_KINDS) allClues.push({ id: idOf(route, s, kind), routeId: route.id, route, station: s, kind, text: clueText(s, kind, route) });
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
        seen.add(s.name);
        out.push({ id: route.id + ':' + s.name, station: s.name, routeId: route.id, direction: offset > 0 ? 'next' : 'previous' });
      }
    }
    return out.slice(0, 6);
  };
  const routeProgress = () => routes.map(route => {
    const visited = route.stops.filter(s => state.visits[s.name]).length;
    const clues = allClues.filter(c => c.routeId === route.id && state.clues[c.id]).length;
    return { id: route.id, name: route.name, visited, totalStations: route.stops.length, clues, totalClues: route.stops.length * CLUE_KINDS.length };
  });
  const progress = () => ({
    stations: Object.keys(state.visits).length, clues: Object.keys(state.clues).length, totalClues: allClues.length,
    badges: Object.keys(state.badges).length, totalBadges: BADGE_DEFS.length, revisits: state.revisits, routes: routeProgress(),
  });
  const award = () => {
    for (const badge of BADGE_DEFS) {
      let earned = false;
      if (Number.isInteger(badge.route)) earned = !!routes[badge.route]?.stops.every(s => state.visits[s.name]);
      if (badge.kind) earned = allClues.filter(c => c.kind === badge.kind && state.clues[c.id]).length >= badge.threshold;
      if (badge.revisits) earned = state.revisits >= badge.revisits;
      if (badge.complete) earned = allClues.length > 0 && allClues.every(c => state.clues[c.id]);
      if (earned) state.badges[badge.id] ||= { id: badge.id, name: badge.name, at: Date.now() };
    }
  };
  const visit = (name, now = Date.now()) => {
    const station = byName.get(clean(name));
    if (!station) throw Error('알 수 없는 역입니다');
    const first = !state.visits[station.name];
    if (!first) state.revisits += 1;
    state.visits[station.name] = state.visits[station.name] || now || 1;
    state.current = station.name;
    award();
    return { first, station, revisit: !first, pending: pendingFor(station.name), destinations: destinationOptions(station.name),
      selectedDestination: state.choices[station.name] || null, progress: progress() };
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
    const origin = clean(from);
    if (!state.visits[origin]) throw Error('먼저 출발역에 방문해야 합니다');
    const option = destinationOptions(origin).find(o => o.id === destinationId);
    if (!option) throw Error('선택할 수 없는 다음 목적지입니다');
    state.choices[origin] = { ...option, at: Date.now() };
    state.current = option.station;
    return { from: origin, ...option, pending: pendingFor(option.station), progress: progress() };
  };
  const nextDestination = (name = state.current) => {
    const savedChoice = state.choices[clean(name)];
    return savedChoice && destinationOptions(clean(name)).some(o => o.id === savedChoice.id)
      ? savedChoice : destinationOptions(clean(name))[0] || null;
  };
  const missed = name => ({ station: clean(name), clues: pendingFor(clean(name)), destinations: destinationOptions(clean(name)),
    visited: !!state.visits[clean(name)], progress: progress() });
  const serialize = () => JSON.parse(JSON.stringify(state));
  return Object.freeze({ routes, stations, allClues, visit, observe, chooseDestination, nextDestination, missed, progress,
    get saved() { return serialize(); }, get current() { return state.current; } });
}
export { BADGE_DEFS, BADGE_NAMES, CLUE_KINDS };
