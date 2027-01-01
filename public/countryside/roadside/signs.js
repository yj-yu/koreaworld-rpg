// Plates and posts of road signs for sculpt(). Outlines are [[x, y], ...] in metres in the plane of the plate, seen from its front.
// Pieces that lie on each other keep LAYER apart: far from Seoul the mesh stores places in steps of up to 3 cm, and thinner layers would flicker.
// ESTIMATED: post 6 cm thick (pipes of 60.5 mm are common), plate thickness, greys.
import { local } from './lines.js';

export const LAYER = .045;
export const STEEL = [.62, .64, .65];
export const BACK = [.55, .57, .58];
export const WHITE = [.94, .94, .92];
export const YELLOW = [.98, .8, .08];
export const RED = [.8, .08, .08];
export const BLACK = [.08, .08, .08];
export const GREEN = [.02, .36, .24];
const SHINE = .1; // sheeting throws back some light at night

/** Regular outline of n corners, the first one at angle a0, counter clockwise */
export const polygon = (n, r, a0 = 0, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => {
  const a = a0 + i / n * Math.PI * 2;
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
});
export const oblong = (w, h, cx = 0, cy = 0) => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
const shrink = (L, k, cx, cy) => L.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);

/** A flat face from a convex outline of either direction, looking along +z (front) or -z */
export function face(S, L, z, col, front = true) {
  let area = 0;
  L.forEach(([x, y], i) => {
    const [u, v] = L[(i + 1) % L.length];
    area += x * v - u * y;
  });
  const Q = (area > 0) === front ? L : [...L].reverse();
  for (let i = 1; i + 1 < Q.length; i++) S.tri([...Q[0], z], [...Q[i], z], [...Q[i + 1], z], col);
  return S;
}

/** Plate with a border: its front lies at z, the back a little behind it. inner: size of the field inside the border, as a share */
export function plate(S, L, z, col, { border = null, inner = .86, back = BACK } = {}) {
  const cx = L.reduce((a, p) => a + p[0], 0) / L.length;
  const cy = L.reduce((a, p) => a + p[1], 0) / L.length;
  const n = L.length;
  S.mark(0, SHINE);
  const field = border ? shrink(L, inner, cx, cy) : L;
  face(S, field, z, col);
  if (border) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      S.quad([...L[i], z], [...L[j], z], [...field[j], z], [...field[i], z], border);
    }
  }
  S.mark();
  return face(S, L, z - LAYER, back, false);
}

/** Round post from the ground to h; its foot goes into the ground for slopes */
export const post = (S, h, { x = 0, z = 0, r = .045, col = STEEL, sides = 5, deep = .25 } = {}) => S.bar([x, -deep, z], [x, h, z], r, r, sides, col, 1);

/**
 * Letters on the face of a plate that stands in a frame at (x, z) turned by yaw. a: metres to the right in the plate as the frame counts, b: metres in
 * front of the origin of the frame, half: half the width there is, y: foot of the letters, h: their height
 */
export function letters(out, str, { x, z, yaw }, { a = 0, b = 0, half, y, h, col = BLACK }) {
  const [wx, wz] = local(x, z, yaw, a, b + LAYER);
  out.text(str, wx, wz, Math.sin(yaw), Math.cos(yaw), half, y, h, col);
}
