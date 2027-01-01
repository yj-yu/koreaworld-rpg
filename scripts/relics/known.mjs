// What the game has already: registered heritage (public/data/heritage-kr), buildings with a model of their own and the landmarks named on the map.
import fs from 'node:fs';
import path from 'node:path';
import { xz } from '../lib/korea-cells.mjs';

const DATA = path.resolve(import.meta.dirname, '../../public/data');
const read = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
export const APART = 400; // metres a new thing keeps from all of these

let list = null;
/** [x, z] of everything known */
export function known() {
  if (list) return list;
  const { tile, s } = read('heritage-kr/index.json');
  list = s.flatMap(key => {
    const [i, j] = key.split('_').map(Number);
    return read(`heritage-kr/s_${key}.json`).map(([, x, z]) => [i * tile + x, j * tile + z]);
  });
  for (const l of read('world-static.json').heroLandmarks) if (l.kr) list.push(xz(l.lon, l.lat));
  for (const [, type, x, z] of read('regional-names.json').names) if (type === 'l') list.push([x, z]);
  return list;
}

export const nearKnown = (x, z, r = APART) => known().some(([a, b]) => Math.hypot(a - x, b - z) < r);
