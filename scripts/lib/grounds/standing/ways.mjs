// The road or path of the map that a thing stands on or beside (data/grounds/standing-ways.json.gz, scripts/fetch-overture-standing-ways.py). Most of them are not
// among the roads of the game. And the long trails of the game (public/data/trails), which nothing may shut.
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodeLine } from '../../../../public/trails/line.js';
import { segD, xz } from '../../korea-cells.mjs';
import { createSquares } from './squares.mjs';

const TRAILS = new URL('../../../../public/data/trails/', import.meta.url);
const ON = .3; // metres from a way within which a thing is a point of it

/** Usual width of the ways of the map by their class, metres. ESTIMATED */
export const WIDE = {
  service: 4, track: 3, residential: 5, living_street: 5, unclassified: 5, tertiary: 7, secondary: 8, primary: 10, trunk: 10, motorway: 8,
  footway: 2, path: 1.6, pedestrian: 4, steps: 1.8, cycleway: 2.6, unknown: 3,
};
export const FOR_WALKERS = new Set(['footway', 'path', 'pedestrian', 'steps', 'cycleway']);

/** of(id): { x, z: from the thing to the nearest point of its way, d: metres to it, on, ux, uz: direction of the way, kind, wide, walk } or null */
export function readWays(group = 'standing') {
  const { classes, rows } = JSON.parse(gunzipSync(readFileSync(new URL(`../../../../data/grounds/${group}-ways.json.gz`, import.meta.url))));
  const by = new Map(rows.map(r => [r[0], r]));
  return id => {
    const row = by.get(id);
    if (!row) return null;
    const [x, z] = [row[1] / 10, row[2] / 10];
    const d = Math.hypot(x, z);
    const t = row[3] * Math.PI / 180;
    const kind = classes[row[4]];
    return { x, z, d, on: d < ON, ux: Math.cos(t), uz: Math.sin(t), kind, wide: WIDE[kind], walk: FOR_WALKERS.has(kind) };
  };
}

/** onTrail(x, z, r): a long trail of the game comes within r metres */
export function readTrails() {
  const squares = createSquares();
  for (const name of readdirSync(TRAILS).filter(n => /^[0-9a-f]+\.json$/.test(n))) {
    for (const { line } of Object.values(JSON.parse(readFileSync(new URL(name, TRAILS))))) {
      if (!line) continue;
      const P = decodeLine(line).map(([lon, lat]) => xz(lon, lat));
      for (let i = 1; i < P.length; i++) {
        const [[ax, az], [bx, bz]] = [P[i - 1], P[i]];
        squares.put([ax, az, bx, bz], Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz));
      }
    }
  }
  return (x, z, r) => [...squares.near(x, z, r)].some(q => segD(x, z, ...q) < r);
}
