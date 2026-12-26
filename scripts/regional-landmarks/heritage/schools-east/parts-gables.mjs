// Gabled ends whose wall rises above the roof under a coping, and the small dormers that sit on such roofs.
import { jitter, shade } from '../../../lib/honam-kit.mjs';
import { raking, wall } from '../modern-west/parts-walls.mjs';
import { slab } from '../schools-west/parts-walls.mjs';

const { PI, cos, sin } = Math;

/**
 * End wall on a frame f, half wide on both sides of u = 0. The wall climbs `lift` above the roof line eave..apex and carries
 * a coping. foot is the width of the level shoulder at both ends. Returns the broken line of its top.
 */
export function copedGable(b, f, half, y0, eave, apex, openings, { wallOpt, cope, lift = .3, foot = .5, back = -.36, out = .1, thick = .16 }) {
  const top = [[-half, eave + lift], [-half + foot, eave + lift], [0, apex + lift], [half - foot, eave + lift], [half, eave + lift]];
  wall(b, f, -half, half, y0, apex + lift, openings, { ...wallOpt, top }); raking(b, f, top, cope, { layers: [[-.02, thick, out]], back });
  // Rear face of the raised part, seen over the roof from the other side.
  for (let i = 1; i < 5; i++) { const [a, ya] = top[i - 1], [c, yc] = top[i]; b.pushQuad(0, f(c, yc - lift - .5, back), f(a, ya - lift - .5, back), f(a, ya, back), f(c, yc, back), shade(wallOpt.hex, .85)); }
  return top;
}

/** Half round dormer of radius r on a slope that rises k metres a metre. cx, y, z: foot of its front, face +1 looks along +z. */
export function roundDormer(b, cx, y, z, r, k, { face = 1, hex, frame = 0xb9b4a6, dark = 0x23262a, n = 6, eave = .14 } = {}) {
  const P = (u, h, d) => [cx + u * face, y + h, z - d * face], A = i => { const a = PI * i / n; return [cos(a), sin(a)]; }, R = r + .07;
  for (let i = 0; i < n; i++) {
    const [c, s] = A(i), [c1, s1] = A(i + 1), out = [[c * R, s * R], [c1 * R, s1 * R]], q = ([u, h], d) => P(u, h, d);
    b.pushQuad(0, q(out[0], -eave), q(out[0], out[0][1] / k + .1), q(out[1], out[1][1] / k + .1), q(out[1], -eave), jitter(b, hex, .06));
    b.pushQuad(0, P(c * r * .78, s * r * .78, -eave), P(c * R, s * R, -eave), P(c1 * R, s1 * R, -eave), P(c1 * r * .78, s1 * r * .78, -eave), frame);
    b.pushTri(1, P(0, 0, -eave + .04), P(c * r * .8, s * r * .8, -eave + .04), P(c1 * r * .8, s1 * r * .8, -eave + .04), dark);
  }
  const f = (u, h, d) => P(u, h, eave * -1 - d); // louvre blades across the opening, and the sill with its cheek down to the slope
  for (const h of [.12, .32, .52]) { const w = Math.sqrt(.62 - h * h) * r; slab(b, f, -w, w, h * r, h * r + .06 * r, .03, frame, { under: true }); }
  slab(b, f, -R, R, -.3, .02, .02, shade(frame, .9));
  for (const s of [-1, 1]) { const q = [P(s * R, -.3, -eave), P(s * R, 0, -eave), P(s * R, 0, .1)]; b.pushTri(0, ...(s > 0 ? [q[0], q[2], q[1]] : q), shade(frame, .7)); }
}
