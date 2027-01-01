// The hand that sets the shapes of a harbour on the ground: every separate thing asks for its own height and is left out where it does not fit.
import { stand } from './footing.js';

/** x, z, yaw: middle and direction of a piece. The shapes work in its frame and call spot() before they draw */
export function createPen(env, out, x, z, yaw) {
  const s = Math.sin(yaw);
  const c = Math.cos(yaw);
  let ox = x;
  let oz = z;
  let turn = yaw;
  let y = 0;
  const move = (px, py, pz, to) => {
    ox = px;
    y = py;
    oz = pz;
    turn = to;
    out.far.at(px, py, pz, to);
    out.near.at(px, py, pz, to);
  };
  const world = (dx, dz) => [x + c * dx + s * dz, z - s * dx + c * dz];
  const pen = {
    far: out.far,
    near: out.near,
    /** Moves to a place of the piece; false where nothing can stand on r metres round it */
    spot(dx, dz, by = 0, r = .5) {
      const [px, pz] = world(dx, dz);
      const h = stand(env, px, pz, r);
      if (h === null) return false;
      move(px, h, pz, yaw + by);
      return true;
    },
    /** Into the shallow water before the shore, with the foot at a fixed height above the sea */
    sink(py) { move(x, py, z, yaw); },
    /** Height of the ground at a place of the current frame, measured from its foot */
    ground(dx, dz) { return env.H(...pen.point(dx, dz)) - y; },
    /** The current frame in game metres */
    point: (dx, dz) => [ox + Math.cos(turn) * dx + Math.sin(turn) * dz, oz - Math.sin(turn) * dx + Math.cos(turn) * dz],
    solid(dx, dz, r, h) { out.solid(...pen.point(dx, dz), r, y + h); },
    /** Letters on a face of the current frame that looks along its +z */
    text(str, dx, dz, half, h, size, color) { out.text(str, ...pen.point(dx, dz), Math.sin(turn), Math.cos(turn), half, y + h, size, color); },
  };
  return pen;
}
