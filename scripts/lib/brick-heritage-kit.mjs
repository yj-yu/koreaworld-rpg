// Build-time parts for early 1900s brick landmarks: mottled brick courses,
// arched openings with voussoirs, and corbelled cornices. Uses honam-kit frames.
import { addQuad, addTri, bar as boxBar, BOTH, GLOW, HUE, jitter, panel, shade } from './honam-kit.mjs';
const bar = boxBar;

// Wall of long brick runs with small tone changes. holes: [u0, u1, y0, y1].
// top(u) clips the wall under a gable.
export function brickWall(b, f, u0, u1, y0, y1, { hex = 0x85503f, row = .3, run = 1.5, holes = [], top = null, d = 0, amount = .1 } = {}) {
  const rows = Math.max(1, Math.round((y1 - y0) / row)), h = (y1 - y0) / rows;
  const cuts = [...new Set(holes.flat())];
  for (let j = 0; j < rows; j++) {
    const ys = [y0 + j * h, ...cuts.filter(v => v > y0 + j * h + .004 && v < y0 + (j + 1) * h - .004).sort((a, c) => a - c), y0 + (j + 1) * h];
    for (let k = 1; k < ys.length; k++) {
      const lo = ys[k - 1], hi = ys[k], m = (lo + hi) / 2;
      let spans = [[u0, u1]];
      if (top) { let a = u0, c = u1; while (a < c && top(a) < m) a += .02; while (c > a && top(c) < m) c -= .02; spans = [[a, c]]; }
      for (const [a, c, p, q] of holes) if (m > p && m < q)
        spans = spans.flatMap(([s, e]) => c <= s || a >= e ? [[s, e]] : [[s, Math.max(s, a)], [Math.min(e, c), e]]);
      for (const [s, e] of spans) for (let u = s; u < e - .01;) {
        const v = Math.min(e, u + run * (.6 + b.rng() * .8)), w = e - v < .25 ? e : v;
        panel(b, f, u, w, lo, hi, d, jitter(b, hex, amount));
        u = w;
      }
    }
  }
}

// Arched opening. rise: height of the arch part; pointed for a two-centred arch.
// The pane sits back in the wall when the wall leaves a hole for it.
export function archOpening(b, f, u, y0, w, h, {
  rise = w / 2, seg = 8, trim = HUE.granite, band = .2, proud = .08, depth = .22, d = 0, wall = 0x85503f, pane = HUE.glass, lit = true,
  sash = 0xd8d2c2, vert = 1, horiz = 3, sill = true, key = true, louvre = false, door = null, pointed = false, blockwork = true, lite = false,
} = {}) {
  const s = y0 + h - rise, pts = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, a = Math.PI * (1 - t);
    pts.push(pointed ? [(t * 2 - 1) * w / 2, Math.sqrt(Math.max(0, 1 - ((1 + Math.abs(t * 2 - 1)) / 2) ** 2)) / Math.sqrt(.75) * rise] : [Math.cos(a) * w / 2, Math.sin(a) * rise]);
  }
  const P = (i, k, dd) => {
    const [x, y] = pts[i], l = Math.hypot(x, y * w / 2 / rise) || 1;
    return f(u + x + x / l * k, s + y + (y * w / 2 / rise) / l * k, d + dd);
  };
  // Spandrels fill the square hole above the arch.
  for (let i = 0; i < seg; i++) {
    const p = pts[i], q = pts[i + 1];
    addQuad(b, f(u + p[0], s + p[1], d), f(u + q[0], s + q[1], d), f(u + q[0], y0 + h, d), f(u + p[0], y0 + h, d), jitter(b, wall, .06));
    if (!lite) addQuad(b, P(i, 0, 0), P(i, 0, -depth), P(i + 1, 0, -depth), P(i + 1, 0, 0), shade(wall, .7));
    addTri(b, f(u, s, d - depth), P(i + 1, 0, -depth), P(i, 0, -depth), pane, louvre || door || !lit ? 0 : GLOW);
  }
  for (const k of BOTH) addQuad(b, f(u + k * w / 2, y0, d), f(u + k * w / 2, y0, d - depth), f(u + k * w / 2, s, d - depth), f(u + k * w / 2, s, d), shade(wall, .7));
  addQuad(b, f(u - w / 2, y0, d), f(u + w / 2, y0, d), f(u + w / 2, y0, d - depth), f(u - w / 2, y0, d - depth), shade(trim, .9));
  if (!door) panel(b, f, u - w / 2, u + w / 2, y0, s, d - depth, pane, louvre || !lit ? 0 : GLOW);
  if (louvre) for (let y = y0 + .1; y < s + rise * .7; y += .2) {
    const m = y < s ? w / 2 : w / 2 * Math.sqrt(1 - Math.min(1, ((y - s) / rise) ** 2)) * .95;
    addQuad(b, f(u - m, y, d - depth * .25), f(u + m, y, d - depth * .25), f(u + m, y + .15, d - depth * .85), f(u - m, y + .15, d - depth * .85), sash);
  } else if (door) {
    for (const k of BOTH) {
      const a = Math.min(u, u + k * w / 2) + .02, c = Math.max(u, u + k * w / 2) - .02;
      panel(b, f, a, c, y0, s, d - depth, door);
      for (const [p, q] of [[.06, .4], [.46, .94]]) bar(b, f, a + .1, c - .1, y0 + (s - y0) * p, y0 + (s - y0) * q, d - depth, d - depth + .035, shade(door, 1.25));
    }
    bar(b, f, u - w / 2, u + w / 2, s - .06, s + .06, d - depth, d - depth + .08, shade(door, 1.4));
  } else {
    const t = .032, e = d - depth + .05;
    // lite: flat glazing bars, for the many windows behind a gallery.
    const sashBar = lite ? (B, F, a, c, y, z, _, D, x) => panel(B, F, a, c, y, z, D, x) : boxBar;
    for (let i = 0; i <= vert + 1; i++) { const x = u - w / 2 + w * i / (vert + 1); sashBar(b, f, x - t, x + t, y0, s + (i && i <= vert ? rise * .85 : 0), d - depth, e, sash); }
    for (let i = 0; i <= horiz; i++) { const y = y0 + (s - y0) * i / horiz; sashBar(b, f, u - w / 2, u + w / 2, y - t, y + t, d - depth, e, sash); }
  }
  // Voussoirs, alternately long, then the jamb blocks.
  if (band) {
    for (let i = 0; i < seg; i++) {
      const g = band * (blockwork && i % 2 ? .8 : 1), c = jitter(b, trim, .08);
      addQuad(b, P(i, 0, proud), P(i, g, proud), P(i + 1, g, proud), P(i + 1, 0, proud), c);
      addQuad(b, P(i, g, 0), P(i + 1, g, 0), P(i + 1, g, proud), P(i, g, proud), shade(trim, .85));
      if (!lite) addQuad(b, P(i, 0, 0), P(i, 0, proud), P(i + 1, 0, proud), P(i + 1, 0, 0), shade(trim, .75));
    }
    const n = lite ? 1 : Math.max(2, Math.round((s - y0) / .45));
    for (const k of BOTH) for (let i = 0; i < n; i++) {
      const g = band * (blockwork && i % 2 ? .6 : 1), a = u + k * w / 2, c = a + k * g;
      bar(b, f, Math.min(a, c), Math.max(a, c), y0 + (s - y0) * i / n, y0 + (s - y0) * (i + 1) / n - .012, 0 + d, d + proud, jitter(b, trim, .08));
    }
    if (key) bar(b, f, u - .1, u + .1, y0 + h - .06, y0 + h + band * 1.35, d, d + proud * 1.7, shade(trim, 1.08));
  }
  if (sill) bar(b, f, u - w / 2 - band - .08, u + w / 2 + band + .08, y0 - .16, y0, d, d + proud * 2, shade(trim, 1.05));
}
export const archHole = (u, y0, w, h) => [u - w / 2, u + w / 2, y0, y0 + h];

// Small corbel blocks under a projecting course.
export function corbels(b, f, u0, u1, y, { h = .2, step = .45, out = .14, hex = 0x85503f, cap = .14, capHex = hex, d = 0 } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / step)), w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) bar(b, f, u0 + (i + .25) * w, u0 + (i + .75) * w, y, y + h, d, d + out, jitter(b, hex, .08));
  bar(b, f, u0 - out, u1 + out, y + h, y + h + cap, d, d + out * 1.35, capHex);
}

// Slates or tiles laid in short rows on a sloping four-sided face a, c (eave) and e, g (top).
export function slateFace(b, a, c, e, g, { rows, tile = .5, hex = 0x474d55, amount = .14 } = {}) {
  const L = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  addQuad(b, ...[a, c, e, g].map(p => [p[0], p[1] - .02, p[2]]), shade(hex, .6));   // closed bed under the slates
  for (let j = 0; j < rows; j++) {
    const l0 = L(a, g, j / rows), r0 = L(c, e, j / rows), l1 = L(a, g, (j + 1) / rows), r1 = L(c, e, (j + 1) / rows);
    const n = Math.max(1, Math.round(Math.hypot(...l0.map((v, i) => v - r0[i])) / tile));
    // Each course is lifted a little at its lower edge.
    const up = p => [p[0], p[1] + .045, p[2]];
    for (let i = 0; i < n; i++) addQuad(b, up(L(l0, r0, i / n)), up(L(l0, r0, (i + 1) / n)), L(l1, r1, (i + 1) / n), L(l1, r1, i / n), jitter(b, hex, amount));
  }
}
