// What the game has already where a pier or breakwater of the map lies: whole places that are modelled (landmarks, the coast sites, beaches with a jetty of their own,
// berths of car ferries, container quays), and things on it that its deck must not bury (roads, buildings, rails, the finished groups of open grounds).
import { readFileSync } from 'node:fs';
import * as construction from '../../../../public/grounds/construction/format.js';
import { decodeMast } from '../../../../public/grounds/masts/format.js';
import { decodeThing } from '../../../../public/grounds/standing/format.js';
import { SLIPS } from '../../../../public/props/sea-walls.js';
import { cellOf, xz } from '../../korea-cells.mjs';
import { createDrawn, rows } from '../barriers/drawn.mjs';
import { createElsewhere } from '../barriers/elsewhere.mjs';
import { onBuilding, onRail, onRoad } from '../clear.mjs';
import { fromSegment } from '../shapes.mjs';

// models with the shore round them, metres: public/coast/index.js, public/props-ext/{south-coast,east-beaches}.js
const MODELLED = [
  [37.34563, 126.68747, 160], [35.091417, 129.126833, 260], [35.478158253, 129.431013447, 160], [37.33553, 126.69096, 100], [33.49295, 126.966, 60],
  [37.3938862015903, 126.733752629943, 70], [36.89256539, 126.82319996, 200], [37.312811, 126.609269, 150], [34.777924275, 126.3592348, 60], [37.471793, 126.595781, 120],
  [35.84909482, 127.12333331, 200],
  [35.3897, 129.3467, 130], [35.38584, 129.3495, 60], [34.77262, 128.6408, 120], [34.7192, 127.9860, 110], [37.80646, 128.9096, 170],
].map(([lat, lon, r]) => [...xz(lon, lat), r]);
const BERTH = 9;  // metres round the way of a car ferry onto land
const QUAY = 40;  // metres round the edge of a container quay

export function createOthers() {
  const elsewhere = createElsewhere();
  const { quays } = JSON.parse(readFileSync(new URL('../../../../public/props/ports.json', import.meta.url)));
  const things = new Map();
  const put = (x, z, r) => {
    const k = Math.floor(x / 50) + ',' + Math.floor(z / 50);
    if (!things.has(k)) things.set(k, []);
    things.get(k).push([x, z, r]);
  };
  for (const m of rows('masts', decodeMast)) put(m.x, m.z, Math.min(m.r, m.half + 1));
  for (const s of rows('standing', decodeThing)) put(s.x, s.z, Math.min(s.r, 6));
  for (const s of rows('construction', construction.decode)) if (!construction.LINES.has(s.kind)) put(s.x, s.z, Math.min(s.r, 20));
  const drawn = createDrawn();
  return {
    /** Why nothing is built here at all, or null */
    taken(x, z) {
      if (cellOf(Math.floor(x / 500), Math.floor(z / 500)).seoul) return 'tiles of Seoul';
      if (elsewhere(x, z)) return 'landmark';
      if (MODELLED.some(([a, b, r]) => Math.hypot(a - x, b - z) < r)) return 'modelled coast';
      if (SLIPS.some(([a, b]) => Math.hypot(a - x, b - z) < BERTH)) return 'car ferry';
      return quays.some(({ p }) => fromSegment(x, z, [p[0], p[1]], [p[2], p[3]]) < QUAY) ? 'container quay' : null;
    },
    /** Something stands or runs on the ground here: a deck laid over it would bury it */
    busy(x, z, r) {
      if (onRoad(x, z, r, 9) || onBuilding(x, z, r) || onRail(x, z, r + 1.5) || drawn(x, z)) return true;
      const [i, j] = [Math.floor(x / 50), Math.floor(z / 50)];
      for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const [p, q, s] of things.get(a + ',' + b) || []) if (Math.hypot(p - x, q - z) < r + s) return true;
      return false;
    },
  };
}
