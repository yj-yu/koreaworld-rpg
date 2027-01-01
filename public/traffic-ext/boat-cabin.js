// Shared kit for boats you can walk into: walls with real openings, decks with stair holes, stairs and simple furniture. Every builder adds to
// the drawn geometry (./boat-geometry.js kit) and to a list of solid parts (./moving-solids.js: pts [side, ahead], low, top, in, see, rise) at
// once, so what you see and what stops you agree. Local axes as there: +z bow, x across, y 0 at the water line, metres.
import { poly, block, tube, onWall, mullion, openKit, PAINT, STEEL } from './boat-geometry.js';
const { min, max, hypot } = Math;

// surfaces inside a cabin [roughness, glow below 0 = lit by the cabin lamps, no direct sun], see boatMaterial
export const ROOM = [0.8, -0.42], GLOSS = [0.35, -0.42], TUBE = [0.3, -1.5];
export { openKit };

const area = P => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return a; };
/** solid prism; the outline may run either way round */
export const part = (pts, low, top, o) => ({ low, top, pts: area(pts) < 0 ? [...pts].reverse() : pts, ...o });
export const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

// ── cutting ──
// convex outline kept on the side where u*x + v*z <= d
const half = (P, u, v, d) => {
  const o = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], p = u * a[0] + v * a[1] - d, q = u * b[0] + v * b[1] - d;
    if (p <= 0) o.push(a);
    if ((p < 0 && q > 0) || (p > 0 && q < 0)) { const t = p / (p - q); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return o.length > 2 && Math.abs(area(o)) > 2e-3 ? o : null;
};
/** a convex outline without the rectangles [x0, x1, z0, z1]: convex pieces */
export function pieces(P, holes) {
  let L = [P];
  for (const [x0, x1, z0, z1] of holes) L = L.flatMap(p => {
    const a = half(p, 0, 1, z0), b = half(p, 0, -1, -z1), m = half(p, 0, -1, -z0), n = m && half(m, 0, 1, z1);
    return [a, b, n && half(n, 1, 0, x0), n && half(n, -1, 0, -x1)].filter(Boolean);
  });
  return L;
}
/** cut a rectangle out of every level face of G between heights ya and yb (the decks a stair goes through) */
export function cut(G, [x0, x1, z0, z1], ya, yb) {
  const I = G.i; G.i = [];
  for (let t = 0; t < I.length; t += 3) {
    const T = [I[t], I[t + 1], I[t + 2]], P = T.map(i => [G.p[3 * i], G.p[3 * i + 2]]), Y = T.map(i => G.p[3 * i + 1]);
    const miss = min(...Y) < ya || max(...Y) > yb || Math.abs(G.n[3 * T[0] + 1]) < 0.9 || max(...P.map(p => p[0])) <= x0 || min(...P.map(p => p[0])) >= x1 || max(...P.map(p => p[1])) <= z0 || min(...P.map(p => p[1])) >= z1;
    if (miss) { G.i.push(...T); continue; }
    const i0 = T[0], up = G.n[3 * i0 + 1] > 0 ? 1 : -1;
    for (const q of pieces(P, [[x0, x1, z0, z1]])) poly(G, q.map(([x, z]) => [x, Y[0], z]), G.c.slice(3 * i0, 3 * i0 + 3), G.s.slice(2 * i0, 2 * i0 + 2), [0, up, 0]);
  }
}

// ── floors and walls ──
/** level sheet over a convex outline with holes, facing up (1) or down (-1) */
export function sheetAt(G, P, y, col, m = ROOM, up = 1, holes = []) { for (const q of pieces(P, holes)) poly(G, q.map(([x, z]) => [x, y, z]), col, m, [0, up, 0]); }
/** solid deck plate */
export const deckParts = (P, low, top, holes = [], o) => pieces(P, holes).map(q => part(q, low, top, o));

/**
 * Walls of a deck house with its windows and doors open. W from walls(), K the openKit the windows and doors were noted in.
 * dado = [height, colour] paints the wall below that height, curtain = colour hangs a drawn-back curtain at both sides of every window.
 * Outside face where the plain model has it, inside face t behind it, glass in `glass` (positions of a see-through mesh). Returns solid parts.
 */
export function openWalls(G, glass, K, W, { out = [0.93, 0.94, 0.94], inside = [0.86, 0.85, 0.8], frame = [0.08, 0.09, 0.1], t = 0.1, dado = null, curtain = null } = {}) {
  const n = W.A.length, H = K.holes.filter(h => h.W === W), mod = (a, b) => ((a % b) + b) % b, solids = [];
  const over = (h, q) => mod(q - h.q0, n) < h.q1 - h.q0;
  for (let i = 0; i < n; i++) {
    const cuts = [0, 1]; if (hypot(W.A[(i + 1) % n][0] - W.A[i][0], W.A[(i + 1) % n][1] - W.A[i][1]) < 1e-6) continue;
    for (const h of H) for (const q of [h.q0, h.q1]) { const f = mod(q, n) - i; if (f > 1e-6 && f < 1 - 1e-6) cuts.push(f); }
    cuts.sort((a, b) => a - b);
    let run = null;
    const flush = () => { if (run) { const [a, b] = run, p = (q, d) => { const v = onWall(W, q, W.y0, d); return [v[0], v[2]]; }; solids.push(part([p(a, 0.02), p(b, 0.02), p(b, -t - 0.02), p(a, -t - 0.02)], run[2], W.y1, { in: true })); run = null; } };
    for (let k = 0; k + 1 < cuts.length; k++) {
      const a = i + cuts[k], b = i + cuts[k + 1]; if (b - a < 1e-6) continue;
      let L = H.filter(h => over(h, (a + b) / 2)); const d = L.find(h => h.door); if (d) L = [d]; L.sort((p, q) => p.y0 - q.y0);
      const at = (q, y, e) => onWall(W, q, y, e), v0 = at((a + b) / 2, W.y0, 0), v1 = at((a + b) / 2, W.y0, 1), o = [v1[0] - v0[0], 0, v1[2] - v0[2]], neg = o.map(v => -v);
      const quad = (qa, qb, ya, yb, e, c, m, f) => poly(G, [at(qa, ya, e), at(qb, ya, e), at(qb, yb, e), at(qa, yb, e)], c, m, f);
      let y = W.y0;
      for (const h of [...L, null]) { const e = h ? max(W.y0, h.y0) : W.y1; if (e > y + 1e-4) { quad(a, b, y, e, 0, out, PAINT, o); const m = dado ? max(y, min(e, dado[0])) : y; if (m > y) quad(a, b, y, m, -t, dado[1], ROOM, neg); if (e > m) quad(a, b, m, e, -t, inside, ROOM, neg); } if (h) y = min(W.y1, h.y1); }
      for (const h of L) {
        const y0 = max(W.y0, h.y0), y1 = min(W.y1, h.y1), col = h.door ? [0.6, 0.62, 0.64] : frame, M = h.door ? STEEL : ROOM;
        for (const [Y, u] of [[y0, 1], [y1, -1]]) if (!(h.door && (u > 0 || Y >= W.y1 - 1e-4) || u > 0 && Y <= W.y0 + 1e-4)) poly(G, [at(a, Y, 0), at(b, Y, 0), at(b, Y, -t), at(a, Y, -t)], col, M, [0, u, 0]);
        // jambs at the ends of the opening, frame strips outside
        for (const [q, s] of [[a, 1], [b, -1]]) {
          const r = mod(q - h.q0, n), end = s > 0 ? r < 1e-5 || r > n - 1e-5 : Math.abs(r - (h.q1 - h.q0)) < 1e-5; if (!end) continue;
          const p = at(q, y0, 0), e = at(q + s * 1e-3, y0, 0), dir = [e[0] - p[0], 0, e[2] - p[2]], l = hypot(dir[0], dir[2]) || 1, f = 0.05 * s / l * 1e-3;
          poly(G, [p, at(q, y0, -t), at(q, y1, -t), at(q, y1, 0)], col, M, dir);
          quad(min(q, q + f), max(q, q + f), y0, y1, 0.02, col, PAINT, o);
          if (curtain && !h.door) for (let j = 0; j < 3; j++) { const u = q + f * (j * 1.5 - 1), v = u + f * 1.5, e0 = -t - (j % 2 ? 0.02 : 0.05), e1 = -t - (j % 2 ? 0.05 : 0.02), P = [at(u, y0 - 0.06, e0), at(v, y0 - 0.06, e1), at(v, y1 + 0.06, e1), at(u, y1 + 0.06, e0)]; poly(G, P, curtain.map(c => c * (j % 2 ? 0.86 : 1)), ROOM, neg); }
        }
        if (h.door) continue;
        quad(a, b, y0, y0 + 0.05, 0.02, frame, PAINT, o); quad(a, b, y1 - 0.05, y1, 0.02, frame, PAINT, o);
        const g = [at(a, y0, -t / 2), at(b, y0, -t / 2), at(b, y1, -t / 2), at(a, y1, -t / 2)]; for (const j of [0, 1, 2, 0, 2, 3]) glass.push(...g[j]);
      }
      if (d) { flush(); if (d.y1 < W.y1 - 0.02) { run = [a, b, d.y1]; flush(); } } else if (run) run[1] = b; else run = [a, b, W.y0];
    }
    flush();
  }
  for (const [w, q, y0, y1, bw, col] of K.bars) if (w === W) { mullion(G, W, q, y0, y1, bw, col, PAINT, 0.03); mullion(G, W, q, y0, y1, bw, frame, ROOM, -t * 0.75); }
  return solids;
}
/** partition wall between (x0, z0) and (x1, z1): a box of thickness t with an optional door gap [from, to] in metres along it, head at h */
export function partition(G, S, x0, z0, x1, z1, y0, y1, { t = 0.07, col = [0.84, 0.82, 0.76], gap = null, h = 2.0, see = false } = {}) {
  const L = hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
  const run = (a, b, ya, yb) => { if (b - a < 1e-3) return; const m = (a + b) / 2, sx = Math.abs(ux) * (b - a) + Math.abs(uz) * t, sz = Math.abs(uz) * (b - a) + Math.abs(ux) * t, x = x0 + ux * m, z = z0 + uz * m; block(G, x, ya, z, sx, yb - ya, sz, col, ROOM); S.push(part(rect(x - sx / 2, x + sx / 2, z - sz / 2, z + sz / 2), ya, yb, { in: true, ...(see && { see: true }) })); };
  if (!gap) return run(0, L, y0, y1);
  run(0, gap[0], y0, y1); run(gap[1], L, y0, y1); run(gap[0], gap[1], min(y1, y0 + h), y1);
}
/** closed door leaf on a wall facing (nx, nz) */
export function leaf(G, x, y, z, nx, nz, { w = 0.75, h = 1.95, col = [0.62, 0.66, 0.68] } = {}) { block(G, x, y + 0.02, z, nx ? 0.05 : w, h, nz ? 0.05 : w, col, ROOM); block(G, x + nx * 0.05 + (nz ? w * 0.36 : 0), y + 0.95, z + nz * 0.05 + (nx ? w * 0.36 : 0), 0.05, 0.05, 0.05, [0.75, 0.76, 0.77], GLOSS); }

/** stair along z from (y0 at z0) up to (y1 at z1): closed steps, handrails and a sloping solid. rails: handrails that stop you. fill: nobody walks in under the low part */
export function steps(G, S, x, w, z0, y0, z1, y1, { col = [0.34, 0.36, 0.38], nose = [0.82, 0.62, 0.05], m = ROOM, rails = true, high = 0.95, under = 0.3, fill = false } = {}) {
  const n = max(2, Math.ceil((y1 - y0) / 0.22)), dz = (z1 - z0) / n, dy = (y1 - y0) / n, f = z1 > z0 ? -1 : 1, X = [x - w / 2, x + w / 2];
  for (let k = 0; k < n; k++) {
    const a = z0 + dz * k, b = a + dz, y = y0 + dy * (k + 1);
    poly(G, [[X[0], y, a], [X[1], y, a], [X[1], y, b], [X[0], y, b]], col, m, [0, 1, 0]);
    poly(G, [[X[0], y - dy, a], [X[1], y - dy, a], [X[1], y, a], [X[0], y, a]], col.map(v => v * 0.8), m, [0, 0, f]);
    poly(G, [[X[0], y + 0.004, a], [X[1], y + 0.004, a], [X[1], y + 0.004, a - f * 0.05], [X[0], y + 0.004, a - f * 0.05]], nose, m, [0, 1, 0]);
    for (const [e, s] of [[X[0], -1], [X[1], 1]]) poly(G, [[e, max(y0, y - dy - under), a], [e, max(y0, y - dy - under), b], [e, y, b], [e, y, a]], col, m, [s, 0, 0]);
  }
  poly(G, [[X[0], y0 - under, z0], [X[1], y0 - under, z0], [X[1], y1 - under, z1], [X[0], y1 - under, z1]].map(p => [p[0], max(y0 + 0.002, p[1]), p[2]]), col, m, [0, -1, 0]);
  // one sloping solid in lengths of about a metre, so you can stand below its upper end
  const c = max(1, Math.round(Math.abs(z1 - z0)));
  for (let k = 0; k < c; k++) { const a = z0 + (z1 - z0) * k / c, b = z0 + (z1 - z0) * (k + 1) / c, p = y0 + (y1 - y0) * k / c, q = y0 + (y1 - y0) * (k + 1) / c; S.push(part(rect(X[0], X[1], min(a, b), max(a, b)), fill && p - under < y0 + 1.8 ? y0 - 0.1 : max(y0 - 0.1, p - under), q, { in: true, rise: [a, p, b, q] })); }
  if (!rails) return;
  for (const e of X) {
    tube(G, [[e, y0, z0], [e, y0 + high, z0], [e, y1 + high, z1], [e, y1, z1]], 0.024, [0.86, 0.88, 0.89]);
    for (let k = 0; k < c; k++) { const a = z0 + (z1 - z0) * k / c, b = z0 + (z1 - z0) * (k + 1) / c, p = y0 + (y1 - y0) * k / c, q = y0 + (y1 - y0) * (k + 1) / c; S.push(part(rect(e - 0.03, e + 0.03, min(a, b), max(a, b)), p, q + high, { in: true, see: true })); }
  }
}
/** guard rail: drawn posts and bars, and thin solids. P = [[x, z], ...] */
export function guard(G, S, P, y, h = 1.05, { col = [0.86, 0.88, 0.89], draw = true, step = 1.3 } = {}) {
  for (let k = 0; k + 1 < P.length; k++) {
    const [ax, az] = P[k], [bx, bz] = P[k + 1], L = hypot(bx - ax, bz - az); if (L < 0.02) continue;
    const nx = (bz - az) / L * 0.04, nz = -(bx - ax) / L * 0.04; S.push(part([[ax - nx, az - nz], [bx - nx, bz - nz], [bx + nx, bz + nz], [ax + nx, az + nz]], y - 0.05, y + h, { in: true, see: true, guard: 0.55 }));
    if (!draw) continue;
    for (const [f, r] of [[1, 0.026], [0.66, 0.015], [0.33, 0.015]]) tube(G, [[ax, y + h * f, az], [bx, y + h * f, bz]], r, col, STEEL, 4);
    const n = max(1, Math.round(L / step)); for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; tube(G, [[x, y, z], [x, y + h, z]], 0.02, col, STEEL, 4); }
  }
}

// ── furniture ──
/** row of n seats side by side, middle at x, facing +z (dir 1) or -z */
export function seats(G, S, x, y, z, n, dir = 1, { col = [0.09, 0.17, 0.34], pitch = 0.55 } = {}) {
  const w = n * pitch;
  for (let k = 0; k < n; k++) {
    const X = x - w / 2 + (k + 0.5) * pitch;
    block(G, X, y + 0.36, z, pitch - 0.06, 0.11, 0.46, col, ROOM); block(G, X, y + 0.42, z - dir * 0.25, pitch - 0.08, 0.68, 0.09, col.map(v => v * 1.15), ROOM);
    block(G, X, y + 0.94, z - dir * 0.24, pitch - 0.14, 0.16, 0.115, [0.85, 0.85, 0.82], ROOM); // head cover
  }
  for (let k = 0; k <= n; k++) block(G, x - w / 2 + k * pitch, y + 0.56, z - dir * 0.04, 0.045, 0.045, 0.38, [0.16, 0.17, 0.19], ROOM);
  for (const s of [-1, 1]) block(G, x + s * (w / 2 - 0.3), y, z, 0.07, 0.36, 0.36, [0.4, 0.42, 0.45], ROOM);
  S.push(part(rect(x - w / 2, x + w / 2, z - 0.28, z + 0.24), y, y + 1.05, { in: true, see: true }));
}
/** plain box that also stops you */
export function solidBlock(G, S, x, y, z, sx, sy, sz, col, m = ROOM, o = {}) { block(G, x, y, z, sx, sy, sz, col, m); S.push(part(rect(x - sx / 2, x + sx / 2, z - sz / 2, z + sz / 2), y, y + sy, { in: true, ...o })); }
/** ceiling lamp strip */
export const strip = (G, x, y, z, sx, sz) => poly(G, [[x - sx / 2, y, z - sz / 2], [x + sx / 2, y, z - sz / 2], [x + sx / 2, y, z + sz / 2], [x - sx / 2, y, z + sz / 2]], [1, 0.96, 0.88], TUBE, [0, -1, 0]);
/** soft shading for the surfaces inside: walls and ceilings a little darker than floors, facing sides told apart */
export function shade(G) {
  for (let i = 0; i < G.p.length / 3; i++) if (G.s[2 * i + 1] < 0 && G.s[2 * i + 1] > -1) { const nx = G.n[3 * i], ny = G.n[3 * i + 1], f = ny > 0.5 ? 1 : ny < -0.5 ? 0.8 : 0.78 + 0.1 * Math.abs(nx); for (let k = 0; k < 3; k++) G.c[3 * i + k] *= f; }
  return G;
}
