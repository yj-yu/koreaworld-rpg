// Whether a mast or tank can stand at its place in the game. Those that a building of the game covers are drawn by it: the tiles hold most tanks and silos
// (scripts/mark-korea-tanks.py, public/props/tanks.js). The large works have theirs from public/data/industry.
import { readFileSync, readdirSync } from 'node:fs';
import { GUYS } from '../../../../public/grounds/masts/format.js';
import { createDrawn } from '../barriers/drawn.mjs';
import { createElsewhere } from '../barriers/elsewhere.mjs';
import { onBuilding, onRail, onRoad } from '../clear.mjs';
import { cellOf } from '../../korea-cells.mjs';

const INDUSTRY = new URL('../../../../public/data/industry/', import.meta.url);
const ROUND = { sphere: 5, tank: 4, dome: 4, stack: 3, column: 4, cooler: 4, block: 4 }; // place of the radius or half length in a row

const works = () => readdirSync(INDUSTRY).flatMap(name => JSON.parse(readFileSync(new URL(name, INDUSTRY))).p.filter(p => ROUND[p[0]]).map(p => [p[1], p[2], p[ROUND[p[0]]] || 5]));

/** Half width and depth on the ground that has to be free */
export function foot({ kind, r, deep, high }) {
  if (kind === 'pole') return [r + .4, r + .4];
  if (kind === 'legs') return [r * .9, r * .9];
  if (kind === 'shaft') return [r * .75, r * .75];
  if (kind === 'dish') return [r * .7, r * .7];
  if (kind === 'lookout') return [r + .4, deep + .4];
  return [r, deep || r];
}

/** Points of a rectangle or circle round a thing */
function* rim(m, a, b, corners = !!m.deep) {
  const [s, c] = [Math.sin(m.yaw), Math.cos(m.yaw)];
  yield [m.x, m.z];
  const n = Math.max(12, Math.ceil(a * 2));
  for (let i = 0; i < n; i++) {
    let [u, v] = [Math.cos(i / n * 2 * Math.PI), Math.sin(i / n * 2 * Math.PI)];
    if (corners) {
      const k = Math.max(Math.abs(u), Math.abs(v));
      [u, v] = [u / k, v / k];
    }
    yield [m.x + c * u * a + s * v * b, m.z - s * u * a + c * v * b];
    if (a > 4) yield [m.x + (c * u * a + s * v * b) / 2, m.z + (c * v * b - s * u * a) / 2];
  }
}

const isBlocked = (x, z) => (onBuilding(x, z) ? 'building' : onRoad(x, z, .3) ? 'road' : onRail(x, z, 3) ? 'rail' : null);

export function createPlaces() {
  const [elsewhere, drawn] = [createElsewhere(), createDrawn()];
  const heavy = works();
  const kept = [];
  /** The game has something at the place, whatever kind it is */
  const taken = (x, z) => {
    if (cellOf(Math.floor(x / 500), Math.floor(z / 500)).seoul) return 'tiles of Seoul';
    if (elsewhere(x, z)) return 'landmark';
    return onBuilding(x, z) ? 'the building stands' : null;
  };
  const why = m => {
    if (heavy.some(([x, z, r]) => Math.hypot(x - m.x, z - m.z) < r + m.r)) return 'large works';
    if (drawn(m.x, m.z)) return 'pitch';
    for (const [x, z] of rim(m, ...foot(m))) {
      const what = isBlocked(x, z);
      if (what) return 'too near a ' + what;
    }
    if (kept.some(o => Math.hypot(o.x - m.x, o.z - m.z) < Math.max(...foot(o)) + Math.max(...foot(m)) - .3)) return 'mapped twice';
    return null;
  };
  return {
    taken,
    why,
    keep: m => kept.push(m),
    /** The anchors of a guyed mast stand free, once it is turned the right way: the yaw, or null */
    guyed(m) {
      for (let i = 0; i < 12; i++) {
        const yaw = m.yaw + i * Math.PI / 18;
        const free = [0, 1, 2].every(k => [1, .55].every(q => {
          const t = yaw + k * 2 * Math.PI / 3;
          return !isBlocked(m.x + Math.sin(t) * m.high * GUYS * q, m.z + Math.cos(t) * m.high * GUYS * q);
        }));
        if (free) return yaw % (2 * Math.PI);
      }
      return null;
    },
    houses(x, z) {
      let n = 0;
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const B of cellOf(Math.floor(x / 500) + i, Math.floor(z / 500) + j).b) if (Math.hypot(B[0] - x, B[1] - z) < 100) n++;
      return n;
    },
  };
}
