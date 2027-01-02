import { checkAbort } from '../abort.js';
import { clock, departures, destinations, timetable, trainStop, types } from './rail-data.js';
import { appendStop, MAX_STOPS, sameStation } from './plan.js';
import { button, itinerary } from './view.js';
import { lateDepartures, recoverMissed, encodeLatePlan, decodeLatePlan } from './rail-last.js';

const SIZE = 8;
const days = ['일', '월', '화', '수', '목', '금', '토'];

function number(key, count) {
  if (!/^(0|[1-9]\d*)$/.test(key) || +key >= count) throw Error('Unknown timetable selection');
  return +key;
}

function pageNav(page, size) {
  if (size <= SIZE) return '';
  const buttonAt = (n, title) => button('railpage:' + n, title);
  return (page ? buttonAt(page - 1, '이전') : '') +
    '<b>' + (page + 1) + ' / ' + Math.ceil(size / SIZE) + '</b>' +
    ((page + 1) * SIZE < size ? buttonAt(page + 1, '다음') : '');
}

// The guide owns exactly one station file. Releasing the guide or adding
// the next stop drops it. No timetable or travel history goes to recents.
export async function railGuide(command, value, state, context) {
  const { base, stops } = state;
  const anchor = stops.at(-1);
  if (anchor[1].split(',')[0] !== '기차역') throw Error('Expected a station');
  let { rail, day = 1, page = 0, to, listPage = 0, late = false, lateRows = null, latePlan = null, latePlanSaved } = state;
  // A restored session may only carry the compact JSON boundary. Decode it
  // before rendering so re-entry keeps the selected replacement services.
  if (!latePlan && latePlanSaved) {
    try { latePlan = decodeLatePlan(latePlanSaved); }
    catch { latePlan = null; latePlanSaved = undefined; }
  }
  if (command === 'rail') {
    try {
      rail = await timetable(anchor, context);
    } catch {
      checkAbort(context.signal);
      const head = '<nav class=kr>' + button('back', '뒤로') +
        '<b role=alert>시간표를 불러오지 못했습니다.</b>' + button('rail', '다시 시도') + '</nav>';
      return { head, rows: [], access: { base, stops } };
    }
  } else if (!rail) throw Error('No station timetable');
  else if (command.startsWith('railx') && to === undefined) {
    const { changeGuide } = await import('./rail-transfer.js');
    checkAbort(context.signal);
    return changeGuide(command, value, state, context);
  } else if (command === 'raillate') {
    late = true;
    to = undefined;
    page = listPage = 0;
  } else if (command === 'raillateback') {
    late = false;
    lateRows = latePlan = null;
    to = undefined;
    page = listPage;
  } else if (command === 'raillatedest') {
    to = number(value, rail.places.length);
    late = true;
    lateRows = latePlan = null;
    page = 0;
  } else if (command === 'raillatemiss') {
    if (!lateRows) throw Error('No late-train list');
    const index = number(value, lateRows.length);
    latePlan = recoverMissed(rail, day, to, lateRows[index].departure);
    page = 0;
  } else if (command === 'raillateadd') {
    if (!latePlan?.next?.length) throw Error('No recovery service');
    const index = number(value, latePlan.next.length);
    const next = appendStop(stops, trainStop(rail.places[to]));
    return itinerary({ base, stops: next }, context);
  } else if (command === 'railday') {
    day = number(value, days.length);
    page = listPage = 0;
  } else if (command === 'railto') {
    to = number(value, rail.places.length);
    listPage = page;
    page = 0;
  } else if (command === 'raillist') {
    to = undefined;
    page = listPage;
  } else if (command !== 'railpage' && command !== 'railadd') throw Error('Unknown rail action');

  const list = to === undefined;
  const options = list ? destinations(rail, day) : departures(rail, day, to);
  if (late && !list && !latePlan) lateRows = lateDepartures(rail, day, to, -1, 2);
  const lateOptions = late && !list ? (latePlan?.next || lateRows || []) : null;
  if (command === 'railadd') {
    if (list || !options.length) throw Error('No direct service');
    const next = appendStop(stops, trainStop(rail.places[to]));
    return itinerary({ base, stops: next }, context);
  }
  if (command === 'railpage') page = number(value, Math.ceil(options.length / SIZE));
  let html = list ? button('back', '뒤로') : button('raillist', '도착역 선택');
  const name = id => context.enN(rail.places[id][0]);
  html += '<b>' + context.enN(anchor[0]) + (list ? '' : ' → ' + name(to)) + '</b>';
  if (late) html += '<b>막차 대안·자정 경계·놓친 열차 복원</b>';
  html += '<b>열차 운행일 기준, 2026.09.08~11.13 자료, 실시간 정보 아님</b>';
  html += days.map((d, i) => button('railday:' + i, i === day ? '✓ ' + d : d, i === day)).join('');
  if (!options.length) html += '<b>해당 요일에 환승 없이 가는 열차가 없습니다.</b>';
  if (list) {
    if (options.length) html += button('railx', '한 번 갈아타기');
    html += button(late ? 'raillateback' : 'raillate', late ? '일반 시간표' : '막차·놓친 열차 대안');
    html += '<b>' + (late ? '막차 대안을 볼 도착역을 고르세요.' : '환승 없이 가는 역과 열차 편수') + '</b>';
  } else if (late) {
    html += button('raillate', '다른 도착역') + button('raillateback', '일반 시간표');
    if (latePlan) {
      html += '<b>' + (latePlan.status === 'recovered' ? '놓친 열차의 대체 일정' : '이 시간에는 이용 가능한 대체 열차가 없습니다.') + '</b>';
      if (latePlan.status === 'recovered') html += '<b>환승 여유 ' + latePlan.buffer + '분을 확보한 다음 운행</b>';
    } else html += '<b>출발 → 도착, (+1)은 다음 날</b><b>열차를 놓쳤다면 해당 행을 다시 눌러 대체 일정을 계산합니다.</b>';
    const rows = lateOptions || [];
    if (!rows.length) html += '<b>이 요일과 다음 운행일에 이용 가능한 열차가 없습니다.</b>';
    rows.slice(page * SIZE, (page + 1) * SIZE).forEach((row, i) => {
      const index = page * SIZE + i;
      const label = '<span>' + types[row.type] + ' ' + row.number + ', ' + clock(row.departure) + ' → ' + clock(row.arrival) + '<small>' + (row.dayOffset ? '다음 운행일' : '오늘 운행') + '</small></span>';
      html += latePlan ? button('raillateadd:' + index, label) : button('raillatemiss:' + index, label + '<small>놓쳤어요</small>');
    });
  } else if (options.length) {
    const [, x, z] = rail.places[to];
    if (stops.length < MAX_STOPS && !stops.some(row => (row[3] === x && row[4] === z) || sameStation(rail.places[to], row))) html += button('railadd', '도착역을 일정에 추가');
    html += '<b>출발 → 도착, (+1)은 다음 날</b>';
  }
  html += pageNav(page, options.length);
  if (!(late && !list)) for (const item of options.slice(page * SIZE, (page + 1) * SIZE)) {
    if (list) html += button(late ? 'raillatedest:' + item[0] : 'railto:' + item[0], name(item[0]) + ' (' + item[1] + ')');
    else {
      const [type, no, dep, arr] = item;
      html += '<b><span>' + types[type] + '</span> ' + no + ', ' + clock(dep) + ' → ' + clock(arr) + '</b>';
    }
  }
  return { head: '<nav class=kr>' + html + '</nav>', rows: [],
    access: { base, stops, rail, day, page, to, listPage, late, lateRows, latePlan,
      latePlanSaved: latePlan ? encodeLatePlan(latePlan) : latePlanSaved } };
}
