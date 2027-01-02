// What a literature house says: the board at the door, the life of the writer, the books, the writer's room, the scene and the garden. Every text is a key of
// public/i18n/en.json; [text, slots] for K.say(). Titles and dates only: no line of a work is quoted but the few words in `line`, from poets who died before 1963.
import { clock } from '../walkin/hours.js';

const CLOSED = {
  rest: '📚 오늘은 문학관이 쉬는 날입니다',
  early: '📚 아직 문을 열지 않았습니다. {a}에 엽니다',
  late: '📚 오늘 입장은 끝났습니다. 문은 {b}에 닫습니다',
  shut: '📚 오늘 관람이 끝났습니다. {a}에 다시 엽니다',
};
export const closedText = (state, [a, b]) => [CLOSED[state], { a: clock(a), b: clock(b) }];
export const won = n => n.toLocaleString('en-US');

export function restLines({ off, moves, after }) {
  const lines = [[moves ? '🕘 월요일은 쉽니다. 공휴일이면 다음 날 쉽니다' : '🕘 월요일은 쉽니다', {}]];
  if (after) lines.push(['🕘 공휴일 다음 날도 쉽니다', {}]);
  if (off.includes('newyear')) lines.push([off.length === 1 ? '🕘 1월 1일도 쉽니다' : off.includes('feasts') ? '🕘 1월 1일과 설날, 추석 연휴도 쉽니다' : '🕘 1월 1일과 설날, 추석 당일도 쉽니다', {}]);
  return lines;
}
/** The board at the door, line after line. L translates a single word */
export function boardLines(h, [a, b], L) {
  const { ko, from, to } = h.writer;
  return [
    [from ? '📚 {name}: {writer} ({from}~{to})' : '📚 {name}: {writer}', { name: L(h.ko), writer: L(ko), from, to }],
    h.last ? ['🕘 오늘은 {a}부터 {b}까지, 입장은 {c}까지입니다', { a: clock(a), b: clock(b), c: clock(b - h.last) }] : ['🕘 오늘은 {a}부터 {b}까지 문을 엽니다', { a: clock(a), b: clock(b) }],
    ...restLines(h.rest),
    h.fee ? ['🎫 어른 입장료는 {won}원입니다', { won: won(h.fee) }] : ['🎫 입장료는 없습니다', {}],
  ];
}
export const lifeLines = (h, L) => h.life.map(([year, text]) => ['🖋️ {year}년: {text}', { year, text: L(text) }]);
export const bookLines = (q, L) => [[q.y ? '📕 『{title}』 ({year})' : '📕 『{title}』', { title: L(q.ko), year: q.y }], [q.n, {}]];
export const sceneLines = (q, L, icon = '🏡') => [[`${icon} {name}`, { name: L(q.ko) }], [q.text, {}]];
export const keepLines = (h, L) => [['✉️ {writer}이 살던 때의 필기구와 공책, 편지지입니다. 실제 유품이 아니라 그 시대의 흔한 물건입니다', { writer: L(h.writer.ko) }]];
