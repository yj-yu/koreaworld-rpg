// What of the game a building site has to keep off besides buildings, roads and rails: models, grounds and walls of other modules, water, and the dump trucks,
// diggers, mixers and mobile cranes that the traffic parks on building sites already (public/data/site-veh, site-big).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { AREAS } from '../../../../public/industry/places.js';
import { landAt } from '../../../bake-salt-pans.mjs';
import { inPoly } from '../../korea-cells.mjs';
import { shapes } from '../../../bake-grounds-golf.mjs';
import { createDrawn } from '../barriers/drawn.mjs';
import { createElsewhere } from '../barriers/elsewhere.mjs';
import { centroid, inside } from '../shapes.mjs';

const DATA = path.resolve(import.meta.dirname, '../../../../public/data');
const SQUARE = 500;
const YARD = 90;              // metres round the middle of a water works, sewage works, mill or concrete plant
const CARS = 6000;            // metres of a tile of parked vehicles
const LONG = { 7: 5, 8: 4, 12: 6, 13: 6.5 }; // metres round a dump truck, small digger, mixer, mobile crane that stay free
const WATER = new Set([3, 13]); // classes of land cover: water of the national map and of the satellites

const squareOf = (x, z) => Math.floor(x / SQUARE) + ',' + Math.floor(z / SQUARE);

/** Things [x, z, ...] by squares */
function squares(things) {
  const of = new Map();
  for (const t of things) {
    const k = squareOf(t[0], t[1]);
    if (!of.has(k)) of.set(k, []);
    of.get(k).push(t);
  }
  return {
    /** Those of the squares that a box touches */
    * within(x0, z0, x1, z1) {
      for (let i = Math.floor(x0 / SQUARE); i <= Math.floor(x1 / SQUARE); i++) {
        for (let j = Math.floor(z0 / SQUARE); j <= Math.floor(z1 / SQUARE); j++) yield* of.get(i + ',' + j) || [];
      }
    },
  };
}

/** Parked vehicles [x, z, room, type] */
function* vehicles() {
  for (const name of ['site-veh', 'site-big']) {
    const dir = path.join(DATA, name);
    for (const file of existsSync(dir) ? readdirSync(dir).sort() : []) {
      const [gx, gz] = file.match(/-?\d+/g).map(Number);
      const b = readFileSync(path.join(dir, file));
      for (let i = 0, at = 8; i < b.readUInt32LE(4); i++, at += 6) {
        yield [gx * CARS + b.readUInt16LE(at) * .15, gz * CARS + b.readUInt16LE(at + 2) * .15, LONG[b[at + 5]] || 6, b[at + 5]];
      }
    }
  }
}

export function createOthers() {
  const [elsewhere, drawn, cars] = [createElsewhere(), createDrawn(), squares(vehicles())];
  const yards = Object.values(AREAS).flat();
  const { by } = shapes();
  const golf = squares(Object.values(by).flat().map(s => s.middle || centroid(s.points)));
  const works = squares(JSON.parse(readFileSync(path.join(DATA, 'country/works.json'))).works.map(w => [w.x, w.z]));
  return {
    /** Why nothing is put here, or null */
    why(x, z) {
      if (WATER.has(landAt(x, z)?.cover)) return 'water';
      if (yards.some(P => inPoly(x, z, P))) return 'industry';
      for (const [a, b] of works.within(x - YARD, z - YARD, x + YARD, z + YARD)) if (Math.hypot(a - x, b - z) < YARD) return 'works';
      return elsewhere(x, z) || drawn(x, z);
    },
    /** The outline holds a golf course in use rather than a building site */
    course: (ring, [x0, x1, z0, z1]) => [...golf.within(x0, z0, x1, z1)].some(p => inside(...p, ring)),
    /** Vehicles of the game in and beside a box */
    parked: (x0, z0, x1, z1) => cars.within(x0, z0, x1, z1),
  };
}
