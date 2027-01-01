// What stands in greenhouse parks, farmyards and fish farms: rows of public/data/grounds/farms_*.bin, shared by scripts/bake-grounds-farms.mjs and the game.
//   Things are rows of ../pits/rows.js: kind, yaw, look, sizes, notes. A pond has its outline: kind, look, number of aerators, points.
//   MEASURED (OpenStreetMap through Overture, ODbL): the outline of the farm that a thing stands in, and the outline of a pond. ESTIMATED: the rest.
//   Sizes of the houses: standards.js. Sheds, stores and machines are ESTIMATED as those of the usual ones, the sources are named where they are drawn.
import { packPoints, unpackPoints } from '../format.js';
import { codec } from '../pits/rows.js';
import { hash } from '../../nature/kit.js';
import { SINGLE, SPAN } from './standards.js';

const fixed = (w, d) => () => [w, d];
const both = ({ long, wide }) => [long, wide];
const area = { sizes: ['long', 'wide'], box: both };

export const CROPS = ['none', 'strawberry', 'melon', 'tomato', 'cucumber', 'pepper', 'lettuce', 'watermelon', 'perilla', 'flowers', 'seedlings'];

// the order is part of the format: new ones go to the end
export const KINDS = {
  // greenhouse parks. u runs along the ridge
  tunnel: { sizes: ['long'], notes: ['std', 'crop'], box: ({ long, std }) => [long, SINGLE[std].w] },
  multi: { sizes: ['long'], notes: ['spans', 'std', 'crop'], box: ({ long, spans }) => [long, spans * SPAN] },
  glass: { ...area, notes: ['crop'] },
  tank: { box: fixed(2.8, 2.8) },       // water for the drip lines
  heater: { box: fixed(5.2, 2.8) },     // hot air heater in its hut with the tank for its fuel
  crates: { box: fixed(3.2, 1.8) },
  rolls: { box: fixed(3.6, 1.8) },      // film and quilts, pipes for hoops
  stall: { box: fixed(7, 4.6) },        // where one comes to pick strawberries
  // farmyards
  cowshed: { ...area, notes: ['herd'] }, // u along the rails. herd: 0 none, 1 beef cattle, 2 dairy cows
  pighouse: area,
  henhouse: area,
  manure: area,                         // open to the front
  machines: area,                       // shed for tractor and implements, open to the front
  bin: { box: fixed(3, 3.4) },          // feed bin on legs
  bales: { notes: ['count'], box: fixed(7.2, 3.2) },
  silage: { sizes: ['long'], box: ({ long }) => [long, 2.8] }, // bag of silage on the ground
  mixer: { box: fixed(2.5, 5.6) },      // cart that mixes the feed
  tractor: { box: fixed(2.1, 3.9) },
  drying: area,                         // concrete floor to dry on
  kennel: { box: fixed(1.6, 2.6) },
  // fish farms
  tanks: { sizes: ['long'], notes: ['rows'], box: ({ long, rows }) => [long, rows * 10 + 1.4] }, // round tanks under a black shade net
  feedhut: { box: fixed(4.4, 3.4) },
  pump: { box: fixed(2.4, 1.8) },
};
const things = codec(KINDS);
export const { boxOf } = things;
export const NAMES = [...things.names, 'pond'];
const POND = things.names.length;
/** Seen over the fields from far. The rest is only built near by */
export const TALL = new Set(['tunnel', 'multi', 'glass', 'cowshed', 'pighouse', 'henhouse', 'manure', 'machines', 'tanks', 'pond']);
export const HOUSES = new Set(['tunnel', 'multi', 'glass']);
export const BANK = 1.4; // metres that the bank of a pond reaches out of its outline

export function pack(site) {
  if (site.kind !== 'pond') return things.pack(site);
  return [POND, site.look, site.wheels, ...packPoints(site.ring, site.x, site.z)];
}

/** A site from a row. P: outline of a pond in the frame of the site, which is that of the world */
export function unpack(row, x, z) {
  if (row[2] !== POND) return things.unpack(row, x, z);
  const P = unpackPoints(row, 5, (row.length - 5) / 2, x, z).map(p => [p[0] - x, p[1] - z]);
  return {
    kind: 'pond', x, z, yaw: 0, look: row[3], wheels: row[4], P, r: Math.max(...P.map(p => Math.hypot(...p))) + BANK,
    seed: Math.floor(hash(Math.round(x * 10), Math.round(z * 10), 57) * 1e6), k: `pond${Math.round(x * 10)},${Math.round(z * 10)}`,
  };
}
