// What a museum says: the board at the door, the boards of the halls, the desk and the pieces. Every text is a key of public/i18n/en.json.
export const PI2 = Math.PI * 2;
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
export const clock = h => `${Math.floor(h)}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;
/** Published sizes in one line. L translates a single word */
export const sizes = (q, L) => q.dims.map(([word, n]) => `${L(word)} ${n >= 100 ? +(n / 100).toFixed(2) + 'm' : n + 'cm'}`).join(', ');

const CLOSED = {
  rest: '🏛️ 오늘은 박물관이 쉬는 날입니다',
  early: '🏛️ 아직 문을 열지 않았습니다. {a}에 엽니다',
  late: '🏛️ 오늘 입장은 끝났습니다. 문은 {b}에 닫습니다',
  shut: '🏛️ 오늘 관람이 끝났습니다. {a}에 다시 엽니다',
};
/** [text, slots] for a state of rules.js that is not open */
export const closedText = (state, [a, b]) => [CLOSED[state], { a: clock(a), b: clock(b) }];
/** The board at the door, line after line */
export function boardLines(m, [a, b], L) {
  const lines = [['🏛️ {name}: 상설전시 무료, 전시실 {n}곳', { name: L(m.ko), n: m.roomCount || m.halls.length }], ['🕘 오늘은 {a}부터 {b}까지, 입장은 {c}까지입니다', { a: clock(a), b: clock(b), c: clock(b - m.last) }]];
  if (m.rest.week) lines.push([m.rest.moves ? '🕘 매주 {day}요일은 쉽니다. 공휴일이면 다음 첫 평일에 쉽니다' : '🕘 매주 {day}요일은 쉽니다', { day: L(DOW[m.rest.week]) }]);
  if (m.evenings) lines.push(['수요일과 토요일은 밤 9시까지 관람할 수 있습니다.', {}], ['3월, 6월, 9월, 12월 첫 월요일은 전시실이 쉽니다.', {}]);
  else if (m.rest.nth) lines.push(['🕘 3월과 11월의 두 번째 월요일은 쉽니다', {}]);
  if (m.night) lines.push(['🌙 3월부터 10월까지 토요일은 {b}까지 엽니다', { b: clock(m.night.until) }]);
  lines.push(['🕘 1월 1일, 설날과 추석에는 쉽니다', {}]);
  return lines;
}
/** The desk: which hall tells of what */
export const deskLines = (m, L) => m.halls.map((h, i) => ['🗺️ {n}. {hall}', { n: i + 1, hall: L(h.ko) }]);
export const hallLines = h => [[h.text, {}]];
/** A piece: name and age, sizes, rank, what it is */
export function pieceLines(q, L) {
  const lines = [['🔍 {name} ({era})', { name: L(q.ko), era: L(q.era) }], [q.dims.length ? '📏 {size}' : '📏 크기는 추정입니다', { size: sizes(q, L) }]];
  if (q.rank) lines.push([q.no ? '🏅 {rank}, 옛 지정 번호 {no}호' : '🏅 {rank}', { rank: L(q.rank), no: q.no }]);
  lines.push([q.text, {}]);
  return lines;
}
