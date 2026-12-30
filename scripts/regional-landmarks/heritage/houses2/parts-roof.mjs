// Tiled roof for compounds of many ranges. Same slopes as range() of ../houses, which it follows in its curve and lift, but the strips
// share their points: about half the size, so that a phone can carry a whole house with its yards.
import { hexToLinear } from '../../../lib/heritage-park-kit.mjs';
import { slopeAt } from '../houses/parts-range.mjs';
import { keep } from '../halls-south/parts-site.mjs';
import { C, quad } from './parts-site.mjs';

const { abs, max, min, round, hypot } = Math, tone = (hex, m = 1) => hexToLinear(hex).map(v => v * m);
const sub = (a, b) => a.map((v, i) => v - b[i]), unit = v => { const l = hypot(...v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Grid of points P[row][column] seen from outside with row 0 below, column 0 left: one shared point a corner. n(i, j, flat): its normal, c(i, j): its colour. */
function sheet(f, P, c, n = (i, j, v) => v) {
  const o = f.b.buckets[0], first = o.pos.length / 3, w = P[0].length, r = f.m[3], cs = Math.cos(r), sn = Math.sin(r);
  P.forEach((row, i) => row.forEach((p, j) => {
    const [i0, i1, j0, j1] = [max(0, i - 1), min(P.length - 1, i + 1), max(0, j - 1), min(w - 1, j + 1)]; let v = cross(sub(P[i][j1], P[i][j0]), sub(P[i1][j], P[i0][j])); if (hypot(...v) < 1e-6) v = cross(sub(P[0][w - 1], P[0][0]), sub(P[i1][j0 === j ? j1 : j0], P[0][j0 === j ? j1 : j0]));
    const q = n(i, j, unit(v)); o.pos.push(...f.w(p)); o.norm.push(q[0] * cs + q[2] * sn, q[1], -q[0] * sn + q[2] * cs); o.color.push(...c(i, j));
  }));
  for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < w; j++) { const a = first + i * w + j, q = [a, a + 1, a + w + 1, a + w]; for (const t of [[0, 1, 2], [0, 2, 3]]) { const [x, y, z] = t.map(m => P[i + (q[m] >= first + (i + 1) * w ? 1 : 0)][(q[m] - first) % w]); if (hypot(...cross(sub(y, x), sub(z, x))) > 1e-5) o.idx.push(...t.map(m => q[m])); } }
}
/** Plain band between a lower and an upper line of points. */
const band = (f, low, high, col, dark = col) => sheet(f, [low, high], i => (i ? col : dark));

/**
 * Roof along local x from a to b, eave to eave. ends: 'hip', 'gable' or 'joint' at a and at b, Z half depth of the walls, end: overhang at the gables.
 * course, rear: widths of the tile rows in front and behind, rafters: their distance under the front eave (0 for none), plain: leaves out what is only seen from close by, clip(x, y, z) keeps a triangle.
 */
export function tileRoof(k, { a, b, ends, Z, over, end, plate, rise, eave = plate + 0.4 - over * 0.12, split = 0.44, lift = 0.36, course = 0.74, rear = 1.35, rafters = 1.3, gable = C.board, plain = false, clip = null }) {
  const mid = (a + b) / 2, L = (b - a) / 2, f = k.at(mid, 0), EZ = Z + over, prof = s => eave + rise * (0.62 * s + 0.38 * s * s), hip = ends.map(e => e === 'hip'), joint = ends.map(e => e === 'joint');
  const G = hip.map(h => (h ? L - split * EZ : L)), side = x => (x < 0 ? 0 : 1), up = (x, u, s) => (joint[side(x)] ? 0 : lift * min(1, abs(u)) ** 5 * max(0, 1 - s / (hip[side(x)] ? 0.75 : 1.6)));
  const Y = (x, s) => prof(s) + up(x, x / (hip[side(x)] ? max(G[side(x)], L - s * EZ) : L), s), dark = tone(C.tile), light = tone(C.tileHi);
  const draw = () => {
    // rows of tiles: at(u, s) a point of the slope, stop(u) how far up the row reaches
    const rows = (at, from, to, width, steps, stop) => { const n = max(1, round((to - from) / width)); for (let i = 0; i < n; i++) {
      const [u, v] = [from + (to - from) * i / n, from + (to - from) * (i + 1) / n], m = 0.86 + k.rng() * 0.26, P = steps.map(t => [at(u, t * stop(u)), at(v, t * stop(v))]), along = unit(sub(P[0][1], P[0][0]));
      sheet(f, P, (_, j) => (j ? light : dark).map(q => q * m), (_, j, q) => unit(q.map((e, t) => e + along[t] * (j ? 0.75 : -0.75))));
    } };
    for (const t of [1, -1]) {
      const at = (u, s) => [u * t, Y(u * t, s), t * EZ * (1 - s)], w = t > 0 ? course : rear, [l, r] = t > 0 ? [0, 1] : [1, 0], reach = u => min(split, (L - abs(u)) / EZ);
      rows(at, -G[l], G[r], w, [0, 0.45, 1], () => 1); if (hip[l]) rows(at, -L, -G[l], w, [0, 1], reach); if (hip[r]) rows(at, G[r], L, w, [0, 1], reach);
    }
    ends.forEach((kind, i) => {
      if (kind === 'joint') return;
      const t = i ? 1 : -1, z0 = EZ * (1 - split), x = v => t * v, face = P => (t > 0 ? P : P.map(q => [...q].reverse()));
      if (kind === 'hip') {
        const at = (u, s) => [x(L - s * EZ), prof(s) + up(t, u / max(0.1, EZ * (1 - s)), s), -u * t], reach = u => min(split, (EZ - abs(u)) / EZ);
        rows(at, -z0, z0, course * 1.2, [0, 1], () => split); rows(at, -EZ, -z0, course * 1.2, [0, 1], reach); rows(at, z0, EZ, course * 1.2, [0, 1], reach);
        f.poly(face([[[x(L - split * EZ), prof(split) - 0.03, z0], [x(L - split * EZ), prof(split) - 0.03, -z0], [x(L - split * EZ - 0.55), prof(split) - 0.03, -z0], [x(L - split * EZ - 0.55), prof(split) - 0.03, z0]]])[0], C.tile);
        for (const q of [1, -1]) { // ridge over each hip
          const P = s => [x(L - s * EZ), Y(x(L - s * EZ), s) + 0.1, q * EZ * (1 - s)], o = 0.1, A = P(split), B = P(0), W = (p, m, h) => [p[0] + m * o, p[1] + h, p[2] - m * t * q * o], c = tone(C.ridge), run = t * q > 0 ? [A, B] : [B, A];
          band(f, run.map(p => W(p, -1, -0.1)), run.map(p => W(p, -1, 0.14)), c, tone(C.ridge, 0.7)); band(f, [...run].reverse().map(p => W(p, 1, -0.1)), [...run].reverse().map(p => W(p, 1, 0.14)), c, tone(C.ridge, 0.7)); band(f, run.map(p => W(p, -1, 0.14)), run.map(p => W(p, 1, 0.14)), tone(C.ridge, 1.2));
          const E = [W(B, 1, -0.1), W(B, -1, -0.1), W(B, -1, 0.14), W(B, 1, 0.14)]; f.poly(t * q > 0 ? E.reverse() : E, C.mortar);
        }
      }
      // gable with its boards and the rolls of tiles above them
      const g = G[i], s0 = kind === 'hip' ? split : 0, S = [s0, (s0 + 1) / 2, 1], X = g - (kind === 'hip' ? 0.45 : max(0.35, end - 0.05)), zb = kind === 'hip' ? z0 : Z + 0.1, foot = kind === 'hip' ? prof(split) - 0.05 : plate, h = z => prof(1 - abs(z) / EZ) - 0.1;
      f.poly(face([[[x(X), foot, zb], [x(X), foot, -zb], [x(X), max(foot, h(zb)), -zb], [x(X), h(zb / 2), -zb / 2], [x(X), h(0), 0], [x(X), h(zb / 2), zb / 2], [x(X), max(foot, h(zb)), zb]]])[0], k.v(gable, 0.06));
      for (const q of [1, -1]) {
        const line = (e, d) => S.map(s => [x(g + e), Y(x(g), s) + d, q * EZ * (1 - s)]), way = P => (q * t > 0 ? P : [...P].reverse()), c = tone(C.ridge);
        band(f, way(line(-0.02, -0.42)), way(line(-0.02, 0)), tone(C.redDark)); band(f, way(line(0.06, 0)), way(line(0.06, 0.24)), c, tone(C.ridge, 0.7)); band(f, way(line(0.06, 0.24)), way(line(-0.22, 0.24)), tone(C.ridge, 1.2)); 
        if (plain) continue;
        band(f, way(line(-0.22, 0.24)), way(line(-0.22, 0)), c);
        band(f, way(line(-0.12, -0.42)).reverse(), way(line(-0.12, 0)).reverse(), tone(C.redDark, 0.7)); const [p] = line(0, 0); f.box(p[0] - 0.13, p[0] + 0.1, p[1] - 0.05, p[1] + 0.36, p[2] - 0.1, p[2] + 0.1, C.ridge);
      }
    });
    { // main ridge, bedded in a course of flat tiles, tall tiles at its free ends
      const R = [-G[0], 0, G[1]], y = R.map((x, i) => prof(1) + (i === 1 || joint[i / 2] ? 0 : lift * 0.55)), row = (z, d) => R.map((x, i) => [x, y[i] + d, z]), back = P => [...P].reverse(), c = tone(C.ridge), bed = tone('#4a4e52'), y0 = R.map(x => [x, prof(1) - 0.15]);
      if (!plain) { band(f, y0.map(([x, v]) => [x, v, 0.17]), row(0.17, 0.05), bed, tone('#4a4e52', 0.6)); band(f, back(y0.map(([x, v]) => [x, v, -0.17])), back(row(-0.17, 0.05)), bed, tone('#4a4e52', 0.6)); }
      const low = plain ? -0.15 : 0.05; band(f, row(0.17, low), row(0.15, 0.42), c); band(f, back(row(-0.17, low)), back(row(-0.15, 0.42)), c); band(f, row(0.15, 0.42), row(-0.15, 0.42), tone(C.ridge, 1.2));
      ends.forEach((kind, i) => { if (kind === 'joint') return; const g = f.at(i ? G[1] : -G[0], 0, i ? Math.PI / 2 : -Math.PI / 2, y[i * 2]); quad(g, -0.17, 0.17, -0.15, 0.42, 0, C.mortar); g.box(-0.18, 0.18, 0.42, 0.66, -0.2, 0.04, C.ridge); });
    }
    const fine = round(L / (clip ? 0.7 : 1.1)), U = joint.some(Boolean) ? Array.from({ length: fine + 1 }, (_, i) => 2 * i / fine - 1) : plain ? [-1, -0.7, 0.7, 1] : [-1, -0.72, 0, 0.72, 1], soft = tone(C.soffit, 0.62), deep = tone(C.soffit, 0.3), lip = tone(C.tile, 0.7), trim = tone(C.red, 0.8);
    for (const [q, r, half, d, wall, inner] of [[0, 0, L, EZ, Z, null], [1, Math.PI / 2, EZ, L, L - over, Z], [2, Math.PI, L, EZ, Z, null], [3, -Math.PI / 2, EZ, L, L - over, Z]]) {
      if (q % 2 && !hip[q === 1 ? 1 : 0]) continue;
      const g = f.at(0, 0, r), X = u => (q === 2 ? -u : u) * L, y = u => (q % 2 ? prof(0) + up(q === 1 ? 1 : -1, u, 0) : Y(X(u), 0)), E = (h, o = 0) => U.map(u => [u * half, y(u) + h, d - o]);
      const W = U.map(u => { const w = q % 2 ? inner : u * (q ? -1 : 1) < 0 ? L - (hip[0] ? over : 0) : L - (hip[1] ? over : 0); return [u * w, plate + 0.3, wall]; });
      band(g, E(plain ? -0.16 : -0.12), E(0), lip); if (!plain) band(g, E(-0.23, 0.04), E(-0.11, 0.04), trim); band(g, W, E(-0.14, 0.02), soft, deep);
      if (rafters && !q) { const n = round(2 * L / rafters); for (let i = 0; i <= n; i++) { const u = -1 + 2 * (i + 0.5) / (n + 1), lim = u < 0 ? L - (hip[0] ? over : 0) : L - (hip[1] ? over : 0), x0 = max(-lim, min(lim, u * L)); g.spar([x0, plate + 0.2, wall], [x0 + (u * L - x0) * 0.93, plate + 0.2 + (y(u) - 0.44 - plate) * 0.93, wall + (d - wall) * 0.93], 0.15, 0.16, C.red, C.greenHi); } }
    }
  };
  const inside = x => (!joint[0] || x > -L + 0.45) && (!joint[1] || x < L - 0.45);
  if (clip || joint.some(Boolean)) keep(f, (x, y, z) => inside(x) && (!clip || clip(x + mid, y, z)), draw); else draw();
  return { eave, rise, EZ, plate, at: slopeAt({ eave, rise, EZ }), ridge: eave + rise };
}
