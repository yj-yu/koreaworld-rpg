// What the fishing card says on a bared tidal flat, and the clam page of the discovery book (J). Text only.
import { CLAMS } from './clam-core.js';

const SIGNS = ['숨구멍이 안 보여요', '숨구멍이 드문드문 있어요', '숨구멍이 많아요'];
const button = text => `<button type="button" data-fish="dig">🐚 ${text}</button>`;
const small = text => `<div><small>${text}</small></div>`;

/** Adds up a hole by kind: [[name, count, largest mm], ...], the most first */
export function tally(found) {
  const by = new Map();
  for (const { name, mm } of found) {
    const [n, best] = by.get(name) || [0, 0];
    by.set(name, [n + 1, Math.max(best, mm)]);
  }
  return [...by].map(([name, [n, best]]) => [name, n, best]).sort((a, b) => b[1] - a[1]);
}

export const looking = (sign, key, dug) =>
  `<b>🐚 조개 캐기</b>${small(dug ? '이미 판 자리예요. 몇 걸음 옮겨 보세요' : SIGNS[sign])}${dug ? '' : button(`캐기 (${key})`)}`;

export const digging = () => `<b>🐚 조개 캐기</b>${small('호미로 뻘을 뒤집는 중')}`;

export function result({ found }) {
  if (!found.length) return `<b>🐚 빈 구덩이</b>${small('숨구멍이 많은 곳을 찾아보세요')}`;
  const rows = tally(found).map(([name, n, best]) => `<span>${name}</span> x${n} <small>${best}mm</small>`);
  const young = found.filter(f => f.small).length;
  return `<b>🐚 ${rows.join(', ')}</b>${small(young ? `어린 조개 ${young}개는 바로 묻고, 나머지도 세어 보고 묻어 주었어요` : '세어 보고 묻어 주었어요')}`;
}

/** Card for the discovery book */
export function page({ met, book }, key) {
  const all = met.length >= CLAMS.length;
  const rows = met.map(name => `<span>${name}</span> <small>${book.log[name].best}mm</small>`).join(' | ');
  return {
    got: all,
    title: `${all ? '🏆' : '🐚'} 조개 도감 (${met.length}/${CLAMS.length})`,
    desc: `${rows}${rows ? '<br>' : ''}<small><span>물이 빠진 서해와 남해 갯벌에서 ${key} 로 캡니다.</span> <span>실제 갯벌은 어촌계 허락이 필요한 곳이 많아요</span></small>`,
  };
}
