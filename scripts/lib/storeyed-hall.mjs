// Parts for multi-storey timber halls: skirt roofs between storeys, double
// eaves with fanned corners, two-step bracket clusters at given positions,
// lattice leaves and stone stairs with sloping cheeks. A storey side is a
// wall frame f(u, y, d) from honam-kit. Dimensions come from each generator.
import { BOTH, GLOW, HUE, addPolyFrustum, addQuad, addTri, jitter, panel, shade, wallFrame } from './honam-kit.mjs';

const mix = (a, b, t) => a + (b - a) * t;
export const SIDES = ['front', 'back', 'left', 'right'];
export const sides = (X, Z) => SIDES.map(name => {
  const long = name === 'front' || name === 'back';
  return { name, long, U: long ? X : Z, f: wallFrame(name, long ? Z : X) };
});

// Beam seen from outside and below: front, soffit, two ends, and the top if asked.
export function beam(b, f, u0, u1, y0, y1, d0, d1, hex, top = false) {
  panel(b, f, u0, u1, y0, y1, d1, hex);
  const dim = shade(hex, .85);
  addQuad(b, f(u0, y0, d0), f(u1, y0, d0), f(u1, y0, d1), f(u0, y0, d1), dim);
  addQuad(b, f(u0, y0, d0), f(u0, y0, d1), f(u0, y1, d1), f(u0, y1, d0), dim);
  addQuad(b, f(u1, y0, d1), f(u1, y0, d0), f(u1, y1, d0), f(u1, y1, d1), dim);
  if (top) addQuad(b, f(u0, y1, d1), f(u1, y1, d1), f(u1, y1, d0), f(u0, y1, d0), hex);
}

// Double eaves under any roof side. at(u, k): roof point k metres in from the eave.
export function eaves(b, at, len, { inset, step = .7, r = .07, thick = .16, hex, fly, tip, flat = false }) {
  const n = Math.round(2 * len / step);
  const piece = (u, k0, k1, drop, size, colour, lite) => {
    const pull = k => Math.sign(u) * Math.min(Math.abs(u), len - k);
    const p = (k, s, y) => at(pull(k) + s * size, k, -thick - drop - y);
    const lo = size * 1.8, dim = shade(colour, .82);
    addQuad(b, p(k1, -1, lo), p(k1, 1, lo), p(k0, 1, lo), p(k0, -1, lo), colour);
    if (!lite) addQuad(b, p(k0, 1, lo), p(k1, 1, lo), p(k1, 1, 0), p(k0, 1, 0), dim);
    if (!lite) addQuad(b, p(k1, -1, lo), p(k0, -1, lo), p(k0, -1, 0), p(k1, -1, 0), dim);
    if (size < r) addQuad(b, p(k0, -1, lo), p(k0, 1, lo), p(k0, 1, 0), p(k0, -1, 0), tip);
  };
  for (let i = 0; i <= n; i++) {
    const u = mix(-len + .2, len - .2, i / n);
    piece(u, .75, inset, .05, r, hex, false);
    piece(u, .06, .85, 0, r * .8, fly, flat);
  }
}

// Boards from the soffit's inner edge back to the wall line, wall metres in from the eave.
export function closeEaves(b, at, len, inset, wall, thick, hex) {
  const cuts = [-1, -.75, 0, .75, 1];   // follow the lift near the corners
  for (let i = 1; i < cuts.length; i++) {
    const [p, q] = [cuts[i - 1], cuts[i]], a = len - wall, c = len - inset;
    addQuad(b, at(p * a, wall, -thick), at(q * a, wall, -thick), at(q * c, inset, -thick), at(p * c, inset, -thick), hex);
  }
}

// One storey of roof around the next one up. Wall lines (Xi, Zi) at height top,
// eaves (Xi + run, Zi + run) at height eave. Real tile rolls, hips and soffit.
export function skirtRoof(b, { Xi, Zi, run, top, eave, lift = .5, sag = .25, pitch = .62, seg = 3, thick = .16, inset = 1.9, soffit = HUE.redDark, rafters, wallAt = run - 1.2 }) {
  const y = (u, t, L) => top - (top - eave) * (t * (1 + sag) - sag * t * t) + lift * t * t * Math.min(1, Math.abs(u) / L) ** 4;
  for (const { f, U } of sides(Xi, Zi)) {
    const len = U + run, P = (u, t, up = 0) => f(u, y(u, t, U + t * run) + up, t * run);
    const at = (u, k, up) => P(u, 1 - k / run, up);
    const n = Math.round(2 * len / pitch), w = 2 * len / n, from = u => Math.max(0, (Math.abs(u) - U) / run);
    for (let i = 0; i < n; i++) {
      const u0 = -len + i * w, u1 = u0 + w, m = (u0 + u1) / 2, a = from(u0), c = from(u1), e = from(m);
      const hex = jitter(b, HUE.roll, .1), r = .1;
      for (let k = 0; k < seg; k++) {
        const g = k / seg, h = (k + 1) / seg;
        addQuad(b, P(u0, mix(a, 1, h)), P(u1, mix(c, 1, h)), P(u1, mix(c, 1, g)), P(u0, mix(a, 1, g)), jitter(b, HUE.tile, .09));
        if (e > .97) continue;
        const s = mix(e, 1, g), t = mix(e, 1, h);
        addQuad(b, P(m - r, t), P(m, t, r), P(m, s, r), P(m - r, s), hex);
        addQuad(b, P(m, t, r), P(m + r, t), P(m + r, s), P(m, s, r), hex);
      }
      if (e <= .97) addTri(b, P(m - r, 1), P(m + r, 1), P(m, 1, r), HUE.makse);
    }
    const N = 12;
    for (let i = 0; i < N; i++) {
      const u0 = mix(-len, len, i / N), u1 = mix(-len, len, (i + 1) / N), q = u => Math.sign(u) * Math.min(Math.abs(u), len - inset);
      panel(b, (u, v) => P(u, 1, v), u0, u1, -thick, 0, 0, HUE.woodDark);
      addQuad(b, at(q(u0), inset, -thick), at(q(u1), inset, -thick), P(u1, 1, -thick), P(u0, 1, -thick), soffit);
    }
    if (rafters) eaves(b, at, len, { inset, thick, ...rafters });
    closeEaves(b, at, len, inset, wallAt, thick, soffit);
    // Flashing ridge against the upper wall, on a lime bed.
    panel(b, f, -U - .16, U + .16, top - .12, top + .06, .16, HUE.lime);
    panel(b, f, -U - .2, U + .2, top + .06, top + .3, .2, HUE.ridge);
    addQuad(b, f(-U - .2, top + .3, .2), f(U + .2, top + .3, .2), f(U + .2, top + .36, 0), f(-U - .2, top + .36, 0), HUE.roll);
  }
  // Hip ridges.
  for (const s of BOTH) for (const k of BOTH) for (let i = 0; i < 5; i++) {
    const p = t => [s * (Xi + t * run), y(Xi, t, Xi), k * (Zi + t * run)], c = p(i / 5 * .97), e = p((i + 1) / 5 * .97);
    const nx = -s * k * .707, side = (v, m, up) => [v[0] + nx * s * m, v[1] + up, v[2] + .707 * m * Math.sign(-nx * k || 1) * s * k * -1];
    const W = .13, wall = (m, q0, q1, h0, h1, hex) => m * s * k > 0
      ? addQuad(b, side(q0, m, h0), side(q1, m, h0), side(q1, m, h1), side(q0, m, h1), hex)
      : addQuad(b, side(q1, m, h0), side(q0, m, h0), side(q0, m, h1), side(q1, m, h1), hex);
    for (const m of [-W, W]) { wall(m, c, e, -.1, .12, HUE.lime); wall(m, c, e, .12, .36, HUE.ridge); }
    topFace(b, side(c, -W * 1.2, .36), side(e, -W * 1.2, .36), side(e, W * 1.2, .36), side(c, W * 1.2, .36), HUE.roll);
    if (i === 4) for (const [a, d] of [[-W, W], [W, -W]]) addQuad(b, side(e, a, -.1), side(e, d, -.1), side(e, d, .36), side(e, a, .36), HUE.lime);
  }
}
const topFace = (b, p, q, r, t, hex) => {
  // Pick the winding whose normal points up.
  const up = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]);
  if (up > 0) addQuad(b, p, q, r, t, hex); else addQuad(b, t, r, q, p, hex);
};

// Two-step bracket cluster (outer 2 chulmok): block, cross arms and beaked tongues.
export function cluster(b, f, u, y, h, { arm, tongue, tip, reach = .32, fine = true }) {
  const v = k => y + h * k;
  if (fine) beam(b, f, u - .19, u + .19, y, v(.16), 0, .2, arm);
  [[0, .18, .3, .42], [reach, .42, .55, .4], [reach * 2, .7, .83, .5]].forEach(([d, lo, hi, w], i) => {
    if (!fine && i === 0) return;
    beam(b, f, u - w, u + w, v(lo), v(hi), Math.max(0, d - .07), d + .07, i % 2 ? shade(arm, 1.12) : arm);
    if (fine && i) for (const s of BOTH) panel(b, f, u + s * w - .07 * (1 + s), u + s * w + .07 * (1 - s), v(hi), v(hi + .11), d + .09, tip);
  });
  for (const [d, lo, hi] of [[reach + .3, .14, .4], [reach * 2 + .34, .4, .68]]) {
    const t = .065, m = d - .24, beak = v(hi + .1);
    for (const s of BOTH) {
      const p = [f(u + s * t, v(lo), 0), f(u + s * t, v(lo), m), f(u + s * t, v(hi), m), f(u + s * t, v(hi), 0)];
      addQuad(b, ...(s > 0 ? [p[1], p[0], p[3], p[2]] : p), tongue);
      const q = [f(u + s * t, v(lo), m), f(u, beak, d), f(u + s * t, v(hi), m)];
      addTri(b, ...(s > 0 ? [q[1], q[0], q[2]] : q), tip);
    }
    addQuad(b, f(u - t, v(lo), 0), f(u + t, v(lo), 0), f(u + t, v(lo), m), f(u - t, v(lo), m), shade(tongue, .85));
    addTri(b, f(u - t, v(lo), m), f(u + t, v(lo), m), f(u, beak, d), tip);
  }
}

// Lattice leaves drawn with flat laths: ttisal (bars with three bands of
// cross laths) or a square grid. solid: share of boarded panel at the foot.
export function leaves(b, f, u0, u1, y0, y1, { n = 2, solid = .26, grid = false, cell = .19, frame, lath, paper = 0xcdbf9f, lit = false, d = 0, bars = 6 }) {
  const w = (u1 - u0) / n;
  panel(b, f, u0, u1, y0, y1, d, frame);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + .085, c = u0 + (i + 1) * w - .085, lo = y0 + (y1 - y0) * solid + .05, hi = y1 - .09, H = hi - lo;
    if (solid) panel(b, f, a, c, y0 + .1, lo - .1, d + .012, shade(frame, 1.18));
    panel(b, f, a, c, lo, hi, d + .012, paper, lit ? GLOW : 0);
    for (let k = 1; k < bars; k++) { const u = mix(a, c, k / bars); panel(b, f, u - .014, u + .014, lo, hi, d + .03, lath); }
    const rows = grid ? Array.from({ length: Math.round(H / cell) - 1 }, (_, k) => (k + 1) / Math.round(H / cell)) : [.05, .12, .5, .88, .95];
    for (const t of rows) panel(b, f, a, c, lo + H * t - .014, lo + H * t + .014, d + .032, lath);
    if (i) panel(b, f, u0 + i * w - .018, u0 + i * w + .018, y0, y1, d + .034, shade(frame, .55));
  }
}

// Plain round column for upper storeys, where the foot is behind the roof.
export function post(b, x, z, y0, y1, r, hex, sides = 8) {
  addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: r, r1: r * .92, sides, hex, capTop: false });
}

// Stairs on a wall frame: n treads from the platform edge out, sloping cheek slabs.
export function stairs(b, f, { u, w, y0, y1, n, tread = .34, hex = HUE.granite }) {
  const rise = (y1 - y0) / n, L = n * tread;
  for (let i = 0; i < n - 1; i++) {
    const y = y1 - (i + 1) * rise, d = (i + 1) * tread;
    panel(b, f, u - w / 2, u + w / 2, y - rise, y, d, jitter(b, hex, .07));
    addQuad(b, f(u - w / 2, y, d), f(u + w / 2, y, d), f(u + w / 2, y, d - tread), f(u - w / 2, y, d - tread), jitter(b, hex, .06));
  }
  for (const s of BOTH) {
    const a = u + s * (w / 2 + .15) - .15, c = a + .3, k = shade(hex, 1.06), E = L - tread + .25;
    for (const [v, o] of [[a, false], [c, true]]) {
      const q = [f(v, y0 - .2, 0), f(v, y0 - .2, E), f(v, y0 + .12, E), f(v, y1 + .03, 0)];
      addQuad(b, ...(o ? [q[1], q[0], q[3], q[2]] : q), k);
    }
    addQuad(b, f(a, y0 + .12, E), f(c, y0 + .12, E), f(c, y1 + .03, 0), f(a, y1 + .03, 0), shade(hex, 1.15));
    panel(b, f, a, c, y0 - .2, y0 + .12, E, k);
  }
}

// Framed name board tilted out from the wall, left unlettered.
export function board(b, f, u, w, y0, y1, d, { field = 0x26221f, rim = 0x6d5a45, lean = .3 } = {}) {
  const P = (a, t, o) => f(a, mix(y0, y1, t), d + t * lean + o);
  const q = (a, c, s, t, o, hex) => addQuad(b, P(a, s, o), P(c, s, o), P(c, t, o), P(a, t, o), hex);
  q(u - w / 2, u + w / 2, 0, 1, .06, rim);
  q(u - w / 2 + .14, u + w / 2 - .14, .1, .9, .075, field);
  addQuad(b, P(u - w / 2, 0, 0), P(u + w / 2, 0, 0), P(u + w / 2, 0, .06), P(u - w / 2, 0, .06), shade(rim, .8));
  for (const s of BOTH) {
    const a = u + s * w / 2, k = [P(a, 0, 0), P(a, 0, .06), P(a, 1, .06), P(a, 1, 0)];
    addQuad(b, ...(s > 0 ? [k[1], k[0], k[3], k[2]] : k), shade(rim, .8));
  }
}
