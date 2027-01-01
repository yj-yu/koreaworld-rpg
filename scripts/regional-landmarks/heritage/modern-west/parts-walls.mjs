// Coursed walls of the modern-west group: brick bond, squared rubble and ashlar, cut around openings and under gables.
// A frame f(u, y, d) runs along the wall seen from outside, u to the right and d outwards (wallFrame of honam-kit).
import { addBox, bar, panel, shade } from '../../../lib/honam-kit.mjs';
import { drawOpening, holeOf } from './parts-openings.mjs';

// Part of a convex polygon [[u, y], ...] below the line through (a, ya) and (c, yc).
function below(P, a, ya, c, yc) {
  const over = ([u, y]) => y - (ya + (yc - ya) * (u - a) / (c - a)), out = [];
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length], s = over(p), t = over(q);
    if (s <= 1e-6) out.push(p);
    if (s * t < 0 && Math.abs(s) > 1e-6 && Math.abs(t) > 1e-6) { const k = s / (s - t); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }
  });
  return out;
}

/**
 * Wall laid in courses, every run of bricks or blocks with its own tone.
 * holes [[u0, u1, y0, y1]], top [[u, y], ...] a broken line that ends the wall under a gable, bond the tone step between
 * stretcher and header courses, joint > 0 sets separate blocks on a bed of mortar.
 */
export function courses(b, f, u0, u1, y0, y1, { hex, bed = shade(hex, .62), row = .42, run = 2.2, amount = .07, bond = .07, joint = 0, holes = [], top = null, d = 0 } = {}) {
  const rows = Math.max(1, Math.round((y1 - y0) / row)), h = (y1 - y0) / rows;
  const line = top ?? [[u0, y1], [u1, y1]], knots = line.slice(1, -1).map(p => p[0]);
  const topAt = u => { const i = Math.max(1, line.findIndex(p => p[0] >= u - 1e-6)), [a, ya] = line[i - 1], [c, yc] = line[i]; return ya + (yc - ya) * (u - a) / (c - a); };
  const piece = (a, c, lo, hi, dd, colour) => {
    const m = (a + c) / 2, e = 1e-3, slope = (topAt(m + e) - topAt(m - e)) / (2 * e), ya = topAt(m) - slope * (m - a), yc = ya + slope * (c - a);
    const P = below([[a, lo], [c, lo], [c, hi], [a, hi]], a, ya, c, yc).map(([u, y]) => f(u, y, dd));
    if (P.length === 4) b.pushQuad(0, ...P, colour);
    else for (let i = 2; i < P.length; i++) b.pushTri(0, P[0], P[i - 1], P[i], colour);
  };
  for (let j = 0; j < rows; j++) {
    const lo = y0 + j * h, hi = lo + h, near = holes.filter(o => o[2] < hi - 1e-4 && o[3] > lo + 1e-4);
    const edges = [...new Set([u0, u1, ...(hi > Math.min(...line.map(p => p[1])) ? knots : []), ...near.flatMap(o => [o[0], o[1]])])].filter(u => u >= u0 && u <= u1).sort((p, q) => p - q);
    for (let i = 1; i < edges.length; i++) {
      const s = edges[i - 1], e = edges[i], m = (s + e) / 2;
      let bands = [[lo, hi]];
      for (const o of near) if (o[0] < m && o[1] > m) bands = bands.flatMap(([p, q]) => [[p, Math.min(q, o[2])], [Math.max(p, o[3]), q]]).filter(([p, q]) => q - p > .01);
      for (const [p, q] of bands) {
        if (joint) piece(s, e, p, q, d - .025, bed);
        for (let u = s, first = true; u < e - 1e-4; first = false) {
          const step = run * (first && j % 2 ? .55 : 1) * (.75 + b.rng() * .5), v = e - u - step < run * .3 ? e : u + step, g = joint / 2;
          piece(u + g, v - g, p + g, q - g, d, shade(hex, (j % 2 ? 1 : 1 - bond) * (1 + (b.rng() - .5) * 2 * amount)));
          u = v;
        }
      }
    }
  }
}

// A wall together with its openings (parts-openings.mjs).
export function wall(b, f, u0, u1, y0, y1, openings, opt) {
  courses(b, f, u0, u1, y0, y1, { ...opt, holes: openings.map(holeOf) });
  for (const o of openings) drawOpening(b, f, { wallHex: opt.hex, d: opt.d ?? 0, ...o });
}

// Solid base from below the ground to the floor, with a chamfer-like lip.
export function plinth(b, x0, x1, z0, z1, y, hex, { lip = .08, cap = .14, deep = -3.4 } = {}) {
  addBox(b, x0 - lip, x1 + lip, deep, y - cap, z0 - lip, z1 + lip, hex);
  addBox(b, x0 - lip * 1.7, x1 + lip * 1.7, y - cap, y, z0 - lip * 1.7, z1 + lip * 1.7, shade(hex, 1.12));
}

// Projecting course with small blocks below it: cornices, eaves bands, corbel tables.
export function cornice(b, f, u0, u1, y, { h = .22, out = .16, hex, block = 0, blockH = .14, d = 0, lap = out } = {}) {
  bar(b, f, u0 - lap, u1 + lap, y, y + h, d, d + out, hex);
  if (!block) return;
  const n = Math.round((u1 - u0) / block), w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) panel(b, f, u0 + (i + .25) * w, u0 + (i + .75) * w, y - blockH, y, d + out * .6, shade(hex, .9));
}

// Coping of a gable or a sloping wall: bars along [[u, y], ...], each layer [below, above, out].
export function raking(b, f, line, hex, { layers = [[-.12, .1, .16]], back = -.3 } = {}) {
  for (let i = 1; i < line.length; i++) {
    const [a, ya] = line[i - 1], [c, yc] = line[i];
    layers.forEach(([lo, hi, out], k) => {
      const tone = shade(hex, 1 - k * .1), P = (u, y, d) => f(u, y, d);
      b.pushQuad(0, P(a, ya + lo, out), P(c, yc + lo, out), P(c, yc + hi, out), P(a, ya + hi, out), tone);
      b.pushQuad(0, P(a, ya + lo, 0), P(c, yc + lo, 0), P(c, yc + lo, out), P(a, ya + lo, out), shade(tone, .75));
      b.pushQuad(0, P(a, ya + hi, out), P(c, yc + hi, out), P(c, yc + hi, k ? 0 : back), P(a, ya + hi, k ? 0 : back), shade(tone, 1.08));
      if (!k) b.pushQuad(0, P(c, yc + lo, back), P(a, ya + lo, back), P(a, ya + hi, back), P(c, yc + hi, back), tone);
    });
  }
}
