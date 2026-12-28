import { choices, kinds, loadBoard, loadDirectory, loadLinks, ridePoints } from './coach-data.js';
import { pairs, insertRide } from './link-pairs.js';
import { button, itinerary } from './view.js';
import { units } from './plan.js';

function pick(key, n) {
  if (!/^[0-9]$/.test(key) || +key >= n) throw Error('Invalid leg selection');
  return +key;
}

const back = button('back', '뒤로');
const retry = action => '<b role=alert>노선을 불러오지 못했습니다.</b>' + button(action, '다시 시도');

export async function linkGuide(command, value, state, context) {
  const { stops, base } = state;
  const { enN, signal } = context;
  if (stops.length < 2) throw Error('Missing destination');
  const show = (text, extra) => ({
    head: '<nav class=kr>' + text + '</nav>', rows: [], access: { base, stops, ...extra }
  });
  const title = i => enN(stops[i][0]) + ' → ' + enN(stops[i + 1][0]);
  if (command === 'link') {
    let html = back + '<b>구간별 직행버스 찾기</b>';
    for (let i = 0; i < stops.length - 1; i++) html += button('linkleg:' + i, title(i));
    return show(html);
  }

  let { data, leg, results, services, index } = state;
  const name = id => {
    const [label, , , , side] = data.places[id];
    return enN(label) + (side === undefined ? '' : ' (' + ['N','NE','E','SE','S','SW','W','NW'][side] + ')');
  };
  const route = ({ from, to }) => name(from) + ' → ' + name(to);
  const legs = button('link', '다른 구간 선택');
  if (command === 'linkleg') {
    leg = pick(value, stops.length - 1);
    try {
      data = await loadDirectory(context);
      const graph = await loadLinks(data, context);
      results = pairs(data, graph, stops[leg], stops[leg + 1]);
    } catch {
      signal.throwIfAborted();
      return show(legs + retry('linkleg:' + leg));
    }
  }
  const list = { data, leg, results };
  if (command === 'linkleg' || command === 'linklist') {
    let html = back + legs + '<b>' + title(leg) + '</b>';
    html += '<b>양쪽 30 km 이내 정류장까지의 직선거리 합이 짧은 순서로 최대 8개를 표시합니다.</b>';
    if (!results.length) html += '<b>이 구간의 직행버스를 찾지 못했습니다.</b>';
    results.forEach((pair, i) => {
      html += button('linkpair:' + i, '<span>' + route(pair) + '<small>' +
        units(pair.start) + ' + ' + units(pair.end) + '</small></span>');
    });
    return show(html, list);
  }
  const previous = button('linklist', '승하차 지점 선택');
  if (command === 'linkpair') {
    index = pick(value, results.length);
    const { from, to } = results[index];
    try {
      const rows = await loadBoard(data, from, context);
      services = choices(data, rows).filter(option => option.id === to);
      if (!services.length) throw Error('Link no longer runs');
    } catch {
      signal.throwIfAborted();
      return show(previous + retry('linkpair:' + index), list);
    }
  } else if (command !== 'linkadd') throw Error('Unknown coach link action');

  const pair = results[index];
  const points = option => ridePoints(data, pair.from, option);
  if (command === 'linkadd') {
    const option = services[pick(value, services.length)];
    return itinerary({ base, stops: insertRide(stops, leg, points(option)) }, context);
  }
  let html = previous + back + '<b>' + route(pair) + '</b>';
  html += '<b>게임 노선 자료이며 실시간 운행 정보가 아닙니다.</b>';
  services.forEach((option, i) => {
    const { row, at } = option;
    html += '<b>' + kinds[row[0]] + ' ' + enN(row[1]) + '</b>';
    if (at) html += '<b>중간 정류장</b><b>' + row[4].slice(0, at).map(([id]) => name(id)).join(' → ') + '</b>';
    if (row[5]) html += '<b>* 정류장 순서가 추정된 노선입니다.</b>';
    try {
      const next = insertRide(stops, leg, points(option));
      if (next.length > stops.length) html += button('linkadd:' + i, '이 구간에 승하차 위치 넣기');
      else html += '<b>이미 승하차 위치가 포함된 구간입니다.</b>';
    } catch {
      html += '<b>일정에 같은 장소가 있거나 남은 칸이 부족합니다.</b>';
    }
  });
  return show(html, { ...list, services, index });
}
