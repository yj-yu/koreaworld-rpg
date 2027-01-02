import { checkAbort } from '../abort.js';
import { read } from '../lookup.js';
import { stationKey, trainStop, validate, clock, types, weekdayLabel } from './rail-data.js';
import { connectionChoices } from './rail-change.js';
import { appendStop, MAX_STOPS, sameStation } from './plan.js';
import { button, itinerary } from './view.js';

const SIZE = 12, OPTIONS = 4;

export { fetchPage, pick, nav, describe };

async function fetchPage(key, limit, { signal, assetUrl }) {
  checkAbort(signal);
  const path = 'korea/rail-inbound/' + key + '.json';
  const url = assetUrl ? assetUrl(path) : new URL('../../../' + path, import.meta.url);
  const page = await read(url, signal, limit);
  checkAbort(signal);
  return page;
}

export function stationGroups(rows, from, day) {
  if (!Number.isInteger(day) || day < 0 || day > 6) throw Error('Invalid weekday');
  if (!Array.isArray(rows) || rows.length > 300) throw Error('Invalid station list');
  const groups = [], seen = new Set();
  for (const station of rows) {
    if (!Array.isArray(station) || (station.length !== 3 && station.length !== 4)) throw Error('Invalid station row');
    // Everyday destinations omit the optional service mask.
    const mask = station.length === 3 ? 127 : station[3];
    if (!Number.isInteger(mask) || mask < 1 || mask > 127) throw Error('Invalid transfer days');
    if (!(mask & (1 << day))) continue;
    const key = stationKey(station);
    const [name, x, z] = station;
    if (seen.has(key)) throw Error('Duplicate station');
    seen.add(key);
    if (x === from[1] && z === from[2]) continue;
    const initial = Math.floor((name.charCodeAt(0) - 44032) / 588);
    const letter = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[initial] || '#';
    let group = groups.find(item => item.letter === letter);
    if (!group) groups.push(group = { letter, stations: [] });
    group.stations.push(station);
  }
  return groups;
}

function pick(value, size) {
  if (!/^(0|[1-9]\d*)$/.test(value) || +value >= size) throw Error('Unknown interchange choice');
  return +value;
}

function nav(action, page, count, size) {
  return (page ? button(action + ':' + (page - 1), '이전') : '') +
    ((page + 1) * size < count ? button(action + ':' + (page + 1), '다음') : '');
}

function describe(item, via, enN) {
  const leg = (type, no, start, end) => '<small><span>' + types[type] + '</span> ' + no +
    ' ' + clock(start) + ' → ' + clock(end) + '</small>';
  const flags = [item.lateDeparture ? '심야 막차권' : '', item.crossesMidnight ? '자정 경계(+1)' : ''].filter(Boolean);
  return '<span>' + enN(via[0]) + '<small>' + (flags.length ? flags.join(' · ') + ' · ' : '') +
    '총 ' + (item.arrive - item.leave) + '분, 환승 대기 ' + item.wait + '분</small>' +
    leg(item.firstType, item.firstNo, item.leave, item.at) +
    leg(item.secondType, item.secondNo, item.change, item.arrive) + '</span>';
}

// Only the station picker and computed options survive page turns. Never
// retain the reverse timetable or a chain of prior guide states.
export async function changeGuide(command, value, state, context) {
  const { base, stops, rail, day, page } = state;
  const { enN, signal } = context;
  const origin = { base, stops, rail, day, page };
  const back = button('railpage:' + page, '환승 없이 가는 역과 열차 편수');
  let { groups, group, slice = 0, dest, choices, originalChoices, inbound, order = 0, resultPage = 0,
    mode = 'normal', missedAt } = state;
  const show = (html, extra) => ({
    head: '<nav class=kr>' + html + '</nav>', rows: [], access: { ...origin, ...extra }
  });
  const failure = () => show(back + '<b role=alert>시간표를 불러오지 못했습니다.</b>' +
    button(command + (value === undefined ? '' : ':' + value), '다시 시도'), { groups, group, slice });
  if (command === 'railx') {
    if (!groups) {
      try {
        const key = 'to-' + rail.from[1] + '_' + rail.from[2];
        groups = stationGroups(await fetchPage(key, 12288, context), rail.from, day);
      } catch {
        checkAbort(signal);
        return failure();
      }
    }
    if (!groups.length) return show(back + '<b>해당 요일에 맞는 환승편이 없습니다.</b>', { groups });
    return show(back + '<b>도착역 첫 글자의 초성을 선택하세요.</b>' +
      groups.map((g, i) => button('railxgroup:' + i, g.letter + ' (' + g.stations.length + ')')).join(''), { groups });
  }
  if (command === 'railxgroup') {
    group = pick(value, groups.length);
    slice = 0;
  }
  const stations = groups[group].stations;
  if (command === 'railxslice') slice = pick(value, Math.ceil(stations.length / SIZE));
  if (command === 'railxslice' || command === 'railxgroup') {
    const start = slice * SIZE;
    const choices = stations.slice(start, start + SIZE).map(([name], i) =>
      button('railxdest:' + (start + i), enN(name))).join('');
    return show(button('railx', '뒤로') + '<b>도착역 선택</b>' +
      nav('railxslice', slice, stations.length, SIZE) + choices, { groups, group, slice });
  }
  if (command === 'railxdest') {
    dest = stations[pick(value, stations.length)];
    const key = dest[1] + '_' + dest[2];
    try {
      const inbound = validate(await fetchPage(key, 32768, context), trainStop(dest));
      choices = connectionChoices(rail, inbound, day);
      originalChoices = choices;
      mode = 'normal';
    } catch {
      checkAbort(signal);
      return failure();
    }
    order = resultPage = 0;
  } else if (command === 'railxmissed') {
    const current = choices?.[order] || [];
    const missed = current[pick(value, current.length)];
    if (!inbound || !missed) throw Error('Missing missed-train context');
    choices = connectionChoices(rail, inbound, day, true, missed.leave + 1);
    originalChoices ??= choices;
    mode = 'missed';
    missedAt = missed.leave;
    order = resultPage = 0;
  } else if (command === 'railxback') {
    choices = originalChoices || choices;
    mode = 'normal';
    missedAt = undefined;
    order = resultPage = 0;
  } else if (command === 'railxorder') {
    order = pick(value, choices.length);
    resultPage = 0;
  } else if (command === 'railxpage') resultPage = pick(value, Math.ceil(choices[order].length / OPTIONS));
  else if (command !== 'railxadd') throw Error('Unknown transfer action');
  const options = choices[order];

  function extend(item) {
    const next = appendStop(stops, trainStop(rail.places[item.via]));
    return appendStop(next, trainStop(dest));
  }
  if (command === 'railxadd') return itinerary({ base, stops: extend(options[pick(value, options.length)]) }, context);
  let html = button('railxslice:' + slice, '도착역 선택') + back +
    '<b>' + enN(rail.from[0]) + ' → ' + enN(dest[0]) + ' (' + weekdayLabel(day) + ')</b>' +
    '<b>열차 운행일 기준, 2026.09.08~11.13 자료, 실시간 정보 아님</b>' +
    (mode === 'missed'
      ? button('railxback', '기존 환승 예시로') + '<b>놓친 첫 열차 이후 대체 일정</b><b>놓친 시각: ' + clock(missedAt) + ' · 이후 출발만 다시 계산</b>'
      : '<b>같은 역에서 10~120분 대기하는 환승 예시입니다.</b>');
  if (!options.length) html += '<b>해당 요일에 맞는 환승편이 없습니다.</b>';
  else {
    if (choices.some(list => list.some((item, i) => item !== options[i]))) {
      html += ['이른 도착', '최단 소요', '늦은 출발'].map((label, i) =>
        button('railxorder:' + i, label, order === i)).join('');
    }
    html += '<b>출발 → 도착, (+1)은 다음 날</b>';
    if (stops.length <= MAX_STOPS - 2) html += '<b>경로를 누르면 환승역과 도착역이 일정에 추가됩니다.</b>';
    html += nav('railxpage', resultPage, options.length, OPTIONS);
    const start = resultPage * OPTIONS;
    for (let i = start; i < Math.min(start + OPTIONS, options.length); i++) {
      const item = options[i], via = rail.places[item.via];
      const label = describe(item, via, enN);
      const repeated = stops.some(s => [via, dest].some(p => (s[3] === p[1] && s[4] === p[2]) || sameStation(p, s)));
      html += repeated || stops.length > MAX_STOPS - 2 ? '<b>' + label + '</b>' : button('railxadd:' + i, label);
      if (mode !== 'missed' && !repeated && stops.length <= MAX_STOPS - 2)
        html += button('railxmissed:' + i, '이 열차를 놓친 경우');
    }
  }
  return show(html, { groups, group, slice, dest, choices, originalChoices, inbound, order, resultPage, mode, missedAt });
}
