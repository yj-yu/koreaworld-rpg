import { formatDay } from './rail-ledger-core.js';

const numbers = new Intl.NumberFormat('en-US');
const events = [
  ['영업 개시', 'service began'],
  ['역사 준공', 'station building completed'],
  ['역명 변경', 'station renamed']
];

// Keep the same puzzle and answer order after a language switch or a reload.
function seedFor(id, name) {
  let value = 0;
  for (const ch of id + '/' + name) value = (Math.imul(value, 31) + ch.charCodeAt(0)) >>> 0;
  return value;
}

export function question(route, index, profiles, english) {
  const station = route.stops[index];
  const row = profiles.get(station);
  if (!row) return;
  const seed = seedFor(route.id, station.name);
  const tr = (ko, en) => english ? en : ko;
  const count = n => numbers.format(n) + tr('명', '');
  const [, on, off] = row;
  const figures = tr(
    '2025년 간선열차 승차 ' + count(on) + ', 하차 ' + count(off),
    '2025 mainline trains: ' + count(on) + ' boarded, ' + count(off) + ' alighted'
  );
  function answer(prompt, correct, alternatives, hint, explanation) {
    const choices = [...alternatives];
    const slot = (seed >>> 8) % (choices.length + 1);
    choices.splice(slot, 0, correct);
    return { prompt, choices, answer: slot, explanation, hint };
  }

  // Distractors are other figures in the same ledger, never invented dates
  // or modified traffic counts. Collect only as many as the card can show.
  function alternatives(value, field, format) {
    const set = new Set();
    for (let offset = 1; offset < route.stops.length; offset++) {
      const other = profiles.get(route.stops[(index + offset) % route.stops.length]);
      if (!other) continue;
      const candidate = field ? other[field] : other[1] + other[2];
      if (candidate !== value) set.add(format(candidate));
      if (set.size === 2) return [...set];
    }
    for (const other of profiles.values()) {
      const candidate = field ? other[field] : other[1] + other[2];
      if (candidate !== value) set.add(format(candidate));
      if (set.size === 2) break;
    }
    return [...set];
  }

  const mode = (seedFor(route.id, '') + index) % 6;
  if (mode === 0 && row.length > 3) {
    const type = row[4];
    const year = Math.floor(row[3] / 10000);
    const dates = new Set();
    for (const other of profiles.values()) {
      for (let i = 3; i < other.length; i += 2) {
        const y = Math.floor(other[i] / 10000);
        if (y !== year && other[i + 1] === type) dates.add(String(y));
        if (dates.size === 2) break;
      }
      if (dates.size === 2) break;
    }
    if (dates.size === 2) {
      const label = events[type][english ? 1 : 0];
      return answer(
        tr('이 역 수첩의 첫 기록인 ‘' + label + '’은 몇 년일까요?', 'First listed event: ' + label + '. Which year?'),
        String(year), dates,
        tr('수첩의 연혁에서 맨 위 날짜를 찾아보세요.', 'Look at the top date in the station ledger.'),
        formatDay(row[3]) + ' / ' + label
      );
    }
  }
  if (mode === 1) {
    const options = [
      tr('승차 인원', 'Boardings'), tr('하차 인원', 'Alightings'), tr('같음', 'Equal')
    ];
    const correct = options.splice(on === off ? 2 : on > off ? 0 : 1, 1)[0];
    return answer(
      tr('2025년 이 역의 간선열차 승하차 중 어느 쪽이 더 많았을까요?', 'Which was higher here on mainline trains in 2025?'),
      correct, options, figures,
      figures + tr('. 차이는 ' + count(Math.abs(on - off)) + '입니다.', '. Difference: ' + count(Math.abs(on - off)) + '.')
    );
  }
  if (mode === 2 && index > 0) {
    const last = profiles.get(route.stops[index - 1]);
    if (last && last !== row) {
      const options = [
        tr('이번 역', 'This stop'), tr('직전 탐방역', 'Previous quest stop'), tr('같음', 'Equal')
      ];
      const correct = options.splice(on === last[1] ? 2 : on > last[1] ? 0 : 1, 1)[0];
      const previous = tr('직전 탐방역 승차 ', 'Previous stop boardings: ') + count(last[1]);
      return answer(
        tr('직전 탐방역과 이번 역 중 2025년 간선열차 승차 인원이 더 많았던 곳은?', 'Which quest stop had more mainline boardings in 2025?'),
        correct, options, previous,
        previous + tr(', 이번 역 승차 ', '. This stop: ') + count(on)
      );
    }
  }

  const field = mode === 3 ? 0 : mode === 4 ? 2 : 1;
  const value = field ? row[field] : on + off;
  const options = alternatives(value, field, count);
  if (options.length === 2) {
    const prompt = [
      tr('2025년 이 역의 간선열차 승하차 합계는 얼마일까요?', 'How many mainline boardings and alightings combined were recorded here in 2025?'),
      tr('2025년 이 역에서 간선열차에 탄 사람은 몇 명일까요?', 'How many mainline boardings were recorded here in 2025?'),
      tr('2025년 간선열차를 타고 이 역에 내린 사람은 몇 명일까요?', 'How many mainline alightings were recorded here in 2025?')
    ][field];
    const hint = [figures,
      tr('수첩에서 승차 인원 칸을 보세요.', 'Check the ledger for boardings.'),
      tr('수첩에서 하차 인원 칸을 보세요.', 'Check the ledger for alightings.')
    ][field];
    return answer(
      prompt, count(value), options, hint,
      field ? figures : figures + tr('. 합계 ', '. Total: ') + count(value)
    );
  }

  // A small ledger can lack two distinct numeric distractors.
  return answer(
    tr('이 역 수첩의 2025년 통계에 포함된 열차는?', 'Which trains does the 2025 station ledger count?'),
    tr('간선여객열차', 'Mainline passenger trains'),
    [tr('광역전철', 'Metropolitan trains'), tr('ITX-청춘', 'ITX-Cheongchun')],
    tr('수첩에서 집계 범위를 확인하세요.', 'Check the scope of the ledger.'), figures
  );
}
