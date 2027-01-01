// What the rides keep off besides buildings, roads and rails: everything of ../pits/taken.mjs (pitches, playgrounds, landmarks, works, solar parks ...), walls and fences of the
// map, golf, and what the groups baked before have put down. Then the rides of the game: public/rides, whose places are not all among the landmarks.
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { decode as decodeConstruction, footprint } from '../../../../public/grounds/construction/format.js';
import { decode as decodeGolf } from '../../../../public/grounds/golf/format.js';
import { decodeMast } from '../../../../public/grounds/masts/format.js';
import * as pits from '../../../../public/grounds/pits/format.js';
import { decode as decodePlot } from '../../../../public/grounds/plots/format.js';
import { decodeThing } from '../../../../public/grounds/standing/format.js';
import * as training from '../../../../public/grounds/training/format.js';
import { isWet } from '../../country/town-ground.mjs';
import { xz } from '../../korea-cells.mjs';
import { rows } from '../barriers/drawn.mjs';
import { createFenced, createTaken } from '../pits/taken.mjs';

const SQUARE = 100;
// a circle round each thing: radius in metres
const GROUPS = {
  golf: [decodeGolf, s => s.r],
  plots: [decodePlot, s => s.r],
  construction: [decodeConstruction, s => (s.points ? 0 : Math.hypot(...footprint(s)) / 2)],
  pits: [pits.unpack, s => s.r],
  training: [training.unpack, s => s.r],
  masts: [decodeMast, m => Math.min(m.r, m.half + 2)],
  standing: [decodeThing, s => Math.max(1, Math.hypot(s.wide || 1, s.deep || 1) / 2)],
};
/** lat, lon, metres: rides that public/rides/regional draws on its own */
const RIDES = [[37.4344324, 127.0183976, 14], [37.43583938, 127.0205754, 14], [37.43283087, 127.02002585, 14]];

const PARKED = c => c === 6 || c >= 20; // classes of the 10 m ground: asphalt of car parks, scripts/build-korea-school-grounds.py
const [CELL, SIDE] = [10, 1600];
const ground = new Map();
/** The place lies on a car park of the game */
function onCarPark(x, z) {
  const [i, j] = [Math.round(x / CELL), Math.round(z / CELL)];
  const [gx, gz] = [Math.floor(i / SIDE), Math.floor(j / SIDE)];
  const k = gx + '_' + gz;
  if (!ground.has(k)) {
    const file = new URL(`../../../../public/korea/sg_${k}.bin`, import.meta.url);
    ground.set(k, existsSync(file) ? inflateRawSync(readFileSync(file)) : null);
  }
  const bytes = ground.get(k);
  return !!bytes && PARKED(bytes[8 + (j - gz * SIDE) * SIDE + i - gx * SIDE]);
}

/** why(x, z): what has the place, or null */
export function createRideTaken() {
  const squares = new Map();
  const put = (x, z, r, why) => {
    for (let i = Math.floor((x - r) / SQUARE); i <= Math.floor((x + r) / SQUARE); i++) {
      for (let j = Math.floor((z - r) / SQUARE); j <= Math.floor((z + r) / SQUARE); j++) {
        const k = i + ',' + j;
        if (!squares.has(k)) squares.set(k, []);
        squares.get(k).push([x, z, r, why]);
      }
    }
  };
  for (const [group, [decode, radius]] of Object.entries(GROUPS)) {
    for (const s of rows(group, decode)) {
      const r = radius(s);
      if (r) put(s.x, s.z, r, group);
    }
  }
  for (const [lat, lon, r] of RIDES) put(...xz(lon, lat), r, 'ride of the game');
  const [taken, fenced] = [createTaken(), createFenced()];
  return (x, z) => taken(x, z) || (isWet(x, z) ? 'water' : null) || (onCarPark(x, z) ? 'car park' : null) || (fenced(x, z, 1) ? 'fence' : null)
    || (squares.get(Math.floor(x / SQUARE) + ',' + Math.floor(z / SQUARE)) || []).find(([a, b, r]) => Math.hypot(a - x, b - z) < r)?.[3] || null;
}
