// What a board and a gate say: [text, values]. Every text is a key of public/i18n/en.json. L translates one word.
import { clock } from '../museums/text.js';

const m = v => `${+v.toFixed(1)}m`;
/** Sizes of an exhibit as [word, metres] */
export const sizes = e => [['길이', e.length], ['폭', e.beam ?? (e.span ? null : e.wide)], ['날개 폭', e.span], ['높이', e.span || e.wide ? e.high : null]].filter(q => q[1]);
const DOW = ['일', '월', '화', '수', '목', '금', '토'];

export function boardLines(e, L) {
  const name = L(e.ko), lines = [['🪧 {name}, {type}', { name, type: L(e.type) }]];
  if (e.since && e.until) lines.push(['📅 {a}년부터 {b}년까지 일했습니다', { a: e.since, b: e.until }]);
  else if (e.until) lines.push(['📅 {b}년까지 일했습니다', { b: e.until }]);
  else if (e.made) lines.push(['📅 {a}년에 만들었습니다', { a: e.made }]);
  const size = sizes(e).map(([w, v]) => `${L(w)} ${m(v)}`).join(', ');
  lines.push([e.guess ? '📏 {size} (추정)' : '📏 {size}', { size }]);
  for (const n of e.notes) lines.push([n, {}]);
  return lines;
}
const SHUT = {
  works: '🚧 지금은 배 안을 고치고 있어 밖에서만 볼 수 있습니다',
  rest: '🚧 오늘은 쉬는 날입니다. 밖에서는 볼 수 있습니다',
  early: '🚧 아직 열지 않았습니다. {a}에 엽니다',
  late: '🚧 오늘 입장은 끝났습니다. {b}에 닫습니다',
  shut: '🚧 오늘 관람이 끝났습니다. {a}에 다시 엽니다',
};
export const shutLine = (state, [a, b]) => [SHUT[state], { a: clock(a), b: clock(b) }];
export function gateLines(site, [a, b], L) {
  const name = L(site.ko), lines = [site.hours ? ['🎫 {name}: 오늘 {a}부터 {b}까지', { name, a: clock(a), b: clock(b) }] : ['🎫 {name}: 언제나 열려 있습니다', { name }]];
  if (site.works) return [lines[0], shutLine('works', [a, b])];
  if (site.fee !== undefined) lines.push(site.fee ? ['🎫 어른 {won}원', { won: site.fee.toLocaleString('ko-KR') }] : ['🎫 돈을 받지 않습니다', {}]);
  if (site.rest) lines.push([site.rest.moves ? '🎫 {day}요일에 쉽니다. 공휴일이면 엽니다' : '🎫 {day}요일에 쉽니다', { day: L(DOW[site.rest.week]) }]);
  return lines;
}
