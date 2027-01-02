import { checkAbort } from '../abort.js';
import { transferPins, insertTransfer, changeDetails, choices, kinds, loadBoard, loadDirectory, loadLinks, ridePoints } from './coach-data.js';
import { coachOptions, insertRide, noDirectReturn } from './link-pairs.js';
import { button, itinerary } from './view.js';
import { MAX_STOPS, units } from './plan.js';

function pick(key, n) {
  if (!/^[0-9]$/.test(key) || +key >= n) throw Error('Invalid leg selection');
  return +key;
}

const back = button('back', '뒤로');
const retry = action => '<b role=alert>노선을 불러오지 못했습니다.</b>' + button(action, '다시 시도');

function usesBoth({ row, at }, a, b) {
  const call = row[4][at];
  return row[2] === a[3] && row[3] === a[4] && call[1] === b[3] && call[2] === b[4];
}

// Two services at the same terminal may use different kerbs. Preserve
// the shortest example and, if it cannot fit, offer one actual through
// service of the same kind that reuses an endpoint. Never mix rows.
export function legServices(data, rows, from, to, stops, leg) {
  const a = stops[leg], b = stops[leg + 1];
  const options = choices(data, rows, undefined, to, a, b);
  // Even with two free slots a previous visit can block a kerb.
  const tight = stops.length >= MAX_STOPS - 1;
  if (!tight && !stops.some(pin => pin[1].endsWith(', 추정 위치'))) return options;
  function fits(option) {
    const { row, at } = option, [, x, z] = row[4][at];
    if (stops.length === MAX_STOPS) return usesBoth(option, a, b);
    if (tight && (row[2] !== a[3] || row[3] !== a[4]) && (x !== b[3] || z !== b[4])) return false;
    try {
      insertRide(stops, leg, ridePoints(data, from, option));
      return true;
    } catch { return false; }
  }
  // At most three original kinds and one additional example per kind.
  const count = options.length;
  for (let i = 0; i < count; i++) {
    const original = options[i];
    if (fits(original)) continue;
    let best;
    for (const row of rows) {
      if (row[0] !== original.row[0]) continue;
      for (let at = 0; at < row[4].length; at++) {
        if (row[4][at][0] !== to) continue;
        if (best && (at > best.at || (at === best.at && row[5] >= best.row[5]))) continue;
        const candidate = { row, id: to, at };
        if (fits(candidate)) best = candidate;
      }
    }
    if (best) options.push(best);
  }
  return options;
}

export async function linkGuide(command, value, state, context) {
  const { stops, base } = state;
  const { enN, signal } = context;
  if (stops.length < 2) throw Error('Missing destination');
  const show = (text, extra) => ({
    head: '<nav class=kr>' + text + '</nav>', rows: [], access: { base, stops, ...extra }
  });
  const title = i => enN(stops[i][0]) + ' → ' + enN(stops[i + 1][0]);
  const transfer = command === 'linktransfer' || command === 'linktransferleg';
  if (command === 'link' || command === 'linktransfer') {
    let html = back + (transfer ? '<b>구간별 환승버스 찾기</b>' : '<b>구간별 직행버스 찾기</b>');
    for (let i = 0; i < stops.length - 1; i++) html += button(command + 'leg:' + i, title(i));
    return show(html);
  }

  let { data, leg, results, services, index, changes, detail } = state;
  // A short list often repeats the same endpoint for every connection.
  // Share labels only while rendering this response, never across locales.
  const names = globalThis.__i18n?.on ? new Map() : null;
  const name = id => {
    const cached = names?.get(id);
    if (cached !== undefined) return cached;
    const [label, , , , side] = data.places[id];
    const text = enN(label) + (side === undefined ? '' : ' (' + ['N','NE','E','SE','S','SW','W','NW'][side] + ')');
    names?.set(id, text);
    return text;
  };
  const route = ({ from, to }) => name(from) + ' → ' + name(to);
  const legs = button(transfer ? 'linktransfer' : 'link', '다른 구간 선택');
  if (command === 'linkleg' || transfer) {
    leg = pick(value, stops.length - 1);
    try {
      data = await loadDirectory(context);
      const graph = await loadLinks(data, context);
      ({ results, changes } = coachOptions(data, graph, stops[leg], stops[leg + 1]));
      // Keep at most eight encoded rows until the user chooses a direct ride.
      for (const pair of results) pair.returnRow = graph.links[pair.to];
    } catch {
      checkAbort(signal);
      return show(legs + retry(command + ':' + leg));
    }
  }
  const list = { data, leg, results, changes };
  if (command === 'linkleg' || command === 'linklist') {
    let html = back + legs + '<b>' + title(leg) + '</b>';
    html += '<b>양쪽 30 km 이내 정류장까지의 직선거리 합이 짧은 순서로 최대 8개를 표시합니다.</b>';
    if (!results.length) html += '<b>이 구간의 직행버스를 찾지 못했습니다.</b>';
    if (changes.length) html += button('linkchanges', '한 번 갈아타는 버스 찾기');
    results.forEach((pair, i) => {
      html += button('linkpair:' + i, '<span>' + route(pair) + '<small>' +
        units(pair.start) + ' + ' + units(pair.end) + '</small></span>');
    });
    return show(html, list);
  }
  const previous = button('linklist', '승하차 지점 선택');
  if (command === 'linkchanges' || transfer) {
    let html = previous + button('linktransfer', '다른 구간 선택') + back + '<b>' + title(leg) + '</b>' +
      '<b>양쪽 30 km 이내에서 직행이 없는 정류장 쌍을 찾습니다. 양 끝 직선거리 합이 짧은 순서로 최대 8개입니다.</b>' +
      '<b>노선 연결 예시이며 시간표와 실제 환승 가능 여부는 확인되지 않습니다.</b>';
    if (!changes.length) html += '<b>이 구간에는 한 번 갈아타는 경로가 없습니다.</b>';
    changes.forEach(({ from, via, to, start, end, span }, i) => {
      html += button('linkvia:' + i, '<span>' + name(from) + ' → ' + name(via) + ' → ' + name(to) +
        '<small>접근 ' + units(start) + ' + ' + units(end) + '</small>' +
        '<small>터미널 간 직선거리 합 ' + units(span) + '</small></span>');
    });
    return show(html, list);
  }
  if (command === 'linkvia' || command === 'linkviaadd' || command === 'linkride' || command === 'linkbays') {
    const menu = button('linkchanges', '환승 경로 선택');
    if (command === 'linkvia') {
      index = pick(value, changes.length);
      try {
        detail = await changeDetails(data, changes[index], context, stops, leg);
      } catch {
        checkAbort(signal);
        return show(menu + retry('linkvia:' + index), list);
      }
    }
    const { from, via, to, boardAt = via } = changes[index];
    const { first, second, gap, estimates } = detail;
    const { arrival, middle, all } = transferPins(data, changes[index], detail, stops, leg);
    const insert = pins => insertTransfer(stops, leg, pins);
    if (command !== 'linkvia') {
      checkAbort(signal);
      const pins = command === 'linkride' ? all : command === 'linkbays' ? middle : [arrival];
      return itinerary({ base, stops: insert(pins) }, context);
    }
    const label = '환승 승강장 간 추정 직선거리';
    const distance = globalThis.__i18n?.tr?.(label) ?? label;
    const ride = (id, { row, at }) => {
      let line = '<b>' + kinds[row[0]] + ' ' + enN(row[1]) + '</b><b>' + name(id);
      for (let i = 0; i <= at; i++) line += ' → ' + name(row[4][i][0]);
      return line + '</b>';
    };
    let html = menu + back + '<b>' + route({ from, to }) + '</b>' +
      '<b>게임 노선 자료입니다. 시간표와 환승 연결은 보장되지 않습니다.</b>' +
      ride(from, first) + '<b>' + name(via) + ' / ' + distance + ' ' + units(gap) + '</b>' +
      ride(boardAt, second);
    if (estimates) html += '<b>정류장 순서가 추정된 노선이 포함됩니다.</b>';
    // Keep the single arrival action on short itineraries too. Preview
    // with the same duplicate and capacity rules used when saving.
    function fits(pins) {
      if (stops.length + pins.length > MAX_STOPS) return false;
      try { insert(pins); return true; } catch { return false; }
    }
    if (fits([arrival])) {
      html += button('linkviaadd', '환승 하차 위치만 일정에 넣기');
      if (all.length > 1 && fits(all)) {
        html += button('linkride', '두 버스의 승하차 위치를 일정에 넣기');
      } else if (middle.length === 2 && all.length > 2 && fits(middle)) {
        html += button('linkbays', '환승 하차와 다음 승차 위치를 일정에 넣기');
      }
    } else {
      html += '<b>일정에 같은 장소가 있거나 남은 칸이 부족합니다.</b>';
    }
    return show(html, { ...list, index, detail });
  }
  if (command === 'linkpair') {
    index = pick(value, results.length);
    const { from, to } = results[index];
    try {
      const rows = await loadBoard(data, from, context);
      services = legServices(data, rows, from, to, stops, leg);
      if (!services.length) throw Error('Link no longer runs');
    } catch {
      checkAbort(signal);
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
  if (noDirectReturn(data.places, pair)) html += '<b>게임에서 이 두 정류장을 반대로 잇는 직행버스는 없습니다. 돌아갈 때는 다른 정류장이나 환승 경로를 찾아보세요.</b>';
  const included = '<b>이미 승하차 위치가 포함된 구간입니다.</b>';
  const unavailable = '<b>일정에 같은 장소가 있거나 남은 칸이 부족합니다.</b>';
  services.forEach((option, i) => {
    const { row, at } = option;
    html += '<b>' + kinds[row[0]] + ' ' + enN(row[1]) + '</b>';
    if (at) html += '<b>중간 정류장</b><b>' + row[4].slice(0, at).map(([id]) => name(id)).join(' → ') + '</b>';
    if (row[5]) html += '<b>* 정류장 순서가 추정된 노선입니다.</b>';
    // A full itinerary cannot accept even one new kerb. Avoid copying
    // and validating the entire trip just to discover that it is full.
    if (stops.length === MAX_STOPS) {
      html += usesBoth(option, stops[leg], stops[leg + 1]) ? included : unavailable;
      return;
    }
    try {
      const next = insertRide(stops, leg, points(option));
      if (next.length > stops.length) html += button('linkadd:' + i, '이 구간에 승하차 위치 넣기');
      else html += included;
    } catch {
      html += unavailable;
    }
  });
  return show(html, { ...list, services, index });
}
