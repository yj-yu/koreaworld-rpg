// Paint and lights against aircraft. 항공장애물 관리 및 비행안전 확인 기준 (국토교통부 고시 제2024-39호) under 공항시설법, article 36:
//   article 30: masts, chimneys, frames and their guys need both from 60 m up, everything from 150 m up
//   article 39: bands across the long side, as wide as 1/7 of it up to 210 m and at most 30 m, the dark colour at both ends
//   article 33: lights at most 105 m apart above one another, 52.5 m for the red ones of medium intensity between 45 and 150 m
// Lower masts below the surfaces kept free round an airport (article 29) need them too. Those surfaces are not known here, so such masts stay plain.
import { LAMP, RED, WHITE } from './colours.js';

const LEAST = 60;
const BANDS = 7;
const WIDEST = 30;
const APART = 52.5;

export const marked = high => high >= LEAST;

/** Number of bands: odd, so that both ends are red */
export function bandsOf(high) {
  const n = Math.max(BANDS, Math.ceil(high / WIDEST));
  return n % 2 ? n : n + 1;
}

/** Colour of a mast at a height; plain where it needs no paint */
export const paintAt = (y, high, plain) => {
  if (!marked(high)) return plain;
  const n = bandsOf(high);
  return Math.min(n - 1, Math.max(0, Math.floor(y / high * n))) % 2 ? WHITE : RED;
};

/** Heights of the lights, from the top down */
export function lightsOf(high) {
  if (!marked(high)) return [];
  const n = Math.max(2, Math.ceil(high / APART));
  return Array.from({ length: n }, (_, i) => high * (n - i) / n);
}

/** A red lamp that glows at night. It does not blink: the shared mesh has no moving light */
export function lamp(S, x, y, z) {
  S.bar([x, y, z], [x, y + .15, z], .1, .1, 5, [.3, .3, .3]);
  S.mark(0, 1).bar([x, y + .15, z], [x, y + .5, z], .16, .12, 6, LAMP, 1).mark();
}
