// Dry places beside inland water for the stations and gates. The game measures the bank there and leaves the place empty if it does not fit.
import { hash } from '../../../public/nature/kit.js';
import { LOW_PLAINS, gateSpacing } from '../../../public/countryside/irrigation/regions.js';
import { landAt } from '../../bake-salt-pans.mjs';
import { lcAt } from '../korea-landcover.mjs';
import { countyAt, farmShare, isFarm, taken } from './irrigation-land.mjs';
import { roadsRound } from './ground.mjs';
import { isFree } from './town-ground.mjs';

const GRID = 40;          // metres of a cell of the land cover
const WATER = 13;
const FROM_STOP = 900;    // metres from a bus stop to the station it is named after
const DRAIN_APART = 5200; // metres between two drainage stations
const ROOM = { drain: 9, lift: 7, sluice: 3.5 };
const ROAD = 70;
const FIELDS = { drain: .6, lift: .3, sluice: .4 };
const WAYS = Array.from({ length: 8 }, (_, k) => [Math.sin(k * Math.PI / 4), Math.cos(k * Math.PI / 4)]);

const wet = (x, z) => lcAt(x, z) === WATER;

/** The dry side of the shore from a field towards the water: { x, z, a, b (direction to the water) } or null */
function shoreFrom(x, z) {
  for (const [a, b] of WAYS) {
    for (let d = 10; d <= 60; d += 5) {
      if (!wet(x + a * d, z + b * d)) continue;
      // the water has to be there for more than a cell, and must not be the sea
      if (d < 15 || !wet(x + a * (d + 12), z + b * (d + 12)) || landAt(x + a * (d + 12), z + b * (d + 12))?.sea) break;
      return { x: Math.round(x + a * (d - 8)), z: Math.round(z + b * (d - 8)), a, b };
    }
  }
  return null;
}

function roomAt(kind, { x, z, a, b }) {
  const r = ROOM[kind];
  if (taken(x, z) || farmShare(x, z, 240) < FIELDS[kind]) return false;
  // the building stands some way behind the edge of the bank, the gate in it
  if (!isFree(x - a * (r + 6), z - b * (r + 6), r) || !isFree(x, z, 4)) return false;
  for (const road of roadsRound(x, z, ROAD)) if (!road.bridge) return true;
  return false;
}

/** Shore cells of a tile in a fixed order without a pattern */
function shoresOf(gx, gz) {
  const out = [];
  for (let i = 0; i < 400; i++) {
    for (let j = 0; j < 400; j++) {
      const x = gx * 16000 + (i + .5) * GRID;
      const z = gz * 16000 + (j + .5) * GRID;
      if (!isFarm(x, z)) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => landAt(x + a * GRID, z + b * GRID)?.cover === WATER)) continue;
      out.push([hash(x, z, 411), x, z]);
    }
  }
  return out.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]);
}

/** The shore nearest to a stop with room for the station */
function byStop({ kind, name, x, z }) {
  let best = null;
  let least = FROM_STOP;
  for (let a = -FROM_STOP; a <= FROM_STOP; a += 20) {
    for (let b = -FROM_STOP; b <= FROM_STOP; b += 20) {
      const d = Math.hypot(a, b);
      if (d >= least || !isFarm(x + a, z + b)) continue;
      const shore = shoreFrom(x + a, z + b);
      if (!shore || !roomAt(kind, shore)) continue;
      least = d;
      best = { kind, name, x: shore.x, z: shore.z };
    }
  }
  return best;
}

const clearOf = (list, x, z, r) => list.every(o => Math.hypot(o.x - x, o.z - z) >= r);

/** Stations named by a stop first, then drainage stations of the low plains, then gates. named: of irrigation-names.mjs */
export function banksIn(tiles, named) {
  const out = [];
  for (const stop of named) {
    const at = byStop(stop);
    if (at) out.push(at);
  }
  const shores = tiles.flatMap(([gx, gz]) => shoresOf(gx, gz));
  const add = (kind, spacing) => {
    for (const [, x, z] of shores) {
      const county = countyAt(x, z);
      const apart = county && spacing(county);
      if (!apart || !clearOf(out.filter(o => o.kind === kind), x, z, apart) || !clearOf(out, x, z, 120)) continue;
      const shore = shoreFrom(x, z);
      if (shore && countyAt(shore.x, shore.z) === county && roomAt(kind, shore)) out.push({ kind, name: '', x: shore.x, z: shore.z });
    }
  };
  add('drain', county => LOW_PLAINS.has(county) && DRAIN_APART);
  add('sluice', gateSpacing);
  return out;
}
