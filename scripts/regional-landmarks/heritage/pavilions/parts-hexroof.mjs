// Hip and gable roof on a regular hexagon: six slopes rise from six eaves, the front and the rear one run on to a short ridge, small gables
// close the step between them and the side slopes. The hexagon has a side to the front (+z) and a corner on either end of the x axis.
import { C } from './parts-site.mjs';
import { hexToLinear } from '../../../lib/heritage-park-kit.mjs';

const { PI, abs, max, min, round, sqrt } = Math, R3 = sqrt(3);

/** Corners of a hexagon with inner radius a, front right first, then on round the back: the side i lies between corner i and i + 1. */
export const hexagon = a => { const s = 2 * a / R3; return [[s / 2, a], [s, 0], [s / 2, -a], [-s / 2, -a], [-s, 0], [-s / 2, a]]; };
/** Frames of the six sides: x along the side, +z out of it. Front, then round to the right. */
export const faces = k => Array.from({ length: 6 }, (_, i) => k.at(0, 0, i * PI / 3));

/**
 * A: inner radius of the eaves, a: of the walls, g: half length of the ridge, plate: top of the wall plates.
 * Returns height(x, z) of the tiles.
 */
export function hexRoof(k, { A, a, g, eave, rise, plate, lift = 0.4, pitch = 0.36, rows = 3, rafters = 0.42, rafterCol = C.red, tip = C.greenHi, gable = C.board, mortar = '#d6d2c6' }) {
  const half = A / R3, prof = d => { const s = d / A; return eave + rise * (0.62 * s + 0.38 * s * s); }, up = (u, d) => lift * min(1, abs(u) / (half - d / R3 + 1e-6)) ** 5 * max(0, 1 - d / (A * 0.6));
  const tile = hexToLinear(C.tile), hi = hexToLinear(C.tileHi), F = faces(k), n = round(2 * half / pitch);
  F.forEach((f, i) => {
    const main = i % 3 === 0, turn = i === 1 || i === 4 ? 1 : -1; // on the side slopes the gable cuts off the tiles towards the ridge
    const end = u => { const hip = A - R3 * abs(u); return max(0, main ? (abs(u) <= g ? A : hip) : min(hip, A - (g - turn * u / 2) / (R3 / 2))); };
    const P = (u, d) => [u, prof(d) + up(u, d), A - d];
    for (let j = 0; j < n; j++) {
      const u0 = -half + 2 * half * j / n, u1 = u0 + 2 * half / n, e0 = end(u0), e1 = end(u1), t = 0.86 + 0.28 * k.rng(), lo = tile.map(v => v * t), hh = hi.map(v => v * t), N = [[-0.55, 0.7, 0.45], [0.55, 0.7, 0.45], [0.55, 0.7, 0.45], [-0.55, 0.7, 0.45]], m = max(1, round(rows * max(e0, e1) / A));
      for (let q = 0; q < m; q++) f.poly([P(u0, e0 * q / m), P(u1, e1 * q / m), P(u1, e1 * (q + 1) / m), P(u0, e0 * (q + 1) / m)], [lo, hh, hh, lo], 0, N);
      const [p, q] = [P(u0, 0), P(u1, 0)], m0 = (p[1] + q[1]) / 2; f.poly([[p[0], p[1] - 0.12, p[2]], [q[0], q[1] - 0.12, q[2]], q, p], [lo.map(v => v * 0.6), lo.map(v => v * 0.6), hh, lo]);
      f.poly(Array.from({ length: 6 }, (_, c) => [u1 + 0.075 * Math.cos(c * PI / 3), m0 - 0.02 + 0.075 * Math.sin(c * PI / 3), A + 0.015]), f.v('#8d8f8b', 0.1));
    }
    const w = a / R3, S = 4;
    for (let j = 0; j < S; j++) { // soffit and eave board
      const p = -1 + 2 * j / S, q = -1 + 2 * (j + 1) / S, y = v => eave - 0.13 + up(v * half, 0), so = f.v(C.soffit, 0.02).map(v => v * 0.55), si = so.map(v => v * 0.55);
      f.poly([[p * w, plate + 0.3, a], [q * w, plate + 0.3, a], [q * half, y(q), A - 0.02], [p * half, y(p), A - 0.02]], [si, si, so, so]);
      f.poly([[p * half, y(p) - 0.1, A - 0.03], [q * half, y(q) - 0.1, A - 0.03], [q * half, y(q) + 0.02, A - 0.03], [p * half, y(p) + 0.02, A - 0.03]], f.v(C.red, 0.04));
    }
    for (let j = 0, m = round(2 * half / rafters); j < m; j++) { const t = -1 + 2 * (j + 0.5) / m; f.spar([t * w, plate + 0.18, a], [t * w + (t * half - t * w) * 0.94, plate + 0.18 + (eave - 0.24 + up(t * half, 0) - plate - 0.18) * 0.94, a + (A - a) * 0.94], 0.14, 0.15, rafterCol, tip); }
  });
  const height = (x, z) => { const f = A - abs(z), s = A - (R3 / 2 * abs(x) + abs(z) / 2); return prof(max(0, abs(x) <= g ? f : min(f, s))); };
  // ridges: six down to the corners, four beside the gables, one on top
  const ridge = (p, q, w, o) => k.beam(p, q, w, 0.26, C.ridge, { under: false, ends: 'q', endCol: mortar, ...o }), E = hexagon(A), T = [[g, R3 * g], [g, 0], [g, -R3 * g], [-g, -R3 * g], [-g, 0], [-g, R3 * g]];
  E.forEach(([x, z], i) => { const [tx, tz] = T[i], M = 3, at = t => { const X = tx + (x - tx) * t, Z = tz + (z - tz) * t, d = min(A - abs(Z), A - (R3 / 2 * abs(X) + abs(Z) / 2)); return [X, prof(max(0, d)) + lift * max(0, 1 - d / (A * 0.6)) + 0.09, Z]; }; for (let j = 0; j < M; j++) ridge(at(j / M), at((j + 1) / M * (j === M - 1 ? 0.98 : 1)), 0.26, { ends: j === M - 1 ? 'q' : '' }); });
  for (const sx of [1, -1]) {
    for (const sz of [1, -1]) { const at = t => [sx * (g - 0.02), prof(A - R3 * g * t) + 0.12, sz * R3 * g * t]; ridge(at(0), at(0.5), 0.26, { ends: '' }); ridge(at(0.5), at(1), 0.26); }
    const x = sx * (g - 0.16), z = R3 * g, foot = v => prof(A - (R3 / 2 * g + abs(v) / 2)) - 0.1, M = 8;
    for (let j = 0; j < M; j++) { const [p, q] = [-z + 2 * z * j / M, -z + 2 * z * (j + 1) / M], Q = [[x, foot(q), q], [x, foot(p), p], [x, prof(A - abs(p)) - 0.06, p], [x, prof(A - abs(q)) - 0.06, q]]; k.poly(sx > 0 ? Q : Q.reverse(), k.v(gable, 0.14)); }
  }
  k.box(-g, g, prof(A) - 0.35, prof(A) + 0.2, -0.13, 0.13, '#4a4e52', { skip: 'tb' });
  for (const sx of [1, -1]) { ridge([0, prof(A) + 0.24, 0], [sx * (g + 0.12), prof(A) + 0.36, 0], 0.3, { }); k.box(sx * (g + 0.02) - 0.13, sx * (g + 0.02) + 0.13, prof(A) + 0.3, prof(A) + 0.72, -0.13, 0.13, C.ridge); k.beam([0, prof(A) + 0.4, 0], [sx * (g + 0.05), prof(A) + 0.52, 0], 0.2, 0.1, mortar, { ends: '', under: false }); }
  return height;
}
