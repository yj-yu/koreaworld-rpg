import { checkAbort } from '../abort.js';
import { endpoint } from './local-rides.js';
import { findTransfer } from './local-transfer.js';
import { button, itinerary } from './view.js';
import { appendStop, copyStop, matches, units } from './plan.js';

const back = button('back', '뒤로');
const legs = button('local', '다른 구간 선택');
const warning = '<b>운행 요일만 비교합니다. 환승 시간과 도보 경로는 확인되지 않았습니다.</b>';
const weekdays = ['평일', '토요일', '일요일'];

function pick(value, length) {
  if (!/^(0|[1-9]\d*)$/.test(value) || +value >= length) throw Error('Invalid transfer selection');
  return +value;
}

// Insert between endpoints or replace the manual centre. Keep copies of
// the pins, including their bus tile locators. Never drop one side of a
// transfer walk to make a route fit the five-place limit.
export function transferStops(stops, via, pins, full, auto = false) {
  const end = via + (auto ? 1 : 2);
  const a = stops[via], b = stops[end];
  const middle = pins.slice(1, -1);
  if (full) {
    const start = endpoint(pins[0], a), end = endpoint(pins.at(-1), b);
    if (start[3] !== a[3] || start[4] !== a[4]) middle.unshift(start);
    if (end[3] !== b[3] || end[4] !== b[4]) middle.push(end);
  }
  return [...stops.slice(0, via + 1), ...middle, ...stops.slice(end)].reduce(appendStop, []);
}

// The middle pin is a search centre, not an implied visit. Show the
// actual kerbs separately and keep the original itinerary untouched.
export async function transferGuide(command, value, state, context) {
  const { base, stops } = state;
  const { signal, enN } = context;
  checkAbort(signal);
  const render = (html, extra, rows = []) => ({
    head: '<nav class=kr>' + html + '</nav>', rows, access: { base, stops, ...extra }
  });
  let { via, pairs, partial } = state;
  const auto = command === 'localauto' || (command !== 'localvia' && state.auto === true);
  const span = auto ? 1 : 2;
  if (command === 'localauto' || command === 'localvia') {
    via = pick(value, stops.length - span);
    try {
      const result = auto
        ? await (await import('./local-hubs.js')).automatic(stops[via], stops[via + 1], context)
        : await findTransfer(stops[via], stops[via + 1], stops[via + 2], context);
      ({ pairs, partial } = result);
    } catch {
      checkAbort(signal);
      return render(legs + '<b role=alert>노선을 불러오지 못했습니다.</b>' +
        button(command + ':' + via, '다시 시도'));
    }
  }
  checkAbort(signal);
  pick(String(via), stops.length - span);
  if (!Array.isArray(pairs) || pairs.length > 12) throw Error('Missing bus connections');
  const title = '<b>' + stops.slice(via, via + span + 1).map(p => enN(p[0])).join(' → ') + '</b>';
  const line = ride => enN(ride.no) + (ride.estimate ? ' *' : '');
  const shared = pair => weekdays.filter((_, i) => pair.days[i]).map(s => enN(s)).join(' / ');
  const caption = pair => line(pair.first) + ' → ' + line(pair.second);
  const extra = auto ? { via, pairs, partial, auto } : { via, pairs, partial };
  if (command === 'localvia' || command === 'localauto' || command === 'localpairs') {
    let html = back + legs + title + warning;
    if (auto) html += '<b>연결편이 없으면 다른 환승 지점도 검색합니다. 모든 노선을 확인하지는 않습니다.</b>';
    else html += '<b>가운데 장소에서 1.2 km 이내의 정류장끼리 연결합니다. 가운데 장소를 방문하는 경로는 아닙니다.</b>';
    if (partial) html += '<b>일부 지역이나 노선만 표시했습니다.</b>';
    if (!pairs.length) html += '<b>조회한 구간에 환승 거리가 200 m 이내인 노선 조합이 없습니다.</b>';
    pairs.forEach((pair, i) => {
      html += button('localpair:' + i, '<span>' + caption(pair) + '<small>' +
        enN(pair.first.to[0]) + ' → ' + enN(pair.second.from[0]) + ', ' + units(pair.gap) +
        '</small><small>' + shared(pair) + '</small></span>');
    });
    return render(html, extra);
  }
  const apply = command === 'localchange' || command === 'localroute';
  if (!apply && command !== 'localpair') throw Error('Invalid transfer command');
  const selected = pick(value, pairs.length);
  if (apply && state.selected !== selected) throw Error('Select a transfer first');
  const pair = pairs[selected];
  const { first, second, gap } = pair;
  const pins = [first.from, first.to];
  if (gap || first.to[0] !== second.from[0]) pins.push(second.from);
  // A shared stop can have a separate board for each region. Keep the
  // boarding operator on the single pin used to continue the journey.
  else if (second.from[6]?.bus) pins[1] = second.from;
  pins.push(second.to);
  if (apply) {
    const next = transferStops(stops, via, pins, command === 'localroute', auto);
    return itinerary({ base, stops: next }, context);
  }
  const section = ride => '<b>' + line(ride) + '</b><b>' + enN(ride.from[0]) + ' → ' +
    enN(ride.to[0]) + '</b><b>이동 정류장 수</b><b>' + ride.hops +
    '</b><b>노선 운행 횟수 (평일 / 토 / 일)</b><b>' + ride.counts.join(' / ') + '</b>';
  let html = button('localpairs', '노선 선택') + back + title + '<b>' + shared(pair) + '</b>' + warning;
  html += '<b>승차 위치까지 직선거리</b><b>' + units(first.start) + '</b>' + section(first);
  html += '<b>환승 정류장 사이 직선거리</b><b>' + units(gap) + '</b>' + section(second);
  html += '<b>하차 위치에서 목적지까지 직선거리</b><b>' + units(second.end) + '</b>';
  if (first.estimate || second.estimate) html += '<b>* 정류장 순서 또는 운행 정보에 추정치가 포함됩니다.</b>';
  const preview = full => {
    try { return transferStops(stops, via, pins, full, auto); } catch { return null; }
  };
  const change = preview(false), route = preview(true);
  if (change && !matches(stops, change)) {
    html += button('localchange:' + selected, auto ? '환승 정류장 넣기' : '가운데 장소를 환승 정류장으로 교체');
  }
  if (route && !matches(route, change) && !matches(route, stops)) {
    html += button('localroute:' + selected, auto ? '두 버스의 승하차 정류장 넣기' : '가운데 장소를 두 버스의 승하차 정류장으로 교체');
  }
  if (!change && !route) html += '<b>일정에 같은 장소가 있거나 남은 칸이 부족합니다.</b>';
  return render(html, { ...extra, selected }, pins.map(copyStop));
}
