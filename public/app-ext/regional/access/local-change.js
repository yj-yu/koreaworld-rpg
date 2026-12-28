import { findTransfer } from './local-transfer.js';
import { button } from './view.js';
import { copyStop, units } from './plan.js';

const back = button('back', '뒤로');
const legs = button('local', '다른 구간 선택');
const warning = '<b>운행 요일만 비교합니다. 환승 시간과 도보 경로는 확인되지 않았습니다.</b>';
const weekdays = ['평일', '토요일', '일요일'];

function pick(value, length) {
  if (!/^(0|[1-9]\d*)$/.test(value) || +value >= length) throw Error('Invalid transfer selection');
  return +value;
}

// The middle pin is a search centre, not an implied visit. Show the
// actual kerbs separately and keep the original itinerary untouched.
export async function transferGuide(command, value, state, context) {
  const { base, stops } = state;
  const { signal, enN } = context;
  signal.throwIfAborted();
  const render = (html, extra, rows = []) => ({
    head: '<nav class=kr>' + html + '</nav>', rows, access: { base, stops, ...extra }
  });
  let { via, pairs, partial } = state;
  if (command === 'localvia') {
    via = pick(value, stops.length - 2);
    try {
      ({ pairs, partial } = await findTransfer(stops[via], stops[via + 1], stops[via + 2], context));
    } catch {
      signal.throwIfAborted();
      return render(legs + '<b role=alert>노선을 불러오지 못했습니다.</b>' +
        button('localvia:' + via, '다시 시도'));
    }
  }
  signal.throwIfAborted();
  pick(String(via), stops.length - 2);
  if (!Array.isArray(pairs) || pairs.length > 12) throw Error('Missing bus connections');
  const title = '<b>' + stops.slice(via, via + 3).map(p => enN(p[0])).join(' → ') + '</b>';
  const line = ride => enN(ride.no) + (ride.estimate ? ' *' : '');
  const shared = pair => weekdays.filter((_, i) => pair.days[i]).map(s => enN(s)).join(' / ');
  const caption = pair => line(pair.first) + ' → ' + line(pair.second);
  const extra = { via, pairs, partial };
  if (command === 'localvia' || command === 'localpairs') {
    let html = back + legs + title + warning;
    html += '<b>가운데 장소에서 1.2 km 이내의 정류장끼리 연결합니다. 가운데 장소를 방문하는 경로는 아닙니다.</b>';
    if (partial) html += '<b>일부 지역이나 노선만 표시했습니다.</b>';
    if (!pairs.length) html += '<b>조회한 구간에 환승 거리가 200 m 이내인 노선 조합이 없습니다.</b>';
    pairs.forEach((pair, i) => {
      html += button('localpair:' + i, '<span>' + caption(pair) + '<small>' +
        enN(pair.first.to[0]) + ' → ' + enN(pair.second.from[0]) + ', ' + units(pair.gap) +
        '</small><small>' + shared(pair) + '</small></span>');
    });
    return render(html, extra);
  }
  if (command !== 'localpair') throw Error('Invalid transfer command');
  const pair = pairs[pick(value, pairs.length)];
  const { first, second, gap } = pair;
  const section = ride => '<b>' + line(ride) + '</b><b>' + enN(ride.from[0]) + ' → ' +
    enN(ride.to[0]) + '</b><b>이동 정류장 수</b><b>' + ride.hops +
    '</b><b>노선 운행 횟수 (평일 / 토 / 일)</b><b>' + ride.counts.join(' / ') + '</b>';
  let html = button('localpairs', '노선 선택') + back + title + '<b>' + shared(pair) + '</b>' + warning;
  html += '<b>승차 위치까지 직선거리</b><b>' + units(first.start) + '</b>' + section(first);
  html += '<b>환승 정류장 사이 직선거리</b><b>' + units(gap) + '</b>' + section(second);
  html += '<b>하차 위치에서 목적지까지 직선거리</b><b>' + units(second.end) + '</b>';
  if (first.estimate || second.estimate) html += '<b>* 정류장 순서 또는 운행 정보에 추정치가 포함됩니다.</b>';
  const pins = [first.from, first.to];
  if (gap || first.to[0] !== second.from[0]) pins.push(second.from);
  pins.push(second.to);
  return render(html, extra, pins.map(copyStop));
}
