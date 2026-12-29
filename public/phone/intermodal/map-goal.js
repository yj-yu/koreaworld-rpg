import { clock, results, tr } from './views.js';

export const PAGE = 8;
const distance = meters => meters < 1000 ? Math.round(meters) + ' m' : (meters / 1000).toFixed(1) + ' km';

// Copy just the location shown to the player. An active phone appointment
// may be moving and must never be retained or sent to a timetable worker.
export function destinations(points) {
  const saved = [];
  for (const point of points) {
    if (!point || point.live || point.present) continue;
    const { x, z } = point.walkTo ?? point;
    if (!Number.isFinite(x) || !Number.isFinite(z) || saved.some(p => p.x === x && p.z === z)) continue;
    const name = point.label || point.name;
    if (typeof name === 'string' && name.trim()) saved.push({ name, x, z });
  }
  return saved;
}

export function mapCard(ui, actions) {
  const goals = destinations(ui.destinations?.() ?? []);
  if (!goals.length) return '';
  return ui.card(tr('지도 목적지 주변 도착편', 'Arrivals near a map pin'),
    ui.m(tr('위에서 정한 시각부터 출발합니다.', 'Leave at or after the time above.')) +
    goals.map(goal => ui.row('📍', goal.name, tr('주변 역과 터미널 찾기', 'Nearby stops'),
      '›', () => actions.around(goal))).join(''));
}

export function mapResults(list, state, ui, actions) {
  const { goal, matches, selected, byTime, count, comparison } = state.mapSearch;
  const { esc, card, btn, row, m } = ui;
  const heading = esc(goal.name);
  const note = m(tr('하차 후 이동 시간은 제외됩니다. 거리는 직선거리입니다.',
    'Straight-line distances. Allow extra time after arrival.'));
  if (state.mapSearch.onward) return state.mapSearch.onward.render(state, ui, actions);
  if (selected) {
    const stop = list[selected.to];
    return card(heading, m(esc(stop.label) + ', ' + distance(selected.meters)) + '<br>' + note +
      (selected.meters ? btn(tr('목적지까지 지역버스', 'Local buses to the pin'), actions.onward) : '') +
      btn(tr('주변 도착편 목록', 'Back to nearby arrivals'), actions.back, 'k') +
      btn(tr('이곳을 도착지로 설정', 'Use this arrival stop'), actions.useStop, 'k')) +
      results(list, { ...state, to: selected.to, index: 0, results: [selected.journey], arriveBy: false },
        ui, { ...actions, back: actions.editGoal, select: () => {} });
  }
  const edit = btn(tr('조건 변경', 'Edit search'), actions.editGoal, 'k');
  if (!matches.length) {
    return card(heading, tr('30 km 안에 24시간 이내 도착할 수 있는 다른 역이나 터미널이 없습니다.',
      'No other station or terminal within 30 km is reachable in 24 hours.') + edit);
  }
  if (comparison) {
    const { changes } = comparison;
    const { linked, limited } = changes || comparison;
    const info = changes ? tr('가까운 도착지 최대 8곳의 환승편입니다. 거리 합계는 정류장 사이 직선거리도 포함합니다. 환승 시각은 확인되지 않았습니다.',
      'Up to 8 nearest arrivals. Totals include the straight-line gap between buses. Transfer times are unverified.') : tr('가까운 도착지 최대 8곳을 비교했습니다. 거리는 승차 전과 하차 후 직선거리의 합입니다. 환승 시각은 확인되지 않았습니다.',
      'Up to 8 nearest arrivals. Distances add the straight lines before and after the bus ride. Transfer times are unverified.');
    const rows = linked.map(match => {
      const stop = list[match.to], pair = match.transfer?.pairs[0];
      const ride = pair ? pair.first : match.bus.rides[0];
      const estimate = ride.estimate || pair?.second.estimate || match.journey.legs.some(l => l.estimated || l.departureEstimated);
      const label = clock(match.journey.arrive) + ' → 🚌 ' + esc(ui.nm(ride.no)) +
        (pair ? ' → ' + esc(ui.nm(pair.second.no)) : '') + (estimate ? tr(' 추정', ' est.') : '');
      return row(stop.icon, stop.label, '<span style="white-space:normal;overflow-wrap:anywhere">' + label + '</span>',
        distance(match.access ?? ride.access), () => actions.inspectStop(match));
    }).join('');
    return card(heading, m(info) +
      (limited ? '<p>' + tr('일부 후보나 노선은 제외됐습니다.', 'Some stops or lines were omitted.') + '</p>' : '') +
      (changes ? btn(tr('직행 비교로 돌아가기', 'Back to direct buses'), actions.back, 'k') :
        btn(tr('한 번 환승하는 노선 비교', 'Compare transfers'), actions.compareTransfers)) +
      btn(tr('전체 도착편 보기', 'All arrivals'), actions.allStops, 'k')) +
      card(changes ? tr('지역버스 환승편', 'Bus transfers') : tr('지역버스 연결편', 'Local bus connections'), rows ||
        (changes ? tr('조회한 범위에서 한 번 갈아타는 경로를 찾지 못했습니다.',
          'No one-transfer route found in the searched area.') :
        tr('비교한 도착지에서 해당 요일의 직행버스를 찾지 못했습니다.',
          'No direct bus found for the arrival day at the stops compared.')));
  }
  const sorted = byTime ? [...matches].sort((a, b) => a.journey.arrive - b.journey.arrive || a.meters - b.meters) : matches;
  const options = sorted.slice(0, count).map(match => {
    const { to, meters, journey } = match, s = list[to];
    const estimate = journey.legs.some(l => l.estimated || l.departureEstimated);
    const times = clock(journey.depart) + ' → ' + clock(journey.arrive);
    const changes = (estimate ? tr('추정', 'Est.') + ', ' : '') + tr('환승 ', 'Changes ') + journey.transfers;
    return row(s.icon, s.label, '<span style="white-space:normal">' + times + '<br>' + changes + '</span>',
      distance(meters), () => actions.inspectStop(match));
  }).join('');
  return card(heading, m(esc(list[state.from].label) + ', ' + clock(state.minute) + tr(' 이후', ' onwards')) +
    '<br>' + note + btn(tr('지역버스 연결 비교', 'Compare local buses'), actions.compareBuses) +
      btn(byTime ? tr('거리순으로 보기', 'Sort by distance') : tr('도착순으로 보기', 'Sort by arrival'),
      actions.sortStops, 'k') + edit) +
    card(tr('30 km 이내 도착편', 'Arrivals within 30 km') + ' (' + matches.length + ')', options +
      (matches.length > count ? btn(tr('더 보기', 'More'), actions.moreStops, 'k') : ''));
}
