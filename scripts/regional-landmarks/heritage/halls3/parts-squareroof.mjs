// Tiled roofs over a square: a pyramid that ends in a finial, or a pent roof that runs up to the wall of an upper storey.
import { hexToLinear } from '../../../lib/heritage-park-kit.mjs';
import { C } from './parts-site.mjs';

const { PI, abs, cos, max, min, round, sin } = Math;
/**
 * A half width of the eaves, a of the walls under them, top half width where the slope ends (0 for a pyramid), eave and rise in metres.
 * plate: height where the rafters leave the wall. double: a second row of rafters. Returns the height of the upper edge.
 */
export function squareRoof(k, { A, a, top = 0, eave, rise, plate, lift = 0.4, pitch = 0.36, rows = 3, rafters = 0.4, double = false, rafterCol = C.red, tip = C.greenHi, under = C.soffit, tail = 0.5, ridge = 0.26 }) {
  const L = A - top, prof = d => { const s = d / L; return eave + rise * (0.62 * s + 0.38 * s * s); }, up = (u, d) => lift * min(1, abs(u) / max(0.2, A - d)) ** 5 * max(0, 1 - d / (L * 0.75));
  const n = 2 * round(A / pitch), dark = hexToLinear(C.tile), high = hexToLinear(C.tileHi), N = [[-0.6, 0.7, 0.4], [0.6, 0.7, 0.4], [0.6, 0.7, 0.4], [-0.6, 0.7, 0.4]], end = u => min(L, A - abs(u)), P = (u, d) => [u, prof(d) + up(u, d), A - d];
  for (let q = 0; q < 4; q++) {
    const f = k.at(0, 0, q * PI / 2);
    for (let j = 0; j < n; j++) {
      const u = -A + 2 * A * j / n, v = u + 2 * A / n, e = end(u), g = end(v), t = 0.86 + 0.26 * k.rng(), lo = dark.map(x => x * t), hi = high.map(x => x * t), m = max(1, round(rows * max(e, g) / L));
      for (let i = 0; i < m; i++) f.poly([P(u, e * i / m), P(v, g * i / m), P(v, g * (i + 1) / m), P(u, e * (i + 1) / m)], [lo, hi, hi, lo], 0, N);
      const [p, r] = [P(u, 0), P(v, 0)], x = (p[0] + r[0]) / 2, y = (p[1] + r[1]) / 2;
      f.poly([[p[0], p[1] - 0.12, p[2]], [r[0], r[1] - 0.12, r[2]], r, p], lo.map(c => c * 0.7));
      f.poly(Array.from({ length: 6 }, (_, i) => [x + 0.08 * cos(i * PI / 3), y - 0.01 + 0.08 * sin(i * PI / 3), A + 0.015]), f.v('#9a9c98', 0.1));
    }
    const out = v => eave - 0.13 + up(v * A, 0), so = f.v(under, 0.03).map(c => c * 0.6), si = so.map(c => c * 0.6), S = 6;
    for (let j = 0; j < S; j++) {
      const p = -1 + 2 * j / S, r = p + 2 / S;
      f.poly([[p * a, plate + 0.3, a], [r * a, plate + 0.3, a], [r * A, out(r), A - 0.03], [p * A, out(p), A - 0.03]], [si, si, so, so]);
      f.poly([[p * A, out(p) - 0.1, A - 0.02], [r * A, out(r) - 0.1, A - 0.02], [r * A, out(r) + 0.03, A - 0.02], [p * A, out(p) + 0.03, A - 0.02]], f.v(C.red, 0.04));
    }
    for (let j = 0, m = round(2 * A / rafters); j < m; j++) {
      const t = -1 + 2 * (j + 0.5) / m, w = max(-a, min(a, t * A)), at = (s, drop) => [w + (t * A - w) * s, plate + 0.18 + (out(t) - 0.1 - plate - 0.18) * s - drop, a + (A - a) * s], s = double ? 0.68 : 0.94;
      f.spar(at(0, 0), at(s, 0.04), 0.14, 0.15, rafterCol, tip); if (double) f.spar(at(0.6, -0.06), at(0.96, 0.02), 0.11, 0.12, rafterCol, tip);
    }
    const hip = (s, h = 0.1) => { const d = L * s; return [A - d, prof(d) + up(A - d, d) + h, A - d]; }, M = 4;
    for (let i = 0; i < M; i++) f.beam(hip((i + 1) / M), hip(i / M), ridge, ridge * 0.9, C.ridge, { under: false, ends: i ? '' : 'q', endCol: C.mortar });
    f.beam([a, plate + 0.1, a], [A - 0.1, eave + lift - 0.3, A - 0.1], 0.2, 0.24, C.green, { top: false, endCol: C.ochre });
    if (top) f.box(-top - 0.12, top + 0.12, prof(L) - 0.05, prof(L) + 0.16, top - 0.12, top + 0.14, C.ridge, { skip: 'n' }); // tiles bedded against the upper storey
    if (tail && !top) f.box(-tail * 0.5, tail * 0.5, prof(L * 0.93), prof(L) + 0.12, 0, tail * 0.5, C.ridge, { skip: 'n' });
  }
  return prof(L);
}
