// White concrete modernism of the 1950s: storeys of deep bays between slanting fins, curved glass walls and a wall pierced by
// small splayed windows. A frame f(u, y, d) runs along a wall seen from outside, u to the right and d outwards.
import { GLOW, bar, jitter, panel, shade } from '../../../lib/honam-kit.mjs';
import { slab } from '../schools-west/parts-walls.mjs';

const { cos, hypot, max, min, round, sin } = Math;
export const WHITE = 0xe6e6e1, DARK = 0x3c4a52, STEEL = 0xc4c8c8;
const pane = (b, f, u0, u1, y0, y1, d, lit) => { const on = b.rng() < lit; panel(b, f, u0, u1, y0, y1, d, on ? 0x99a19c : jitter(b, DARK, .16), on ? GLOW : 1); };

/** Frame from p to q, points [x, z] named from left to right as seen from outside. */
export function between(p, q) {
  const L = hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L;
  return { L, f: (u, y, d = 0) => [p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d] };
}
/** Points of an arc round (cx, cz) from angle a0 to a1, 0 pointing along +z and growing towards +x. */
export const arcPoints = (cx, cz, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * sin(a), cz + r * cos(a)]; });

/**
 * One storey of bays: a continuous parapet in the plane of the wall, windows `deep` behind it and fins between the bays that
 * reach the front at their foot and draw back towards the top. blind(i) closes a bay.
 */
export function loggias(b, f, L, y, h, { bays = round(L / 4.6), deep = 1, rail = 1, soffit = .35, lit = .25, taper = .42, fin = .26, hex = WHITE, blind = () => false } = {}) {
  const w = L / bays, y0 = y + rail, y1 = y + h - soffit, q = (c, ...P) => b.pushQuad(0, ...P.map(p => f(...p)), c);
  panel(b, f, 0, L, y - soffit, y0, 0, hex); q(shade(hex, 1.02), [0, y0, 0], [L, y0, 0], [L, y0, -deep], [0, y0, -deep]);
  q(shade(hex, .8), [0, y1, -deep], [L, y1, -deep], [L, y1, 0], [0, y1, 0]);
  for (let i = 0; i < bays; i++) {
    const a = i * w + fin / 2, c = (i + 1) * w - fin / 2; if (blind(i)) { panel(b, f, a, c, y0, y1, -.12, hex); continue; }
    pane(b, f, a, (a + c) / 2, y0, y1, -deep, lit); pane(b, f, (a + c) / 2, c, y0, y1, -deep, lit);
    for (const t of [.25, .5, .75]) panel(b, f, a + (c - a) * t - .035, a + (c - a) * t + .035, y0, y1, -deep + .04, STEEL);
    panel(b, f, a, c, y0 + (y1 - y0) * .66, y0 + (y1 - y0) * .66 + .06, -deep + .045, STEEL);
  }
  for (let i = 0; i <= bays; i++) {
    const a = max(0, i * w - fin / 2), c = min(L, i * w + fin / 2);
    q(hex, [a, y0, 0], [c, y0, 0], [c, y1, -taper], [a, y1, -taper]);
    q(shade(hex, .86), [a, y0, -deep], [a, y0, 0], [a, y1, -taper], [a, y1, -deep]); q(shade(hex, .86), [c, y0, 0], [c, y0, -deep], [c, y1, -deep], [c, y1, -taper]);
  }
}

/** Glass on one chord of a curved wall between two floor bands: cols by rows of panes, some of the lowest tilted open. */
export function glassBay(b, f, L, y0, y1, { cols = 2, rows = 4, d = .02, lit = .2, vent = .25, edge = true } = {}) {
  const w = L / cols, h = (y1 - y0) / rows;
  for (let i = 0; i < cols; i++) {
    pane(b, f, i * w, (i + 1) * w, y0, y1, d, lit); if (i || edge) bar(b, f, i * w - .035, i * w + .035, y0, y1, d, d + .09, STEEL);
    if (b.rng() < vent) { const P = (u, y, e) => f(i * w + u, y, d + e); b.pushQuad(1, P(.1, y0 + .06, .34), P(w - .1, y0 + .06, .34), P(w - .1, y0 + h * .72, .06), P(.1, y0 + h * .72, .06), 0x7f9299); }
  }
  for (let j = 1; j < rows; j++) panel(b, f, 0, L, y0 + h * j - .03, y0 + h * j + .03, d + .06, STEEL);
}

/** Band window of a plain rear wall: one strip of glass a storey with mullions, a sill and a thin hood. */
export function bandWindow(b, f, u0, u1, y0, y1, { step = 1.5, lit = .25, hex = WHITE } = {}) {
  const n = max(1, round((u1 - u0) / step)), w = (u1 - u0) / n, m = max(1, round(n / 3));
  for (let i = 0; i < m; i++) pane(b, f, u0 + (u1 - u0) * i / m, u0 + (u1 - u0) * (i + 1) / m, y0, y1, .02, lit);
  for (let i = 0; i <= n; i++) panel(b, f, max(u0, u0 + i * w - .04), min(u1, u0 + i * w + .04), y0, y1, .05, STEEL);
  slab(b, f, u0 - .1, u1 + .1, y0 - .12, y0, .16, shade(hex, .95)); slab(b, f, u0 - .1, u1 + .1, y1, y1 + .14, .3, hex, { under: true });
}

/**
 * Wall with small rectangular lights of many sizes strewn over it, each at the bottom of a splayed funnel.
 * The funnel is drawn as four faces in the plane of the wall, two in the light and two in shade.
 */
export function mosaic(b, f, L, y0, y1, { hex = WHITE, row = 1.05, fill = .78, lit = .5 } = {}) {
  panel(b, f, 0, L, y0, y1, 0, hex);
  const rows = round((y1 - y0) / row), H = (y1 - y0) / rows, sizes = [[.22, .8], [.8, .2], [.5, .5], [1.05, .3], [.7, .62], [.32, .32]];
  for (let j = 0; j < rows; j++) for (let u = .12 + b.rng() * .5; u < L - .5;) {
    const [w0, h0] = sizes[(b.rng() * sizes.length) | 0], w = w0 * (.8 + b.rng() * .4), h = min(H - .24, h0), s = min(.13, w * .4); if (u + w + s * 2 > L - .08) break;
    if (b.rng() < fill) {
      const y = y0 + j * H + .1 + b.rng() * (H - h - .2), a = u + s, c = a + w, o = [[u, y - s * .8], [c + s, y - s * .8], [c + s, y + h + s * .8], [u, y + h + s * .8]], n = [[a, y], [c, y], [c, y + h], [a, y + h]];
      o.forEach((p, i) => { const k = (i + 1) % 4; b.pushQuad(0, f(...p, .012), f(...o[k], .012), f(...n[k], .012), f(...n[i], .012), shade(hex, [1.03, .82, .62, .9][i])); });
      pane(b, f, a, c, y, y + h, .014, lit);
    }
    u += w + s * 2 + .1 + b.rng() * .45;
  }
}
