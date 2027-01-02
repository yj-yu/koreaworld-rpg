import { checkAbort } from '../abort.js';
import { loadStations, trainsBetween, services, arrivals } from './rail-pairs.js';
import { clock, trainStop, types, railDays as days, weekdayLabel } from './rail-data.js';
import { insertRide } from './link-pairs.js';
import { button, itinerary } from './view.js';
import { units } from './plan.js';
import { formatRecoveryClock, missedAlternatives, recoveryKey, makeRecoveryPlan, saveRecoveryPlan, loadRecoveryPlan } from './rail-missed.js';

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
  let { leg, data, day = 1, results, calls, pair, window = 0, page = 0, selectedIndex = -1, recovery } = state;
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
    html += '<b>직행은 양쪽 30 km 이내 역까지의 직선거리 합이 짧은 순서로 최대 8개를 표시합니다.</b>';
    if (!results.length) html += '<b>이 요일에는 두 장소 근처를 잇는 직행열차가 없습니다.</b>';
    results.forEach((p, i) => {
      html += button('trainpair:' + i, '<span>' + label(p) + '<small>' +
        units(p.start) + ' + ' + units(p.end) + '</small></span>');
    });
    return show(html, { leg, data, day, results });
  }
  const list = button('trainlist', '역과 요일 선택');
  const resume = button('trainresume', '저장한 막차 일정 복원');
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
  } else if (!['trainpage', 'trainselect', 'trainrecover', 'trainsave', 'trainresume'].includes(command)) throw Error('Unknown train action');

  const ordered = arrivals(calls, hours[window]);
  if (command === 'trainselect') selectedIndex = pick(value, ordered.length);
  const selected = selectedIndex >= 0 ? ordered[selectedIndex] : null;
  const recoveryServices = (calls || []).map(([type, number, departure, arrival]) => ({ type, number, departure, arrival, destination: pair && data?.places?.[pair.to]?.[0] }));
  let storage;
  try { storage = globalThis.localStorage; } catch { storage = undefined; }
  const recoveryFingerprint = recoveryServices.map(row => [row.number, row.departure, row.arrival, row.destination || ''].join('|')).join(',');
  if (command === 'trainsave' && selected) {
    const picked = { type: selected[0], number: selected[1], departure: selected[2], arrival: selected[3], destination: data.places[pair.to][0] };
    const saved = makeRecoveryPlan({ station: data.places[pair.from][0], day, legs: [{ from: data.places[pair.from][0], to: data.places[pair.to][0], services: recoveryServices }], selected: picked });
    if (storage) saveRecoveryPlan(storage, recoveryKey(saved.station, day), saved);
    recovery = saved;
  }
  if (command === 'trainresume' && storage && pair) {
    recovery = loadRecoveryPlan(storage, recoveryKey(data.places[pair.from][0], day), recoveryFingerprint);
  }
  if (command === 'trainrecover') {
    const now = Number.isInteger(context.nowMinute) ? context.nowMinute : selected ? selected[2] + 1 : 0;
    recovery = { now, alternatives: missedAlternatives(recoveryServices, now, 10, 4) };
  }
  if (command === 'trainpage') page = pick(value, Math.ceil(ordered.length / SIZE));
  let html = list + resume + back + '<b>' + label(pair) + ' (' + weekdayLabel(day) + ')</b>' + warning;
  if (recovery?.selected) html += '<b role=status>저장됨: ' + recovery.selected.number + ', ' + formatRecoveryClock(recovery.selected.departure) + ' → ' + formatRecoveryClock(recovery.selected.arrival) + '</b>';
  if (recovery?.alternatives) {
    html += '<b>놓친 시각 ' + formatRecoveryClock(recovery.now) + ' 이후 대체 일정</b>';
    html += recovery.alternatives.length ? recovery.alternatives.map(item => '<b>' + item.legs.map(x => x.number).join(' → ') + ', ' + formatRecoveryClock(item.depart) + ' → ' + formatRecoveryClock(item.arrive) + ', 환승 여유 ' + item.wait + '분</b>').join('') : '<b>오늘 남은 연결편이 없습니다.</b>';
  }
  html += '<b>선택 시각 이후 출발, 도착이 빠른 순서</b>';
  hours.forEach((hour, i) => {
    html += button('trainhour:' + i, (window === i ? '✓ ' : '') + clock(hour * 60), window === i);
  });
  if (!ordered.length) html += '<b>선택 시각 이후 출발하는 열차가 없습니다.</b>';
  else {
    html += '<b>출발 → 도착, (+1)은 다음 날</b>';
    if (page) html += button('trainpage:' + (page - 1), '이전');
    if ((page + 1) * SIZE < ordered.length) html += button('trainpage:' + (page + 1), '다음');
    for (let i = page * SIZE; i < Math.min((page + 1) * SIZE, ordered.length); i++) {
      const [type, no, dep, arr] = ordered[i];
      const mark = i === selectedIndex ? '✓ ' : '';
      html += button('trainselect:' + i, mark + '<span>' + types[type] + '</span> ' + no + ', ' + clock(dep) + ' → ' + clock(arr) +
        ' (' + (arr - dep) + ' min)', i === selectedIndex);
    }
    if (selected) {
      html += button('trainsave', '선택한 막차 일정 저장');
      html += button('trainrecover', '이 열차를 놓쳤을 때 대체 일정 보기');
    }
    try {
      const next = insertRide(stops, leg, stations(pair).map(trainStop));
      if (next.length > stops.length) html += button('trainadd', '이 구간에 승하차 역 넣기');
      else html += '<b>이미 승하차 위치가 포함된 구간입니다.</b>';
    } catch {
      html += '<b>일정에 같은 장소가 있거나 남은 칸이 부족합니다.</b>';
    }
  }
  return show(html, { data, leg, day, pair, calls, window, page, selectedIndex, recovery });
}

