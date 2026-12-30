// A bank people walk around, and can walk along on top. One flat block for each stretch of a piece.
import { FOOT } from './shape.js';
const LOWEST = 1.1, LONG = 14; // lower ones are stepped over like the ballast of any other track
const { hypot, max, min } = Math;

export function blocksOf(S) {
  const out = [];
  let from = -1;
  const close = to => {
    if (from < 0 || to <= from) { from = -1; return; }
    const a = S[from], b = S[to], l = hypot(b[0] - a[0], b[1] - a[1]);
    if (l > .5) {
      const nx = (b[1] - a[1]) / l * FOOT, nz = -(b[0] - a[0]) / l * FOOT, P = [a[0] - nx, a[1] - nz, b[0] - nx, b[1] - nz, b[0] + nx, b[1] + nz, a[0] + nx, a[1] + nz];
      let area = 0; for (let i = 0; i < 8; i += 2) area += P[i] * P[(i + 3) % 8] - P[(i + 2) % 8] * P[i + 1];
      const pts = area < 0 ? [P[0], P[1], P[6], P[7], P[4], P[5], P[2], P[3]] : P, xs = pts.filter((_, i) => !(i % 2)), zs = pts.filter((_, i) => i % 2);
      out.push({ pts: new Float32Array(pts), x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top: (a[2] + b[2]) / 2 + .3, walkableRoof: true, see: true });
    }
    from = to;
  };
  S.forEach((s, i) => {
    const high = s.high && s[2] - min(...s.bank) > LOWEST;
    if (!high) { close(i - 1); from = -1; return; }
    if (from < 0) { from = i; return; }
    if (hypot(s[0] - S[from][0], s[1] - S[from][1]) >= LONG || i === S.length - 1) close(i);
  });
  return out;
}

// Hands the blocks of the last build to the collision of the game and takes the ones before away.
export function createSolids(collider) {
  let held = [], owner = null;
  return { show(list) { const c = collider(); if (held.length) owner?.removeExtra(held); held = c ? list : []; owner = c; if (held.length) c.addExtra(held); }, get count() { return held.length; } };
}
