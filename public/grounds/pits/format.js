// What stands in quarries, landfills and brownfields: the kinds of a row of public/data/grounds/pits_*.bin (rows.js), shared by the bake and the game.
//   All sizes are ESTIMATED as those of the usual machines and buildings of such places, in metres.
import { codec } from './rows.js';

export const CELL = 20; // metres of a square of rock face, the grid of the heights the bake reads (scripts/fetch-grounds-relief.mjs)
export const HEAP = .75; // height of a heap of crushed stone for each metre of its radius: it comes to rest at some 37 degrees
const fixed = (w, d) => () => [w, d];
const round = ({ size }) => [size * Math.SQRT2, size * Math.SQRT2]; // so that the circle round the box is that of the heap

export const KINDS = {
  // quarry
  face: { notes: ['open'], box: fixed(CELL, CELL) },  // open: sum of 1 << i for the squares round it (ROUND) without a face
  heap: { sizes: ['size'], box: ({ size }) => round({ size: 2 * size }) }, // size: radius, look: grain and colour of the stone
  crusher: { box: fixed(13, 8) },
  screen: { box: fixed(8, 10) },
  belt: { sizes: ['long', 'low', 'high'], box: ({ long }) => [long, 2.6] }, // from low on the left to high on the right
  loader: { box: fixed(3.2, 8.6) },
  dumper: { box: fixed(2.6, 8.7) },                   // the lorry with a tipping body. look & 1: loaded
  blocks: { box: fixed(4.8, 3) },
  cannon: { box: fixed(1.6, 1.6) },                   // sprinkler against dust
  scale: { box: fixed(3.2, 24) },                     // weighbridge with its ramps
  hut: { box: fixed(6.2, 2.6) },
  // landfill
  vent: { box: fixed(1.4, 1.4) },
  flare: { box: fixed(5, 5) },
  pond: { sizes: ['long', 'wide'], box: ({ long, wide }) => [long, wide] },
  compactor: { box: fixed(3.9, 8.2) },
  waste: { sizes: ['size'], box: ({ size }) => round({ size: 2 * size }) },
  net: { sizes: ['long'], box: ({ long }) => [long, .4] },    // fence against litter
  gutter: { sizes: ['long'], box: ({ long }) => [long, 1.2] },
  // brownfield
  weeds: { sizes: ['size'], box: ({ size }) => round({ size: 2 * size }) },
  slab: { sizes: ['long', 'wide'], box: ({ long, wide }) => [long, wide] },
  rubble: { sizes: ['size'], box: ({ size }) => round({ size: 2 * size }) },
  hoarding: { sizes: ['long'], box: ({ long }) => [long, .8] },
};

/** The squares round a square of rock face, in the order of the bits of `open` */
export const ROUND = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];

export const { names: NAMES, boxOf, pack, unpack } = codec(KINDS);
