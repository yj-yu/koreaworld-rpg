// A small pen: a fence of 3 m pieces round a rectangle, with animals that have room to turn but not to walk away.
import { hash } from '../../nature/kit.js';
import { lean, level } from './ground.js';
import { animal, thing } from './member.js';
import { PANEL } from './small.js';
import { BREEDS } from './species.js';

const { atan2, ceil, cos, hypot, max, sin } = Math;
const TURNING = .5; // metres an animal in a pen walks about its place

/** Metres an animal needs for itself in a pen */
const roomOf = breed => 2 * (BREEDS[breed].reach + TURNING);

/** Size of a pen for these animals: { l, w, cols, rows, cell }, sides in whole pieces of fence */
export function sizeOf(breeds) {
  const cell = max(...breeds.map(roomOf));
  const cols = ceil(Math.sqrt(breeds.length * 1.3));
  const rows = ceil(breeds.length / cols);
  return { l: PANEL * ceil(cols * cell / PANEL), w: PANEL * ceil(rows * cell / PANEL), cols, rows };
}

/** at: { x, z, yaw } with u along the yaw line and v across it */
const localOf = ({ x, z, yaw }) => (u, v) => [x + cos(yaw) * u + sin(yaw) * v, z - sin(yaw) * u + cos(yaw) * v];

export const fits = (env, at, size, covers) => level(env, localOf(at), size.l + 1, size.w + 1, covers, .14);

/** One piece of fence between two points, leaning with the ground under its ends */
function piece(env, kind, coat, [ax, az], [bx, bz]) {
  const [ya, yb] = [env.H(ax, az), env.H(bx, bz)];
  const l = hypot(bx - ax, bz - az);
  const rise = (yb - ya) / l;
  const [dx, dz] = [(bx - ax) / l, (bz - az) / l];
  return thing(kind, coat, { x: (ax + bx) / 2, z: (az + bz) / 2, y: (ya + yb) / 2, sx: rise * dx, sz: rise * dz }, atan2(-dz, dx));
}

/**
 * Builds a pen: put(member) for the fence and the animals. breeds: one name for each animal, fence: 'pipes' or 'boards'
 * Answers the four walls as solids { x, z, yaw, l, w, h }
 */
export function* pen(env, at, breeds, fence, seed, put) {
  const size = sizeOf(breeds);
  const local = localOf(at);
  const { l, w, cols, rows } = size;
  const coat = fence === 'pipes' ? 'steel' : 'wood';
  const corners = [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]];
  const solids = [];
  for (let i = 0; i < 4; i++) {
    const [a, b] = [corners[i], corners[(i + 1) % 4]];
    const n = Math.round(hypot(b[0] - a[0], b[1] - a[1]) / PANEL);
    const on = t => local(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
    for (let k = 0; k < n; k++) put(piece(env, fence, coat, on(k / n), on((k + 1) / n)));
    const [x, z] = on(.5);
    solids.push({ x, z, yaw: at.yaw + i * -Math.PI / 2, l: n * PANEL, w: .16, h: 1.3 });
    yield;
  }
  for (const [i, breed] of breeds.entries()) {
    const [x, z] = local(((i % cols + .5) / cols - .5) * l, ((Math.floor(i / cols) + .5) / rows - .5) * w);
    const plane = lean(env, x, z, BREEDS[breed].reach + TURNING, { off: .2 });
    if (plane) put(animal(breed, { x, z, ...plane }, seed + i, { place: 'pen', free: false, roam: TURNING * (.6 + .4 * hash(seed, i, 31)) }));
    yield;
  }
  return solids;
}
