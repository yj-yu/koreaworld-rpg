// 역 현장 관찰 여행: 방문·단서·다음 목적지·배지 상태를 DOM 없이 관리한다.
// saved는 게임 저장 객체의 railObservation 필드에 그대로 넣을 수 있는 JSON 형태다.
export const OBSERVATION_VERSION = 2;
const CLUE_KINDS = ['platform', 'neighborhood', 'landscape'];
const BADGE_NAMES = ['철길의 시작', '강변의 창', '산마을 기록', '항구의 시간', '옛 역사의 흔적', '생활선 탐방', '환승의 기억', '느린 여행자', '전국 철도 수첩'];
const FIELD_BADGES = [
  ['platform', '승강장 관찰자', '승강장 단서를 모두 기록했습니다.'],
  ['neighborhood', '생활권 기록자', '역 밖 생활권 단서를 모두 기록했습니다.'],
  ['landscape', '지형 연결자', '철길과 지형의 만남을 모두 기록했습니다.'],
  ['revisit', '다시 걷는 여행자', '놓친 단서를 찾기 위해 역을 재방문했습니다.'],
  ['pathfinder', '갈림길의 안내자', '세 번 이상 다음 목적지를 선택했습니다.'],
];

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
  return { version: OBSERVATION_VERSION, visits: {}, revisits: {}, clues: {}, choices: {}, journeys: [], badges: {}, current: null };
}

function copySaved(input) {
  const s = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  return {
    version: OBSERVATION_VERSION,
    visits: { ...(s.visits || {}) },
    revisits: { ...(s.revisits || {}) },
    clues: { ...(s.clues || {}) },
    choices: { ...(s.choices || {}) },
    journeys: Array.isArray(s.journeys) ? s.journeys.slice(-100) : [],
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
    totalStations: new Set(allClues.map(c => c.station.name)).size,
    clues: Object.keys(state.clues).length,
    totalClues: allClues.length,
    badges: Object.keys(state.badges).length,
    routeBadges: routes.filter(r => state.badges[r.id]).length,
    fieldBadges: FIELD_BADGES.filter(([id]) => state.badges[id]).length,
    totalBadges: routes.length + FIELD_BADGES.length + 1,
    journeys: state.journeys.length,
  });
  const award = () => {
    for (const route of routes) {
      const stops = route.stops.map(s => s.name);
      if (stops.length >= 2 && stops.every(name => state.visits[name])) state.badges[route.id] ||= { name: BADGE_NAMES[route.index] || `${route.name} 기록`, type: 'route', at: Date.now() };
    }
    for (const [kind, name, description] of FIELD_BADGES.slice(0, 3)) {
      const kindClues = allClues.filter(c => c.kind === kind);
      if (kindClues.length && kindClues.every(c => state.clues[c.id])) state.badges[kind] ||= { name, description, type: 'field', at: Date.now() };
    }
    if (Object.keys(state.revisits).length) state.badges.revisit ||= { name: FIELD_BADGES[3][1], description: FIELD_BADGES[3][2], type: 'field', at: Date.now() };
    if (state.journeys.length >= 3) state.badges.pathfinder ||= { name: FIELD_BADGES[4][1], description: FIELD_BADGES[4][2], type: 'field', at: Date.now() };
    if (allClues.length && allClues.every(c => state.clues[c.id])) state.badges.complete ||= { name: BADGE_NAMES.at(-1), description: '모든 역 현장 단서를 도감에 채웠습니다.', type: 'complete', at: Date.now() };
  };
  const visit = (name, now = Date.now()) => {
    const station = byName.get(clean(name));
    if (!station) throw Error('알 수 없는 역입니다');
    const first = !state.visits[station.name];
    if (!first) state.revisits[station.name] = (state.revisits[station.name] || 0) + 1;
    state.visits[station.name] = state.visits[station.name] || now || 1;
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
    const origin = clean(from);
    if (!state.visits[origin]) throw Error('먼저 출발역을 방문해야 합니다');
    const options = destinationOptions(origin);
    const option = options.find(o => o.id === destinationId);
    if (!option) throw Error('선택할 수 없는 다음 목적지입니다');
    const at = Date.now();
    state.choices[origin] = { ...option, at };
    state.journeys.push({ from: origin, to: option.station, routeId: option.routeId, direction: option.direction, at });
    if (state.journeys.length > 100) state.journeys.shift();
    state.current = option.station;
    award();
    return { from: origin, ...option, pending: pendingFor(option.station), progress: progress(), journey: state.journeys.at(-1) };
  };
  const missed = name => ({ station: clean(name), clues: pendingFor(clean(name)), destinations: destinationOptions(clean(name)), revisitCount: state.revisits[clean(name)] || 0, progress: progress() });
  const journal = () => state.journeys.slice(-20).map(entry => ({ ...entry }));
  const badgeCatalog = () => [
    ...routes.map((route, i) => ({ id: route.id, name: BADGE_NAMES[i] || `${route.name} 기록`, type: 'route', earned: !!state.badges[route.id] })),
    ...FIELD_BADGES.map(([id, name, description]) => ({ id, name, description, type: 'field', earned: !!state.badges[id] })),
    { id: 'complete', name: BADGE_NAMES.at(-1), description: '모든 현장 단서를 기록하면 완성됩니다.', type: 'complete', earned: !!state.badges.complete },
  ];
  const serialize = () => JSON.parse(JSON.stringify(state));
  return Object.freeze({ routes, stations, allClues, visit, observe, chooseDestination, missed, journal, badgeCatalog, progress, get saved() { return serialize(); }, get current() { return state.current; } });
}

export { BADGE_NAMES, CLUE_KINDS };
