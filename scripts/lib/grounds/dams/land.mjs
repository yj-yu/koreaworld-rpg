// The ground and the water of the running game round a mapped dam, worked out offline for the bake, the tests and pictures: the measured heights
// (data/grounds/dam-relief.json.gz) with the waters of the map laid into them by the rules of public/app-ext/korea-stream.js. Left out of those rules, because they
// change little beside a dam: the smoothing of river banks, streams dug below their banks, building mounds taken off.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { reliefOf } from '../pits/relief.mjs';
import { inside } from '../shapes.mjs';
import { readWaters } from './waters.mjs';

const FILE = new URL('../../../../data/grounds/dam-relief.json.gz', import.meta.url);
const CELL = 10; // metres between two heights of the game
const LAKES = new Set(['lake', 'pond', 'reservoir', 'basin']);
const SEAS = new Set(['ocean', 'sea', 'bay', 'strait']);
const SIDES = [[4.8, 0], [-4.8, 0], [0, 4.8], [0, -4.8]];
const CORNERS = [[4.2, 4.2], [-4.2, 4.2], [4.2, -4.2], [-4.2, -4.2]];
const ROUND = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];

let relief = null;
let waters = null;

const within = (x, z, pieces) => pieces.some(([outer, ...holes]) => inside(x, z, outer) && !holes.some(h => inside(x, z, h)));

/**
 * The land round the dam with this id, or null without heights: { H(x, z), cover(x, z), raw(x, z), lakes, name, area }
 *   raw: height as measured    lakes: [{ name, area, level, has(x, z) }], the largest first    seas, rivers: the same without a level
 */
export function landOf(id) {
  relief ||= JSON.parse(gunzipSync(readFileSync(FILE)));
  waters ||= readWaters();
  const heights = reliefOf(id, relief);
  if (!heights) return null;
  const all = waters[id].waters.map((w, i) => ({ kind: w.kind, name: w.name, area: w.area, level: relief.levels[id][i], has: (x, z) => within(x, z, w.pieces) }));
  const lakes = all.filter(w => LAKES.has(w.kind));
  const seas = all.filter(w => SEAS.has(w.kind));
  const rivers = all.filter(w => !LAKES.has(w.kind) && !SEAS.has(w.kind));
  const raw = (x, z) => heights.at(x, z);

  /** What the water pass makes of a point of the grid: { y, wet, lake: level of a lake there } */
  const flooded = cached((i, j) => {
    const [x, z] = [i * CELL, j * CELL];
    const y = Math.max(0, raw(x, z));
    let out = { y, wet: false, lake: null, shore: false };
    for (const w of lakes) {
      if (w.has(x, z)) return { y: w.level - 1.15, wet: true, lake: w.level };
      const hits = SIDES.filter(([a, b]) => w.has(x + a, z + b)).length;
      if (hits > 1) return { y: w.level - .65, wet: true, lake: w.level };
      if (hits || CORNERS.some(([a, b]) => w.has(x + a, z + b))) out = { y: Math.min(Math.max(y, w.level + .25), w.level + .65), wet: false, lake: null, shore: true };
    }
    if (out.shore) return out;
    if (seas.some(w => w.has(x, z))) return { y: 0, wet: true, lake: null };
    if (rivers.some(w => w.has(x, z))) return { y: Math.max(0, y - 1.1), wet: true, lake: null };
    return out;
  });
  const cell = cached((i, j) => {
    const c = flooded(i, j);
    if (c.wet) return c;
    const level = Math.max(...ROUND.map(([a, b]) => flooded(i + a, j + b).lake ?? -Infinity));
    if (level === -Infinity) return c;
    if (c.y < level + .35 && level - c.y < 32) return { ...c, y: level + .35 };
    if (!c.shore && c.y > level + 2.6) return { ...c, y: level + 2.6 + (c.y - level - 2.6) * .35 };
    return c;
  });
  return {
    name: waters[id].name, area: waters[id].area, lakes, seas, rivers, raw,
    H(x, z) {
      const [i, j] = [Math.floor(x / CELL), Math.floor(z / CELL)];
      const [a, b] = [x / CELL - i, z / CELL - j];
      const y = (p, q) => cell(i + p, j + q).y;
      return (y(0, 0) * (1 - a) + y(1, 0) * a) * (1 - b) + (y(0, 1) * (1 - a) + y(1, 1) * a) * b;
    },
    cover: (x, z) => (cell(Math.round(x / CELL), Math.round(z / CELL)).wet ? 3 : 11),
  };
}

function cached(make) {
  const known = new Map();
  return (i, j) => {
    const k = i + ',' + j;
    if (!known.has(k)) known.set(k, make(i, j));
    return known.get(k);
  };
}
