// What the boards and barriers say. Every text is a key of public/i18n/en.json.
const CLOSED = {
  wind: '🌉 바람이 세서 출렁다리를 막았습니다. 바람이 잦아들면 다시 엽니다',
  snow: '🌉 눈이 와서 출렁다리를 막았습니다. 바닥이 얼어 미끄럽습니다',
  rest: '🌉 오늘은 출렁다리가 쉬는 날입니다',
  early: '🌉 아직 문을 열지 않았습니다. {from}시에 엽니다',
  late: '🌉 오늘은 문을 닫았습니다. {from}시에 다시 엽니다',
};
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const number = n => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** [text, slots] for the state of rules.js */
export const closedText = (state, row) => [CLOSED[state], { from: row ? row[2] : '' }];

/** The lines of the board, shown one after another: [text, slots]. L translates a single word */
export function boardLines(b, { row, fee, wind, state }, L) {
  const lines = [[b.w ? '🌉 {name}, 길이 {len} m, 폭 {w} m' : '🌉 {name}, 길이 {len} m', { name: L(b.ko), len: number(b.len), w: number(b.w || 0) }]];
  if (b.year) lines[0] = [b.w ? '🌉 {name}, {year}년 개통, 길이 {len} m, 폭 {w} m' : '🌉 {name}, {year}년 개통, 길이 {len} m', { ...lines[0][1], year: b.year }];
  lines.push(row ? ['🕘 오늘은 {from}시부터 {to}시까지 건널 수 있습니다', { from: row[2], to: row[3] }] : ['🕘 언제나 건널 수 있습니다. 비바람이 심하면 막습니다', {}]);
  if (b.shut != null) lines.push([!b.nth ? '🕘 {day}요일은 쉽니다' : b.nth.length > 1 ? '🕘 매월 {a}번째와 {b}번째 {day}요일은 쉽니다' : '🕘 매월 {a}번째 {day}요일은 쉽니다', { day: L(DOW[b.shut]), a: b.nth?.[0], b: b.nth?.[1] ?? '' }]);
  if (fee) lines.push(['🎫 오늘 입장료는 {won}원입니다', { won: fee.toLocaleString() }]);
  lines.push([state === 'wind' ? '💨 지금 바람은 초속 {v} m, 건널 수 없습니다' : '💨 지금 바람은 초속 {v} m입니다', { v: number(Math.round(wind * 10) / 10) }]);
  return lines;
}
