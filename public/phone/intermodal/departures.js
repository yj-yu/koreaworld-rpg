import { clock, tr } from './views.js';

const at = (time, estimate) => time == null ? '-' : clock(time) + (estimate ? tr(' 추정', ' est.') : '');
const minutes = n => n + tr('분', ' min');
export function departureView(list, state, ui, actions) {
  const { card, btn, esc, row, m, nm } = ui;
  const { items, lastToday, nextDay } = state.board;
  const start = list[state.from], target = list[state.boardTo];
  const time = (t, estimated) => clock(t) + (estimated ? tr(' 추정', ' est.') : '');
  const title = esc(start.label) + (target ? ' → ' + esc(target.label) : '');
  if (state.trip != null) {
    const trip = items[state.trip];
    return card(esc(nm(trip.line)), title + '<br>' + time(trip.depart, trip.departureEstimated) +
      tr(' 출발', ' departure') + btn(tr('출발지 길 안내', 'Navigate to origin'),
        () => actions.navigate(start), 'k')) +
      card(tr('이후 정차 순서', 'Remaining stops'),
        trip.calls.map((call, i) => row(String(i + 1), list[call.id].label,
          time(call.arrive, trip.estimated) + ' / ' + minutes(call.arrive - trip.depart),
          '›', () => actions.navigate(list[call.id]))).join('') +
        btn(tr('목록으로', 'Departures'), actions.back));
  }
  const last = lastToday != null && lastToday < state.minute
    ? tr('오늘 운행 종료', 'Last departure passed') : tr('오늘 막차', 'Last today');
  return card(title, last + ' ' + at(lastToday, state.board.lastEstimated) + '<br>' +
    tr('내일 첫차 ', 'First tomorrow ') + at(nextDay, state.board.nextEstimated) + '<br>' +
    m(tr('게임 시각표 / 버스 시간 추정 포함', 'Game schedule / includes bus estimates')) +
    (state.to != null ? btn(target ? tr('전체 방면 보기', 'All directions') :
      tr('목적지 경유만', 'Via destination'), () => actions.board(!target), 'k') : '') +
    btn(tr('조건 변경', 'Edit search'), actions.back, 'k')) +
    card(tr('24시간 내 출발', 'Next 24 hours'),
      items.map((trip, i) => row(start.icon, list[trip.headsign].label, esc(nm(trip.line)),
        time(trip.depart, trip.departureEstimated), () => actions.trip(i))).join('') ||
        tr('확인된 출발편이 없습니다.', 'No departures found.'));
}

export function otherStops(list, state, ui, actions) {
  if (!state.options?.length) return '';
  return ui.card(tr('5 km 이내 대체 경로', 'Alternatives within 5 km'),
    ui.m(tr('출발지와 도착지 변경 거리입니다. 두 지점까지의 이동 시간은 제외됩니다.',
      'Distances from your original stops. Allow extra time to reach the new stops.')) +
    state.options.map((opt, i) => {
      const names = list[opt.from].label + ' → ' + list[opt.to].label;
      return ui.row('↗', names, opt.fromMeters + ' m / ' + opt.toMeters + ' m',
        (state.arriveBy ? at(opt.journey.depart, opt.journey.legs[0].departureEstimated) + ' → ' : '') +
        at(opt.journey.arrive, opt.journey.legs.some(l => l.estimated)), () => actions.use(i));
    }).join(''));
}
