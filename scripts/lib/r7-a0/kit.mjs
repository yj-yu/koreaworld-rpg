// Shared parts of the round 7 corrections: walls on any outline, curved fronts, vaults, planted ledges.
import { addBox, addStrut, slab, surface, walls, tube, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { bands, curtain, fin, panels, parapet, plant, rect, sheet } from '../west-gyeongnam/modern.mjs';
import { placedL, placed, plate, cabin, steps, lamp, lampPost } from '../tongyeong/kit.mjs';
export { addBox, addStrut, slab, surface, walls, tube, edge, GLASS, GLOW, bands, curtain, fin, panels, parapet, plant, rect, sheet, placedL, placed, plate, cabin, steps, lamp, lampPost };
export { createLeveled, lathe, railing, ribbon, windowGrid, ringArea, mulberry32 } from '../leveled-kit.mjs';
export const TAU = Math.PI * 2;

/** Points of an arc, angle from east toward south. */
export const arc = (cx, cz, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });

/** Banded walls, base course and parapet roof on one outline. `skip` lists wall numbers left out, `blank` those without windows. */
export function block(L, ring, { y0 = 0, floors, h, low = -4, par = .8, wall = 0xd3d0c7, pier = wall, base = 0xa19b90, roof = 0x9c9d99, bay = 4, band = 1.3, pierW = .6, out = .14, glass = 0x4f6874, frame = 0xc6caca, skip = [], blank = [], seed = 0, mull = 2, glow, joint = 0xaaa79e }) {
  const top = y0 + floors * h;
  walls(ring, (e, i) => {
    if (skip.includes(i)) return;
    if (low < y0) e.quad(L.b, 0, e.len, low, y0 + .02, .05, base);
    if (blank.includes(i) || e.len < 1.6) { panels(L, e, 0, e.len, y0, top, wall, { w: 2.4, h: h / 2, joint }); return; }
    bands(L, e, { y0, floors, h, low: y0, bay, band, wall, pier, pierW, out, glass, frame, mull, lit: (c, f) => (c * 7 + f * 3 + i * 2 + seed) % 6 === 0, glow });
  });
  if (par != null) parapet(L.b, ring, top, par, wall, roof);
  return top;
}

/** Sheet metal seams along a surface: fn(u, v), n lines of constant u. */
export function seams(d, fn, n, m, hex, r = .05) {
  for (let i = 0; i <= n; i++) { const p = Array.from({ length: m + 1 }, (_, k) => { const q = fn(i / n, k / m); return [q[0], q[1] + r, q[2]]; }); tube(d, p, r, hex, { sides: 3 }); }
}

/** Barrel roof over a box: corner c, unit u along (len) and v across (W). Eave y0, crown y0 + rise, gables filled in `wall`. */
export function vault({ b, d }, c, u, v, len, W, { y0, rise, hex, seam, wall, nv = 10, step = 1.6, eave = .5, lip = .28, ends = [1, 1] }) {
  const f = (s, t, o = 0) => { const k = Math.PI * t, q = -Math.cos(k), y = y0 + Math.sin(k) ** .8 * rise; return [c[0] + u[0] * s + v[0] * (W / 2 + q * (W / 2 + eave)), y + o, c[1] + u[1] * s + v[1] * (W / 2 + q * (W / 2 + eave))]; };
  const n = t => { const e = .02, p = f(0, Math.max(0, t - e)), q = f(0, Math.min(1, t + e)), dy = q[1] - p[1], w = (q[0] - p[0]) * v[0] + (q[2] - p[2]) * v[1], l = Math.hypot(dy, w) || 1; return [-dy / l * v[0], w / l, -dy / l * v[1]]; };
  const pos = [], nor = [], col = [], idx = [], K = [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(x => (x / 255) ** 2.2), a = -eave, z = len + eave;
  for (let i = 0; i <= nv; i++) for (const s of [a, z]) { pos.push(f(s, i / nv)); nor.push(n(i / nv)); col.push(K); if (i < nv && s === a) { const m = i * 2; idx.push(m, m + 1, m + 3, m, m + 3, m + 2); } }
  b.pushIndexedMesh(0, pos, nor, col, idx);
  for (const t of [0, 1]) { const p = f(a, t), q = f(z, t); b.pushQuad(0, [p[0], p[1] - lip, p[2]], [q[0], q[1] - lip, q[2]], q, p, seam, v.map(x => t ? x : -x).reduce((r, x, i) => i ? [r[0], 0, x] : [x], [])); }
  for (const [s, k, e] of [[a, -1, ends[0]], [z, 1, ends[1]]]) { if (!e) continue; for (let i = 0; i < nv; i++) { const p = f(s, i / nv), q = f(s, (i + 1) / nv), g = f(s - k * eave, i / nv), h = f(s - k * eave, (i + 1) / nv), N = [u[0] * k, 0, u[1] * k]; b.pushQuad(0, [p[0], p[1] - lip, p[2]], [q[0], q[1] - lip, q[2]], q, p, seam, N); b.pushQuad(0, [g[0], y0 - .1, g[2]], [h[0], y0 - .1, h[2]], h, g, wall, N); } }
  for (let s = step; s < len; s += step) tube(d, Array.from({ length: nv + 1 }, (_, i) => f(s, i / nv, .03)), .045, seam, { sides: 3 });
  return f;
}
