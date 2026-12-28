// Which paddy a place belongs to. The ground shader (padAt in data/shaders/streamer-shaders/terrain.0.glsl) and the plants near the player both follow these rules.
// A block of public/nature/farmland.js is one number of 16 bits: angle of its rows (11), its own draw (3), crop (2). 0: not known yet, KEPT: no paddies here.
// Its paddies are those between the dikes of layBlock() in farmland-plan.js, 100 by 30 m.
import { hash } from '../../nature/kit.js';
import { CELL, inMarsh } from '../../nature/farmland-plan.js';
import { BARLEY, DRAWS, GRASS, RICE } from './calendar.js';

export const KEPT = 1;
export const EDGE = 4.5; // metres along the border of a block that stay a grassy track
const TURN = 2048;
const FARMLAND = 11;
const LEVEL = .035; // as FLAT in farmland-plan.js
export const LONG = 100;
export const WIDE = 30;
export const U0 = -200;
export const V0 = -162; // the first dike across the rows and along them

const share = (i, j, k) => Math.floor(hash(i, j, k) * DRAWS);

/** Second crops come in tracts of two by two blocks. second: { barley, grass } */
export function cropOf(i, j, second) {
  const q = hash(i >> 1, j >> 1, 62);
  return q < second.barley ? BARLEY : q < second.barley + second.grass ? GRASS : RICE;
}

export function encode(i, j, angle, crop) {
  return crop << 14 | share(i, j, 63) << 11 | Math.round(angle / (2 * Math.PI) * TURN) & TURN - 1;
}

export const decode = code => ({ crop: code >> 14, draw: code >> 11 & 7, angle: (code & TURN - 1) * 2 * Math.PI / TURN });

/** The paddy at x, z in block i, j: { u, v, edge: metres to the nearest dike or track, look: draw of the paddy, id }. cs: [cos, sin] of the block's angle */
export function paddyAt(i, j, blockDraw, [c, s], x, z) {
  const dx = x - (i + .5) * CELL;
  const dz = z - (j + .5) * CELL;
  const u = c * dx - s * dz;
  const v = s * dx + c * dz;
  const col = Math.floor((u - U0) / LONG);
  const row = Math.floor((v - V0) / WIDE);
  const du = u - U0 - col * LONG;
  const dv = v - V0 - row * WIDE;
  const id = (row + 1) * 8 + col;
  return {
    u, v, id, look: blockDraw * 9 + Math.floor(hash(i, j, 64 + id) * DRAWS) * 7 >> 4,
    edge: Math.min(du, LONG - du, dv, WIDE - dv, CELL / 2 - EDGE - Math.max(Math.abs(dx), Math.abs(dz))),
  };
}

/** Places of the block at which farmland.js looks at the ground */
const LOOKS = [-85, 0, 85].flatMap(a => [-85, 0, 85].map(b => [a, b]));

/** Whether the few fields of a block without a farm lie level: the paddies on the floor of a narrow valley */
export function valleyFloor(env, i, j) {
  const x = (i + .5) * CELL;
  const z = (j + .5) * CELL;
  let fields = 0;
  let lo = Infinity;
  let hi = -Infinity;
  for (const [a, b] of LOOKS) {
    if (env.cover(x + a, z + b) !== FARMLAND) continue;
    const y = env.H(x + a, z + b);
    if (!Number.isFinite(y)) return false;
    fields++;
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  return fields > 0 && (hi - lo) / 210 < LEVEL;
}

const reeds = (i, j) => LOOKS.some(([a, b]) => inMarsh((i + .5) * CELL + a, (j + .5) * CELL + b));

// District data can replace a block without moving it. Cache only while
// that exact layout lives, never the pieces of a field we have left.
export function blockCache(resolve) {
  const held = new WeakMap();
  return (farms, i, j) => {
    const block = farms?.blocks.get(i + ',' + j);
    if (!block) return;
    const entry = held.get(block);
    if (entry && entry.i === i && entry.j === j) return entry.value;
    const value = resolve(farms, i, j, block);
    if (value !== undefined) held.set(block, { i, j, value });
    return value;
  };
}

/**
 * The number of a block, 0 while farmland.js has not laid it out. farms: { blocks, direction } of farmland.js
 * second(county, z) -> { barley, grass }
 */
export function codeOf(env, farms, i, j, second, block = farms.blocks.get(i + ',' + j)) {
  if (!block) return 0;
  const x = (i + .5) * CELL;
  const z = (j + .5) * CELL;
  const county = env.county(x, z);
  if (!county || block.farm !== 'rice' && block.farm !== '' || reeds(i, j)) return KEPT;
  if (block.farm === '' && !valleyFloor(env, i, j)) return KEPT;
  const angle = block.angle ?? farms.direction(x, z, i, j);
  return encode(i, j, angle, cropOf(i, j, second(county.name, z)));
}
