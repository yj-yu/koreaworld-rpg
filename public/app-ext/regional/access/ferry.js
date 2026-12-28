import { button, types } from './view.js';
import { MAX_STOPS, separation, units } from './plan.js';

const REACH = 2000;
const gap = (stop, port) => Math.hypot(stop[3] - port.at[0], stop[4] - port.at[1]);

// The game moors each sailing at a specific berth. Matching names would
// mix up the two Incheon and Jeodong berths. The berth coordinates are
// on water, so never expose them as selectable search or itinerary pins.
function departures(origin, { PORTS, LINES }) {
  const options = [];
  for (const line of LINES) {
    for (let reverse = 0; reverse < 2; reverse++) {
      const from = PORTS[reverse ? line.b : line.a], to = PORTS[reverse ? line.a : line.b];
      const start = gap(origin, from);
      if (start > REACH) continue;
      const fare = reverse ? line.back ?? line.fare : line.fare;
      options.push({ from, to, start, fare, minutes: line.min, cruise: line.ship === 'cruise' });
    }
  }
  return options;
}

export function ferryLinks(a, b, ports) {
  const direct = separation(a, b), links = [];
  for (const { from, to, start, fare, minutes, cruise } of departures(a, ports)) {
    const end = gap(b, to);
    if (end <= REACH && start + end < direct) {
      links.push({ from: from.name, to: to.name, start, end, fare, minutes, cruise });
    }
  }
  return links.sort((a, b) => (a.start + a.end) - (b.start + b.end));
}

// Long sea legs exceed the itinerary's 30 km land search. Use the
// opposite berth as a search centre, never as an itinerary destination.
function sail(command, value, { base, stops }, context, ports) {
  if (stops.length >= MAX_STOPS) throw Error('Stop limit reached');
  const { enN } = context;
  const origin = stops.at(-1);
  const options = departures(origin, ports).sort((a, b) => a.start - b.start);
  if (command === 'sailto') {
    if (!/^(0|[1-9]\d*)$/.test(value) || !options[value]) throw Error('Invalid sailing');
    const { to } = options[value];
    return types({ base, stops, landing: [to.name, '', 'p', ...to.at] }, context);
  }
  if (value !== undefined) throw Error('Invalid sailing');
  let html = button('back', '뒤로') + '<b>' + enN(origin[0]) + '</b>';
  html += '<b>출발지 반경 2 km 안의 선착장에서 출발하는 항로입니다.</b>';
  if (!options.length) html += '<b>이 구간에 맞는 항로가 없습니다.</b>';
  else {
    html += '<b>도착 선착장 반경 2 km</b>';
    html += '<b>선착장까지의 직선거리이며 육로 연결은 보장되지 않습니다.</b>';
    html += '<b>게임 속 예상 소요 시간과 평일 성인 편도 요금입니다. 기상과 시간대에 따라 결항할 수 있습니다.</b>';
    options.forEach(({ from, to, start, minutes, fare }, i) => {
      html += button('sailto:' + i, enN(from.name) + ' → ' + enN(to.name) +
        '<small>' + units(start) + ' / ' + minutes + ' min / ' + fare.toLocaleString('en-US') + ' KRW</small>');
    });
  }
  return { head: '<nav class=kr>' + html + '</nav>', rows: [], access: { base, stops } };
}

export function ferryGuide(command, value, { base, stops }, context, ports) {
  const { enN } = context;
  if (command === 'sail' || command === 'sailto') return sail(command, value, { base, stops }, context, ports);
  if (stops.length < 2) throw Error('Missing ferry leg');
  const title = i => enN(stops[i][0]) + ' → ' + enN(stops[i + 1][0]);
  let html = button('back', '뒤로');
  if (command === 'ferry' && value === undefined) {
    html += '<b>구간별 여객선 찾기</b>';
    if (stops.length < MAX_STOPS) html += button('sail', '주변 여객선으로 다음 장소 찾기');
    for (let i = 0; i + 1 < stops.length; i++) html += button('ferryleg:' + i, title(i));
  } else {
    if (command !== 'ferryleg' || !/^(0|[1-9]\d*)$/.test(value) || +value + 1 >= stops.length) {
      throw Error('Invalid ferry leg');
    }
    const i = +value, links = ferryLinks(stops[i], stops[i + 1], ports);
    html += button('ferry', '다른 구간 선택') + '<b>' + title(i) + '</b>';
    html += '<b>출발지와 도착지에서 각각 2 km 이내인 직항 여객선과 크루즈를 찾습니다.</b>';
    if (!links.length) html += '<b>이 구간에 맞는 항로가 없습니다.</b>';
    else {
      html += '<b>게임 속 예상 소요 시간과 평일 성인 편도 요금입니다. 기상과 시간대에 따라 결항할 수 있습니다.</b>';
      html += '<b>두 거리는 각 선착장까지의 직선거리입니다. 육로 연결은 보장되지 않습니다.</b>';
      for (const link of links) {
        html += '<b><span>' + (link.cruise ? '크루즈선' : '여객선') + '</span> ' +
          enN(link.from) + ' → ' + enN(link.to) + '</b>';
        html += '<b>' + link.minutes + ' min / ' + link.fare.toLocaleString('en-US') + ' KRW</b>';
        html += '<b>' + units(link.start) + ' + ' + units(link.end) + '</b>';
      }
    }
  }
  return { head: '<nav class=kr>' + html + '</nav>', rows: [], access: { base, stops } };
}
