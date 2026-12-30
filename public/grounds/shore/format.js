// Rows of public/data/grounds/shore_*.bin, written by scripts/bake-grounds-shore.mjs. After the middle (../format.js) comes the kind, then
//   a run (RUNS): look, notes (sum of NOTE), faces on the left and right (FACES), water in decimetres over the sea, then for every station the differences to the one before of
//     its left and right edge and of its top in decimetres, and after each but the first the marks of the stretch that ends there (sum of OPEN)
//   a thing (THINGS): look, yaw in steps, length, width and top in decimetres, water
// MEASURED (OpenStreetMap through Overture, ODbL): the outline of every pier, breakwater and quay, and that it floats where the map says so. ESTIMATED: all heights, how a
// breakwater is built, which side has armour units, what lies between a line of the map and the water, lights, boats, gangways.
import { packPoints } from '../format.js';
import { STEPS, toSteps } from '../golf/format.js';

const TURN = 2 * Math.PI / STEPS;

export const RUNS = [
  'units',    // rubble mound with a concrete cap, armour units towards the open water
  'stone',    // rubble mound of stones with a cap
  'groyne',   // stones alone, low
  'detached', // armour units alone, off the shore
  'caisson',  // upright concrete boxes, set side by side
  'quay',     // upright walls, for boats to lie at
  'deck',     // a light deck on piles
  'trestle',  // a heavy one of concrete
  'float',    // pontoons
];
export const THINGS = ['light', 'boat', 'gangway'];
const KINDS = [...RUNS, ...THINGS];
export const FACES = ['none', 'wall', 'stone', 'units'];
export const NOTE = {
  bare: 1,    // the game has a road, a building or ground of its own on it: only its edges are built
  head: 2,    // the end of the run stands free in the water
  tail: 4,    // and so does its beginning
  left: 8,    // a parapet on the left
  right: 16,  // or on the right
  width: 32,  // the map has a line: the width is ESTIMATED
  river: 64,  // in fresh water
};
export const OPEN = { left: 1, right: 2 }; // no face there: something joins it, or there is land

/** Metres from the edge of the map at the water to the edge of the crown, over a slope of 1 to SLOPE. The crown keeps CROWN metres where it can */
export const SLOPE = 1.5;
const CROWN = 2.6;
export const SLOPED = new Set(['stone', 'units']);

/** How far the crown stands back on both sides at a station: [left, right] */
export function setback(site, i) {
  const s = site.stations[i];
  const width = Math.hypot(s[0] - s[2], s[1] - s[3]);
  const want = site.faces.map(f => (SLOPED.has(f) ? SLOPE * Math.max(0, s[4] - site.water) : 0));
  const all = want[0] + want[1];
  const room = Math.max(0, width - Math.min(CROWN, width * .6));
  return all > room ? want.map(w => w * room / all) : want;
}

const dm = v => Math.round(v * 10);

/** run: { kind, look, notes, faces: [left, right], water, stations: [[lx, lz, rx, rz, top] ...], open: [marks of each stretch] } in metres of the world -> { x, z, row } */
export function packRun({ kind, look, notes, faces, water, stations, open }) {
  const [xs, zs] = [0, 1].map(k => stations.flatMap(s => [s[k], s[k + 2]]));
  const [x, z] = [xs, zs].map(v => dm((Math.min(...v) + Math.max(...v)) / 2) / 10);
  const row = [KINDS.indexOf(kind), look, notes, ...faces.map(f => FACES.indexOf(f)), dm(water)];
  const [left, right] = [0, 2].map(k => packPoints(stations.map(s => [s[k], s[k + 1]]), x, z));
  let top = dm(water);
  stations.forEach((s, i) => {
    row.push(left[2 * i], left[2 * i + 1], right[2 * i], right[2 * i + 1], dm(s[4]) - top);
    top = dm(s[4]);
    if (i) row.push(open[i - 1]);
  });
  return { x, z, row };
}

export const packThing = ({ kind, x, z, yaw = 0, long = 0, wide = 0, top, water, look }) => ({ x, z, row: [KINDS.indexOf(kind), look, toSteps(yaw), dm(long), dm(wide), dm(top), dm(water)] });

const FIRST = 8; // place of the first station in a row

export function decode(row, x, z) {
  const kind = KINDS[row[2]];
  const site = { kind, x, z, look: row[3], k: `${dm(x)},${dm(z)},${row[2]}` };
  if (THINGS.includes(kind)) {
    const [yaw, long, wide, top, water] = row.slice(4);
    Object.assign(site, { yaw: yaw * TURN, long: long / 10, wide: wide / 10, top: top / 10, water: water / 10 });
    site.r = kind === 'light' ? 3 : Math.hypot(site.long, site.wide) / 2 + 1;
    return site;
  }
  const stations = [];
  const open = [];
  const at = [dm(x), dm(z), dm(x), dm(z), row[7]];
  for (let q = FIRST; q < row.length; q += 5) {
    for (let k = 0; k < 5; k++) at[k] += row[q + k];
    if (stations.length) open.push(row[q++ + 5]);
    stations.push(at.map(v => v / 10));
  }
  Object.assign(site, { notes: row[4], faces: [FACES[row[5]], FACES[row[6]]], water: row[7] / 10, stations, open, yaw: 0 });
  site.k += ',' + stations.length;
  site.r = Math.max(...stations.flatMap(s => [Math.hypot(s[0] - x, s[1] - z), Math.hypot(s[2] - x, s[3] - z)])) + 6;
  return site;
}
