// Outside of the large cruise ship (measures: ./cruise-plan.js, shape kit: ./boat-geometry.js). Returns kit arrays plus `glass` (positions of
// the see-through panes: balcony fronts, wind screens, pool roofs).
//   cruiseHull(0)  near: every balcony, window, lifeboat     cruiseHull(1)  far: the same outline, windows as bands
//   deckGear()     what stands on the open decks: loungers, rails, tables. Drawn only when you are close
// Windows are part of the wall grid, never laid on top of it, so a ship a kilometre away does not flicker.
import { kit, poly, grid, block, tube, lathe, plan, bollard, PAINT, DECK, STEEL, CABIN, LAMP } from './boat-geometry.js';
import { Y, STEP, CABINS, CORES, DOORS, HB, HL, WING, HOUSE, BLOCK, TOP, PITCH, OPEN, ARM, HUT, halfAt, railTop, houseAt, frontAt, curve, stem, stern } from './cruise-plan.js';
import { guard, solidBlock } from './boat-cabin.js';
import { beam, lifeboat, funnel, mast, hullMarks, foredeck, roofs } from './cruise-fittings.js';
const { min, max, abs, hypot, round, sin, cos, PI } = Math;

const W = [0.93, 0.94, 0.95], SOFT = [0.8, 0.83, 0.86], BLUE = [0.03, 0.1, 0.3], SKY = [0.16, 0.42, 0.66], RED = [0.3, 0.05, 0.045], GR = [0.45, 0.48, 0.5], K = [0.05, 0.055, 0.065], TEAK = [0.36, 0.235, 0.14], COURT = [0.12, 0.34, 0.42], ORANGE = [0.93, 0.33, 0.05], PANE = [0.05, 0.085, 0.12], AQUA = [0.05, 0.5, 0.62], FRAME = [0.09, 0.1, 0.115];
const GLOW = [0.12, 0.75], BAND = [0.12, 0.5], ROOF = [0.12, 0.06], DIM = [0.12, 0.04];
export const both = f => { f(1); f(-1); };
// the same pick for the same window every time: about half of the cabins have their light on
const lit = (a, b) => (((a * 7919 + b * 104729) % 101) + 101) % 101 < 55;

/** corners between two pieces of a wall that turn less than this share one normal, so a round front shades round */
const SOFTEN = cos(0.45);
/**
 * Upright wall along points P = [[x, z], ...], facing away from the ship's middle line (or `face` = [x, z]). rows from the bottom:
 * { h: height, col, m } plain, or { h, pitch, pier, col, m, pane, glow } windows of `pitch` metres with a pier between them. The panes sit `deep`
 * metres back in the wall; cut = metres taken off the corners (portholes); in the detailed model they get a dark gasket and `bars` glazing bars.
 * skip(z, side) leaves a window out (open doors).
 */
export function wall(G, P, y0, rows, { col = W, face = null, skip = null, seed = 1 } = {}) {
  const E = []; // pieces: ends, length, unit direction, outward normal, normals at both ends
  for (let i = 0; i + 1 < P.length; i++) {
    const [x0, z0] = P[i], [x1, z1] = P[i + 1], L = hypot(x1 - x0, z1 - z0); if (L < 1e-3) continue;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; let nx = (z1 - z0) / L, nz = -(x1 - x0) / L;
    if (face ? nx * face[0] + nz * face[1] < 0 : nx * mx + nz * (mz - 40) * (abs(mx) < 1 ? 1 : 0) < 0) { nx = -nx; nz = -nz; }
    E.push({ i, x0, z0, L, dx: (x1 - x0) / L, dz: (z1 - z0) / L, n: [nx, nz], a: [nx, nz], b: [nx, nz] });
  }
  for (let k = 0; k + 1 < E.length; k++) { const p = E[k], q = E[k + 1], c = p.n[0] * q.n[0] + p.n[1] * q.n[1]; if (q.i === p.i + 1 && c > SOFTEN) { const u = [p.n[0] + q.n[0], p.n[1] + q.n[1]], l = hypot(...u); p.b = q.a = [u[0] / l, u[1] / l]; } }
  let y = y0;
  for (const [j, r] of rows.entries()) {
    const y1 = y + r.h; if (r.h < 1e-3) continue;
    for (const { i, x0, z0, L, dx, dz, n: N, a: Na, b: Nb } of E) {
      const at = (t, v, d = 0) => [x0 + dx * t + N[0] * d, v, z0 + dz * t + N[1] * d];
      const flat = (a, b, v0, v1, c, m, d = 0) => { if (b - a > 1e-3 && v1 - v0 > 1e-3) poly(G, [at(a, v0, d), at(b, v0, d), at(b, v1, d), at(a, v1, d)], c, m, [N[0], 0, N[1]]); };
      const quad = (a, b, c, m) => {
        if (b - a < 1e-3) return; const o = G.p.length; flat(a, b, y, y1, c, m); if (Na === N && Nb === N) return;
        for (const [k, t] of [[0, a], [1, b], [2, b], [3, a]]) { const f = t / L, u = Na[0] + (Nb[0] - Na[0]) * f, w = Na[1] + (Nb[1] - Na[1]) * f, l = hypot(u, w); G.n[o + 3 * k] = u / l; G.n[o + 3 * k + 1] = 0; G.n[o + 3 * k + 2] = w / l; }
      };
      if (!r.pitch || L < r.pitch * 0.6) { const w = !!r.pitch; quad(0, L, w && !r.pm ? r.pane || PANE : r.col || col, w && !r.pm ? DIM : r.m || PAINT); continue; }
      const n = max(1, round(L / r.pitch)), w = L / n, e = r.pier / 2, deep = G.lod ? 0 : r.deep ?? 0.12;
      const hole = (a, b, k) => {
        const pc = r.pane || PANE, pm = r.pm || (r.glow === false || !lit(k + i * 31, seed + j) ? DIM : GLOW), cc = r.col || col, cm = r.m || PAINT; flat(a, b, y, y1, pc, pm, -deep); if (!deep) return;
        const t = [dx, 0, dz], u = [-dx, 0, -dz], side = [r.reveal || cc, cm];
        poly(G, [at(a, y), at(a, y1), at(a, y1, -deep), at(a, y, -deep)], ...side, t); poly(G, [at(b, y), at(b, y1), at(b, y1, -deep), at(b, y, -deep)], ...side, u);
        poly(G, [at(a, y), at(b, y), at(b, y, -deep), at(a, y, -deep)], ...side, [0, 1, 0]); poly(G, [at(a, y1), at(b, y1), at(b, y1, -deep), at(a, y1, -deep)], ...side, [0, -1, 0]);
        if (r.cut) { const c = min(r.cut, (b - a) / 2, r.h / 2), K2 = G.fine ? [[0, 1], [0.134, 0.5], [0.5, 0.134], [1, 0]] : [[0, 1], [0.29, 0.29], [1, 0]]; // corners of a rounded window, in the plane of the wall
          for (const [u0, su] of [[a, 1], [b, -1]]) for (const [v0, sv] of [[y, 1], [y1, -1]]) for (let q = 0; q + 1 < K2.length; q++) poly(G, [at(u0, v0), at(u0 + su * c * K2[q][0], v0 + sv * c * K2[q][1]), at(u0 + su * c * K2[q + 1][0], v0 + sv * c * K2[q + 1][1])], cc, cm, [N[0], 0, N[1]]); }
        if (!G.fine || r.cut >= 0.3) return;
        const f = r.frame || FRAME, g = 0.05, d = -deep + 0.03; flat(a, a + g, y, y1, f, PAINT, d); flat(b - g, b, y, y1, f, PAINT, d); flat(a + g, b - g, y, y + g, f, PAINT, d); flat(a + g, b - g, y1 - g, y1, f, PAINT, d);
        for (let q = 1; q < (r.bars || 1); q++) { const c = a + (b - a) * q / r.bars; flat(c - 0.03, c + 0.03, y + g, y1 - g, f, PAINT, d); }
      };
      // the pier between two windows is one face
      quad(0, e, r.col || col, r.m || PAINT);
      for (let k = 0; k < n; k++) {
        const a = k * w, z = z0 + dz * (a + w / 2), x = x0 + dx * (a + w / 2);
        if (!skip?.(z, x, j)) hole(a + e, a + w - e, k);
        quad(a + w - e, k + 1 < n ? a + w + e : L, r.col || col, r.m || PAINT);
      }
    }
    y = y1;
  }
  return y;
}
/** points along a curve hw(z) from z0 to its tip z1, `step` metres apart along the curve: one window each */
export const even = (hw, z0, z1, step) => {
  const D = curve(hw, z0, z1, 160), A = [0]; for (let i = 1; i < D.length; i++) A.push(A[i - 1] + hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1]));
  const T = A[A.length - 1], n = max(2, round(T / step - 0.5)), S = T / (n + 0.5); // half a window at the tip: the two sides meet in the middle of one
  const o = []; for (let k = 0, i = 0; k <= n; k++) { const t = k * S; while (A[i + 1] < t) i++; const f = (t - A[i]) / (A[i + 1] - A[i] || 1); o.push([D[i][0] + (D[i + 1][0] - D[i][0]) * f, D[i][1] + (D[i + 1][1] - D[i][1]) * f]); }
  return o;
};
/** ledge round a wall: P moved outwards by `out`, top, face and underside. Hides where two decks of a stepped front meet and throws a line of shade */
export function ledge(G, P, y, h, out, col = W, m = PAINT) {
  const N = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; let n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; const q = P[P.length >> 1]; if (n[0] * q[0] + n[1] * (abs(q[0]) < 1 ? q[1] - 40 : 0) < 0) n = [-n[0], -n[1]]; return n; });
  const O = P.map((p, i) => [p[0] + N[i][0] * out, p[1] + N[i][1] * out]);
  for (const [v, u] of [[y + h, 1], [y, -1]]) strip(G, P, O, v, col, m, u);
  grid(G, [O.map(p => [p[0], y, p[1]]), O.map(p => [p[0], y + h, p[1]])], [col, m], q => { let k = 0, d = 1e9; O.forEach((p, i) => { const l = hypot(p[0] - q[0], p[1] - q[2]); if (l < d) { d = l; k = i; } }); return [q[0] - N[k][0], q[1], q[2] - N[k][1]]; });
}
/** level sheet between two lines of points of equal count */
const strip = (G, A, B, y, col, m, up = 1) => { for (let i = 0; i + 1 < A.length; i++) { const q = [A[i], A[i + 1], B[i + 1], B[i]]; const P = q.filter((p, k) => !q.some((o, j) => j < k && hypot(o[0] - p[0], o[1] - p[1]) < 1e-3)); if (P.length > 2) poly(G, P.map(([x, z]) => [x, y, z]), col, m, [0, up, 0]); } };
const mirror = (P, s) => P.map(([x, z]) => [x * s, z]);
const flat = (G, x0, x1, z0, z1, y, col, m = DECK, up = 1) => poly(G, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], col, m, [0, up, 0]);
/** see-through screen from a to b with posts and a handrail */
const screen = (G, T, a, b, y0, y1, step = 2.2) => { pane(T, a, b, y0, y1); if (G.lod) return; const L = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(L / step)); beam(G, [a[0], y1 + 0.02, a[1]], [b[0], y1 + 0.02, b[1]], 0.09, 0.06, GR, STEEL); for (let i = 0; i < n; i++) { const t = i / n; block(G, a[0] + (b[0] - a[0]) * t, y0 - 0.1, a[1] + (b[1] - a[1]) * t, 0.07, y1 - y0 + 0.1, 0.07, GR, STEEL); } };
const pane = (T, a, b, y0, y1) => T.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]);

export function cruiseHull(level = 0) {
  const G = kit(level), lod = !!G.lod, glass = [], fore = lod ? 7 : G.fine ? 34 : 22, aft = lod ? 2 : 6;
  // ── hull: bow and stern as a smooth skin, the straight middle as flat walls with windows ──
  const rows = (lod ? [[-8.8, RED], [-6.4, RED], [-3, RED], [0.35, BLUE], [2.2, W], [6.6, W], [9.8, W], [13, W]] : [[-8.8, RED], [-7.7, RED], [-6.4, RED], [-4.7, RED], [-3, RED], [-1.3, RED], [0.35, BLUE], [1.3, BLUE], [2.2, W], [3.7, W], [5.2, W], [6.6, W], [8.2, W], [9.8, W], [11.4, W], [13, W]]), cols = [];
  for (let i = 0; i <= aft; i++) cols.push([-1, i / aft]); for (let i = 0; i <= fore; i++) cols.push([1, 1 - (1 - i / fore) ** 1.6]);
  const zOf = ([k, t], y) => (k < 0 ? stern(y) + (-150 - stern(y)) * t : 60 + (stem(y) - 60) * t);
  both(s => {
    for (const k of [-1, 1]) {
      const C = cols.filter(c => c[0] === k), R = rows.map(([y]) => C.map(c => { const z = zOf(c, y); return [s * halfAt(y, z), y, z]; }));
      grid(G, R, j => [rows[j][1], PAINT], q => [0, q[1], min(q[2], 60)]);
      if (k > 0) { // bulwark round the bow, both faces
        const Z = C.map(c => zOf(c, 13)), a = Z.map(z => [s * halfAt(13, z), 13, z]), b = Z.map(z => [s * halfAt(13.6, z) * 1.004, railTop(z), z]);
        grid(G, [a, b], [W, PAINT], q => [0, q[1], min(q[2], 60)]); if (!lod) grid(G, [a, b].map(l => l.map(p => [p[0] - s * 0.14, p[1], p[2] - 0.1])), [SOFT, PAINT], q => [q[0] + s * 9, q[1], q[2] + 3]);
      }
    }
    const M = [[s * HB, -150], [s * HB, 60]]; for (const [a, b, c] of [[-8.8, -6.4, RED], [-6.4, -3, RED], [-3, 0.35, RED], [0.35, 2.2, BLUE]]) { const u = halfAt(a, 0), v = halfAt(b, 0); poly(G, [[s * u, a, -150], [s * u, a, 60], [s * v, b, 60], [s * v, b, -150]], c, PAINT, [s, -0.2, 0]); }
    if (lod) wall(G, M, 2.2, [{ h: 5.4 }, { h: 1.2, col: PANE, m: BAND }, { h: 1.9 }, { h: 1.4, col: PANE, m: BAND }, { h: 0.9 }]);
    else {
      // boarding doors: a real opening in decks 3's row, closed by doorPlugs() while nobody is near
      const D = DOORS.map(d => [d.z - d.w / 2, d.z + d.w / 2]), cut = [-150, ...D.flat().sort((a, b) => a - b), 60];
      wall(G, M, 2.2, [{ h: 1.6 }, { h: 0.8, pitch: 5.2, pier: 4.4, cut: 0.4, deep: 0.16 }, { h: 2 }]);
      for (let i = 0; i + 1 < cut.length; i++) { const P = [[s * HB, cut[i]], [s * HB, cut[i + 1]]]; if (i % 2) wall(G, P, 6.6 + 2.3, [{ h: 0.9 }]); else wall(G, P, 6.6, [{ h: 1.05 }, { h: 1.3, pitch: 3.5, pier: 1.7, cut: 0.25, deep: 0.16 }, { h: 0.85 }], { seed: 3 }); }
      wall(G, M, 9.8, [{ h: 0.8 }, { h: 1.7, pitch: 4.2, pier: 0.7, cut: 0.2, deep: 0.16, bars: 2 }, { h: 0.7 }], { seed: 4 });
    }
  });
  if (!lod) both(s => { for (const [y, h, z0, z1, d] of [[7.65, 1.3, 63, 100, 3.5], [10.6, 1.7, 63, 112, 4.2]]) for (let z = z0, k = 0; z < z1; z += d, k++) { // windows in the curved part: a raised rim round each pane
    const p = (Z, u, e) => [s * (halfAt(u, Z) + e), u, Z], w = d - 1.4, q = (a, b, c, e, col, m, o) => poly(G, [p(z + a, y + c, o), p(z + b, y + c, o), p(z + b, y + e, o), p(z + a, y + e, o)], col, m, [s, 0, 0.3]);
    q(0, w, 0, h, PANE, lit(k, y | 0) ? GLOW : DIM, 0.05); for (const [a, b, c, e] of [[-0.1, w + 0.1, -0.1, 0.03], [-0.1, w + 0.1, h - 0.03, h + 0.1], [-0.1, 0.03, 0, h], [w - 0.03, w + 0.1, 0, h]]) q(a, b, c, e, SOFT, PAINT, 0.1); } });
  // transom and keel plate
  for (let j = 0; j + 1 < rows.length; j++) { const [y0, c] = rows[j], y1 = rows[j + 1][0], a = halfAt(y0, stern(y0)), b = halfAt(y1, stern(y1)); poly(G, [[-a, y0, stern(y0)], [a, y0, stern(y0)], [b, y1, stern(y1)], [-b, y1, stern(y1)]], c, PAINT, [0, 0, -1]); }

  // ── decks 5 and 6: open promenade under the lifeboats, house set back behind it ──
  const n5 = lod ? 5 : 12, hs = lod ? curve(houseAt, 84, HOUSE.z1, n5) : [...even(houseAt, 84, HOUSE.z1, 2.8)];
  const H5 = [[HOUSE.hw, HOUSE.z0], [HOUSE.hw, 84], ...hs.slice(1)], Z5 = lod ? [-HL, -150, 60, 100, 130, 155, stem(13)] : [-HL, -160, -150, 60, 75, 90, 104, 116, 128, 140, 150, 160, 168, stem(13)];
  // deck 5 outside the house only: inside, the rooms bring their own floors
  { const cutZ = [...new Set([...Z5, HOUSE.z0, HOUSE.z1, ...(lod ? [] : [84, 96, 110, 118])])].sort((a, b) => a - b), Q = cutZ.map(z => [halfAt(13, z), z]);
    for (let i = 0; i + 1 < Q.length; i++) { const a = Q[i], b = Q[i + 1], m = (a[1] + b[1]) / 2; if (m < HOUSE.z0 || m > HOUSE.z1) strip(G, [a, b], mirror([a, b], -1), 13, TEAK, DECK); else both(s => strip(G, mirror([a, b], s), [a, b].map(([, z]) => [s * max(0, houseAt(z) - 0.02), z]), 13, TEAK, DECK)); } }
  const five = lod ? [{ h: 0.8 }, { h: 1.9, col: PANE, m: BAND }, { h: 1.2 }, { h: 1.3, col: PANE, m: BAND }, { h: 1 }] : [{ h: 0.6 }, { h: 2.0, pitch: 4, pier: 0.5, bars: 3 }, { h: 1.35 }, { h: 1.35, pitch: PITCH, pier: 1.2, bars: 2, cut: 0.15 }, { h: 0.9 }];
  both(s => {
    // lounge at the stern: glass over two decks. Doors to the promenade beside both lobbies
    const gaps = lod ? [] : CORES.map(z => [z + 3.6, z + 5.4]).sort((a, b) => a[0] - b[0]), zs = [-112, ...gaps.flat(), 84];
    wall(G, mirror([[HOUSE.hw, HOUSE.z0], [HOUSE.hw, -112]], s), 13, lod ? five : [{ h: 0.25 }, { h: 5, pitch: 2.9, pier: 0.16, col: GR }, { h: 0.95 }], { seed: 5 });
    for (let i = 0; i + 1 < zs.length; i++) { const P = mirror([[HOUSE.hw, zs[i]], [HOUSE.hw, zs[i + 1]]], s); if (i % 2) wall(G, P, 13 + 2.3, [{ h: 3.9 }]); else wall(G, P, 13, five, { seed: 6 }); }
    if (lod) wall(G, mirror(hs, s), 13, five, { seed: 7 });
    if (!lod) { flat(G, min(s * HOUSE.hw, s * BLOCK.hw), max(s * HOUSE.hw, s * BLOCK.hw), BLOCK.z0, BLOCK.z1, 18.95, SOFT, PAINT, -1); }
  });
  if (!lod) wall(G, [...hs, ...mirror(hs, -1).reverse()], 13, five.map(r => (r.pitch ? { ...r, pitch: 2.8, bars: 1, pier: 0.4 } : r)), { seed: 7 });
  wall(G, [[-HOUSE.hw, HOUSE.z0], [HOUSE.hw, HOUSE.z0]], 13, lod ? five : [{ h: 0.25 }, { h: 5, pitch: 2.7, pier: 0.16, col: GR }, { h: 0.95 }], { face: [0, -1], seed: 8 });
  flat(G, -HOUSE.hw, HOUSE.hw, HOUSE.z0, BLOCK.z0, 19.2, TEAK); // terrace over the lounge
  // underside of the front of the block over the promenade
  if (!lod) both(s => { const F = curve(z => frontAt(z, 0), BLOCK.z1, BLOCK.front, 8); strip(G, mirror(F, s), F.map(([, z]) => [s * max(0, houseAt(z) - 0.4), z]), 18.95, SOFT, PAINT, -1); });

  // ── decks 7 to 13: balcony cabins, rounded front, terraces aft ──
  const cab = (BLOCK.z1 - BLOCK.z0) / PITCH, near = !lod, edge = (k, n) => curve(z => frontAt(z, k), BLOCK.z1, BLOCK.front - BLOCK.rake * k, n);
  CABINS.forEach((d, k) => {
    const y = Y[d], E = edge(k, lod ? 4 : 24), up = k < 6 ? edge(k + 1, lod ? 4 : 24) : null, deck12 = d === 12;
    both(s => {
      const X = s * BLOCK.hw, I = s * BLOCK.wall, x0 = min(X, I), x1 = max(X, I);
      if (lod) wall(G, [[X, BLOCK.z0], [X, BLOCK.z1]], y - 0.25, [{ h: 0.3 }, { h: 1.0, col: [0.36, 0.5, 0.54] }, { h: 1.25, col: PANE, m: BAND }, { h: 0.25 }]);
      else {
        flat(G, x0, x1, BLOCK.z0, BLOCK.z1, y, TEAK); flat(G, x0, x1, BLOCK.z0, BLOCK.z1, y + STEP - 0.25, W, PAINT, -1);
        poly(G, [[X, y - 0.25, BLOCK.z0], [X, y - 0.25, BLOCK.z1], [X, y + 0.05, BLOCK.z1], [X, y + 0.05, BLOCK.z0]], W, PAINT, [s, 0, 0]);
        const open = z => OPEN.some(([t, c]) => t === s && abs(c - z) < 0.5);
        wall(G, [[I, BLOCK.z0], [I, BLOCK.z1]], y, [{ h: 2.12, pitch: PITCH, pier: 0.9, bars: 2, deep: 0.08, reveal: GR }, { h: 0.43 }], { skip: open, seed: d });
        for (let i = 0; i <= cab; i++) { const z = BLOCK.z0 + i * PITCH, P = [[I, y, z], [X - s * 0.1, y, z], [X - s * 0.1, y + 2.55, z], [I, y + 2.55, z]]; if (i) poly(G, P, SOFT, PAINT, [0, 0, -1]); if (i < cab) poly(G, P, SOFT, PAINT, [0, 0, 1]); }
        for (let i = 0; i <= cab; i += 10) block(G, X - s * 0.18, y - 0.25, min(BLOCK.z1 - 0.3, max(BLOCK.z0 + 0.3, BLOCK.z0 + i * PITCH)), 0.4, STEP, 0.6, W); // full-height ribs between groups of cabins
        pane(glass, [X - s * 0.05, BLOCK.z0], [X - s * 0.05, BLOCK.z1], y + 0.08, y + 1.08); block(G, X - s * 0.05, y + 1.08, (BLOCK.z0 + BLOCK.z1) / 2, 0.09, 0.06, BLOCK.z1 - BLOCK.z0, GR, STEEL);
      }
      // front with wide windows; the bridge has its own band
      const F = mirror(E, s); if (lod) wall(G, F, y - 0.25, [{ h: 1.05 }, { h: 1.2, col: PANE, m: BAND }, { h: 0.55 }]);
      else if (deck12) { const D = even(z => frontAt(z, k), BLOCK.z1, BLOCK.front - BLOCK.rake * k, 0.5), w = z => frontAt(z, k); wall(G, mirror([...D.filter(p => p[1] < 104.8), [w(105.2), 105.2]], s).filter((p, i, a) => i % 3 === 0 || i === a.length - 1), y - 0.25, [{ h: 1.15 }, { h: 1.55, pitch: 1.5, pier: 0.14, col: K }, { h: 0.1 }], { seed: 20 + d }); }
      if (up && (lod || deck12)) { strip(G, F, mirror(up, s), y + STEP - 0.25, SOFT, PAINT); } else { /* roof below */ }
    });
    if (near) {
      const f = z => frontAt(z, k), tip = BLOCK.front - BLOCK.rake * k, half = even(f, BLOCK.z1, tip, 2.6), all = [...half, ...mirror(half, -1).reverse()];
      if (deck12) { const D = even(f, BLOCK.z1, tip, 1.5).filter(p => p[1] > 110); wall(G, [[f(109.8), 109.8], ...D, ...mirror(D, -1).reverse(), [-f(109.8), 109.8]], y - 0.25, [{ h: 1.15 }, { h: 1.55, pitch: 1.5, pier: 0.14, col: K }, { h: 0.1 }], { seed: 20 + d }); }
      else { // the wall leans back to where the next deck begins: a smooth raked front instead of steps
        const o = G.p.length; wall(G, all, y - 0.25, [{ h: 1.0 }, { h: 1.4, pitch: 2.6, pier: 0.62, cut: 0.16, deep: 0.16, bars: 2 }, { h: 0.4 }], { seed: 20 + d });
        const len = tip - BLOCK.z1, lean = BLOCK.rake / STEP; for (let i = o; i < G.p.length; i += 3) { const u = max(0, G.p[i + 2] - BLOCK.z1) / len; G.p[i + 2] -= u * BLOCK.rake * (G.p[i + 1] - y + 0.25) / STEP; const n = [G.n[i], G.n[i + 1] + max(0, G.n[i + 2]) * lean * u, G.n[i + 2]], l = hypot(...n); for (const q of [0, 1, 2]) G.n[i + q] = n[q] / l; }
      }
      const lip = edge(k, G.fine ? 20 : 12); if (!deck12) both(s => ledge(G, mirror(lip, s), y - 0.32, 0.2, k ? 0.14 : 0.4));
    }
    // stern: balconies on both sides of a glass bay that runs up all seven decks
    if (lod) { wall(G, [[-BLOCK.hw, BLOCK.z0], [BLOCK.hw, BLOCK.z0]], y - 0.25, [{ h: 0.8 }, { h: 1.5, col: PANE, m: BAND }, { h: 0.5 }], { face: [0, -1] }); return; }
    const zb = BLOCK.z0, B = 6.4; wall(G, [[-B, zb], [-B + 1.5, zb - 1.9], [B - 1.5, zb - 1.9], [B, zb]], y - 0.25, [{ h: 0.3 }, { h: 2.4, pitch: 1.55, pier: 0.12, col: GR, deep: 0.1 }, { h: 0.1 }], { face: [0, -1], seed: 50 + d });
    both(s => {
      const m = s * (B + BLOCK.hw) / 2, w = BLOCK.hw - B; wall(G, [[s * B, zb], [s * BLOCK.hw, zb]], y - 0.25, [{ h: 0.25 }, { h: 2.15, pitch: w / 4, pier: 0.9, bars: 3, deep: 0.08, reveal: GR }, { h: 0.4 }], { face: [0, -1], seed: 40 + d });
      block(G, m, y - 0.25, zb - 0.95, w, 0.25, 1.9, W); flat(G, min(s * B, s * BLOCK.hw), max(s * B, s * BLOCK.hw), zb - 1.85, zb, y + 0.01, TEAK); flat(G, min(s * B, s * BLOCK.hw), max(s * B, s * BLOCK.hw), zb - 1.9, zb, y - 0.255, W, PAINT, -1);
      pane(glass, [s * B, zb - 1.82], [s * BLOCK.hw, zb - 1.82], y + 0.05, y + 1.05); pane(glass, [s * (BLOCK.hw - 0.05), zb - 1.82], [s * (BLOCK.hw - 0.05), zb], y + 0.05, y + 1.05); block(G, m, y + 1.05, zb - 1.82, w, 0.06, 0.09, GR, STEEL); block(G, s * (BLOCK.hw - 0.05), y + 1.05, zb - 0.9, 0.09, 0.06, 1.85, GR, STEEL);
      for (let i = 0; i <= 4; i++) block(G, s * (B + 0.15 + i * (w - 0.2) / 4), y, zb - (i ? 0.85 : 0.95), i ? 0.09 : 0.5, STEP - 0.25, i ? 1.7 : 1.9, i ? SOFT : W);
      if (G.fine) for (let i = 0; i < 12; i++) block(G, s * (B + 0.6 + i * (w - 0.7) / 11), y, zb - 1.82, 0.05, 1.05, 0.05, GR, STEEL);
    });
  });
  // bridge: a gallery across the ship with wings beyond the sides
  { const y = Y[12], R = [{ h: 1.5, pitch: 1.5, pier: 0.14, col: K }], z0 = 105.2, z1 = 109.8;
    block(G, 0, y - 0.3, (z0 + z1) / 2, 2 * WING, 0.28, z1 - z0, W); block(G, 0, y + 2.5, (z0 + z1) / 2, 2 * WING + 0.7, 0.3, z1 - z0 + 0.9, W);
    if (!lod) { block(G, 0, y + 2.8, (z0 + z1) / 2, 2 * WING, 0.1, z1 - z0, SOFT); both(s => { // side lights in their screens, searchlights, struts under the wings
      block(G, s * (WING - 0.2), y + 2.85, z1 - 0.7, 0.6, 0.55, 0.9, K); block(G, s * (WING + 0.12), y + 2.95, z1 - 0.7, 0.08, 0.34, 0.5, s > 0 ? [0.75, 0.05, 0.04] : [0.03, 0.55, 0.2], LAMP); lathe(G, [s * (WING - 2.4), y + 2.85, z1 - 0.8], [[0.08, 0], [0.08, 0.5], [0.3, 0.55], [0.3, 1.05], [0.1, 1.15]], SOFT, PAINT, { n: 10 });
      for (const z of [z0 + 0.7, z1 - 0.7]) beam(G, [s * (WING - 1.2), y - 0.32, z], [s * (WING - 5.4), y - 2.5, z], 0.26, 0.34); }); }
    both(s => { for (const [P, f] of [[[[s * WING, z0], [s * WING, z1]], [s, 0]], [[[s * 12, z1], [s * WING, z1]], [0, 1]], [[[s * 14, z0], [s * WING, z0]], [0, -1]]]) { wall(G, P, y - 0.02, [{ h: 1.02 }], { face: f }); wall(G, P, y + 1, R, { face: f }); } }); }

  // ── deck 14: pool deck, houses fore and aft, pools between them ──
  const E14 = edge(7, lod ? 4 : 18), y14 = Y[14], y15 = Y[15], P14 = [[BLOCK.hw, BLOCK.z0], [BLOCK.hw, BLOCK.z1], ...E14.slice(1)];
  strip(G, P14.slice(1), mirror(P14.slice(1), -1), y14, TEAK, DECK); flat(G, -BLOCK.hw, BLOCK.hw, TOP.aftCore[1], TOP.indoor[0], y14, TEAK); flat(G, -BLOCK.hw, BLOCK.hw, BLOCK.z0, TOP.buffet[0], y14, TEAK); flat(G, -17.6, 17.6, TOP.fore[1], BLOCK.z1, y14, TEAK);
  both(s => { for (const [a, b] of [[TOP.buffet[0], TOP.aftCore[1]], [TOP.indoor[0], BLOCK.z1]]) flat(G, min(s * 17.6, s * BLOCK.hw), max(s * 17.6, s * BLOCK.hw), a, b, y14, TEAK); });
  both(s => { const P = mirror(P14, s); wall(G, P, y14 - 0.25, [{ h: 0.45 }]); for (let i = 0; i + 1 < P.length; i++) screen(G, glass, P[i], P[i + 1], y14 + 0.2, y14 + 1.5); });
  wall(G, [[-BLOCK.hw, BLOCK.z0], [BLOCK.hw, BLOCK.z0]], y14 - 0.25, [{ h: 0.45 }], { face: [0, -1] }); screen(G, glass, [-BLOCK.hw, BLOCK.z0], [BLOCK.hw, BLOCK.z0], y14 + 0.2, y14 + 1.5);
  const big = lod ? [{ h: 0.5 }, { h: 2.3, col: PANE, m: BAND }, { h: 0.8 }] : [{ h: 0.45 }, { h: 2.45, pitch: 2.6, pier: 0.18 }, { h: 0.7 }];
  // side walls of the houses with a door at the lobbies; [z0, z1]
  const house = (z0, z1, hw, y, r, { ends = 3, gate = null } = {}) => {
    both(s => { const Z = gate ? [z0, gate - 0.95, gate + 0.95, z1] : [z0, z1]; for (let i = 0; i + 1 < Z.length; i++) wall(G, [[s * hw, Z[i]], [s * hw, Z[i + 1]]], y + (i % 2 ? 2.3 : 0), i % 2 ? [{ h: r.reduce((v, q) => v + q.h, 0) - 2.3 }] : r, { seed: 60 + z0 }); });
    for (const [b, z, f] of [[1, z0, -1], [2, z1, 1]]) if (ends & b) for (const [a, c] of [[-hw, -1.4], [1.4, hw]]) wall(G, [[a, z], [c, z]], y, r, { face: [0, f], seed: 61 + z1 });
    for (const [b, z, f] of [[1, z0, -1], [2, z1, 1]]) if (ends & b) wall(G, [[-1.4, z], [1.4, z]], y + 2.3, [{ h: r.reduce((v, q) => v + q.h, 0) - 2.3 }], { face: [0, f] });
  };
  house(TOP.indoor[0], TOP.fore[1], 17.6, y14, big, { ends: 1, gate: CORES[0] + 4.5 }); house(TOP.buffet[0], TOP.aftCore[1], 17.6, y14, big, { ends: 3, gate: CORES[1] + 4.5 });
  // glass garden over the front: ribs and panes, open to the sky at the ends of the ribs
  const [d0, d1, dw] = TOP.dome, ribs = lod ? 4 : 11, arch = z => { const f = z <= 84 ? 1 : max(0.35, 1 - ((z - 84) / 22) ** 2.4); return f; };
  { const S = [[1, 0], [1, 0.42], [0.86, 0.74], [0.55, 0.95], [0, 1]], pt = (z, i, s) => [s * dw * arch(z) * S[i][0], y14 + 5.6 * S[i][1], z];
    for (let r = 0; r <= ribs; r++) { const z = d0 + (d1 - d0) * r / ribs, P = []; for (let i = 0; i < 5; i++) P.push(pt(z, i, 1)); for (let i = 3; i >= 0; i--) P.push(pt(z, i, -1)); if (!lod) tube(G, P, 0.13, W, PAINT, 4);
      if (r < ribs) { const z1 = d0 + (d1 - d0) * (r + 1) / ribs; both(s => { for (let i = 0; i < 4; i++) { const q = [pt(z, i, s), pt(z1, i, s), pt(z1, i + 1, s), pt(z, i + 1, s)]; if (lod) poly(G, q, SKY.map(v => v * 0.6), ROOF, [q[0][0] + q[2][0], i > 1 ? 9 : 0.1, 0]); else for (const j of [0, 1, 2, 0, 2, 3]) glass.push(...q[j]); } }); } }
    if (lod) poly(G, [pt(d1, 0, 1), pt(d1, 1, 1), pt(d1, 2, 1), pt(d1, 3, 1), pt(d1, 4, 1), pt(d1, 3, -1), pt(d1, 2, -1), pt(d1, 1, -1), pt(d1, 0, -1)], SKY.map(v => v * 0.6), ROOF, [0, 0, 1]); }
  // deck 15: a sun deck on the houses and a running track beside the pools, open in the middle
  const roof = (x0, x1, z0, z1, col = TEAK) => { flat(G, x0, x1, z0, z1, y15, col); flat(G, x0, x1, z0, z1, y15 - 0.4, SOFT, PAINT, -1); };
  { // the stair of each lobby comes up through the deck: leave its opening
    for (const [z0, z1, c] of [[TOP.fore[0], TOP.fore[1], CORES[0]], [TOP.aftCore[0], TOP.aftCore[1], CORES[1]]]) { const a = c - 2.5, b = c + 2.5; roof(-17.6, 17.6, z0, a); roof(-17.6, 17.6, b, z1); roof(-17.6, -1.1, a, b); roof(1.1, 17.6, a, b); }
    roof(-17.6, 17.6, TOP.buffet[0], TOP.buffet[1], COURT);
    both(s => { const a = s * TOP.ring, b = s * 20.6; roof(min(a, b), max(a, b), TOP.aftCore[1], TOP.indoor[0], [0.35, 0.42, 0.5]); roof(min(s * 17.6, b), max(s * 17.6, b), TOP.buffet[0], TOP.aftCore[1], [0.35, 0.42, 0.5]); roof(min(s * 14, b), max(s * 14, b), TOP.indoor[0], TOP.fore[0], [0.35, 0.42, 0.5]); roof(min(s * 17.6, b), max(s * 17.6, b), TOP.fore[0], TOP.fore[1], [0.35, 0.42, 0.5]);
      for (const x of [a, b]) { const e = x === a; wall(G, [[x, e ? TOP.aftCore[1] : TOP.buffet[0]], [x, e ? TOP.indoor[0] : TOP.fore[1]]], y15 - 0.4, [{ h: 0.5 }], { face: [e ? -s : s, 0] }); }
      screen(G, glass, [b, TOP.buffet[0]], [b, TOP.fore[1]], y15 + 0.1, y15 + 1.25);
      if (!lod) for (let z = TOP.buffet[0] + 6; z < TOP.fore[1]; z += 9) block(G, s * 20.2, y14, z, 0.35, 3.2, 0.35, W); });
    for (const [z, f] of [[TOP.buffet[0], -1], [TOP.fore[1], 1]]) { wall(G, [[-20.6, z], [20.6, z]], y15 - 0.4, [{ h: 0.5 }], { face: [0, f] }); screen(G, glass, [-20.6, z], [20.6, z], y15 + 0.1, y15 + 1.25); }
  }
  // ends of the deck over the open pools, and the sliding glass roof of the indoor pool
  for (const [z, f] of [[TOP.indoor[0], -1], [TOP.aftCore[1], 1]]) wall(G, [[-TOP.ring, z], [TOP.ring, z]], y15 - 0.4, [{ h: 0.5 }], { face: [0, f] });
  { const n = lod ? 2 : 6, [a, b] = TOP.indoor; for (let i = 0; i < n; i++) { const z0 = a + (b - a) * i / n, z1 = a + (b - a) * (i + 1) / n, h = y15 + 0.05; both(s => { const q = [[0, h + 2.6, z0], [0, h + 2.6, z1], [s * 14, h + 0.5, z1], [s * 14, h + 0.5, z0]]; if (lod) poly(G, q, SKY.map(v => v * 0.6), ROOF, [s * 0.2, 1, 0]); else { for (const j of [0, 1, 2, 0, 2, 3]) glass.push(...q[j]); tube(G, [[0, h + 2.6, z0], [s * 14, h + 0.5, z0]], 0.12, W, PAINT, 4); } }); }
    both(s => { wall(G, [[s * 14, a], [s * 14, b]], y15, [{ h: 0.55 }]); wall(G, [[s * 13.9, a], [s * 13.9, b]], y15 - 0.4, [{ h: 0.95 }], { face: [-s, 0] }); }); for (const [z, f] of [[a, -1], [b, 1]]) poly(G, [[-14, y15, z], [14, y15, z], [14, y15 + 0.55, z], [0, y15 + 2.65, z], [-14, y15 + 0.55, z]], W, PAINT, [0, 0, f]);
    if (!lod) tube(G, [[0, y15 + 2.7, a], [0, y15 + 2.7, b]], 0.16, W, PAINT, 4); }

  // ── sports hall, funnel, mast, arm ──
  const [c0, c1, cw] = TOP.court, hall = lod ? [{ h: 0.6 }, { h: 2.6, col: PANE, m: BAND }, { h: 1 }, { h: 2.6, col: SKY }, { h: 0.9 }] : [{ h: 0.5 }, { h: 2.6, pitch: 2.5, pier: 0.25 }, { h: 0.9 }, { h: 2.6, pitch: 5, pier: 0.6, pane: SKY, glow: false }, { h: 1.1 }];
  house(c0, c1, cw, y15, hall, { ends: 2 }); wall(G, [[-cw, c0], [cw, c0]], y15, hall, { face: [0, -1] });
  both(s => poly(G, [[s * cw, y15 + 7.7, c0], [s * cw, y15 + 7.7, c1], [0, y15 + 8.9, c1], [0, y15 + 8.9, c0]], W, PAINT, [s * 0.1, 1, 0])); for (const [z, f] of [[c0, -1], [c1, 1]]) poly(G, [[-cw, y15 + 7.7, z], [cw, y15 + 7.7, z], [0, y15 + 8.9, z]], W, PAINT, [0, 0, f]);
  funnel(G); mast(G); hullMarks(G); roofs(G);
  // foot of the arm of the observation capsule: a tower between the pools (the arm itself moves: capsuleArm)
  block(G, ARM.x, y14, ARM.z - 1.6, 4.4, ARM.y - y14 - 0.8, 4, W); block(G, ARM.x, ARM.y - 0.8, ARM.z - 1.6, 5.2, 0.5, 4.8, BLUE);
  for (const c of CORES) { house(c - 3.6, c + HUT, 7.6, y15, [{ h: 0.4 }, { h: 2, pitch: 2.4, pier: 0.4 }, { h: 0.5 }], { ends: 2 }); wall(G, [[-7.6, c - 3.6], [7.6, c - 3.6]], y15, [{ h: 2.9 }], { face: [0, -1] }); flat(G, -7.9, 7.9, c - 3.9, c + HUT + 0.6, y15 + 3, SOFT, PAINT); flat(G, -7.9, 7.9, c - 3.9, c + HUT + 0.6, y15 + 2.85, W, PAINT, -1); both(s => poly(G, [[s * 7.9, y15 + 2.85, c - 3.9], [s * 7.9, y15 + 2.85, c + HUT + 0.6], [s * 7.9, y15 + 3, c + HUT + 0.6], [s * 7.9, y15 + 3, c - 3.9]], W, PAINT, [s, 0, 0])); }
  // aft end of deck 15: surf slope and the glass wind tunnel
  { const z0 = -155, z1 = -137.5, P = [[0, y15 + 0.5], [0.45, y15 + 0.6], [0.8, y15 + 1.7], [1, y15 + 3.6]].map(([t, y]) => [z0 + (z1 - z0) * t, y]); grid(G, P.map(([z, y]) => [[-14, y, z], [-4, y, z]]), [AQUA, [0.1, 0.12]], q => [q[0], q[1] - 5, q[2]]); for (const x of [-14.4, -3.6]) { const Q = [[x, y15, z0], ...P.map(([z, y]) => [x, y + 0.7, z]), [x, y15, z1]]; for (const f of [-1, 1]) poly(G, Q.map(p => [p[0] + f * 0.15, p[1], p[2]]), BLUE, PAINT, [f, 0, 0]); } poly(G, [[-14.4, y15, z1], [-3.6, y15, z1], [-3.6, y15 + 4.3, z1], [-14.4, y15 + 4.3, z1]], SOFT, PAINT, [0, 0, 1]);
    lathe(G, [9, y15, -147], [[3.6, 0], [3.6, 1.4], [2.3, 2.2], [2.3, 7.4], [3.8, 8.6], [3.8, 11.6], [2.6, 12.6]], W, PAINT, { n: 14 }); lathe(G, [9, y15 + 2.6, -147], [[2.36, 0], [2.36, 4.4]], SKY, CABIN, { n: 14, ends: false }); }

  // ── pools: rims, water, screen ──
  const pool = (x, z, w, l, y) => { const r = 0.5; for (const s of [-1, 1]) { block(G, x + s * (w / 2 + r / 2), y, z, r, 0.45, l + 2 * r, W); block(G, x, y, z + s * (l / 2 + r / 2), w, 0.45, r, W); } flat(G, x - w / 2, x + w / 2, z - l / 2, z + l / 2, y + 0.3, AQUA, [0.05, 0.35]); };
  pool(0, -22, 9, 15, y14); both(s => { lathe(G, [s * 8.2, y14, -36], [[2.2, 0], [2.2, 0.7], [1.75, 0.7], [1.75, 0.5]], W, PAINT, { n: 12, ends: false }); lathe(G, [s * 8.2, y14 + 0.3, -36], [[1.8, 0], [1.8, 0.2]], AQUA, [0.05, 0.4], { n: 12 }); });
  if (!lod) { pool(0, 24, 7, 13, y14); pool(0, 82, 8, 9, y14); }
  block(G, 0, y15 + 0.2, -45.6, 12.5, 7, 0.7, K); poly(G, [[-5.9, y15 + 0.5, -45.2], [5.9, y15 + 0.5, -45.2], [5.9, y15 + 6.9, -45.2], [-5.9, y15 + 6.9, -45.2]], [0.12, 0.3, 0.5], [0.2, 0.9], [0, 0, 1]); both(s => block(G, s * 5, y14, -45.6, 0.7, y15 + 0.2 - y14, 0.7, W));

  // ── lifeboats under the cabins, on their davits ──
  for (let i = 0; i < 9; i++) both(s => lifeboat(G, s, -128 + i * 26 + (i > 4 ? 4 : 0)));

  // ── bow: helideck, winches, breakwater ──
  foredeck(G);
  if (!lod) {
    // door frames of the boarding gates: a lit surround
    for (const d of DOORS) both(s => { for (const e of [-1, 1]) block(G, s * (HB + 0.03), d.y, d.z + e * (d.w / 2 + 0.1), 0.1, 2.45, 0.2, SKY); block(G, s * (HB + 0.03), d.y + 2.3, d.z, 0.1, 0.18, d.w + 0.4, SKY, LAMP); });
  }
  return { G, glass };
}
/** what closes the openings of the near hull while the rooms behind them are not drawn. G.group = [first index, end, block of cruise-rooms.js or deck of cabins] */
export function doorPlugs() {
  const G = kit(0), X = (x, z0, z1, y, h, col, m = PAINT, s = Math.sign(x)) => poly(G, [[x, y, z0], [x, y, z1], [x, y + h, z1], [x, y + h, z0]], col, m, [s, 0, 0]);
  G.group = []; const as = (k, f) => { const a = G.i.length; f(); G.group.push([a, G.i.length, k]); };
  both(s => {
    as('d3', () => { for (const d of DOORS) X(s * (HB - 0.1), d.z - d.w / 2, d.z + d.w / 2, d.y, 2.3, SOFT); });
    as('d45', () => { for (const z of CORES) X(s * 16.15, z + 3.6, z + 5.4, 13, 2.3, SKY, DIM); }); as('top', () => { for (const z of CORES) X(s * 17.55, z + 3.55, z + 5.45, Y[14], 2.3, SKY, DIM); });
    for (const [t, z] of OPEN) if (t === s) CABINS.forEach(d => as(d, () => X(s * (BLOCK.wall - 0.05), z - PITCH / 2 + 0.45, z + PITCH / 2 - 0.45, Y[d], 2.12, PANE, d % 2 ? GLOW : DIM)));
  });
  const Z = (z, f, y) => poly(G, [[-1.4, y, z], [1.4, y, z], [1.4, y + 2.3, z], [-1.4, y + 2.3, z]], SKY, DIM, [0, 0, f]);
  as('top', () => { Z(TOP.indoor[0] + 0.05, -1, Y[14]); Z(TOP.buffet[0] + 0.05, -1, Y[14]); Z(TOP.aftCore[1] - 0.05, 1, Y[14]); Z(TOP.court[1] - 0.05, 1, Y[15]); for (const c of CORES) Z(c + HUT - 0.05, 1, Y[15]); });
  return G;
}
/** arm and capsule, drawn round the hinge: +z along the arm */
export function capsuleArm() {
  const A = kit(0), C = kit(0), glass = [];
  for (const x of [-0.9, 0.9]) tube(A, [[x, 0, -3], [x, 0, ARM.len]], 0.32, W, PAINT, 8);
  for (let k = 0; k < 14; k++) { const z = k * 3; tube(A, [[-0.9, 0, z], [0.9, 0, min(ARM.len, z + 3)]], 0.12, W, PAINT, 4); }
  block(A, 0, -0.9, -4.2, 3, 1.8, 2.6, BLUE); lathe(A, [0, 0, 0], [[0.9, -1.6], [0.9, 1.6]], GR, STEEL, { axis: 'x', n: 12 }); lathe(A, [0, 0, ARM.len], [[0.45, -1.3], [0.45, 1.3]], GR, STEEL, { axis: 'x', n: 10 });
  // capsule: 7 m long glass egg for 14 people; its floor is y 0
  const R = 2.35; lathe(C, [0, -0.35, 0], [[1.2, 0], [2.1, 0.12], [R, 0.35]], W, PAINT, { n: 20 }); lathe(C, [0, 0.0, 0], [[0.001, 0.012], [R - 0.08, 0.012]], [0.2, 0.24, 0.3], [0.8, -0.42], { n: 20, ends: false });
  poly(C, Array.from({ length: 20 }, (_, i) => [(R - 0.06) * cos(i / 10 * PI), 0.01, (R - 0.06) * sin(i / 10 * PI)]), [0.2, 0.24, 0.3], [0.8, -0.42], [0, 1, 0]);
  const prof = [[R, 0], [R + 0.18, 1], [R, 2], [1.5, 2.85], [0.5, 3.1]], n = 16, p = ([r, h], i) => [r * cos(i / n * 2 * PI), h, r * sin(i / n * 2 * PI)];
  for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { const q = [p(prof[j], i), p(prof[j], i + 1), p(prof[j + 1], i + 1), p(prof[j + 1], i)]; for (const k of [0, 1, 2, 0, 2, 3]) glass.push(...q[k]); } if (i % 2 === 0) tube(C, prof.map(q => p(q, i)), 0.045, W, PAINT, 4); }
  for (const h of [0.02, 2]) tube(C, Array.from({ length: n + 1 }, (_, i) => p([R, h], i)), 0.06, W, PAINT, 4); tube(C, Array.from({ length: n + 1 }, (_, i) => p([R - 0.1, 1.05], i)), 0.03, GR, STEEL, 4);
  lathe(C, [0, 2.85, 0], [[1.5, 0], [0.5, 0.35], [0.4, 0.9]], W, PAINT, { n: 14 });
  return { A, C, glass };
}
/** gear of the open decks with its solids: promenade rail, loungers, tables, whirlpools. S collects solid parts */
export function deckGear(S = []) {
  const G = kit(0), y14 = Y[14], y15 = Y[15];
  both(s => {
    const Z = [-173.35, -150, -100, -50, 0, 60, 75, 90, 104, 116]; guard(G, S, Z.map(z => [s * (halfAt(13, z) - 0.12), z]), 13, 1.1, { step: 2.4 });
    for (let z = -146; z < 96; z += 12) if (!CORES.some(c => abs(c + 4 - z) < 4)) { block(G, s * 16.6, 13.4, z, 0.5, 0.06, 1.7, TEAK, DECK); block(G, s * 16.42, 13.45, z, 0.07, 0.5, 1.7, TEAK, DECK); for (const e of [-0.7, 0.7]) block(G, s * 16.6, 13, z + e, 0.4, 0.4, 0.07, K); S.push({ low: 13, top: 13.95, pts: s > 0 ? [[16.3, z - 0.85], [16.9, z - 0.85], [16.9, z + 0.85], [16.3, z + 0.85]] : [[-16.9, z - 0.85], [-16.3, z - 0.85], [-16.3, z + 0.85], [-16.9, z + 0.85]], in: true, see: true }); }
  });
  guard(G, S, [[-19.6, -HL + 0.2], [19.6, -HL + 0.2]], 13, 1.1, { step: 2.4 });
  // lounger facing the pool: x, z, height, direction across the ship
  const bed = (x, z, y, d, c) => { block(G, x, y + 0.28, z, 1.25, 0.1, 0.62, c, DECK); poly(G, [[x - d * 0.6, y + 0.38, z - 0.31], [x - d * 0.6, y + 0.38, z + 0.31], [x - d * 1.05, y + 0.85, z + 0.31], [x - d * 1.05, y + 0.85, z - 0.31]], c, DECK, [d, 1, 0]); poly(G, [[x - d * 0.62, y + 0.34, z - 0.31], [x - d * 0.62, y + 0.34, z + 0.31], [x - d * 1.07, y + 0.83, z + 0.31], [x - d * 1.07, y + 0.83, z - 0.31]], c, DECK, [-d, -1, 0]); block(G, x, y, z, 1.1, 0.28, 0.08, GR); };
  const row = (x, z0, z1, y, d, c) => { for (let z = z0; z <= z1; z += 0.95) bed(x, z, y, d, c); const a = min(x + 0.62, x - d * 1.05), b = max(x + 0.62, x - d * 1.05, x - 0.62); S.push({ low: y, top: y + 0.8, pts: [[min(a, x - 0.62), z0 - 0.35], [b, z0 - 0.35], [b, z1 + 0.35], [min(a, x - 0.62), z1 + 0.35]], in: true, see: true }); };
  const NAVY = [0.1, 0.25, 0.5], SAND = [0.85, 0.8, 0.68];
  both(s => { row(s * 8.2, -29, -15.5, y14, -s, NAVY); row(s * 11.4, -29, -15.5, y14, -s, NAVY); row(s * 11.4, -10, 2, y14, -s, SAND); row(s * 18.2, -30, -18, y15, -s, SAND); row(s * 18.2, -12, 0, y15, -s, SAND); row(s * 15.2, -40, -30, y15, -s, NAVY); row(s * 8, 18, 30, y14, -s, SAND); row(s * 8, 76, 88, y14, -s, NAVY);
    guard(G, S, [[s * (TOP.ring + 0.08), TOP.aftCore[1]], [s * (TOP.ring + 0.08), TOP.indoor[0]]], y15, 1.1, { step: 2.4 }); });
  guard(G, S, [[-TOP.ring, TOP.indoor[0] + 0.1], [-2.7, TOP.indoor[0] + 0.1]], y15); guard(G, S, [[2.7, TOP.indoor[0] + 0.1], [TOP.ring, TOP.indoor[0] + 0.1]], y15); guard(G, S, [[-2.7, TOP.indoor[0] + 0.1], [2.7, TOP.indoor[0] + 0.1]], y15); guard(G, S, [[-TOP.ring, TOP.aftCore[1] - 0.1], [TOP.ring, TOP.aftCore[1] - 0.1]], y15);
  // pool bars, parasols, planters
  for (const [x, z] of [[-5, -8], [5, -8], [-5, -3], [5, -3]]) { lathe(G, [x, y14, z], [[0.35, 0], [0.05, 0.06], [0.05, 0.7], [0.55, 0.72], [0.55, 0.76]], W, PAINT, { n: 8 }); lathe(G, [x, y14 + 2.3, z], [[1.7, 0], [0.03, 0.55]], NAVY, DECK, { n: 8 }); tube(G, [[x, y14, z], [x, y14 + 2.9, z]], 0.035, W, STEEL, 4); S.push({ low: y14, top: y14 + 0.76, pts: [[x - 0.5, z - 0.5], [x + 0.5, z - 0.5], [x + 0.5, z + 0.5], [x - 0.5, z + 0.5]], in: true, see: true }); }
  // running track with its lanes, court lines, more loungers by the screens, planters, showers and towel stands
  both(s => {
    for (const [x, w] of [[20.1, 0.07], [18.95, 0.05], [17.85, 0.07]]) flat(G, min(s * x, s * (x + w)), max(s * x, s * (x + w)), TOP.buffet[0] + 1.2, TOP.fore[1] - 1.2, y15 + 0.012, W); for (let z = -140; z < 60; z += 25) flat(G, min(s * 17.85, s * 20.17), max(s * 17.85, s * 20.17), z, z + 0.08, y15 + 0.013, W);
    for (const z of [-33.5, -12.5, 0.6, 14.6, 33.5]) { solidBlock(G, S, s * 6.6, y14, z, 1.7, 0.55, 0.9, W, PAINT); for (let k = 0; k < 5; k++) lathe(G, [s * 6.6 - 0.62 + k * 0.31, y14 + 0.5, z + (k % 2 ? 0.14 : -0.12)], [[0.05, 0], [0.24, 0.22], [0.2, 0.5], [0.02, 0.72 + 0.14 * (k % 3)]], [[0.05, 0.2, 0.07], [0.08, 0.27, 0.08], [0.13, 0.3, 0.1]][k % 3], DECK, { n: 6, sharp: false, ends: false }); }
    for (let k = 0; k < 6; k++) { const z = -28 + k * 5.2; tube(G, [[s * 9.8, y14, z], [s * 9.8, y14 + 2.6, z]], 0.035, W, STEEL, 5); lathe(G, [s * 9.8, y14 + 2.05, z], [[1.45, 0], [1.42, 0.05], [0.7, 0.36], [0.03, 0.56]], k % 2 ? SAND : NAVY, DECK, { n: 8, ends: false }); lathe(G, [s * 9.8, y14 + 2.04, z], [[1.45, 0], [0.03, 0.5]], (k % 2 ? SAND : NAVY).map(v => v * 0.6), DECK, { n: 8, ends: false }); lathe(G, [s * 9.8, y14, z], [[0.3, 0], [0.26, 0.1], [0.05, 0.12]], GR, STEEL, { n: 8 }); }
    for (let z = -150; z < 62; z += 12) if (abs(z - 4) > 6) { tube(G, [[s * 20.3, y15, z], [s * 20.3, y15 + 3.2, z], [s * 19.6, y15 + 3.5, z]], 0.045, W, STEEL, 5); block(G, s * 19.5, y15 + 3.42, z, 0.5, 0.08, 0.2, [1, 0.96, 0.88], LAMP); }
  });
  both(s => { solidBlock(G, S, s * 9.5, y14, -52, 5, 1.1, 1, TEAK, PAINT); block(G, s * 9.5, y14 + 1.1, -52, 5.4, 0.06, 1.3, W); for (const e of [-2.6, 2.6]) block(G, s * 9.5 + e, y14, -52.4, 0.12, 3.1, 0.12, W); for (let k = 0; k < 5; k++) lathe(G, [s * 9.5 - 2 + k, y14, -51], [[0.2, 0], [0.05, 0.05], [0.05, 0.72], [0.2, 0.74], [0.2, 0.8]], K, STEEL, { n: 6 }); });
  return { G, parts: S };
}
