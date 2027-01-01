import { checkAbort } from '../abort.js';
import { trainStop, clock } from './rail-data.js';
import { appendStop, sameStation } from './plan.js';
import { button, itinerary } from './view.js';
import { BONGYANG, bongyangDepartures, isBongyang } from './bongyang-guide.js';

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const CLOCKS = [18 * 60, 20 * 60, 21 * 60, 22 * 60, 23 * 60 + 30, 24 * 60];
const LIMIT = 6;
const BOARDING_BUFFER = 10;

const pick = (value, count, label) => {
  if (!/^(0|[1-9]\d*)$/.test(value) || +value >= count) throw Error('잘못된 ' + label);
  return +value;
};

const boardDay = (day, minutes) => ({
  day,
  minutes,
  label: DAYS[day] + '요일 ' + clock(minutes),
});

function serviceRows(rail, day, minutes) {
  const today = bongyangDepartures(rail, day).filter(row => row.departure >= minutes + BOARDING_BUFFER)
    .map(row => ({ ...row, serviceDay: day, absolute: row.departure }));
  if (today.length >= LIMIT) return today.slice(0, LIMIT);
  const tomorrow = bongyangDepartures(rail, (day + 1) % 7)
    .map(row => ({ ...row, serviceDay: (day + 1) % 7, absolute: row.departure + 1440 }));
  return today.concat(tomorrow).slice(0, LIMIT);
}

function afterMissed(rail, chosen, day, minutes) {
  const rows = serviceRows(rail, day, minutes);
  const pivot = (chosen?.absolute ?? minutes) + BOARDING_BUFFER;
  return rows.filter(row => row.absolute > pivot).slice(0, LIMIT);
}

function destinationStop(row) {
  return [row.destination, '기차역', 'p', row.stops.at(-1).x, row.stops.at(-1).z];
}

function canAppend(stops, place) {
  return !stops.some(row => sameStation(place, row));
}

function transferRows(row) {
  return row?.via?.map((stop, index) => ({
    ...stop,
    index,
    label: stop.name + ' 경유, ' + clock(stop.arrival),
  })) || [];
}

function boardHtml(rows, mode, selected, context) {
  if (!rows.length) return '<b role=alert>선택한 시각 이후 운행하는 봉양발 열차가 없습니다.</b>';
  return rows.map((row, i) => {
    const day = row.serviceDay === selected.day ? '' : ' (' + DAYS[row.serviceDay] + '요일)';
    const title = context.enN(row.destination) + ' · ' + clock(row.departure) + ' → ' +
      clock(row.arrival) + day + '<small>' + row.number + ' · 경유 ' + row.via.length + '곳 · 여유 ' + Math.max(0, row.absolute - selected.minutes) + '분</small>';
    const miss = button('bongyangmiss:' + i, '놓쳤다면 다음 대안 보기');
    return mode === 'missed' ? button('bongyangadd:' + i, '<span>' + title + '</span>') :
      '<b>' + title + '</b>' + miss;
  }).join('');
}

export { BOARDING_BUFFER, serviceRows, afterMissed, transferRows };

export async function bongyangNightGuide(command, value, state, context) {
  checkAbort(context.signal);
  const { base, stops, rail } = state;
  const anchor = stops.at(-1);
  if (!rail || !isBongyang(anchor) || !isBongyang(rail.from)) throw Error('봉양역 시간표가 필요합니다');
  let { day = 1, minutes = CLOCKS[0], rows, selected, mode = 'board' } = state;
  if (command === 'bongyangnight') {
    rows = serviceRows(rail, day, minutes);
    mode = 'board';
  } else if (command === 'bongyangday') {
    day = pick(value, DAYS.length, '요일');
    rows = serviceRows(rail, day, minutes);
    mode = 'board';
  } else if (command === 'bongyangclock') {
    minutes = CLOCKS[pick(value, CLOCKS.length, '시각')];
    rows = serviceRows(rail, day, minutes);
    mode = 'board';
  } else if (command === 'bongyangmiss') {
    selected = rows[pick(value, rows.length, '열차')];
    rows = afterMissed(rail, selected, day, minutes);
    mode = 'missed';
  } else if (command === 'bongyangadd') {
    const row = rows[pick(value, rows.length, '대안 열차')];
    const place = destinationStop(row);
    if (!canAppend(stops, place)) throw Error('이미 일정에 있는 역입니다');
    return itinerary({ base, stops: appendStop(stops, trainStop(place)) }, context);
  } else if (command === 'bongyangvia') {
    const row = selected;
    const via = transferRows(row);
    const stop = via[pick(value, via.length, '경유지')];
    const place = [stop.name, '기차역', 'p', stop.x, stop.z];
    if (!canAppend(stops, place)) throw Error('이미 일정에 있는 역입니다');
    return itinerary({ base, stops: appendStop(stops, trainStop(place)) }, context);
  } else if (command !== 'bongyangback') throw Error('알 수 없는 봉양 막차 동작');
  const back = button('rail', '일반 시간표로 돌아가기');
  const title = '<b>봉양 막차·환승 도우미</b><b>' + boardDay(day, minutes).label +
    ' 기준 · (+1)은 다음 날 도착/출발</b>';
  const dayButtons = DAYS.map((name, i) => button('bongyangday:' + i, i === day ? '✓ ' + name : name, i === day)).join('');
  const clockButtons = CLOCKS.map((m, i) => button('bongyangclock:' + i, i === CLOCKS.indexOf(minutes) ? '✓ ' + clock(m) : clock(m), i === CLOCKS.indexOf(minutes))).join('');
  let html = back + title + '<b>현재 시각을 고르면 오늘 막차와 다음 날 첫 연결을 함께 계산합니다.</b>' +
    dayButtons + clockButtons;
  if (mode === 'missed') {
    html += '<b role=status>선택한 열차를 놓친 경우의 대체 일정</b>';
    html += boardHtml(rows, 'missed', { day, minutes }, context);
    html += '<b>원래 열차의 경유지를 일정에 넣으려면 아래에서 다시 선택하세요.</b>';
    const original = selected;
    for (let i = 0; i < (original?.via?.length || 0); i++) {
      const stop = original.via[i];
      html += button('bongyangvia:' + i, context.enN(stop.name) + ' 경유지에 들르기 · ' + clock(stop.arrival));
    }
  } else {
    html += '<b role=status>봉양 출발편과 놓쳤을 때의 다음 선택</b>';
    html += boardHtml(rows, 'board', { day, minutes }, context);
  }
  return { head: '<nav class=kr>' + html + '</nav>', rows: [],
    access: { base, stops, rail, day, minutes, rows, selected, mode } };
}
