// Ground classes read off Sentinel-2 pictures on a 10 m grid (public/korea/sg_*.bin, scripts/build-korea-school-grounds.py): what the game paints on built-up ground.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIR = path.resolve(import.meta.dirname, '../../public/korea');
const [CELL, SIDE, HEAD] = [10, 1600, 8];
const tiles = new Map();

/** Class at a place, 0 where the picture says nothing. The game looks at the nearest corner of its grid */
export function satelliteAt(x, z) {
  const [i, j] = [Math.round(x / CELL), Math.round(z / CELL)];
  const [gx, gz] = [Math.floor(i / SIDE), Math.floor(j / SIDE)];
  const k = `sg_${gx}_${gz}.bin`;
  if (!tiles.has(k)) tiles.set(k, fs.existsSync(path.join(DIR, k)) ? zlib.inflateRawSync(fs.readFileSync(path.join(DIR, k))) : null);
  return tiles.get(k)?.[HEAD + (j - gz * SIDE) * SIDE + i - gx * SIDE] || 0;
}

const NOT = new Set([1, 2, 3, 5, 7, 10]); // school yard, turf, plants, running track, stone plaza, group of trees
const MARKED = 20;                        // from here on: a car park with painted stalls
/** Whether the picture shows something there that is no yard of a works */
export const otherUse = (x, z) => { const c = satelliteAt(x, z); return c >= MARKED || NOT.has(c); };
