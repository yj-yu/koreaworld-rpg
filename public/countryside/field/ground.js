// Where there is room between the farms of public/nature/farmland.js. Its blocks keep a strip along their edges free for tracks and ditches, and blocks that are
// too steep or hold too little farmland are empty. Everything of this theme stands in one of the two.
import { CELL, farmOf } from '../../nature/farmland-plan.js';
import { placeYards, yardAt } from '../../nature/drying-racks.js';
import { placeSheds } from '../../nature/drying-sheds.js';

/** Metres to either side of a block edge that no farm reaches: its rows end 14 m before the edge, and the widest one (a tunnel) is some 4 m to its side */
export const STRIP = 9.5;
const FARMLAND = 11;
const KEPT = 160; // blocks
const memories = new WeakMap(); // env -> { blocks, yards }

function memory(env) {
  let m = memories.get(env);
  if (!m) memories.set(env, m = { blocks: new Map(), yards: [...placeYards(env.xz), ...placeSheds(env.xz)] });
  return m;
}

/** { farm, slope } of the block round a place: farm '' where the block has none. null while the ground is not known */
export function blockAt(env, x, z) {
  const { blocks, yards } = memory(env);
  const i = Math.floor(x / CELL);
  const j = Math.floor(z / CELL);
  const k = i + ',' + j;
  const held = blocks.get(k);
  if (held) return held;
  const cx = (i + .5) * CELL;
  const cz = (j + .5) * CELL;
  const region = env.county(cx, cz);
  let fields = 0;
  let lo = Infinity;
  let hi = -Infinity;
  for (const a of [-85, 0, 85]) {
    for (const b of [-85, 0, 85]) {
      const y = env.H(cx + a, cz + b);
      if (!Number.isFinite(y)) return null;
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
      if (env.cover(cx + a, cz + b) === FARMLAND) fields++;
    }
  }
  const slope = (hi - lo) / 210; // measured as farmland.js does, so both see the same farm
  const farm = fields < 4 ? '' : yardAt(yards, i, j, cx, cz) ? 'racks' : farmOf(i, j, region, slope);
  const block = { farm, slope, region };
  blocks.set(k, block);
  while (blocks.size > KEPT) blocks.delete(blocks.keys().next().value);
  return block;
}

const toEdge = v => Math.abs(v - Math.round(v / CELL) * CELL);

/** Whether a place is farmland that no farm stands on */
export function open(env, x, z) {
  if (env.cover(x, z) !== FARMLAND) return false;
  if (Math.min(toEdge(x), toEdge(z)) <= STRIP) return true;
  const block = blockAt(env, x, z);
  // the mildest slopes may be salt pans
  return !!block && (block.farm === '' || block.farm === 'plain' && block.slope > .05);
}

/** Whether a circle is open: its middle and eight places on its rim */
export function openRound(env, x, z, r) {
  if (!open(env, x, z)) return false;
  for (let k = 0; k < 8; k++) if (!open(env, x + r * Math.cos(k * Math.PI / 4), z + r * Math.sin(k * Math.PI / 4))) return false;
  return true;
}

/** A frame on the ground as sculpt() turns it: u to the right, v to the front */
export function frame(x, z, yaw) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return { x, z, yaw, at: (u, v) => [x + c * u + s * v, z - s * u + c * v] };
}

/** Lowest and highest ground under a rectangle of a frame */
export function bed(env, f, w, d, u = 0, v = 0) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const a of [-.5, 0, .5]) {
    for (const b of [-.5, 0, .5]) {
      const y = env.H(...f.at(u + a * w, v + b * d));
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
    }
  }
  return { lo, hi, fall: hi - lo };
}

/** Whether nothing stands on a rectangle of a frame, looked at in steps of up to 2 m */
export function clear(env, f, w, d, u = 0, v = 0) {
  const nu = Math.max(1, Math.ceil(w / 2));
  const nv = Math.max(1, Math.ceil(d / 2));
  const r = Math.min(1.1, w / 2, d / 2);
  for (let a = 0; a <= nu; a++) {
    for (let b = 0; b <= nv; b++) {
      if (!env.free(...f.at(u + (a / nu - .5) * (w - 2 * r), v + (b / nv - .5) * (d - 2 * r)), r)) return false;
    }
  }
  return true;
}

/**
 * How far a line along u can run from the middle of a frame: [from, to] in whole steps, both within `most`. It stops at the edge of the open ground,
 * at anything in its way (half: its half width) and where the ground rises more than one in four
 */
export function run(env, f, { step, most, half, inside = () => true }) {
  const reach = [0, 0];
  if (!open(env, f.x, f.z) || !env.free(f.x, f.z, half)) return null;
  for (const way of [-1, 1]) {
    let y = env.H(f.x, f.z);
    for (let t = step; t <= most; t += step) {
      const [x, z] = f.at(way * t, 0);
      const [mx, mz] = f.at(way * (t - step / 2), 0);
      const h = env.H(x, z);
      if (!inside(x, z) || !open(env, x, z) || !open(env, mx, mz) || !env.free(x, z, half) || !env.free(mx, mz, half) || Math.abs(h - y) > step / 4) break;
      y = h;
      reach[way > 0 ? 1 : 0] = way * t;
    }
  }
  return reach;
}

/** The place on the nearest road within r metres: { x, z on its middle line, yaw with u along it, half width, side: -1 or 1, the side of v we are on } or null */
export function besideRoad(env, x, z, r) {
  const found = env.road(x, z, r);
  if (!found) return null;
  const { pts, w } = found.way;
  let best = null;
  let least = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1];
    const dx = pts[i][0] - ax;
    const dz = pts[i][1] - az;
    const l = dx * dx + dz * dz;
    if (!l) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l));
    const px = ax + t * dx;
    const pz = az + t * dz;
    const d = Math.hypot(x - px, z - pz);
    if (d >= least) continue;
    least = d;
    const yaw = Math.atan2(-dz, dx);
    const v = Math.sin(yaw) * (x - px) + Math.cos(yaw) * (z - pz);
    best = { x: px, z: pz, yaw, half: w / 2, side: v < 0 ? -1 : 1 };
  }
  return best;
}
