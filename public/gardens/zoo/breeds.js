// The zoo animals as kinds, breeds and coats of public/countryside/animals (species.js, coats.js, slots.js take them from here). Speeds, steps and distances are
// ESTIMATES; the animals are used to people, so nothing runs away and heads turn to somebody who comes near.
import { ZOO_BEASTS } from './beasts.js';

export { ZOO_BEASTS };

/** How the shapes of beasts.js move, see KIND in species.js */
export const ZOO_MOVES = {
  deer: { drop: .4, stride: 1, speed: .6, cycle: 18, notice: 14 },
  wolf: { drop: .32, stride: 1.05, speed: .95, cycle: 15, notice: 15, bow: .7, bend: .2 },
  bison: { drop: .6, stride: 1.4, speed: .55, cycle: 30, notice: 9 },
  llama: { drop: .5, stride: 1.2, speed: .6, cycle: 24, notice: 13, pitch: .15 },
};
/** The ostrich is no beast of four legs */
export const OSTRICH = { hip: 1.1, drop: .87, stride: 1.9, speed: .9, cycle: 17, notice: 15, pitch: .72, bend: .1, joints: { neck: [1.34, .4], head: [2.26, .56], tail: [1.3, -.4] } };

/** kind, size, reach and roam as in BREEDS of species.js. Walks are short: an enclosure is 19 by 14 m */
export const ZOO_BREEDS = {
  leopard: { kind: 'lioness', size: [.64, .7], reach: 1, roam: 1.8 },
  wolf: { kind: 'wolf', size: [.94, 1.05], reach: .95, roam: 1.9 },
  redFox: { kind: 'wolf', size: [.5, .56], reach: .5, roam: 1.5 },
  bison: { kind: 'bison', size: [.86, 1.02], reach: 1.6, roam: 1.4 },
  llama: { kind: 'llama', size: [.93, 1.04], reach: 1.1, roam: 1.6 },
  pony: { kind: 'horse', size: [.92, 1], reach: 1.35, roam: 1.5 },
  sikaDeer: { kind: 'deer', size: [.93, 1.04], reach: .9, roam: 1.3 },
  redDeer: { kind: 'deer', size: [1.3, 1.42], reach: 1.25, roam: 1.5 },
  goral: { kind: 'goat', size: [1.05, 1.16], reach: .8, roam: 1.4 },
  ostrich: { kind: 'ostrich', size: [.92, 1.03], reach: .9, roam: 1.8 },
};

/** coat: the maker of coats.js, spots: the pattern of the hyena there */
export const zooCoats = (coat, spots) => ({
  leopard: coat([.76, .56, .3], [.92, .87, .76], [.08, .07, .06], [.76, .56, .3], spots),
  wolf: coat([.52, .46, .37], [.72, .66, .55], [.16, .14, .12], [.4, .34, .27]),
  redFox: coat([.7, .36, .16], [.9, .87, .82], [.12, .1, .09], [.7, .36, .16]),
  bison: coat([.38, .26, .17], [.33, .22, .14], [.16, .11, .08], [.2, .18, .16]),
  llama: coat([.84, .77, .66], [.88, .83, .74], [.3, .24, .19], [.8, .7, .55]),
  brownLlama: coat([.5, .33, .2], [.66, .5, .35], [.2, .15, .11], [.5, .33, .2]),
  sikaDeer: coat([.47, .34, .22], [.85, .8, .7], [.13, .1, .08], [.6, .52, .4]), // the grey brown winter coat, without its summer spots
  redDeer: coat([.45, .29, .18], [.68, .55, .4], [.15, .11, .08], [.55, .46, .34]),
  goral: coat([.5, .46, .4], [.78, .74, .66], [.17, .15, .13], [.14, .13, .12]),
  ostrich: coat([.1, .09, .09], [.72, .6, .52], [.2, .17, .15], [.9, .88, .83]),
});
export const ZOO_CHOICE = {
  leopard: [[0, 'leopard']], wolf: [[0, 'wolf']], redFox: [[0, 'redFox']], bison: [[0, 'bison']], llama: [[0, 'llama'], [.6, 'brownLlama']],
  pony: [[0, 'bay'], [.4, 'chestnut'], [.7, 'dun']], sikaDeer: [[0, 'sikaDeer']], redDeer: [[0, 'redDeer']], goral: [[0, 'goral']], ostrich: [[0, 'ostrich']],
};
/** Metres to which a kind is drawn in full and at all, for slots.js */
export const ZOO_REACH = { deer: [50, 190], wolf: [50, 180], bison: [70, 240], llama: [60, 200], ostrich: [60, 200] };
