// The animals of Safari World and Lost Valley as kinds and breeds of species.js. Speeds, steps and notice distances are ESTIMATES. They are used to vehicles,
// so nothing runs away; heads turn to somebody who comes near.
// bow: how far neck and head go down at most, in radians. A cat smells the ground, an elephant uses its trunk.
import { CATS } from './cats.js';
import { GIANTS } from './giants.js';
import { PLAINS } from './plains.js';

export const SAFARI_BEASTS = { ...CATS, ...GIANTS, ...PLAINS };

const cat = { drop: .4, stride: 1.35, speed: .7, cycle: 24, notice: 14, bow: .45, bend: .2 };

/** How each shape moves; joints and hips come from the shape itself, see beast() in species.js */
export const SAFARI_MOVES = {
  lion: { ...cat, drop: .46 },
  lioness: cat,
  tiger: { ...cat, drop: .38 },
  hyena: { drop: .32, stride: .95, speed: .75, cycle: 18, notice: 14, bow: .8, bend: .2 },
  bear: { drop: .32, stride: 1.1, speed: .6, cycle: 24, notice: 12, bow: .7, bend: .2 },
  elephant: { drop: .9, stride: 2.2, speed: .7, cycle: 34, notice: 12, bow: .18, bend: 0 },
  rhino: { drop: .5, stride: 1.7, speed: .55, cycle: 32, notice: 10 },
  giraffe: { drop: 1.46, stride: 2.6, speed: .8, cycle: 32, notice: 16, bow: .5, bend: -.3 },
  zebra: { drop: .57, stride: 1.35, speed: .75, cycle: 22, notice: 12 },
  eland: { drop: .6, stride: 1.45, speed: .7, cycle: 24, notice: 12 },
  camel: { drop: .8, stride: 1.9, speed: .65, cycle: 30, notice: 10, bow: 1, bend: 0 },
};

/** kind, size, reach and roam as in BREEDS of species.js */
export const SAFARI_BREEDS = {
  lion: { kind: 'lion', size: [.97, 1.03], reach: 1.5, roam: 2.4 },
  lioness: { kind: 'lioness', size: [.95, 1.04], reach: 1.4, roam: 2.4 },
  whiteLion: { kind: 'lioness', size: [.98, 1.05], reach: 1.4, roam: 2.2 },
  tiger: { kind: 'tiger', size: [.96, 1.05], reach: 1.5, roam: 2.6 },
  whiteTiger: { kind: 'tiger', size: [.94, 1], reach: 1.45, roam: 2.4 },
  hyena: { kind: 'hyena', size: [.95, 1.05], reach: 1.05, roam: 2.2 },
  brownBear: { kind: 'bear', size: [.97, 1.08], reach: 1.5, roam: 2.2 },
  blackBear: { kind: 'bear', size: [.66, .74], reach: 1.05, roam: 1.8 },
  elephant: { kind: 'elephant', size: [.94, 1.02], reach: 2.7, roam: 3 },
  rhino: { kind: 'rhino', size: [.96, 1.03], reach: 2.4, roam: 2.6 },
  giraffe: { kind: 'giraffe', size: [.86, 1.02], reach: 2.2, roam: 3.2 },
  zebra: { kind: 'zebra', size: [.94, 1.04], reach: 1.5, roam: 2.6 },
  eland: { kind: 'eland', size: [.92, 1.05], reach: 1.6, roam: 2.6 },
  camel: { kind: 'camel', size: [.94, 1.03], reach: 2.1, roam: 2.4 },
  barbary: { kind: 'goat', size: [1.35, 1.5], reach: 1.05, roam: 1.8 },
};
