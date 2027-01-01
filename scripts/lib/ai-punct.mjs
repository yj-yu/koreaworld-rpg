// AI 티 나는 문장부호(가운뎃점 U+00B7, 줄표 U+2014, 반줄표 U+2013)를 자연스러운 한국어 문장부호로 바꾼다.
// scripts/strip-middle-dot.mjs, scripts/contrib.mjs, tests/community-oss.mjs가 함께 쓴다.
// 이 파일 자체가 검사를 통과하도록 문자를 코드값으로만 만든다.
const C = n => String.fromCharCode(n);
export const DOT = C(0xb7);
export const EM_DASH = C(0x2014);
export const EN_DASH = C(0x2013);
const DASHES = `[${EN_DASH}${EM_DASH}]`;
export const AI_PUNCT_RE = new RegExp(`[${DOT}${EN_DASH}${EM_DASH}]`);
export const AI_PUNCT_NAMES = 'U+00B7, U+2013, U+2014';

export function hasAiPunct(s) { return AI_PUNCT_RE.test(String(s)); }

const R = (src, flags = 'g') => new RegExp(src.replaceAll('D', DASHES).replaceAll('E', EM_DASH).replaceAll('N', EN_DASH), flags);
// 앞 글자가 이미 쉼표, 여는 괄호, 쌍점이면 쉼표를 덧붙이지 않는다. 바꾸는 자리 밖은 건드리지 않는다.
const comma = (p, tail = ' ') => (p === ',' || p === ':' ? p + ' ' : p === '(' || p === '[' ? p : `${p},${tail}`);
const RULES = [
  [R(`(['"\`>])E(['"\`<])`), '$1-$2'],                     // 빈 값 자리표시
  [R('D{2,}'), m => '-'.repeat(m.length)],                 // 구분선
  [R('([\\d%}])[ \\t]*D[ \\t]*([\\d$])'), '$1~$2'],         // 범위 (3~5, 10%~20%)
  [R('^([ \\t]*)D[ \\t]*', 'gm'), '$1'],                   // 줄 머리
  [R('([^ \\t\\n]?)[ \\t]*D[ \\t]*$', 'gm'), (m, p) => comma(p, '').trimEnd()], // 줄 끝
  [R('([^ \\t\\n]?)[ \\t]*E[ \\t]*'), (m, p) => comma(p)],  // 줄표: A, B
  [R('([^ \\t\\n]?)[ \\t]+N[ \\t]+'), (m, p) => comma(p)],  // 띄운 반줄표: A, B
  [R('N'), '-'],                                           // 붙은 반줄표: Seoul-Busan
];

export function fixAiPunct(s) {
  if (!AI_PUNCT_RE.test(s)) return s;
  let t = s.replaceAll(` ${DOT} `, ', ').replaceAll(DOT, ',');
  if (t.includes(EM_DASH) || t.includes(EN_DASH)) for (const [re, to] of RULES) t = t.replace(re, to);
  return t;
}
