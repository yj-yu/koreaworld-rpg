// What stands in the yards of factories: the kinds of a row of public/data/grounds/factories_*.bin (../pits/rows.js), shared by the bake and the game.
//   Everything a yard holds is a row of its own, so that the nearest things are drawn first and a large district needs no list of its parts.
//   +v of a thing (countryside/hill/frame.js) is its front: the lane that a lorry or fork lift truck comes to it by. box: metres along u and v.
// Standards
//   Containers: ISO 668, 40 ft 12.192 m and 20 ft 6.058 m long, 2.438 m wide, 2.591 m high.
//   Pallets: KS standard pallet T-11, 1,100 by 1,100 mm.
//   Lorries: Rules on the Performance and Standards of Motor Vehicles (자동차 및 자동차부품의 성능과 기준에 관한 규칙), article 4: 2.5 m wide, 4 m high and, for a
//     tractor with its semi-trailer, 16.7 m long at most.
// ESTIMATED: all other sizes, as those of the usual things of such yards.
import { hash } from '../../nature/kit.js';
import { codec } from '../pits/rows.js';

const fixed = (w, d) => () => [w, d];
const lying = ({ long, wide }) => [long, wide];

export const ISO = { 40: 12.192, 20: 6.058, wide: 2.438, high: 2.591 };
export const PALLET = 1.1;
export const SPOT = 1.3;    // metres from pallet to pallet
export const BAY = 4.2;     // metres from door to door of a dock
export const STALL = [2.5, 5.2]; // metres a finished car takes in its row
export const BUNKER = 6;    // metres of one bay for loose material
export const CELL = 3.6;    // metres of one cell of a cooling tower
export const BAG = 2.4;     // metres of one chamber of a dust filter

/** Lorries by their type: length with the tractor, and without it where the trailer is left at the dock */
export const LORRIES = [
  { name: 'van', long: 16.7, alone: 13.6 },
  { name: 'box', long: 16.7, alone: 12.6 },  // skeletal trailer with a 40 ft container
  { name: 'flat', long: 16.7, alone: 13 },   // flat bed with a load of the place
  { name: 'tank', long: 15.6, alone: 12 },
  { name: 'rigid', long: 10.2, alone: 0 },   // lorry of 11 tonnes with a wing body
];

export const KINDS = {
  // at the gate
  hut: { notes: ['shift'], box: fixed(3.4, 2.6) },
  arm: { sizes: ['long'], box: ({ long }) => [long + 1.2, .8] },    // barrier across the drive, open in working hours
  portal: { sizes: ['long'], box: ({ long }) => [long + .6, .6] },  // height frame
  stone: { box: fixed(3.8, 1.2) },                   // sign stone, nothing is written on it
  fence: { sizes: ['long', 'high'], notes: ['form'], box: ({ long }) => [long, .4] },
  green: { sizes: ['long', 'wide'], notes: ['trees'], box: lying },
  bikes: { notes: ['n'], box: fixed(4.2, 2.2) },
  shelter: { box: fixed(3.2, 2.2) },                 // where people smoke
  // at the halls
  dock: { notes: ['bays', 'shift'], box: ({ bays }) => [bays * BAY, 1.8] },
  lorry: { notes: ['type', 'shift', 'load'], box: ({ type }) => [2.8, LORRIES[type].long] },
  forklift: { box: fixed(1.5, 3.4) },
  hose: { box: fixed(1.8, .9) },
  pen: { box: fixed(6.4, 5) },                       // transformer behind a fence
  lamp: { notes: ['shift'], box: fixed(.9, .9) },
  filter: { sizes: ['high'], notes: ['n'], box: ({ n }) => [n * BAG + 3, 3.4] },
  cooler: { notes: ['n'], box: ({ n }) => [n * CELL + .6, CELL + .6] },
  cyclone: { box: fixed(3.8, 2.8) },
  flue: { sizes: ['high'], box: fixed(2.2, 2.2) },
  // stores
  boxes: { notes: ['feet', 'rows', 'tiers'], box: ({ feet, rows }) => [ISO[feet] + .4, rows * (ISO.wide + .16) + .3] },
  goods: { notes: ['load', 'nx', 'nz', 'tiers'], box: ({ nx, nz }) => [nx * SPOT, nz * SPOT] },
  coils: { notes: ['n'], box: ({ n }) => [n * 1.62, 1.8] },
  steel: { notes: ['load'], box: fixed(12.4, 3.2) }, // load: plates, bars, pipes, beams
  turnings: { box: fixed(3, 1.8) },
  bales: { box: fixed(3.6, 1.6) },
  scrap: { sizes: ['long', 'wide'], box: lying },
  grab: { box: fixed(3.4, 9) },                      // material handler with its grab
  logs: { sizes: ['long'], box: ({ long }) => [long, 4.4] },
  bunker: { notes: ['n', 'load'], box: ({ n }) => [n * BUNKER + .4, 6.4] },
  cars: { notes: ['nx', 'nz'], box: ({ nx, nz }) => [nx * STALL[0], nz * STALL[1]] },
  part: { notes: ['form'], box: fixed(11, 8) },      // hull block on its supports, or a piece of a large machine
  // seen from far
  gantry: { sizes: ['span', 'long', 'high'], box: ({ span, long }) => [span + 2.6, long] },
  silos: { sizes: ['size', 'high'], notes: ['n'], box: ({ size, n }) => [n * (2 * size + .5), 2 * size + 1.4] },
  columns: { sizes: ['high'], notes: ['n'], box: ({ n }) => [n * 4.4 + 1.2, 6] },
  rack: { sizes: ['long'], box: ({ long }) => [long, 5] }, // pipes on frames
};
export const LOADS = ['film', 'carton', 'bags', 'drums', 'empty', 'boards'];
export const METAL = ['plates', 'bars', 'pipes', 'beams'];
export const FORMS = ['chain', 'mesh', 'block', 'sheets'];
export const LOOSE = ['sand', 'stone', 'coal', 'chips', 'cullet'];

/** Seen from far: these belong to skyline.js, all others to theme.js */
export const TALL = new Set(['gantry', 'silos', 'columns', 'rack', 'filter', 'flue', 'cooler']);
/** Lorries and fork lift trucks pass under these, and other things stand below them */
export const OVER = new Set(['arm', 'portal', 'gantry']);

export const { names: NAMES, boxOf, pack, unpack } = codec(KINDS);

const LISTS = NAMES.map(kind => ({ kind, sizes: KINDS[kind].sizes || [], notes: KINDS[kind].notes || [], box: KINDS[kind].box }));
/**
 * A row as the store keeps it: what unpack() gives without key, seed and piece. A tile of a great district holds some 16,000 things of which few come near, so those wait for
 * finish(), which the site modules call for what they list
 */
export function decode(row, x, z) {
  const { kind, sizes, notes, box } = LISTS[row[2]];
  const site = { kind, x, z, yaw: row[3] / 1000, look: row[4], r: 0, k: '' };
  let at = 5;
  for (const name of sizes) site[name] = row[at++] / 10;
  for (const name of notes) site[name] = row[at++];
  const [w, d] = box(site);
  site.r = Math.sqrt(w * w + d * d) / 2;
  return site;
}
export function finish(site) {
  if (site.k) return site;
  const [w, d] = boxOf(site);
  const [a, b] = [site.x, site.z].map(v => Math.round(v * 10));
  return Object.assign(site, { seed: Math.floor(hash(a, b, 57) * 1e6), k: `${site.kind}${a},${b}`, piece: { shape: site.kind, w, d } });
}
