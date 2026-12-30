// What stands on the grounds of schools, kindergartens, universities, hospitals and religious places: the kinds of a row of public/data/grounds/campuses_*.bin
// (../pits/rows.js), and the sizes both the bake and the game need. +x of a thing is its width, +z the way it faces; a gate faces out to the street.
// MEASURED (OpenStreetMap through Overture, ODbL): the outline of the grounds, the level of a school, religion and denomination, whether a hospital takes emergencies.
// ESTIMATED: what stands in it and where, all sizes that name no source.
import { codec } from '../pits/rows.js';

export const LEVEL = { none: 0, elementary: 1, middle: 2, high: 3, kindergarten: 4, university: 5, hospital: 6, religious: 7 };
/** What a name plate says: the kind of school, never a name. */
export const PLATE = { 1: '초등학교', 2: '중학교', 3: '고등학교', 4: '유치원', 6: '병원' };
export const PIER = .7;    // metres of a gate pillar
export const POLES = 1.6;  // metres between two flagpoles
export const STALL = [2.5, 5]; // a parking place: 주차장법 시행규칙, article 3
export const TREES = ['zelk', 'pine', 'gink']; // the crowns that the game has (public/nature/index.js, out.crown)

const fixed = (w, d) => () => [w, d];
const area = ({ long, wide }) => [long, wide];
const along = d => ({ long }) => [long, d];

export const KINDS = {
  // the way in. through: a road of the game runs on behind it, so that it is never shut
  slide: { sizes: ['wide'], notes: ['level', 'side', 'through'], box: ({ wide }) => [2 * wide + 3.4, 1.6] }, // side: 0 or 1, to which hand the leaf runs
  leaves: { sizes: ['wide'], notes: ['level', 'through'], box: ({ wide }) => [wide + 2 * PIER + .4, wide + 1] },
  portal: { sizes: ['wide'], notes: ['level'], box: ({ wide }) => [wide + 9, 2] }, // two towers with low walls beside them, without a leaf
  booth: { box: fixed(3, 2.6) },
  path: { sizes: ['long', 'wide'], notes: ['paving'], box: area },
  // green
  row: { sizes: ['long'], notes: ['count', 'tree'], box: ({ long }) => [long + 2, 2] }, // trees at even distances
  bed: { sizes: ['long'], box: along(1.3) },
  pots: { sizes: ['long'], box: along(.8) },
  crop: { sizes: ['long', 'wide'], box: area },
  pond: { box: fixed(5.4, 4) },
  lawn: { sizes: ['long', 'wide'], box: area },
  // school yard
  poles: { box: fixed(2 * POLES + 1.2, 1.4) },
  platform: { notes: ['roof'], box: fixed(8.4, 4.4) },
  weather: { box: fixed(3, 3) },
  class: { box: fixed(6.4, 5.6) },
  shed: { box: fixed(5.2, 2.6) },
  rack: { sizes: ['wide'], box: ({ wide }) => [wide, 2] },
  shelter: { box: fixed(3.4, 1.8) },
  reader: { box: fixed(1.4, 1.4) },
  stone: { box: fixed(2.4, 1.2) },
  board: { box: fixed(2.2, .5) },
  bench: { box: fixed(1.9, .8) },
  lamp: { box: fixed(.6, .6) },
  // kindergarten
  fence: { sizes: ['long'], box: along(.24) },
  play: { notes: ['toy'], box: fixed(4, 3.4) },
  bus: { box: fixed(2.4, 6.8) },
  // hospital
  canopy: { box: fixed(9, 6.4) },
  ambulance: { box: fixed(2.3, 5.8) },
  bay: { notes: ['count', 'use'], box: ({ count }) => [count * STALL[0] + .3, STALL[1] + .4] }, // use: 0 cars, 1 ambulances, 2 taxis
  rank: { box: fixed(.8, .4) },
  oxygen: { box: fixed(5, 4) },
  shade: { box: fixed(4.2, 3.2) },
  quiet: { box: fixed(.7, .3) },
  // religious places
  tower: { notes: ['cross'], box: fixed(2.6, 2.6) }, // cross: 1 if the bake finds none on a building there
  grotto: { box: fixed(4, 3) },
  crib: { box: fixed(3.4, 2.6) },
  lantern: { box: fixed(1.3, 1.3) },
  pagoda: { box: fixed(2.6, 2.6) },
  basin: { box: fixed(2.4, 1.5) },
  strings: { sizes: ['long', 'wide'], box: area },
};
const { names, boxOf, pack, unpack: read } = codec(KINDS);
export { names as NAMES, boxOf, pack };

/** The leaf that slides reaches farther to one side than the ground it takes to both */
export function unpack(row, x, z) {
  const site = read(row, x, z);
  if (site.kind === 'slide') site.r = 1.5 * site.wide + .6;
  return site;
}

/** Surfaces that people walk over: they take ground, and nothing of them stands in the way */
export const FLAT = new Set(['path', 'bay', 'lawn', 'strings']);

/** Along u: where the trees of a row stand */
export const treesOf = ({ long, count }) => Array.from({ length: count }, (_, i) => (count > 1 ? (i / (count - 1) - .5) * long : 0));
