import { checkAbort } from '../abort.js';
import { loadStations, trainsBetween, services, arrivals } from './rail-pairs.js';
import { clock, trainStop, timetable, types, railDays as days, weekdayLabel } from './rail-data.js';
import { lastTrainOptions, selectLastTrain, serializeLastTrainPlan, restoreLastTrainPlan } from './last-train.js';
import { insertRide } from './link-pairs.js';
import { button, itinerary } from './view.js';
import { units } from './plan.js';

const hours = [0, 6, 9, 12, 15, 18, 21, 24];
const back = button('back', '뒤로');
const warning = '<b>열차 운행일 기준, 2026.09.08~11.13 자료, 실시간 정보 아님</b>';
const retry = key => '<b role=alert>시간표를 불러오지 못했습니다.</b>' + button(key, '다시 시도');
const SIZE = 6;

function pick(value, count) {
  if (!/^(0|[1-9]\d*)$/.test(value) || +value >= count) throw Error('Invalid journey selection');
  return +value;
}

export async function trainGuide(command, value, state, context) {
  const { base, stops } = state;
  const { enN, signal } = context;
  if (stops.length < 2) throw Error('Missing journey');
  const show = (html, extra) => ({
    head: '<nav class=kr>' + html + '</nav>', rows: [], access: { base, stops, ...extra }
  });
  const title = i => enN(stops[i][0]) + ' → ' + enN(stops[i + 1][0]);
  if (command === 'train') {
    let html = back + '<b>구간별 직행과 환승 열차 찾기</b>';
    for (let i = 0; i + 1 < stops.length; i++) html += button('trainleg:' + i, title(i));
    return show(html);
  }

  const legs = button('train', '다른 구간 선택');
  let { leg, data, day = 1, results, calls, pair, window = 0, page = 0 } = state;
  if (command.startsWith('trainx')) {
    const { segmentGuide } = await import('./train-change.js');
    checkAbort(signal);
    return segmentGuide(command, value, state, context);
  }
  if (command === 'trainleg') {
    leg = pick(value, stops.length - 1);
    try {
      data = await loadStations(context);
    } catch {
      checkAbort(signal);
      return show(legs + retry('trainleg:' + leg));
    }
  }
  if (command === 'trainday') day = pick(value, days.length);
  const stations = entry => [data.places[entry.from], data.places[entry.to]];
  const label = entry => stations(entry).map(p => enN(p[0])).join(' → ');
  if (command === 'trainleg' || command === 'trainday' || command === 'trainlist') {
    results = trainsBetween(data, day, stops[leg], stops[leg + 1], stops);
    let html = back + legs + '<b>' + title(leg) + '</b>' + warning;
    days.forEach((d, i) => { html += button('trainday:' + i, i === day ? '✓ ' + d : d, i === day); });
    html += button('trainx', '주변 역에서 한 번 갈아타기');
    html += button('trainlast', '막차·놓친 열차 대안');
    html += '<b>직행은 양쪽 30 km 이내 역까지의 직선거리 합이 짧은 순서로 최대 8개를 표시합니다.</b>';
    if (!results.length) html += '<b>이 요일에는 두 장소 근처를 잇는 직행열차가 없습니다.</b>';
    results.forEach((p, i) => {
      html += button('trainpair:' + i, '<span>' + label(p) + '<small>' +
        units(p.start) + ' + ' + units(p.end) + '</small></span>');
    });
    return show(html, { leg, data, day, results });
  }
  const list = button('trainlist', '역과 요일 선택');
  const renderLast = (plan, extra = {}) => {
    let html = list + '<b>' + enN(plan.station[0]) + ' → ' + enN(plan.destination[0]) + '</b>' +
      '<b>환승 여유 ' + plan.transferMinutes + '분, 출발 기준 ' + clock(plan.now) + '</b>' +
      '<b>출발 → 도착, (+1)은 다음 날</b>';
    if (plan.missed.length) html += '<b role=alert>놓친 열차: ' + plan.missed.map(row => row.number + ' ' + clock(row.departure)).join(', ') + '</b>';
    const viaNames = [...new Set(plan.alternatives.flatMap(row => row.via.map(stop => stop.name)))].slice(0, 8);
    if (viaNames.length) html += '<b>경유지를 고르면 해당 역을 지나는 대안만 표시합니다.</b>' +
      viaNames.map((name, i) => button('trainlastvia:' + i, '경유 ' + enN(name))).join('');
    if (!plan.alternatives.length) html += '<b>조건에 맞는 막차 대안이 없습니다.</b>';
    for (let i = 0; i < plan.alternatives.length; i++) {
      const row = plan.alternatives[i];
      const picked = plan.selected?.number === row.number && plan.selected?.departure === row.departure;
      const label = (picked ? '✓ ' : '') + types[row.type] + ' ' + row.number + ', ' + clock(row.departure) + ' → ' + clock(row.arrival);
      html += button('trainlastpick:' + i, label, picked);
    }
    if (plan.selected) html += button('trainlastadd', '선택한 대안을 일정에 넣기');
    html += button('trainlastsave', '막차 대안 보관');
    if (extra.saved) html += '<b>막차 대안을 보관했습니다. 이 화면을 다시 열어 복원할 수 있습니다.</b>';
    return show(html, { leg, data, day, results, pair, calls, window, page,
      lastTrain: serializeLastTrainPlan(plan), lastTrainVia: viaNames });
  };
  if (command === 'trainlast' || command === 'trainlastrestore' || command === 'trainlastpick' || command === 'trainlastsave' || command === 'trainlastvia') {
    if (!pair) throw Error('열차 구간을 먼저 선택하세요');
    let plan;
    if (command === 'trainlast' || command === 'trainlastvia') {
      const board = await timetable(trainStop(data.places[pair.from]), context);
      const via = command === 'trainlastvia'
        ? [state.lastTrainVia[pick(value, state.lastTrainVia.length)]]
        : [];
      plan = lastTrainOptions(board, day, {
        destination: data.places[pair.to], now: hours[window], transferMinutes: 10, via
      });
    } else {
      plan = restoreLastTrainPlan(state.lastTrain);
    }
    if (command === 'trainlastpick') plan = selectLastTrain(plan, pick(value, plan.alternatives.length));
    return renderLast(plan, { saved: command === 'trainlastsave' });
  }
  if (command === 'trainlastadd') {
    const plan = restoreLastTrainPlan(state.lastTrain);
    if (!plan.selected) throw Error('막차 대안을 먼저 선택하세요');
    const next = insertRide(stops, leg, stations(pair).map(trainStop));
    return itinerary({ base, stops: next }, context);
  }
  if (command === 'trainpair') {
    pair = results[pick(value, results.length)];
    try {
      calls = await services(data.places, pair, day, context);
    } catch {
      checkAbort(signal);
      return show(list + retry('trainpair:' + value), { leg, data, day, results });
    }
  } else if (command === 'trainhour') {
    window = pick(value, hours.length);
    page = 0;
  } else if (command === 'trainadd' && calls?.length) {
    const next = insertRide(stops, leg, stations(pair).map(trainStop));
    return itinerary({ base, stops: next }, context);
  } else if (command !== 'trainpage') throw Error('Unknown train action');

  const ordered = arrivals(calls, hours[window]);
  if (command === 'trainpage') page = pick(value, Math.ceil(ordered.length / SIZE));
  let html = list + back + '<b>' + label(pair) + ' (' + weekdayLabel(day) + ')</b>' + warning;
  html += '<b>선택 시각 이후 출발, 도착이 빠른 순서</b>';
  hours.forEach((hour, i) => {
    html += button('trainhour:' + i, (window === i ? '✓ ' : '') + clock(hour * 60), window === i);
  });
  if (!ordered.length) html += '<b>선택 시각 이후 출발하는 열차가 없습니다.</b>';
  else {
    html += '<b>출발 → 도착, (+1)은 다음 날</b>';
    if (page) html += button('trainpage:' + (page - 1), '이전');
    if ((page + 1) * SIZE < ordered.length) html += button('trainpage:' + (page + 1), '다음');
    for (const [type, no, dep, arr] of ordered.slice(page * SIZE, (page + 1) * SIZE)) {
      html += '<b><span>' + types[type] + '</span> ' + no + ', ' + clock(dep) + ' → ' + clock(arr) +
        ' (' + (arr - dep) + ' min)</b>';
    }
    try {
      const next = insertRide(stops, leg, stations(pair).map(trainStop));
      if (next.length > stops.length) html += button('trainadd', '이 구간에 승하차 역 넣기');
      else html += '<b>이미 승하차 위치가 포함된 구간입니다.</b>';
    } catch {
      html += '<b>일정에 같은 장소가 있거나 남은 칸이 부족합니다.</b>';
    }
  }
  return show(html, { data, leg, day, pair, calls, window, page });
}
