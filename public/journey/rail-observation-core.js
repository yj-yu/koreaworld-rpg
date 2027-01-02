// 역 현장 관찰 여행: 방문·단서·분기·배지·도감을 DOM 없이 관리한다.
// saved는 게임 저장 객체의 railObservation 필드에 그대로 넣을 수 있는 JSON 형태다.
export const OBSERVATION_VERSION = 2;
const CLUE_KINDS = ['platform', 'neighborhood', 'landscape'];
const BADGE_NAMES = [
  '철길의 시작', '강변의 창', '산마을 기록', '항구의 시간', '옛 역사의 흔적',
  '생활선 탐방', '환승의 기억', '느린 여행자', '전국 철도 수첩',
  '세 단서의 시선', '다시 찾은 표지', '두 정거장 우회자', '철도 도감 완성',
];
const clean = value => String(value ?? '').trim();
const idOf = (route, station, kind) => \`\${route.id}:\${station.i}:\${kind}\`;

function clueText(station, kind, route) {
  const name = station.name.replace(/역$/, '');
  const text = {
    platform: \`\${name}역 승강장의 안내 표지와 선로 방향을 확인해 보세요.\`,
    neighborhood: \`\${name}역 밖으로 이어지는 생활권의 표정과 역 앞 동선을 살펴보세요.\`,
    landscape: \`\${name}역 주변에서 철길과 지형이 만나는 방향을 관찰해 보세요.\`,
  }[kind];
  return \`\${text} · \${route.name}\`;
}

function makeRoutes(data, stations) {
  const lines = (data?.lines || []).slice(0, 9).filter(row => Array.isArray(row) && Array.isArray(row[2]));
  return lines.map(([id, name, stopIds], index) => ({
    id: clean(id || \`rail-\${index + 1}\`),
    name: clean(name || id || \`철도 코스 \${index + 1}\`),
    index,
    stops: stopIds.map(i => stations[i]).filter(Boolean),
  })).filter(route => route.stops.length >= 2);
}

function copySaved(input) {
  const s = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  return {
    version: OBSERVATION_VERSION,
    visits: { ...(s.visits || {}) },
    revisits: { ...(s.revisits || {}) },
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
      for (const kind of CLUE_KINDS) allClues.push({
        id: idOf(route, s, kind), routeId: route.id, route, station: s, kind,
        text: clueText(s, kind, route),
      });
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
        seen.add(s.name);
        out.push({
          id: \`\${route.id}:\${s.name}\`, station: s.name, routeId: route.id,
          direction: offset > 0 ? 'next' : 'previous', hops: Math.abs(offset),
        });
      }
    }
    return out.slice(0, 6);
  };
  const progress = () => ({
    stations: Object.keys(state.visits).length,
    totalStations: new Set(allClues.map(c => c.station.name)).size,
    clues: Object.keys(state.clues).length,
    totalClues: allClues.length,
    choices: Object.keys(state.choices).length,
    badges: Object.keys(state.badges).length,
    totalBadges: BADGE_NAMES.length,
  });
  const routeProgress = route => {
    const names = [...new Set(route.stops.map(s => s.name))];
    const clues = allClues.filter(c => c.routeId === route.id);
    return {
      id: route.id, name: route.name, stations: names.length,
      visited: names.filter(name => state.visits[name]).length,
      clues: clues.filter(c => state.clues[c.id]).length,
      totalClues: clues.length,
      complete: names.every(name => state.visits[name]),
    };
  };
  const award = now => {
    const at = now || Date.now();
    for (const route of routes) {
      const rp = routeProgress(route);
      if (rp.complete) state.badges[route.id] ||= { name: BADGE_NAMES[route.index] || \`\${route.name} 기록\`, at };
    }
    if (Object.values(state.revisits).some(n => n > 0))
      state.badges.revisit ||= { name: BADGE_NAMES[10], at };
    if (Object.keys(state.visits).some(name => {
      return allClues.filter(c => c.station.name === name).every(c => state.clues[c.id]);
    })) state.badges.observer ||= { name: BADGE_NAMES[9], at };
    if (Object.values(state.choices).some(choice => choice.hops >= 2))
      state.badges.detour ||= { name: BADGE_NAMES[11], at };
    if (allClues.length && allClues.every(c => state.clues[c.id]))
      state.badges.complete ||= { name: BADGE_NAMES[12], at };
  };
  const visit = (name, now = Date.now()) => {
    const station = byName.get(clean(name));
    if (!station) throw Error('알 수 없는 역입니다');
    const first = !state.visits[station.name];
    if (!first) state.revisits[station.name] = (state.revisits[station.name] || 0) + 1;
    state.visits[station.name] = state.visits[station.name] || now || 1;
    state.current = station.name;
    award(now);
    return {
      first, station, revisit: !first, pending: pendingFor(station.name),
      destinations: destinationOptions(station.name),
      routes: stationRoutes(station.name).map(routeProgress),
      progress: progress(),
    };
  };
  const observe = (clueId, now = Date.now()) => {
    const clue = clueById.get(clueId);
    if (!clue) throw Error('알 수 없는 관찰 단서입니다');
    if (!state.visits[clue.station.name]) throw Error('먼저 역에 방문해야 합니다');
    const duplicate = !!state.clues[clue.id];
    state.clues[clue.id] = state.clues[clue.id] || now || 1;
    award(now);
    return { clue, duplicate, newlyCollected: !duplicate, progress: progress(), badges: Object.values(state.badges) };
  };
  const chooseDestination = (from, destinationId, now = Date.now()) => {
    const options = destinationOptions(from);
    const option = options.find(o => o.id === destinationId);
    if (!option) throw Error('선택할 수 없는 다음 목적지입니다');
    const result = {
      ...option, from: clean(from), at: now,
      outcome: option.hops === 2 ? '두 정거장 건너 현장 단서를 이어갑니다.' : '다음 현장 단서로 이어갑니다.',
    };
    state.choices[clean(from)] = result;
    state.current = option.station;
    award(now);
    return { ...result, pending: pendingFor(option.station), progress: progress() };
  };
  const missed = name => ({
    station: clean(name), revisit: !!state.visits[clean(name)],
    clues: pendingFor(clean(name)), destinations: destinationOptions(clean(name)), progress: progress(),
  });
  const compendium = () => [...new Set(allClues.map(c => c.station.name))].map(name => ({
    name, routes: stationRoutes(name).map(r => r.name),
    visited: !!state.visits[name],
    clues: allClues.filter(c => c.station.name === name).filter(c => state.clues[c.id]).length,
    totalClues: allClues.filter(c => c.station.name === name).length,
    revisits: state.revisits[name] || 0,
  }));
  const serialize = () => JSON.parse(JSON.stringify(state));
  return Object.freeze({
    routes, stations, allClues, visit, observe, chooseDestination, missed,
    progress, routeProgress, compendium, get saved() { return serialize(); },
    get current() { return state.current; },
  });
}

export { BADGE_NAMES, CLUE_KINDS };
