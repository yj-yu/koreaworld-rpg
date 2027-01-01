// Faceted rock: surfaces over a grid that is pushed about by a cheap value noise, each facet with its own tone.
const hash = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
export function noise(x, y, s = 0) {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v;
}
/** Two octaves around 0, about -1 to 1. */
export const rough = (x, y, s = 0) => (noise(x, y, s) - 0.5) * 1.4 + (noise(x * 2.3 + 5, y * 2.3, s + 9) - 0.5) * 0.7;

/**
 * Surface at(u, v) => [x, y, z] for u, v in 0..1. Seen from outside u runs to the right and v up.
 * tone(u, v, p) => [hex, brightness]; skip(u, v, p) leaves a facet out.
 */
export function crag(k, at, nu, nv, tone, skip = () => false) {
  const P = Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, i) => at(i / nu, j / nv)));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const [a, b, c, d] = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]], u = (i + 0.5) / nu, v = (j + 0.5) / nv, m = [0, 1, 2].map(q => (a[q] + b[q] + c[q] + d[q]) / 4);
    if (skip(u, v, m)) continue;
    for (const t of (i + j) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) { const [hex, f] = tone(u, v, m); k.poly(t, k.v(hex, 0.12).map(q => Math.min(1, q * f))); }
  }
}

/** Loose boulder: a squashed ball of facets. */
export function boulder(k, x, y, z, rx, ry, rz, hex, seed, { nu = 8, nv = 4 } = {}) {
  crag(k, (u, v) => {
    const a = -u * 2 * Math.PI, e = (v - 0.5) * Math.PI, q = 1 + 0.32 * rough(Math.cos(a) * 1.3 + 3, v * 2.6 + Math.sin(a) * 1.3, seed);
    return [x + Math.cos(a) * Math.cos(e) * rx * q, y + Math.sin(e) * ry * q, z + Math.sin(a) * Math.cos(e) * rz * q];
  }, nu, nv, (u, v) => [hex, 0.7 + 0.4 * v]);
}
