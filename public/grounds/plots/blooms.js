// What flowers in a bed of flowers on a day of the year.
// The city nursery of Seoul (news.seoul.go.kr/env/archives/515938) sends out spring flowers in March and April (pansy, viola, poppy), summer flowers in May and
// June and again in July and August, chrysanthemums in September and October and ornamental cabbage in November; pansies give way to marigolds and petunias
// between the end of April and early May (mediahub.seoul.go.kr/archives/142243). Colours, heights and the share of beds that lie empty in winter are ESTIMATED,
// and that the cities outside Seoul change their beds on the same days, in the south a little earlier in spring and later in autumn.
import { hash } from '../../nature/kit.js';

const SPRING = { name: 'pansy', high: .16, leaf: [.3, .42, .2], petals: [[.84, .7, .2], [.4, .26, .5], [.86, .84, .78], [.6, .2, .22]] };
const SUMMER = [
  { name: 'petunia', high: .24, leaf: [.3, .44, .21], petals: [[.76, .32, .5], [.5, .27, .55], [.88, .84, .84]] },
  { name: 'marigold', high: .26, leaf: [.24, .38, .17], petals: [[.84, .49, .13], [.86, .68, .2]] },
  { name: 'salvia', high: .32, leaf: [.22, .37, .18], petals: [[.62, .2, .17]] },
];
const AUTUMN = { name: 'chrysanthemum', high: .34, leaf: [.27, .38, .19], petals: [[.84, .67, .2], [.66, .28, .42], [.86, .82, .74], [.62, .27, .16]] };
const WINTER = { name: 'cabbage', high: .2, leaf: [.4, .48, .33], petals: [[.62, .4, .56], [.82, .82, .7]] };
export const ROSE = { name: 'rose', high: .75, leaf: [.22, .34, .17], petals: [[.7, .17, .2], [.82, .5, .54], [.87, .81, .7]] };

// The same winter planting or cover returns for a given site. A summer
// change of planting need not rebuild a bed if its species stays the same.
const COLD = 0, EARLY = 1, LATE = 2, HOT = 3;
export function bloomStage(day, seed, south) {
  if (day >= 70 - 8 * south && day < 124) return EARLY;
  if (day >= 124 && day < 264) return HOT + Math.floor(hash(seed, day < 188 ? 2 : 3, 92) * SUMMER.length);
  if (day >= 264 && day < 314 + 8 * south) return LATE;
  return COLD;
}

/** { name, high, leaf, petals, share of the bed that is flowers } or { cover: 'straw' | 'soil' }. south: 0 (north) to 1 */
export function bloomsOn(day, seed, south) {
  const stage = bloomStage(day, seed, south);
  if (stage === EARLY) return { ...SPRING, share: .6 };
  if (stage >= HOT) return { ...SUMMER[stage - HOT], share: .55 };
  if (stage === LATE) return { ...AUTUMN, share: .65 };
  const draw = hash(seed, 1, 91);
  if (draw < .3 + .25 * south) return { ...WINTER, share: .7 };
  return { cover: draw < .75 ? 'straw' : 'soil' };
}

/** Roses flower from the middle of May to June and again in autumn; bare and packed in straw in winter. ESTIMATED */
export function roseOn(day) {
  if (day < 85 || day > 330) return { cover: 'straw' };
  const share = day > 134 && day < 172 ? .6 : day > 255 && day < 300 ? .35 : day > 172 && day < 256 ? .12 : 0;
  return { ...ROSE, share, high: ROSE.high * Math.min(1, .45 + (day - 85) / 90) };
}
