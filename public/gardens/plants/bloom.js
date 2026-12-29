// The flowering and leaf calendar. Pure rules, tested by tests/gardens-bloom.mjs.
// Spring comes to a place as many days before Seoul as the cherries there open earlier (public/lib/tree-season.js, fitted to the normal years of ten stations); the
// lead shrinks to nothing until the middle of July, and in autumn the south is late by three days a degree, as its street trees are.
// Under glass it is always summer, except for the kinds that flower in a season of their own.
import { BLOOM_LAT, bloomRes } from '../../lib/tree-season.js';
import { PLANTS, on } from './species.js';

const SEOUL = 37.5665;
const { floor, max, min } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const [SPRING, SUMMER, LATE, AUTUMN] = [on(5, 11), on(7, 20), on(9, 8), on(10, 16)];
const LEAVES = [on(4, 8), on(4, 24)]; // buds open, full leaf
const TURN = [on(10, 16), on(11, 5), on(11, 28)]; // begins to turn, full colour, the last leaf
const RAMP = 5; // days from the first flower to full bloom, and from full bloom to the last

/** Days by which spring is early and autumn late at a place { lat, lon } */
export const shiftOf = ({ lat, lon }) => ({ early: clamp((SEOUL - lat) * BLOOM_LAT, -6, 17) + bloomRes(lat, lon), late: clamp((SEOUL - lat) * 3, -6, 14) });

/** The day in Seoul when plants look as they do at the place on `day` */
export function seoulDay(day, { early, late }) {
  if (day < SUMMER) return day + early * clamp((SUMMER - day) / (SUMMER - SPRING), 0, 1);
  return day - late * clamp((day - LATE) / (AUTUMN - LATE), 0, 1);
}

/** Share of its flowers that are open, 0 to 1. A span that ends with the year goes on after it */
export function flowering({ bloom }, day) {
  let best = 0;
  for (const [a, b] of bloom) {
    const rise = a === 0 ? 1 : (day - a) / RAMP;
    const fall = b >= 364 ? 1 : (b - day) / RAMP;
    if (day >= a && day <= b) best = max(best, clamp(min(rise, fall), .2, 1));
  }
  return best;
}

/** 'bare', 'new', 'green' or 'turned' */
export function leaves(plant, day) {
  if (plant.ever) return 'green';
  if (plant.up) return day < plant.up[0] || day > plant.up[1] ? 'bare' : day < plant.up[0] + 14 ? 'new' : 'green';
  if (day < LEAVES[0] || day > TURN[2]) return 'bare';
  if (day < LEAVES[1]) return 'new';
  return day >= (TURN[0] + TURN[1]) / 2 ? 'turned' : 'green';
}

export const fruiting = ({ fruit }, day) => !!fruit && fruit.slice(1).some(([a, b]) => day >= a && day <= b);

/** How a plant looks on a day of its place: { leaf, open: 0 to 3, fruit } */
export function lookOf(id, day, shift, glass = false) {
  const plant = PLANTS[id];
  const at = glass ? day : seoulDay(day, shift);
  return { leaf: glass ? 'green' : leaves(plant, at), open: Math.ceil(flowering(plant, at) * 3), fruit: fruiting(plant, at) };
}

/** A short word for the looks of several plants: the bed is built anew when it changes */
export const wordOf = looks => looks.map(l => `${l.leaf[0]}${l.open}${l.fruit ? 'f' : ''}`).join('.');
const NAMES = { b: 'bare', n: 'new', g: 'green', t: 'turned' };
export const looksOf = word => word.split('.').map(w => ({ leaf: NAMES[w[0]], open: +w[1], fruit: w.endsWith('f') }));

/** Straw round the trunks and over the roses: put on from the middle of October, burnt or taken off in early March (ESTIMATED, the usual dates of city parks) */
export const wrapped = (day, { early, late }) => day >= on(11, 10) + floor(late) || day <= on(3, 5) - floor(early / 2);
