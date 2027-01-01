// Lines with a metre count: the middle of a tube, and places along it.
const { hypot, max, min } = Math;

export function chain(P) {
  const D = [0];
  for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return D;
}

// Place s metres along: { x, z, ux, uz, i }, i the segment. Heading at a joint is that of the segment it opens.
export function place(P, D, s) {
  let lo = 1, hi = P.length - 1;
  while (lo < hi) { const m = lo + hi >> 1; if (D[m] <= s) lo = m + 1; else hi = m; }
  const a = P[lo - 1], b = P[lo], l = D[lo] - D[lo - 1] || 1, f = (s - D[lo - 1]) / l;
  return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l, i: lo };
}

function nearest(P, x, z) {
  let best = Infinity, q = P[0];
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const px = a[0] + dx * t, pz = a[1] + dz * t, d = hypot(px - x, pz - z);
    if (d < best) { best = d; q = [px, pz]; }
  }
  return q;
}

// Halfway between the two outer tracks. Their ends need not lie side by side: the tube starts at the first of them.
export function tubeAxis(tracks) {
  if (tracks.length === 1) return tracks[0];
  const a = tracks[0], b = tracks.at(-1);
  const base = a.length >= b.length ? a : b, other = base === a ? b : a;
  return base.map(([x, z]) => { const q = nearest(other, x, z); return [(x + q[0]) / 2, (z + q[1]) / 2]; }).filter((p, i, l) => !i || hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > .05);
}
