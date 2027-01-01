// Windows, doors and louvres that sit in the reveals cut by parts-walls.mjs.
import { fill, spans, turn, surround, box } from './parts-walls.mjs';

const { max, min } = Math;
const GLASS = 1, LIT = 2;
const strip = (f, a, b, y0, y1, d, hex) => f.poly([[a, y0, d], [b, y0, d], [b, y1, d], [a, y1, d]], hex);

/** Glass d behind the wall with a frame and bars. nv, nh are numbers of panes across and up. */
export function glaze(f, P, { d = .22, glass = '#33434c', frame = '#5a4232', nv = 2, nh = 3, bar = .05, edge = .07, lit = false, rows = null } = {}) {
  fill(f, P, -d, glass, lit ? LIT : GLASS);
  const c = f.v(frame, .02), us = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = min(...us), x1 = max(...us), y0 = min(...ys), y1 = max(...ys), z = -d + .035;
  if (edge) surround(f, shrink(P, edge), edge, .04, frame, { closed: true, base: -d + .02, flat: true });
  for (let i = 1; i < nv; i++) { const u = x0 + (x1 - x0) * i / nv, [s] = spans(turn(P), u); if (s) strip(f, u - bar / 2, u + bar / 2, s[0], s[1], z, c); }
  for (const t of rows ?? Array.from({ length: nh - 1 }, (_, i) => (i + 1) / nh)) { const y = y0 + (y1 - y0) * t, [s] = spans(P, y); if (s) strip(f, s[0], s[1], y - bar / 2, y + bar / 2, z + .004, c); }
}
// Outline moved w inwards. Good for the convex openings used here.
export function shrink(P, w) {
  return P.map((p, i) => {
    const n = P.length; let a, b, j = i, m = i; do { j = (j + n - 1) % n; a = P[j]; } while (Math.hypot(a[0] - p[0], a[1] - p[1]) < 1e-6 && j !== i); do { m = (m + 1) % n; b = P[m]; } while (Math.hypot(b[0] - p[0], b[1] - p[1]) < 1e-6 && m !== i);
    const l0 = Math.hypot(p[0] - a[0], p[1] - a[1]), l1 = Math.hypot(b[0] - p[0], b[1] - p[1]), n0 = [-(p[1] - a[1]) / l0, (p[0] - a[0]) / l0], n1 = [-(b[1] - p[1]) / l1, (b[0] - p[0]) / l1], k = w / max(.4, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [p[0] + (n0[0] + n1[0]) * k, p[1] + (n0[1] + n1[1]) * k];
  });
}

/** Pair of panelled leaves u0..u1, y0..y1 at depth d. panels = [[t0, t1, 'glass' | 'panel' | 'x' | 'grid'], ...] from below. */
export function leaves(f, u, y0, w, h, { d = .3, n = 2, hex = '#6d4a35', panels = [[.06, .45, 'panel'], [.5, .94, 'panel']], glass = '#2c3a42', lit = false, handle = '#c0a060', stile = .1 } = {}) {
  const lw = w / n, c = f.v(hex, .03), dk = c.map(x => x * .72), hi = c.map(x => min(1, x * 1.14));
  for (let i = 0; i < n; i++) {
    const a = u - w / 2 + lw * i, b = a + lw, z = -d;
    strip(f, a, b, y0, y0 + h, z, c); f.box(b - .012, b + .012, y0, y0 + h, z, z + .02, dk, { skip: 'nbtew' });
    for (const [t0, t1, kind] of panels) {
      const p = a + stile, q = b - stile, r = y0 + h * t0, s = y0 + h * t1;
      if (kind === 'glass' || kind === 'grid') f.poly([[p, r, z + .012], [q, r, z + .012], [q, s, z + .012], [p, s, z + .012]], glass, lit ? LIT : GLASS);
      else { strip(f, p, q, r, s, z + .012, dk); strip(f, p + .05, q - .05, r + .05, s - .05, z + .03, hi); }
      if (kind === 'grid') { for (let j = 1; j < 3; j++) strip(f, p + (q - p) * j / 3 - .015, p + (q - p) * j / 3 + .015, r, s, z + .025, c); for (let j = 1, m = Math.max(2, Math.round((s - r) / .35)); j < m; j++) strip(f, p, q, r + (s - r) * j / m - .015, r + (s - r) * j / m + .015, z + .026, c); }
      if (kind === 'x') for (const g of [1, -1]) { const m = (p + q) / 2, v = (r + s) / 2, k = .16 * (s - r), P = [[p + .08, v - g * (s - r) * .36, z + .036], [q - .08, v + g * (s - r) * .36 - k, z + .036], [q - .08, v + g * (s - r) * .36, z + .036], [p + .08, v - g * (s - r) * .36 + k, z + .036]]; f.poly(P, c); f.poly([[m - .07, v - .07, z + .045], [m + .07, v - .07, z + .045], [m + .07, v + .07, z + .045], [m - .07, v + .07, z + .045]], hi); }
    }
    if (handle) { const g = n > 1 ? (i < n / 2 ? b - .06 : a + .06) : b - .1; f.box(g - .025, g + .025, y0 + h * .42, y0 + h * .42 + .32, z + .02, z + .08, handle, { skip: 'nb' }); }
  }
}
/** Fan light: glass of the arch head above y with spokes and one inner ring. */
export function fan(f, P, y, { d = .3, glass = '#8a5a42', frame = '#a8b9cc', spokes = 5, lit = true, ring = .5 } = {}) {
  const top = P.filter(p => p[1] >= y - 1e-6), us = P.map(p => p[0]), a = min(...us), b = max(...us), m = (a + b) / 2, z = -d + .03, c = f.v(frame, .02), S = [[a, y], [b, y], ...top.slice(top[0][0] === b && top[0][1] === y ? 1 : 0)];
  fill(f, S, -d, glass, lit ? LIT : GLASS); strip(f, a, b, y - .05, y + .06, z + .01, c);
  const arc = top.filter(p => p[1] > y + .02);
  for (let i = 1; i <= spokes; i++) { const p = arc[Math.round(i * (arc.length - 1) / (spokes + 1))], l = Math.hypot(p[0] - m, p[1] - y), nx = -(p[1] - y) / l * .028, ny = (p[0] - m) / l * .028; f.poly([[m - nx, y - ny, z], [p[0] - nx, p[1] - ny, z], [p[0] + nx, p[1] + ny, z], [m + nx, y + ny, z]], c); }
  if (ring) { const q = arc.map(([x, v]) => [m + (x - m) * ring, y + (v - y) * ring]), r = arc.map(([x, v]) => [m + (x - m) * (ring + .1), y + (v - y) * (ring + .1)]); for (let i = 0; i + 1 < q.length; i++) f.poly([[...q[i], z + .005], [...r[i], z + .005], [...r[i + 1], z + .005], [...q[i + 1], z + .005]], c); }
}
/** Sloping slats of a belfry opening in front of a dark back. */
export function louvres(f, P, { d = .28, step = .24, hex = '#5d646a', back = '#1b1d20' } = {}) {
  fill(f, P, -d, back); const ys = P.map(p => p[1]), c = f.v(hex, .03);
  for (let y = min(...ys) + .05; y < max(...ys) - .1; y += step) { const s = spans(P, y + step * .6)[0]; if (s) f.poly([[s[0], y, -.06], [s[1], y, -.06], [s[1], y + step * .7, -d + .04], [s[0], y + step * .7, -d + .04]], c); }
}
/** Sill slab under an opening. */
export const sill = (f, u, y, w, hex, { h = .12, out = .12 } = {}) => f.box(u - w / 2, u + w / 2, y - h, y, -.05, out, hex, { skip: 'n', amt: .02 });
export const plaque = (f, u, y, w, h, hex, { d = .06, rim = '#d9d4c8' } = {}) => { f.box(u - w / 2, u + w / 2, y, y + h, 0, d, rim, { skip: 'n' }); fill(f, box(u, y + .05, w - .1, h - .1), d + .006, hex); };
