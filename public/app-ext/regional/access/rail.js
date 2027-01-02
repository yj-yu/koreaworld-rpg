import { checkAbort } from '../abort.js';
import { clock, departures, destinations, timetable, trainStop, types } from './rail-data.js';
import { appendStop, MAX_STOPS, sameStation } from './plan.js';
import { button, itinerary } from './view.js';
import { planRecovery, formatRecovery, saveRecovery, readRecovery, clearRecovery } from './rail-recovery.js';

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
  let { rail, day = 1, page = 0, to, listPage = 0 } = state;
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
  } else if (command === 'railnight' || command === 'railnightrestore' || command === 'railnightpick' || command === 'railnightcancel') {
    if (to === undefined) throw Error('Choose a destination first');
    const saved = command === 'railnightrestore' ? readRecovery(rail) : null;
    const now = Number.isInteger(state.now) ? state.now :
      Number.isInteger(saved?.now) ? saved.now :
      Number.isInteger(context.gameMinute) ? context.gameMinute :
      Number.isInteger(context.minute) ? context.minute : 21 * 60;
    const recovery = planRecovery(rail, { day: saved?.day ?? day, now, destination: to });
    if (command === 'railnightrestore') {
      const restored = recovery.options.find(option => option.key === saved?.key && String(option.trip?.[2]) === String(saved?.trip));
      if (restored) recovery.selected = restored;
    } else if (command === 'railnightpick') {
      const index = number(value, recovery.options.length);
      recovery.selected = recovery.options[index];
      saveRecovery(recovery);
    } else if (command === 'railnightcancel') {
      clearRecovery();
    }
    state = { ...state, recovery };
  } else if (command !== 'railpage' && command !== 'railadd' && command !== 'railnightadd') throw Error('Unknown rail action');

  const list = to === undefined;
  const options = list ? destinations(rail, day) : departures(rail, day, to);
  if (command === 'railadd') {
    if (list || !options.length) throw Error('No direct service');
    const next = appendStop(stops, trainStop(rail.places[to]));
    return itinerary({ base, stops: next }, context);
  }
  if (command === 'railpage') page = number(value, Math.ceil(options.length / SIZE));
  let html = list ? button('back', '뒤로') : button('raillist', '도착역 선택');
  const name = id => context.enN(rail.places[id][0]);
  html += '<b>' + context.enN(anchor[0]) + (list ? '' : ' → ' + name(to)) + '</b>';
  html += '<b>열차 운행일 기준, 2026.09.08~11.13 자료, 실시간 정보 아님</b>';
  html += days.map((d, i) => button('railday:' + i, i === day ? '✓ ' + d : d, i === day)).join('');
  if (!options.length) html += '<b>해당 요일에 환승 없이 가는 열차가 없습니다.</b>';
  if (list) {
    if (options.length) html += button('railx', '한 번 갈아타기');
    html += '<b>환승 없이 가는 역과 열차 편수</b>';
  } else {
    const saved = readRecovery(rail);
    if (saved?.destination === to) html += button('railnightrestore', '저장한 막차 대안 복원');
    html += button('railnight', '막차 대안·경유지 선택');
    if (!options.length) html += '<b>현재 요일에 직행편이 없어도 다음 서비스일 대안을 계산할 수 있습니다.</b>';
    else {
      const [, x, z] = rail.places[to];
      if (stops.length < MAX_STOPS && !stops.some(row => (row[3] === x && row[4] === z) || sameStation(rail.places[to], row))) html += button('railadd', '도착역을 일정에 추가');
      html += '<b>출발 → 도착, (+1)은 다음 날)</b>';
    }
  }
  if (!list && (command === 'railnight' || command === 'railnightrestore' || command === 'railnightpick' || command === 'railnightcancel')) {
    const recovery = state.recovery || planRecovery(rail, { day, now: 21 * 60, destination: to });
    html += '<b>' + (recovery.missed ? '막차를 놓쳐 다음 서비스일 대안을 계산했습니다.' : '현재 시각 이후의 다음 열차 대안입니다.') + '</b>';
    html += '<b>환승 여유시간 기본 ' + recovery.transferMinutes + '분 · 경유지는 실제 정차역만 선택할 수 있습니다.</b>';
    html += recovery.options.map((option, i) => button('railnightpick:' + i, formatRecovery(option), recovery.selected?.key === option.key)).join('');
    if (recovery.selected) {
      html += '<b>선택: ' + formatRecovery(recovery.selected) + '</b>';
      const repeated = stops.some(row => sameStation(rail.places[to], row));
      if (!repeated && stops.length < MAX_STOPS) html += button('railnightadd', '선택 대안을 일정에 저장');
    }
    html += button('railnightcancel', '저장한 대안 취소');
  }
  html += pageNav(page, options.length);
  for (const item of options.slice(page * SIZE, (page + 1) * SIZE)) {
    if (list) html += button('railto:' + item[0], name(item[0]) + ' (' + item[1] + ')');
    else {
      const [type, no, dep, arr] = item;
      html += '<b><span>' + types[type] + '</span> ' + no + ', ' + clock(dep) + ' → ' + clock(arr) + '</b>';
    }
  }
  return { head: '<nav class=kr>' + html + '</nav>', rows: [],
    access: { base, stops, rail, day, page, to, listPage, now: state.now, recovery: state.recovery } };
}
