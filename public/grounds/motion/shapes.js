// The shapes of the parts of a machine as arrays that are copied into the mesh. They are drawn by the site modules of the grounds themselves, in the frame of the machine, so
// that a part looks the same whether it moves or stands.
import { sculpt } from '../../nature/kit.js';

function packed(S) {
  const { n, p, v, c, k } = S.done();
  return { n, p, v, c, glow: Float32Array.from({ length: n }, (_, i) => k[i * 4 + 1] / 255) };
}

/** Draws the parts of a plan one after the other: each gets far and near, the second is what is only seen close by. made: what there is already, by the function that draws it */
export function* shape(plan, made = new Map()) {
  for (const part of plan.parts) {
    if (!made.has(part.draw)) {
      const [far, near] = [sculpt(), sculpt()];
      part.draw(far, near);
      made.set(part.draw, [packed(far), packed(near)]);
      yield;
    }
    [part.far, part.near] = made.get(part.draw);
  }
  const corners = side => plan.parts.reduce((n, part) => n + part[side].n, 0);
  plan.corners = [corners('far'), corners('near')];
}
