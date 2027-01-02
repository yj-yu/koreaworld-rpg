import { checkAbort } from '../abort.js';
import { clock, departures, destinations, timetable, trainStop, types } from './rail-data.js';
import { appendStop, MAX_STOPS, sameStation } from './plan.js';
import { button, itinerary } from './view.js';
import {
  DAY,
  planLastTrain,
  recoverLastTrain,
  readLastTrainPlan,
  routeKey,
  saveLastTrainPlan,
} from './last-train-plan.js';

const SIZE = 8;
const days = ['일', '월', '화', '수', '목', '금', '토'];
const timedDays = [DAY.WEEKDAY, DAY.SATURDAY, DAY.SUNDAY];
const timedLabels = ['평일', '토요일', '일요일'];
const timedClocks = ['22:30', '23:00', '23:30', '23:50'];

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
  let { rail, day = 1, page = 0, to, listPage = 0, night } = state;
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
    night = undefined;
    page = listPage;
  } else if (command === 'raillastto') {
    to = number(value, rail.places.length);
    const from = [anchor[0], anchor[3], anchor[4]];
    const target = rail.places[to] && [rail.places[to][0], rail.places[to][1], rail.places[to][2]];
    const saved = target && readLastTrainPlan(from, target);
    night = {
      to,
      via: saved?.via ?? null,
      day: saved?.day ?? DAY.WEEKDAY,
      now: saved?.now ?? '23:00',
      transferMinutes: saved?.transferMinutes ?? 8,
      result: saved?.result ?? null,
    };
  } else if (command === 'raillastday') {
    if (!night) throw Error('No last-train route');
    night = { ...night, day: timedDays[number(value, timedDays.length)], result: null };
  } else if (command === 'raillasttime') {
    if (!night) throw Error('No last-train route');
    night = { ...night, now: timedClocks[number(value, timedClocks.length)], result: null };
  } else if (command === 'raillastvia') {
    if (!night) throw Error('No last-train route');
    const via = value === 'none' ? null : rail.places[number(value, rail.places.length)];
    night = { ...night, via: via ? [via[0], via[1], via[2]] : null, result: null };
  } else if (command === 'raillastcalc') {
    if (!night) throw Error('No last-train route');
    const from = [anchor[0], anchor[3], anchor[4]];
    const target = rail.places[night.to];
    const planned = planLastTrain(from, [target[0], target[1], target[2]], {
      day: night.day, now: night.now, transferMinutes: night.transferMinutes,
    }, night.via);
    night = { ...night, result: planned.result };
    if (planned.result) saveLastTrainPlan({
      routeKey: routeKey(from, [target[0], target[1], target[2]], night.via),
      from, to: [target[0], target[1], target[2]], via: night.via,
      day: night.day, now: night.now, transferMinutes: night.transferMinutes,
      result: planned.result,
    });
  } else if (command === 'raillastalt') {
    if (!night?.result || night.result.ok || !night.result.alternatives?.[number(value, night.result.alternatives.length)]) throw Error('No last-train alternative');
    const from = [anchor[0], anchor[3], anchor[4]];
    const target = rail.places[night.to];
    const planned = planLastTrain(from, [target[0], target[1], target[2]], {
      day: night.day, now: night.now, transferMinutes: night.transferMinutes,
    }, night.via);
    const alternative = night.result.alternatives[number(value, night.result.alternatives.length)];
    const result = recoverLastTrain(planned.route, night.result.failedAt, night.result, alternative, {
      day: night.day, transferMinutes: night.transferMinutes,
    });
    night = { ...night, result };
    if (result?.ok) saveLastTrainPlan({
      routeKey: routeKey(from, [target[0], target[1], target[2]], night.via),
      from, to: [target[0], target[1], target[2]], via: night.via,
      day: night.day, now: night.now, transferMinutes: night.transferMinutes, result,
    });
  } else if (command === 'raillastclear') {
    saveLastTrainPlan(null);
    night = undefined;
  } else if (command !== 'railpage' && command !== 'railadd') throw Error('Unknown rail action');

  const list = to === undefined;
  const options = list ? destinations(rail, day) : departures(rail, day, to);
  if (night) {
    const target = rail.places[night.to];
    if (!target) throw Error('Unknown last-train destination');
    const from = [anchor[0], anchor[3], anchor[4]];
    const targetStop = [target[0], target[1], target[2]];
    const candidates = rail.places
      .map((p, i) => ({ p, i, d: Math.hypot(p[1] - target[1], p[2] - target[2]) }))
      .filter(x => x.i !== night.to && x.p[0] !== anchor[0])
      .sort((a, b) => a.d - b.d || a.i - b.i)
      .slice(0, 8);
    let timed = '<nav class=kr>' + button('raillist', '시간표로 돌아가기');
    timed += '<b>막차 연결 계획: ' + context.enN(anchor[0]) + ' → ' + context.enN(target[0]) + '</b>';
    timed += '<b>평일·주말 자정 경계와 환승 여유시간을 반영한 게임 내 추정입니다.</b>';
    timed += timedDays.map((d, i) => button('raillastday:' + i, (night.day === d ? '✓ ' : '') + timedLabels[i])).join('');
    timed += '<b>현재 시각</b>' + timedClocks.map((t, i) => button('raillasttime:' + i, (night.now === t ? '✓ ' : '') + t)).join('');
    timed += '<b>경유역 선택 (선택하지 않으면 직통)</b>' + button('raillastvia:none', night.via ? '직통으로 변경' : '✓ 직통');
    for (const {p, i} of candidates) timed += button('raillastvia:' + i, night.via?.[0] === p[0] ? '✓ ' + context.enN(p[0]) : context.enN(p[0]));
    timed += button('raillastcalc', '막차 대안 계산');
    if (night.result?.ok) {
      timed += '<b role=status>연결됨 · 저장됨</b>';
      timed += night.result.legs.map((x, i) => '<b>' + (i + 1) + '. ' + x.from + ' ' + x.depart % 1440 + '분 → ' + x.to + ' ' + x.arrive % 1440 + '분</b>').join('');
      timed += button('raillastclear', '막차 계획 지우기');
    } else if (night.result) {
      timed += '<b role=status>이 시각에는 연결되지 않습니다. 대체 열차를 선택하세요.</b>';
      for (const [i, x] of (night.result.alternatives || []).entries())
        timed += button('raillastalt:' + i, '대체 출발 ' + (x.time || x.at));
      if (!night.result.alternatives?.length) timed += '<b>다음 운행이 없습니다.</b>';
    }
    timed += '</nav>';
    return { head: timed, rows: [], access: { base, stops, rail, day, page, to, listPage, night } };
  }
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
  } else if (options.length) {
    const [, x, z] = rail.places[to];
    if (stops.length < MAX_STOPS && !stops.some(row => (row[3] === x && row[4] === z) || sameStation(rail.places[to], row))) html += button('railadd', '도착역을 일정에 추가');
    html += button('raillastto:' + to, '막차 연결 계획');
    html += '<b>출발 → 도착, (+1)은 다음 날</b>';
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
    access: { base, stops, rail, day, page, to, listPage } };
}
