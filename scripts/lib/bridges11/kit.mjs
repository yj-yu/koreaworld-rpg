// Parts shared by the sea bridges. A model lies in world axes with its origin on the road axis and y 0 at the sea.
// Every deck height comes from public/structs/sea-decks.js, the same function the road is built from.
import { SEA_DECKS, deckLevel } from '../../../public/structs/sea-decks.js';
import { tube, ribbon } from '../leveled-kit.mjs';

export const RECIPES = {};
const mix = (a, b, t) => a + (b - a) * t;
export const shade = (hex, k) => [16, 8, 0].reduce((v, s) => v | Math.min(255, Math.round((hex >> s & 255) * k)) << s, 0);

/** Frame of one bridge. at(d, side, y) maps metres from midspan and metres to the right into the model. */
export function frame(id, origin) {
  const b = SEA_DECKS.find(v => v.id === id), { axis, s0 } = b;
  const walk = d => {
    let s = d + s0;
    for (let i = 1; ; i++) {
      const [ax, az] = axis[i - 1], [bx, bz] = axis[i], L = Math.hypot(bx - ax, bz - az);
      if (s <= L || i === axis.length - 1) return [mix(ax, bx, s / L), mix(az, bz, s / L)];
      s -= L;
    }
  };
  const O = walk(origin);
  const dir = d => { const p = walk(d - 25), q = walk(d + 25), L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; };
  const at = (d, side, y) => { const [x, z] = walk(d), [ux, uz] = dir(d); return [x - O[0] - uz * side, y, z - O[1] + ux * side]; };
  // straight frame of one pylon: along and across metres from its own axis
  const post = d0 => { const [x, z] = walk(d0), [ux, uz] = dir(d0); return (l, side, y) => [x - O[0] + ux * l - uz * side, y, z - O[1] + uz * l + ux * side]; };
  return { b, O, at, dir, post, deck: d => deckLevel({ b, d }) };
}

/** Straight sided body through rings [[l, side], ...] at heights y. hex may be a list, one per lift. */
export function loft(b, P, rings, hex, { top = false, bottom = false } = {}) {
  for (let k = 0; k + 1 < rings.length; k++) {
    const A = rings[k], B = rings[k + 1], n = A.pts.length, c = Array.isArray(hex) ? hex[k % hex.length] : hex;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, [p, q, r, s] = [P(...A.pts[i], A.y), P(...A.pts[j], A.y), P(...B.pts[j], B.y), P(...B.pts[i], B.y)];
      const cen = P(...A.pts.reduce((m, v) => [m[0] + v[0] / n, m[1] + v[1] / n], [0, 0]), A.y);
      const u = q.map((v, t) => v - p[t]), w = s.map((v, t) => v - p[t]);
      let N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if (N.reduce((m, v, t) => m + v * ((p[t] + q[t]) / 2 - cen[t]), 0) < 0) N = N.map(v => -v);
      b.pushQuad(0, p, q, r, s, c, N);
    }
  }
  const cap = (R, up) => { for (let i = 1; i + 1 < R.pts.length; i++) b.pushTri(0, P(...R.pts[0], R.y), P(...R.pts[i], R.y), P(...R.pts[i + 1], R.y), Array.isArray(hex) ? hex[0] : hex, [0, up, 0]); };
  if (top) cap(rings.at(-1), 1);
  if (bottom) cap(rings[0], -1);
}
export const rect = (l, s, hl, hs) => [[l - hl, s - hs], [l + hl, s - hs], [l + hl, s + hs], [l - hl, s + hs]];
/** Rectangle with cut corners, c metres. */
export const cut = (l, s, hl, hs, c) => [[l - hl + c, s - hs], [l + hl - c, s - hs], [l + hl, s - hs + c], [l + hl, s + hs - c], [l + hl - c, s + hs], [l - hl + c, s + hs], [l - hl, s + hs - c], [l - hl, s - hs + c]];
export const block = (b, P, l, s, hl, hs, y0, y1, hex, o = { top: true, bottom: true }) => loft(b, P, [{ y: y0, pts: rect(l, s, hl, hs) }, { y: y1, pts: rect(l, s, hl, hs) }], hex, o);
/** Beam across the road between two legs. */
export const crossBeam = (b, P, s0, s1, hl, y0, y1, hex) => block(b, P, 0, (s0 + s1) / 2, hl, (s1 - s0) / 2, y0, y1, hex);

/** Strip of the deck: section [[side, dy], ...] swept from d0 to d1, both sides of the road. */
export function sweep(b, F, d0, d1, section, hex, { step = 25, mirror = true, dark = 1 } = {}) {
  const n = Math.max(1, Math.ceil((d1 - d0) / step));
  for (let k = 0; k < n; k++) {
    const a = mix(d0, d1, k / n), e = mix(d0, d1, (k + 1) / n);
    for (const m of mirror ? [1, -1] : [1]) for (let i = 0; i + 1 < section.length; i++) {
      const [s0, y0, c] = section[i], [s1, y1] = section[i + 1], [ux, uz] = F.dir((a + e) / 2), ns = y0 - y1, ny = s1 - s0, l = Math.hypot(ns, ny) || 1;
      b.pushQuad(0, F.at(a, m * s0, F.deck(a) + y0), F.at(e, m * s0, F.deck(e) + y0), F.at(e, m * s1, F.deck(e) + y1), F.at(a, m * s1, F.deck(a) + y1), c ?? hex, [-uz * m * ns / l, ny / l, ux * m * ns / l]);
    }
  }
}
export const cable = (b, pts, r, hex, sides = 3) => tube(b, pts, r, hex, { sides });
/** Thin vertical rope that shows from the side and from the road. */
export function rope(b, F, d, p, q, w, hex) {
  const [ux, uz] = F.dir(d);
  ribbon(b, [p, q], w, hex, { across: [(ux - uz) * .707, 0, (uz + ux) * .707] });
}

/** Collision outline of one leg part: [[l, side], ...] of the pylon at d0, solid between low and h metres over the sea. */
export const hull = (F, d0, pts, h, low) => ({ pts: pts.map(p => { const [x, , z] = F.post(d0)(...p, 0); return [+x.toFixed(2), +z.toFixed(2)]; }), h, ...(low ? { low } : {}) });
