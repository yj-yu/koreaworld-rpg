// Canals beside the farm roads of the game: at most one in a square of 500 m, on the straightest stretch of road that has fields along it.
import { hash } from '../../../public/nature/kit.js';
import { canalShare, raisedShare } from '../../../public/countryside/irrigation/regions.js';
import { VERGE, sectionOf } from '../../../public/countryside/irrigation/sections.js';
import { seasonalNear } from '../../../public/countryside/irrigation/keep-off.js';
import { cellOf, nearRail } from '../korea-cells.mjs';
import { builtOn, roadsRound } from './ground.mjs';
import { countyAt, farmShare, isFarm, isWet, taken } from './irrigation-land.mjs';
import { standing } from './town-ground.mjs';

const CELL = 500;
const FIELDS = .72;       // share of farmland in the square
const LONGEST = 64;
const SHORTEST = 26;
const BEND = .3;          // metres the road may leave the straight line
const NARROW = [1.4, 3];  // metres, half the width of a farm road
const WALL = 1.5;         // metres kept from buildings
const CROSSED = 9;        // metres of the canal that may run under another road
const APART = 150;

/** Straight stretches of a road line, each as long as it stays within BEND: { ax, az, bx, bz, l } */
export function* straights(P) {
  const n = P.length / 2;
  let i = 0;
  while (i < n - 1) {
    let best = i + 1;
    for (let j = i + 2; j < n; j++) {
      const [ax, az] = [P[2 * i], P[2 * i + 1]];
      const [dx, dz] = [P[2 * j] - ax, P[2 * j + 1] - az];
      const l = Math.hypot(dx, dz);
      let straight = l > 0;
      for (let k = i + 1; k < j && straight; k++) straight = Math.abs((P[2 * k] - ax) * dz - (P[2 * k + 1] - az) * dx) / l < BEND;
      if (!straight) break;
      best = j;
    }
    const [ax, az, bx, bz] = [P[2 * i], P[2 * i + 1], P[2 * best], P[2 * best + 1]];
    yield { ax, az, bx, bz, l: Math.hypot(bx - ax, bz - az) };
    i = best;
  }
}

/** Whether a canal can lie on a line: fields all along, clear of all that stands there, and at most one road across it */
function fits(x, z, yaw, length, half) {
  const c = Math.cos(yaw);
  const s = -Math.sin(yaw);
  let crossed = 0;
  for (let t = -length / 2; t <= length / 2; t += 1) {
    const [px, pz] = [x + c * t, z + s * t];
    if (!isFarm(px, pz) || seasonalNear(px, pz, half)) return false;
    for (const road of roadsRound(px, pz, half + .1)) {
      if (Math.abs(t) > length / 2 - 5 || road.bridge) return false;
      crossed++;
      break;
    }
    if (crossed > CROSSED) return false;
  }
  for (let t = -length / 2; t <= length / 2; t += 4) {
    const [px, pz] = [x + c * t, z + s * t];
    if (builtOn(px, pz, half + WALL) || nearRail([[px, pz]], half + 6)) return false;
    for (const [a, b, r] of standing(px, pz, half + 12)) if (Math.hypot(a - px, b - pz) < r + half) return false;
  }
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => !isWet(x + a * 60, z + b * 60));
}

function canalIn(tx, tz, county) {
  const roads = cellOf(tx, tz).r.filter(([half, , , bridge]) => half >= NARROW[0] && half <= NARROW[1] && !bridge);
  const list = [];
  for (const [road, P] of roads) for (const q of straights(P)) if (q.l >= SHORTEST + 6) list.push({ ...q, road });
  list.sort((a, b) => b.l - a.l || a.ax - b.ax || a.az - b.az);
  const raised = hash(tx, tz, 402) < raisedShare(county);
  const { half } = sectionOf(raised);
  for (const q of list.slice(0, 6)) {
    const length = 2 * Math.floor(Math.min(LONGEST, q.l - 4) / 2);
    const [ux, uz] = [(q.bx - q.ax) / q.l, (q.bz - q.az) / q.l];
    const slack = q.l - 4 - length;
    const first = hash(tx, tz, 403) < .5 ? 1 : -1;
    for (const at of slack > 40 ? [.5, .15, .85] : [.5]) {
      const t = 2 + length / 2 + slack * at;
      for (const side of [first, -first]) {
        const off = q.road + VERGE + half;
        // rounded as the file keeps it, so that what is tested is what is drawn
        const x = Math.round((q.ax + ux * t - uz * side * off) * 2) / 2;
        const z = Math.round((q.az + uz * t + ux * side * off) * 2) / 2;
        const yaw = Math.atan2(-uz * side, ux * side); // the road is on the side of -z
        if (!taken(x, z) && fits(x, z, yaw, length, half)) return { x, z, yaw, length, raised };
      }
    }
  }
  return null;
}

/** All canals. tiles: [[gx, gz], ...] of 16 km */
export function canalsIn(tiles) {
  const out = [];
  const byCell = new Map();
  for (const [gx, gz] of tiles) {
    for (let k = 0; k < 1024; k++) {
      const tx = gx * 32 + (k & 31);
      const tz = gz * 32 + (k >> 5);
      const [x, z] = [(tx + .5) * CELL, (tz + .5) * CELL];
      if (hash(tx, tz, 401) >= .5 || farmShare(x, z, 200) < FIELDS) continue;
      const county = countyAt(x, z);
      if (!county || hash(tx, tz, 401) >= canalShare(county) || cellOf(tx, tz).seoul) continue;
      const canal = canalIn(tx, tz, county);
      if (!canal) continue;
      let near = false;
      for (let a = -1; a <= 1; a++) {
        for (let b = -1; b <= 1; b++) {
          const o = byCell.get(tx + a + ',' + (tz + b));
          near ||= o && Math.hypot(o.x - canal.x, o.z - canal.z) < APART;
        }
      }
      if (near) continue;
      byCell.set(tx + ',' + tz, canal);
      out.push(canal);
    }
  }
  return out;
}
