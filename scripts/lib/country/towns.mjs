// Which town (eup, myeon, dong) a place belongs to: the nearest of the points in public/data/kr-dong-points.json, an approximation (see `acc` there).
import fs from 'node:fs';
import path from 'node:path';
import { O } from '../korea-cells.mjs';
import { createDongs } from '../../../public/app-ext/kr-dongs.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

/** at(x, z) -> 'sido|county|town' or null outside the country */
export function createTowns() {
  const dongs = createDongs(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/kr-dong-points.json'))));
  return {
    at(x, z) {
      const d = dongs.at(O.lat - z / O.kz, O.lon + x / O.kx);
      return d && [d.sido, d.gu, d.dong].join('|');
    },
  };
}
