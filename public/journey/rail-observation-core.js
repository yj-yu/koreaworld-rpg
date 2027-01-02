// 역 현장 관찰 여행: 방문·단서·다음 목적지·배지 상태를 DOM 없이 관리한다.
// saved는 게임 저장 객체의 railObservation 필드에 그대로 넣을 수 있는 JSON 형태다.
import { REGIONAL_RAIL_COURSES } from './rail-observation-catalog.js';

export const OBSERVATION_VERSION = 2;
const CLUE_KINDS = ['platform', 'neighborhood', 'landscape'];
const BADGE_NAMES = ['들녘 기록자', '경북선 관찰자', '산골 기록자', '탄광선 탐방자', '바다역 수집가', '남해선 여행자', '섬진강 기록자', '동해안 관찰자', '호남선 완주자', '전국 철도 도감'];

const clean = value => String(value ?? '').trim();
const idOf = (route, station, kind) => `${route.id}:${station.i}:${kind}`;

function makeRoutes(data, stations) {
  const byName = new Map(stations.map(station => [station.name, station]));
  const routes = REGIONAL_RAIL_COURSES.map((course, index) => ({
    id: course.id,
    name: course.name,
    index,
    stops: course.stops.map(name => byName.get(name)).filter(Boolean),
  })).filter(route => route.stops.length >= 2);
  // A partially baked data file should fail loudly rather than award an
  // incomplete course. This also protects the 51-station contract.
  if (routes.length !== REGIONAL_RAIL_COURSES.length ||
      new Set(routes.flatMap(route => route.stops.map(station => station.name))).size !== 51) {
    throw Error('지방 철도 9코스 자료가 완전하지 않습니다');
  }
  return routes;
}

function copySaved(input) {
  const s = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  return {
    version: OBSERVATION_VERSION,
    visits: { ...(s.visits || {}) },
    clues: { ...(s.clues || {}) },
    choices: { ...(s.choices || {}) },
    badges: { ...(s.badges || {}) },
    current: s.current || null,
  };
}

export function createRailObservations(data, saved = {}) {
  if (!data || !Array.isArray(data.stations) || !Array.isArray(data.lines)) throw Error('철도 관찰 자료가 없습니다');
  const stations = data.stations.map((s, i) => Array.isArray(s)
    ? ({ i, name: clean(s[0]), lat: s[1], lon: s[2] })
    : ({ i, name: clean(s?.name), lat: s?.lat, lon: s?.lon })).filter(s => s.name);
  const routes = makeRoutes(data, stations);
  const byName = new Map(stations.map(s => [s.name, s]));
  const state = copySaved(saved);
  const allClues = [];
  const routeFor = new Map();

  for (const route of routes) {
    for (const station of route.stops) {
      if (!routeFor.has(station.name)) routeFor.set(station.name, []);
      routeFor.get(station.name).push(route);
      for (const kind of CLUE_KINDS) {
        allClues.push({ id: idOf(route, station, kind), routeId: route.id, route, station, kind, text: clueText(station, kind, route) });
      }
    }
  }
  // v1 used the first nine RAIL_DATA lines. Keep visits and choices, but
  // discard obsolete clue IDs so progress and completion cannot be inflated.
  const knownClues = new Set(allClues.map(clue => clue.id));
  state.clues = Object.fromEntries(Object.entries(state.clues).filter(([id]) => knownClues.has(id)));
  const knownBadges = new Set(routes.map(route => route.id).concat('complete'));
  state.badges = Object.fromEntries(Object.entries(state.badges).filter(([id]) => knownBadges.has(id)));

  const clueById = new Map(allClues.map(c => [c.id, c]));
  const observationStations = [...new Map(routes.flatMap(route => route.stops).map(station => [station.name, station])).values()];
  const stationRoutes = name => routeFor.get(clean(name)) || [];
  const pendingFor = name => allClues.filter(c => c.station.name === clean(name) && !state.clues[c.id]);
  const destinationOptions = name => {
    const out = [], seen = new Set();
    for (const route of stationRoutes(name)) {
      const at = route.stops.findIndex(s => s.name === clean(name));
      for (const offset of [-2, -1, 1, 2]) {
        const station = route.stops[at + offset];
        if (!station || seen.has(station.name) || station.name === clean(name)) continue;
        seen.add(station.name);
        out.push({ id: `${route.id}:${station.name}`, station: station.name, routeId: route.id, direction: offset > 0 ? 'next' : 'previous' });
      }
    }
    return out.slice(0, 6);
  };
  const progress = () => ({
    stations: Object.keys(state.visits).filter(name => byName.has(name)).length,
    clues: Object.keys(state.clues).length,
    totalClues: allClues.length,
    badges: Object.keys(state.badges).length,
    totalBadges: BADGE_NAMES.length,
    courses: Object.keys(state.badges).filter(id => id !== 'complete').length,
    totalCourses: routes.length,
  });
  const award = () => {
    for (const route of routes) {
      if (route.stops.every(station => state.visits[station.name])) {
        state.badges[route.id] ||= { name: BADGE_NAMES[route.index] || `${route.name} 기록`, at: Date.now() };
      }
    }
    if (allClues.every(clue => state.clues[clue.id])) {
      state.badges.complete ||= { name: BADGE_NAMES.at(-1), at: Date.now() };
    }
  };
  const peek = name => {
    const station = byName.get(clean(name));
    if (!station) throw Error('알 수 없는 역입니다');
    const first = !state.visits[station.name];
    return { first, station, revisit: !first, pending: pendingFor(station.name), destinations: destinationOptions(station.name), progress: progress() };
  };
  const visit = (name, now = Date.now()) => {
    const preview = peek(name);
    preview.station && (state.visits[preview.station.name] = state.visits[preview.station.name] || now || 1);
    state.current = preview.station.name;
    award();
    return { ...peek(name), first: preview.first, revisit: !preview.first };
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
    const options = destinationOptions(from);
    const option = options.find(o => o.id === destinationId);
    if (!option) throw Error('선택할 수 없는 다음 목적지입니다');
    state.choices[clean(from)] = { ...option, at: Date.now() };
    return { from: clean(from), ...option, pending: pendingFor(option.station), progress: progress() };
  };
  const missed = name => peek(name);
  const serialize = () => JSON.parse(JSON.stringify(state));
  const clueFor = (name, kind) => allClues.find(clue => clue.station.name === clean(name) && clue.kind === kind);
  const courseProgress = route => {
    const visited = route.stops.filter(station => state.visits[station.name]).length;
    const clues = allClues.filter(clue => clue.routeId === route.id && state.clues[clue.id]).length;
    return { route, visited, totalStations: route.stops.length, clues, totalClues: route.stops.length * CLUE_KINDS.length, complete: visited === route.stops.length };
  };
  return Object.freeze({
    routes, stations, observationStations, allClues, visit, peek, observe, chooseDestination, missed, clueFor, courseProgress, progress,
    get saved() { return serialize(); },
    get current() { return state.current; },
  });
}

function clueText(station, kind, route) {
  const name = station.name.replace(/역$/, '');
  const text = {
    platform: `${name}역 승강장의 안내 표지와 선로 방향을 확인해 보세요.`,
    neighborhood: `${name}역 밖으로 이어지는 생활권의 표정과 역 앞 동선을 살펴보세요.`,
    landscape: `${name}역 주변에서 철길과 지형이 만나는 방향을 관찰해 보세요.`,
  }[kind];
  return `${text} · ${route.name}`;
}

export { BADGE_NAMES, CLUE_KINDS };
