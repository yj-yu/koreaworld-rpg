import { read } from '../../app-ext/regional/lookup.js';
import { planTiles } from '../../app-ext/regional/access/local-cells.js';
import { collectTile } from '../../app-ext/regional/access/local-rides.js';
import { directory, findLocal } from '../../app-ext/regional/access/local-search.js';
import { tr } from './views.js';

const point = p => ['📍', '', 'p', p.x, p.z];

// Counts cover a whole day, not the remaining departures from this kerb.
export async function onward(station, goal, weekday, arrival, context, plan) {
  const day = (weekday + Math.floor(arrival / 1440)) % 7;
  const index = day < 5 ? 0 : day - 4;
  const start = point(station), end = point(goal);
  if (!plan) {
    context.signal.throwIfAborted();
    const grid = await read(directory, context.signal, 24576);
    plan = planTiles(grid, start, end);
  }
  // Filter before the local guide selects its twelve shortest approaches.
  const { rides, partial } = await findLocal(start, end, context, { ...plan, serviceDay: index });
  return { rides, partial, day };
}

// Compare the nearest reachable arrivals on demand. Download each tile once,
// preserving each pair's own operator order and four-file search boundary.
export async function compareBuses(list, { matches, goal }, weekday, context) {
  const { signal, assetUrl } = context;
  signal.throwIfAborted();
  const grid = await read(directory, signal, 24576);
  const tiles = new Map(), linked = [];
  let limited = matches.length > 8;
  const end = point(goal);
  for (const match of matches.slice(0, 8)) {
    signal.throwIfAborted();
    if (!match.meters) continue;
    const station = list[match.to], start = point(station);
    const { files, partial } = planTiles(grid, start, end);
    const paths = files.map(f => 'bus/' + f.region + '/t_' + f.key + '.json');
    if (tiles.size + paths.filter(p => !tiles.has(p)).length > 12) {
      limited = true;
      continue;
    }
    const routes = new Map();
    for (const [i, path] of paths.entries()) {
      if (!tiles.has(path)) {
        const url = assetUrl ? assetUrl(path) : new URL('../../' + path, import.meta.url);
        const tile = await read(url, signal, 163840);
        signal.throwIfAborted();
        tiles.set(path, tile);
      }
      collectTile(routes, files[i].region, tiles.get(path), start, end, files[i].key);
    }
    const bus = await onward(station, goal, weekday, match.journey.arrive, context, { files: [], routes, partial });
    limited ||= bus.partial;
    if (bus.rides.length) linked.push({ ...match, bus });
  }
  linked.sort((a, b) => a.bus.rides[0].access - b.bus.rides[0].access || a.journey.arrive - b.journey.arrive);
  return { linked, limited };
}

export function localResults(state, ui, actions) {
  const { rides, partial, day } = state.mapSearch.onward;
  const { card, row, m, btn, esc, nm } = ui;
  const days = tr('월 화 수 목 금 토 일', 'Mon Tue Wed Thu Fri Sat Sun').split(' ');
  const note = tr('도착 요일의 직행 노선과 직선거리입니다. 환승 가능 시각과 도보 경로는 확인되지 않았습니다.',
    'Direct lines on the arrival day and straight-line distances. Connection times and walking routes are unverified.');
  const link = (pin, label, meters) => row('🚏', nm(pin[0]), label, Math.round(meters) + ' m',
    () => actions.navigate({ name: pin[0], x: pin[3], z: pin[4] }));
  return card(esc(state.mapSearch.goal.name) + ', ' + days[day], m(note) +
    (partial ? '<p>' + tr('일부 지역이나 노선만 표시했습니다.', 'Coverage is limited.') + '</p>' : '') +
    (!rides.length ? '<p>' + tr('조회한 범위에서 해당 요일의 직행버스를 찾지 못했습니다.',
      'No direct bus found for this day in the searched area.') + '</p>' : '') +
    btn(tr('경로로 돌아가기', 'Back to trip'), actions.back, 'k') +
    btn(tr('최종 목적지 길 안내', 'Navigate to final destination'), () => actions.navigate(state.mapSearch.goal), 'k')) +
    rides.map(r => card(esc(nm(r.no)) + (r.estimate ? tr(' 추정', ' est.') : ''),
      link(r.from, tr('승차까지', 'To boarding'), r.start) +
      link(r.to, tr('하차 후', 'After alighting'), r.end))).join('');
}
