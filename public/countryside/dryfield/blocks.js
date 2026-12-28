// Which field a place belongs to. dryAt() here and padAt() in data/shaders/streamer-shaders/terrain.0.glsl follow the same rules.
// A block of dry fields is a number of 14 bits, which leaves the two bits for the crop of a paddy empty: set of twelve looks (1), main slot + 1 (4), angle of the
// rows (9, half a turn). It is never 0 or KEPT. Its fields measure 50 by 30 m: half a paddy of ../paddy/blocks.js, on the same lines.
import { hash } from '../../nature/kit.js';
import { CELL, inMarsh } from '../../nature/farmland-plan.js';
import { EDGE, KEPT } from '../paddy/blocks.js';
import { SLOTS } from './regions.js';

const TURN = 512;
export const LONG = 50;
export const WIDE = 30;
export const U0 = -200;
export const V0 = -162;
const FARMLAND = 11;
const LOOKS = [-85, 0, 85].flatMap(a => [-85, 0, 85].map(b => [a, b]));
/** The tea gardens of public/props/tea-fields-data.js in Boseong bring their own hedges: x, z, metres */
const GARDEN = [9416, 316508, 1420];

/** The main crop is shared by tracts of two by two blocks */
export const mainSlot = (i, j) => Math.floor(hash(i >> 1, j >> 1, 65) * SLOTS);

export const encodeDry = (set, main, angle) => set << 13 | main + 1 << 9 | Math.round(angle / Math.PI * TURN) & TURN - 1;
export const decodeDry = code => ({ set: code >> 13 & 1, main: (code >> 9 & 15) - 1, angle: (code & TURN - 1) * Math.PI / TURN });
export const isDry = code => code > KEPT && code < 1 << 14;

/** The slot of a field: three of eight have the main crop itself, the others lie further and further from it */
export function slotOf(i, j, main, id) {
  const h = Math.floor(hash(i, j, 64 + id) * 8);
  return (main + (h * h >> 2)) % SLOTS;
}

/** The field at column and row of block i, j as in the shader */
export const idOf = (col, row) => (row + 1) * 8 + col;

/** The field at x, z: { u, v, edge, slot }. cs: [cos, sin] of the block's angle */
export function dryAt(i, j, main, [c, s], x, z) {
  const dx = x - (i + .5) * CELL;
  const dz = z - (j + .5) * CELL;
  const u = c * dx - s * dz;
  const v = s * dx + c * dz;
  const col = Math.floor((u - U0) / LONG);
  const row = Math.floor((v - V0) / WIDE);
  const du = u - U0 - col * LONG;
  const dv = v - V0 - row * WIDE;
  return { u, v, slot: slotOf(i, j, main, idOf(col, row)), edge: Math.min(du, LONG - du, dv, WIDE - dv, CELL / 2 - EDGE - Math.max(Math.abs(dx), Math.abs(dz))) };
}

/** Whether the ground of a block is that of dry fields. farm: of farmland.js. Fields under film grow garlic and onions between the same rows */
export function dryGroundIn(env, farm, i, j) {
  if (farm !== '' && farm !== 'film') return false;
  const x = (i + .5) * CELL;
  const z = (j + .5) * CELL;
  if (Math.hypot(x - GARDEN[0], z - GARDEN[1]) < GARDEN[2]) return false;
  let fields = false;
  for (const [a, b] of LOOKS) {
    if (inMarsh(x + a, z + b)) return false;
    fields ||= env.cover(x + a, z + b) === FARMLAND;
  }
  return fields;
}
