// The 40 m land cover of the game (public/korea/lc_*.bin, ESA WorldCover 2021, CC BY 4.0) for the bakes of the beaches.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '../../..');
export const CELL = 40;
export const SAND = 12;
export const SEA = 100; // open sea, told from rivers and lakes by the sea bit of the file
const WATER = 13;
const NONE = 255;
const SIDE = 400;
const HEAD = 8;

export const ORIGIN = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
export const toXZ = (lat, lon) => [(lon - ORIGIN.lon) * ORIGIN.kx, -(lat - ORIGIN.lat) * ORIGIN.kz];

const tiles = new Map();
function tile(gx, gz) {
  const k = gx + '_' + gz;
  if (!tiles.has(k)) {
    const f = path.join(ROOT, `public/korea/lc_${k}.bin`);
    tiles.set(k, fs.existsSync(f) ? zlib.inflateRawSync(fs.readFileSync(f)) : null);
  }
  return tiles.get(k);
}

/** Class of the cell (i, j), counted in cells from the origin of the game: SEA, or the class of the file, or -1 off the map */
export function classOf(i, j) {
  const gx = Math.floor(i / SIDE);
  const gz = Math.floor(j / SIDE);
  const t = tile(gx, gz);
  if (!t) return -1;
  const k = (j - gz * SIDE) * SIDE + i - gx * SIDE;
  const c = t[HEAD + k];
  if (c !== WATER && c !== NONE) return c;
  const bits = HEAD + SIDE * SIDE;
  return t.length > bits && t[bits + (k >> 3)] & (1 << (k & 7)) ? SEA : WATER;
}
export const classAt = (x, z) => classOf(Math.floor(x / CELL), Math.floor(z / CELL));
