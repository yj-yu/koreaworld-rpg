// The ground under one thing of a works. It is looked at when the thing is set: whatever the running game has there that the bake did not know keeps its place.
import { bed, frame } from '../field/ground.js';

const STEP = 3;     // metres between the places looked at
const LOOK = 1.3;   // metres looked at round each
const STEEP = 3.2;  // metres of height under one thing; its footing makes up for it
const LOOSE = new Set(['fence', 'gate', 'hall', 'conveyor']); // they look for themselves, or stand on something that is there
const loose = piece => piece.loose || LOOSE.has(piece.shape); // loose: said by the plan of another layer (../freight)

/** The height a building of the map is measured from (src/chunk-worker.js): the mean ground at its corners, or that at its middle if it is lower */
function datum(env, f, { w, d, on }) {
  const round = [0, 1, 2, 3, 4, 5, 6, 7].map(k => [w / 2 * Math.sin(k * Math.PI / 4), d / 2 * Math.cos(k * Math.PI / 4)]);
  const P = on ? round : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [i * w / 2, j * d / 2]);
  return Math.min(P.reduce((s, p) => s + env.H(...f.at(...p)), 0) / P.length, env.H(f.x, f.z));
}

function hand(f, foot, out) {
  const { y } = foot;
  const block = (u, v, w, d, top) => {
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => f.at(u + i * w / 2, v + j * d / 2));
    const X = P.map(p => p[0]);
    const Z = P.map(p => p[1]);
    out.coll.push({ pts: new Float32Array(P.flat()), x0: Math.min(...X), z0: Math.min(...Z), x1: Math.max(...X), z1: Math.max(...Z), top: y + top });
  };
  return {
    ...foot, f, block,
    far: out.far.at(f.x, y, f.z, f.yaw),
    near: out.near.at(f.x, y, f.z, f.yaw),
    solid(u, v, r, top) { block(u, v, 2 * r, 2 * r, top); },
    /** Letters on an upright face; turn: which way it looks, from the front of the frame */
    text(str, u, v, half, up, tall, col, turn = 0) { out.text(str, ...f.at(u, v), Math.sin(f.yaw + turn), Math.cos(f.yaw + turn), half, y + up, tall, col); },
    /** The hand moved and turned within its frame. Both draw with the same far and near: the one made last holds them */
    sub(u, v, turn = 0) { return hand(frame(...f.at(u, v), f.yaw + turn), foot, out); },
  };
}

/** Whether the rectangle is free, asked in slices */
function* free(env, f, w, d) {
  const nu = Math.max(1, Math.ceil((w - 2 * LOOK) / STEP));
  const nv = Math.max(1, Math.ceil((d - 2 * LOOK) / STEP));
  for (let a = 0; a <= nu; a++) {
    for (let b = 0; b <= nv; b++) {
      if (!env.free(...f.at((a / nu - .5) * Math.max(0, w - 2 * LOOK), (b / nv - .5) * Math.max(0, d - 2 * LOOK)), LOOK)) return false;
    }
    yield;
  }
  return true;
}

/**
 * The hand a thing is drawn with: far and near stand in its frame, their foot on the highest ground under it, drop: how far its footing goes down;
 * block() and solid() are what nobody walks through.
 * null where something else stands or the ground is too steep
 */
export function* stand(site, env, out) {
  const { piece, yaw, seed } = site;
  const f = frame(site.x, site.z, yaw);
  if (!loose(piece) && !(piece.on > 0) && !(yield* free(env, f, piece.w, piece.d))) return null;
  const { lo, hi, fall } = bed(env, f, piece.w, piece.d);
  if (!Number.isFinite(fall) || fall > STEEP && !loose(piece)) return null;
  const y = piece.on > 0 ? datum(env, f, piece) + piece.on : piece.shape === 'hall' || piece.shell ? datum(env, f, piece) : hi + .05;
  return hand(f, { y, seed, drop: y - lo + .2 }, out);
}
