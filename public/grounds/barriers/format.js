// What a wall or fence of public/data/grounds/barriers_*.bin is. A row holds, after its middle (../format.js),
//   kind, notes (sum of NOTE), height in decimetres, width in decimetres or 0 for the usual one, look (0 to 15, the same for a whole line, for its colours),
//   then its points as differences.
// MEASURED: the line, from OpenStreetMap. The kind and the height are measured only where NOTE says nothing else; most are ESTIMATED from what stands there.
import { packPoints, unpackPoints } from '../format.js';

export const NOTE = {
  kind: 1,   // the kind is ESTIMATED from the setting
  height: 2, // the height is the usual one of the kind, ESTIMATED
  start: 4,  // the line begins at an opening
  end: 8,    // and ends at one
};

/**
 * name, usual height and width in metres. All heights are ESTIMATED typical ones. The width of block walls is that of a KS F 4002 concrete block
 * (150 mm) with its render, of brick walls one brick of KS L 4201 (190 mm).
 */
export const KINDS = [
  { name: 'block', high: 1.6, wide: .19 },
  { name: 'brick', high: 1.6, wide: .22 },
  { name: 'stone', high: 1.4, wide: .45 },
  { name: 'basalt', high: 1.2, wide: .5 },
  { name: 'concrete', high: 1.8, wide: .2 },
  { name: 'picket', high: 1.4, wide: .06 },
  { name: 'low', high: .9, wide: .06 },     // the low picket fence round the green of an apartment estate
  { name: 'mesh', high: 1.8, wide: .06 },   // green welded mesh
  { name: 'chain', high: 1.8, wide: .06 },  // chain link
  { name: 'wire', high: 1.2, wide: .06 },   // strands between the posts of a field
  { name: 'wood', high: 1.1, wide: .1 },
  { name: 'hedge', high: 1, wide: .7 },
  { name: 'retaining', high: 1.2, wide: .4 },
  { name: 'gabion', high: 1.5, wide: 1 },
  { name: 'rail', high: .75, wide: .1 },    // steel beam beside a road
  { name: 'noise', high: 4, wide: .16 },    // panels between steel posts beside a road or railway
  { name: 'rampart', high: 3, wide: 1.6 },  // old town and fortress walls
];

export const kindOf = name => KINDS.findIndex(k => k.name === name);
const FIRST = 7; // place of the first point in a row, after the middle and five numbers

/** The numbers of a row after its middle x, z */
export function packBarrier({ kind, notes, high, wide = 0, look, points }, x, z) {
  return [kind, notes, Math.round(high * 10), Math.round(wide * 10), look, ...packPoints(points, x, z)];
}

/** A site of the store (../store.js) from a row. A tile holds up to some thousand, of which few come near: points and key wait until they are asked for */
class Barrier {
  #deltas;
  #points;
  #key;

  constructor(row, x, z) {
    // The square index reads every piece into the same scratch row.
    // Keep only this line's deltas until someone asks for the geometry.
    this.#deltas = row.slice(FIRST);
    this.x = x;
    this.z = z;
    [this.notes, this.look, this.high] = [row[3], row[6], row[4] / 10];
    this.name = KINDS[row[2]].name;
    this.wide = row[5] / 10 || KINDS[row[2]].wide;
    // the circle holds the whole piece
    let [u, v, far] = [0, 0, 0];
    for (let i = FIRST; i < row.length; i += 2) {
      u += row[i];
      v += row[i + 1];
      far = Math.max(far, u * u + v * v);
    }
    this.r = Math.sqrt(far) / 10 + this.wide / 2 + .4;
  }

  /** [[x, z] ...] in metres */
  get points() {
    if (!this.#points) {
      this.#points = unpackPoints(this.#deltas, 0, this.#deltas.length / 2, this.x, this.z);
      this.#deltas = null;
    }
    return this.#points;
  }

  get k() {
    return this.#key ||= [this.points[0], this.points.at(-1)].flat().map(v => Math.round(v * 10)).join();
  }
}

// At least two complete points after the header.
export const validBarrier = row => row.length >= FIRST + 4 && (row.length - FIRST) % 2 === 0 && !!KINDS[row[2]];
export const decodeBarrier = (row, x, z) => new Barrier(row, x, z);
