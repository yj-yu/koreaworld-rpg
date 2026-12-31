import { checkAbort } from '../abort.js';
import { fetchPage, pick, nav, describe, stationGroups } from './rail-transfer.js';
import { trainStop, validate, timetable, weekdayLabel } from './rail-data.js';
import { connections } from './rail-change.js';
import { appendStop, units, sameStation } from './plan.js';
import { button, itinerary } from './view.js';

const key = p => p[1] + '_' + p[2];
// Math.hypot can round an exact 30 km offset (8400, 28800) out of range.
// Keep metres squared until we format a visible station's distance.
function squared(p, stop) {
  const x = p[1] - stop[3], z = p[2] - stop[4];
  const d2 = x * x + z * z;
  return d2 && d2 <= 4 && sameStation(p, stop) ? 0 : d2;
}
const nearby = (places, stop) => places.filter(p => squared(p, stop) <= 30000 ** 2)
  .sort((a, b) => squared(a, stop) - squared(b, stop));

// Keep both original pins (including any landing metadata). Only the
// boarding and alighting stations may coincide with their respective pins.
function insert(stops, leg, from, via, to) {
  const route = stops.slice(0, leg + 1);
  if (squared(from, stops[leg])) route.push(trainStop(from));
  route.push(trainStop(via));
  if (squared(to, stops[leg + 1])) route.push(trainStop(to));
  return route.concat(stops.slice(leg + 1)).reduce(appendStop, []);
}

// Search one chosen origin at a time. Its day directory filters the
// destinations before we request either of the two full station boards.
export async function segmentGuide(command, value, state, context) {
  const { base, stops, leg, data, day } = state;
  const { enN, signal } = context;
  const a = stops[leg], b = stops[leg + 1];
  const common = { base, stops, leg, data, day };
  const show = (body, extra) => ({
    head: '<nav class=kr>' + button('trainlist', '직행과 요일 선택') +
      '<b>' + enN(a[0]) + ' → ' + enN(b[0]) + ' (' + weekdayLabel(day) + ')</b>' + body + '</nav>',
    rows: [], access: { ...common, ...extra }
  });
  const retry = extra => {
    checkAbort(signal);
    return show('<b role=alert>시간표를 불러오지 못했습니다.</b>' +
      button(command + ':' + value, '다시 시도'), extra);
  };
  function picker(list, stop, action, page) {
    const size = 8, start = page * size;
    return nav(action + 'page', page, list.length, size) +
      list.slice(start, start + size).map((p, i) => button(action + ':' + (start + i),
        enN(p[0]) + ', ' + units(Math.sqrt(squared(p, stop))))).join('');
  }
  let { from, targets, to, options, startPage = 0, endPage = 0 } = state;
  if (command === 'trainx' || command === 'trainxfrompage' || command === 'trainxfrom') {
    const origins = nearby(data.places, a);
    if (command === 'trainxfrompage') startPage = pick(value, Math.ceil(origins.length / 8));
    if (command !== 'trainxfrom') return show(origins.length
      ? '<b>출발지에서 직선 30 km 이내의 승차역 선택</b>' + picker(origins, a, 'trainxfrom', startPage)
      : '<b>출발지에서 30 km 이내에 승차역이 없습니다.</b>', { startPage });
    from = origins[pick(value, origins.length)];
    try {
      const rows = await fetchPage('to-' + key(from), 12288, context);
      targets = nearby(stationGroups(rows, from, day).flatMap(g => g.stations), b);
    } catch { return retry({ startPage }); }
    endPage = 0;
  }
  const selection = { from, targets, startPage };
  const back = button('trainxfrompage:' + startPage, '승차역 선택');
  if (command === 'trainxfrom' || command === 'trainxtopage') {
    if (command === 'trainxtopage') endPage = pick(value, Math.ceil(targets.length / 8));
    return show(back + '<b>출발역 ' + enN(from[0]) + ' (환승 1회)</b>' + (targets.length
      ? '<b>도착지에서 직선 30 km 이내의 하차역 선택</b>' + picker(targets, b, 'trainxto', endPage)
      : '<b>이 요일에는 도착지 주변으로 가는 환승편이 없습니다.</b>'), { ...selection, endPage });
  }
  if (command === 'trainxto') {
    to = targets[pick(value, targets.length)];
    try {
      const [out, page] = await Promise.all([
        timetable(trainStop(from), context), fetchPage(key(to), 32768, context)
      ]);
      const inbound = validate(page, trainStop(to));
      options = connections(out, inbound, day).map(item => ({ ...item, via: out.places[item.via] }));
      if (!options.length) throw Error('Transfer directory mismatch');
    } catch { return retry({ ...selection, endPage }); }
  } else if (command === 'trainxadd') {
    const item = options[pick(value, options.length)];
    return itinerary({ base, stops: insert(stops, leg, from, item.via, to) }, context);
  } else if (command !== 'trainxpage') throw Error('Invalid interchange action');
  const page = command === 'trainxpage' ? pick(value, Math.ceil(options.length / 4)) : 0;
  let html = button('trainxtopage:' + endPage, '하차역 선택') +
    '<b>' + enN(from[0]) + ' → ' + enN(to[0]) + '</b>' +
    '<b>운행일 기준 2026.09.08~11.13 자료, 실시간 정보 아님, (+1)은 다음 날</b>' +
    '<b>환승역별 이른 도착 예시, 10~120분 대기, 선택하면 일정에 추가됩니다.</b>' +
    nav('trainxpage', page, options.length, 4);
  for (let i = page * 4; i < Math.min(page * 4 + 4, options.length); i++) {
    const item = options[i], label = describe(item, item.via, enN);
    try {
      insert(stops, leg, from, item.via, to);
      html += button('trainxadd:' + i, label);
    } catch {
      html += '<b>' + label + ', 일정 중복 또는 빈칸 부족</b>';
    }
  }
  return show(html, { ...selection, endPage, to, options });
}
