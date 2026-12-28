import { distanceSquared, label } from './tour-catalog.js';

const region = t => t.id.includes(' ') ? t.id.split(' ')[0] : '광역시와 세종';
const PAGE = 6;
const themes = [
  ['📍 세 곳만 방문', t => t.size === 3],
  ['🏛️ 역사 유적', t => t.matches('h') || t.matches('tomb')],
  ['🛍️ 전통시장', t => t.matches('m')],
  ['🖼️ 박물관과 미술관', t => t.matches('a')],
  ['🌳 공원과 보호수', t => t.matches('g')],
  ['📚 도서관', t => t.matches('b')],
];

// Select three nearby starts in one pass. Replays remain available by region.
function nearest(routes, done, x, z, paused, allDone) {
  const result = [], scores = [];
  for (const t of routes) {
    if (!allDone && done[t.id]) continue;
    const score = distanceSquared(t,x,z,paused);
    if (scores.length === 3 && scores[2] <= score) continue;
    let i = scores.length;
    while (i && scores[i-1] > score) i--;
    scores.splice(i,0,score);
    result.splice(i,0,t);
    if (scores.length > 3) { scores.pop(); result.pop(); }
  }
  return result;
}

function preview(t, done, visited, x, z, fmtD) {
  const stops = t.stops;
  const marker = done ? '✅ ' : '⬜ ';
  const progress = visited?.length ? ' ⏸ ' + visited.length + '/' + stops.length : '';
  const target = t.target(visited);
  const gap = fmtD(Math.hypot(target.x-x,target.z-z));
  const leg = visited?.length ? `다음 지점까지 ${gap}` : `출발지까지 ${gap}`;
  const loop = `한 바퀴 ${fmtD(t.len)}`;
  const names = stops.map(s => (visited?.includes(s.name) ? '✅' : s.icon) + ' <span>' + s.name + '</span>');
  return marker + '<b>' + label(t) + '</b>' + progress + ' / ' + leg + ' / ' + loop + '<br>' + names.join(' → ');
}

export function tourPicker(tours, done, x, z, selection, choose, start, fmtD, paused = {}) {
  const groups = new Map();
  let count = 0;
  for (const t of tours) {
    const key = region(t);
    if (!groups.has(key)) groups.set(key, { routes: [], n: 0 });
    const group = groups.get(key);
    group.routes.push(t);
    if (done[t.id]) { group.n++; count++; }
  }
  const allDone = count === tours.length;
  const card = {
    got: allDone,
    title: `🚌 시티 투어 버스 (완주 ${count}/${tours.length})`,
    btns: [],
  };
  const browse = (name, value) => [name, () => choose(value), true];
  const home = browse('🗺️ 권역 선택', null);
  const filters = browse('🔎 테마별 투어', { themes:true });
  if (selection?.themes) {
    card.desc = '테마를 고르면 가까운 코스부터 보여줘요.';
    for (const [i,[name,match]] of themes.entries()) {
      const n = tours.filter(match).length;
      if (n) card.btns.push(browse(name + ' (' + n + ')', { theme:i }));
    }
    card.btns.push(home);
    return card;
  }

  const group = groups.get(selection?.key);
  const theme = themes[selection?.theme];
  const pending = Object.keys(paused).length ? tours.filter(t => paused[t.id]?.length) : [];
  let heading, routes;
  if (group) {
    routes = group.routes;
    heading = selection.key + ' ' + group.n + '/' + routes.length;
  } else if (theme || (selection?.paused && pending.length)) {
    routes = theme ? tours.filter(theme[1]) : pending;
    heading = theme ? theme[0] : '⏸ 이어가기';
    const scores = new Map(routes.map(t => [t, distanceSquared(t,x,z,paused)]));
    routes.sort((a,b) => Number(!!done[a.id])-Number(!!done[b.id]) || scores.get(a)-scores.get(b));
  }
  const pages = routes ? Math.ceil(routes.length/PAGE) : 1;
  const page = Math.min(selection?.page || 0, pages-1);
  const list = routes ? routes.slice(page*PAGE,(page+1)*PAGE) : nearest(tours, done, x, z, paused, allDone);
  if (!routes) heading = allDone ? '가까운 출발지' : '가까운 미완주 코스';
  if (pages > 1) heading += ' (' + (page+1) + '/' + pages + ')';
  const lines = list.map(t => preview(t, done[t.id], paused[t.id], x, z, fmtD));
  card.desc = heading + '<br>' + lines.join('<br>') + '<br>도시를 누르면 출발해요. 거리는 직선 기준이에요.';
  for (const t of list) {
    const sign = paused[t.id]?.length ? '▶ ' : '🚌 ';
    card.btns.push([sign + label(t), () => start(t.id)]);
  }
  if (routes) {
    card.btns.push(theme ? filters : home);
    if (page) card.btns.push(browse('◀ 이전 도시', { ...selection, page:page-1 }));
    if (page+1 < pages) card.btns.push(browse('다음 도시 ▶', { ...selection, page:page+1 }));
  } else {
    if (pending.length) card.btns.push(browse('⏸ 이어가기' + ' (' + pending.length + ')', {paused:true}));
    card.btns.push(filters);
    for (const [key, g] of groups)
      card.btns.push(browse(key + ' ' + g.n + '/' + g.routes.length, {key}));
  }
  return card;
}
