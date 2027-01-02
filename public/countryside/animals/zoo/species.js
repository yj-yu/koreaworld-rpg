// The animals of the zoos outside Seoul as kinds and breeds of ../species.js. Lions, tigers, bears, elephants, giraffes and zebras are those of ../safari.
// They know people behind a fence, so nothing runs away; heads turn to somebody who comes near. Speeds, steps and distances are ESTIMATES.
import { farWader, wader } from './birds.js';
import { HOOFED } from './hoofed.js';
import { HUNTERS } from './hunters.js';

export const ZOO_BEASTS = { ...HOOFED, ...HUNTERS };

const cat = { drop: .3, stride: .95, speed: .7, cycle: 20, notice: 14, bow: .5, bend: .2 };
const deer = { drop: .42, stride: .95, speed: .7, cycle: 20, notice: 14 };

export const ZOO_MOVES = {
  deer, buck: deer,
  llama: { drop: .46, stride: 1.05, speed: .65, cycle: 24, notice: 13, bow: 1.2, bend: 0 },
  bison: { drop: .43, stride: 1.4, speed: .55, cycle: 30, notice: 9, bow: .4 },
  leopard: cat,
  lynx: { ...cat, stride: .75 },
  wolf: { drop: .36, stride: 1, speed: .85, cycle: 17, notice: 18, bow: .9, bend: .2 },
  macaque: { drop: .19, stride: .6, speed: .7, cycle: 12, notice: 10, bow: .6, bend: .2 },
};

/** Kinds that are not the four-legged plan. base: the values that a bird of ../species.js has */
export const zooBirds = base => ({
  wader: { ...base, near: wader, far: farWader, hip: .56, stride: .5, speed: .5, cycle: 15, notice: 9, flee: [0, 0], bow: 1.5, joints: { neck: [.76, .16], head: [1.08, .27], tail: [.68, -.1] } },
});

/** kind, size, reach and roam as in BREEDS of ../species.js. A pen is small, so walks are short */
export const ZOO_BREEDS = {
  deer: { kind: 'deer', size: [.92, 1.03], reach: .95, roam: 1.6 },
  buck: { kind: 'buck', size: [1.02, 1.1], reach: 1, roam: 1.6 },
  llama: { kind: 'llama', size: [.94, 1.05], reach: 1, roam: 1.5 },
  bison: { kind: 'bison', size: [.95, 1.06], reach: 1.65, roam: 1.6 },
  donkey: { kind: 'horse', size: [.84, .92], reach: 1.15, roam: 1.7 },
  pony: { kind: 'horse', size: [.86, .98], reach: 1.2, roam: 1.7 },
  leopard: { kind: 'leopard', size: [.95, 1.04], reach: 1.05, roam: 1.4 },
  jaguar: { kind: 'leopard', size: [1.04, 1.12], reach: 1.15, roam: 1.4 },
  lynx: { kind: 'lynx', size: [.95, 1.04], reach: .75, roam: 1.3 },
  wolf: { kind: 'wolf', size: [.95, 1.05], reach: .95, roam: 1.7 },
  macaque: { kind: 'macaque', size: [.82, 1.05], reach: .5, roam: 1.1 },
  stork: { kind: 'wader', size: [.94, 1.05], reach: .6, roam: 1.2 },
  crane: { kind: 'wader', size: [1.2, 1.3], reach: .75, roam: 1.3 },
  ostrich: { kind: 'wader', size: [1.95, 2.08], reach: 1.2, roam: 1.7 },
};

/** Metres to which a kind is drawn in full and at all, for ../slots.js */
export const ZOO_REACH = {
  deer: [55, 210], buck: [55, 210], llama: [55, 210], bison: [70, 240], leopard: [50, 180], lynx: [45, 160], wolf: [50, 180], macaque: [35, 130], wader: [40, 160],
};
