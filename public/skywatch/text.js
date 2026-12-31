// What the staff of an observatory say. Korean is the source of every line, public/i18n/en.json holds the English.
import { discOf } from './planets.js';
import { lookAt } from './picture.js';

const { round } = Math;
const SHUT = {
  day: '{name}: 아직 하늘이 밝아요. 해가 지고 어두워지면 돔을 열어요',
  rain: '{name}: 비나 눈이 와서 돔을 닫았어요. 맑은 밤에 다시 와 주세요',
  wind: '{name}: 바람이 세서 돔을 닫았어요. 망원경이 흔들리면 별도 흔들려요',
  cloud: '{name}: 구름이 하늘을 덮어 오늘은 별이 보이지 않아요',
  rest: '{name}: 오늘은 쉬는 날이에요',
  early: '{name}: 아직 문을 열기 전이에요. {h}에 열어요',
  late: '{name}: 오늘 관측은 끝났어요',
};
const clock = h => `${Math.floor(h)}:${String(round(h % 1 * 60)).padStart(2, '0')}`;
export const why = (reason, name, span) => [SHUT[reason], { name, h: span ? clock(span[0]) : '' }];

const KIND = {
  globular: '늙은 별 수십만 개가 공처럼 모인 구상성단', open: '함께 태어난 젊은 별들의 산개성단', nebula: '별이 태어나는 가스 구름', galaxy: '우리은하 밖의 이웃 은하',
  ring: '죽어 가는 별이 내뿜은 가스 고리', dumbbell: '죽어 가는 별이 내뿜은 가스', double: '금빛과 푸른빛의 이중성', star: '홀로 밝은 별',
};
const far = (ly, L) => L('{n}광년', { n: (round(ly / 10) * 10).toLocaleString('en-US') });

// A pair of views at the same pointing. Ask first and explain on Next.
// Catalogue V magnitudes, not the compressed brightness of the display.
function fieldNote(o, minutes) {
  if (o.exercise === 'colour') {
    if (!o.answer) return ['두 별 중 더 밝은 별은 붉은 쪽일까요, 푸른 쪽일까요? 다음 천체에서 확인하세요', {}];
    const key = o.heat < o.heat2
      ? '더 밝은 별이 붉은 쪽이에요. 두 별의 온도는 약 {a} K와 {b} K예요'
      : '더 밝은 별이 푸른 쪽이에요. 두 별의 온도는 약 {a} K와 {b} K예요';
    return [key, { a: o.heat * 100, b: o.heat2 * 100 }];
  }
  if (o.exercise === 'light') {
    if (!o.answer) return ['두 별의 밝기가 몇 배나 다를까요? 다음 천체에서 등급을 확인하세요', {}];
    return ['{a}등성과 {b}등성이에요. 지구에 닿는 빛은 약 {ratio}배 차이 나요',
      { a: o.mag.toFixed(2), b: o.other.toFixed(2), ratio: o.ratio.toFixed(1) }];
  }
  if (!o.answer) return ['시야의 지름은 {width}분각이에요. 두 별 사이의 각도를 가늠하고 다음 천체를 보세요', { width: round(minutes) }];
  return ['두 별은 약 {gap}분각 떨어져 있어요. 배율을 올려도 하늘에서의 각도는 같아요', { gap: round(o.gap) }];
}

/** One or two lines on what is in the eyepiece. L: translate. Answers [[text, slots], ...] */
export function about(o, dome, night, L) {
  const name = L(o.name);
  const { power, minutes } = lookAt(o, dome.mm);
  const lines = [['🔭 {name}: 고도 {alt}도, {power}배로 봅니다', { name, alt: round(o.alt), power: round(power) }]];
  if (o.kind === 'field') lines.push(fieldNote(o, minutes));
  else if (o.kind === 'moon') lines.push(['🌙 밝은 부분 {p}%, 지구에서 {km} km', { p: round(o.frac * 100), km: (round(o.dist / 1000) * 1000).toLocaleString('en-US') }]);
  else if (o.kind === 'planet') {
    const d = discOf(o);
    const slots = { d: (d.a * 2).toFixed(1), au: o.dist.toFixed(2) };
    if (o.name === '토성') lines.push(['🪐 겉보기 지름 {d}초각, 고리는 {t}도 기울어 있어요. 거리 {au} AU', { ...slots, t: Math.abs(d.tilt).toFixed(1) }]);
    else lines.push(['겉보기 지름 {d}초각, 밝은 부분 {p}%, 거리 {au} AU', { ...slots, p: round(d.lit * 100) }]);
  } else lines.push(o.ly ? ['✨ {kind}, {far} 떨어져 있어요', { kind: L(KIND[o.kind]), far: far(o.ly, L) }] : ['✨ {kind}이에요', { kind: L(KIND[o.kind]) }]);
  if (night.sky.eye < 4) lines.push(['도시 불빛이나 달빛이 밝아 맨눈으로는 {m}등성까지만 보이는 밤이에요', { m: night.sky.eye.toFixed(1) }]);
  return lines;
}
