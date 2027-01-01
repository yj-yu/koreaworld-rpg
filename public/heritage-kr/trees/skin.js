// Bark surfaces: rings of points joined with smooth shading. Bole, limbs, roots and ropes are all made of it.
const { PI, cos, sin, hypot, abs, max, min } = Math;

/** Unit vector on the ground at angle a; growing angles turn counter clockwise seen from above. */
export const dir = a => [cos(a), -sin(a)];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = hypot(...v) || 1; return v.map(q => q / l); };

/** Joins rings of equal length, counter clockwise seen from their far end. paint(i, j): colour of the piece above ring i at side j. tip closes the end. */
export function skin(S, rings, paint, tip = null) {
  const n = rings[0].length, last = rings.length - 1;
  const normals = rings.map((ring, i) => ring.map((p, j) => {
    const around = sub(ring[(j + 1) % n], ring[(j + n - 1) % n]), along = sub(rings[min(last, i + 1)][j], rings[max(0, i - 1)][j]);
    return unit(cross(around, along));
  }));
  for (let i = 0; i < last; i++) for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    S.quad(rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j], paint(i, j), [normals[i][j], normals[i][k], normals[i + 1][k], normals[i + 1][j]]);
  }
  if (tip) for (let j = 0; j < n; j++) S.tri(rings[last][j], rings[last][(j + 1) % n], tip, paint(last, j));
  return S;
}

/** Round branch along points [x, y, z, radius]. The frame is carried along the path, so the surface never folds. */
export function tube(S, path, sides, paint, closed = false) {
  let u = null;
  const rings = path.map((p, i) => {
    const d = unit(sub(path[min(path.length - 1, i + 1)], path[max(0, i - 1)]));
    u ||= abs(d[0]) > .9 ? [0, 0, 1] : [1, 0, 0];
    const off = u[0] * d[0] + u[1] * d[1] + u[2] * d[2];
    u = unit(u.map((v, k) => v - d[k] * off));
    const v = cross(d, u);
    return Array.from({ length: sides }, (_, j) => {
      const t = j / sides * 2 * PI, c = cos(t) * p[3], s = sin(t) * p[3];
      return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s];
    });
  });
  return skin(S, rings, typeof paint === 'function' ? paint : () => paint, closed ? path.at(-1).slice(0, 3) : null);
}

/** What a tape round these points [x, z] reads: the length of their convex outline. */
export function tape(points) {
  const P = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const half = list => list.reduce((h, p) => { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); return h; }, []);
  const length = chain => chain.reduce((sum, p, i) => i ? sum + hypot(p[0] - chain[i - 1][0], p[1] - chain[i - 1][1]) : 0, 0);
  return length(half(P)) + length(half(P.reverse()));
}
