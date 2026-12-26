// Annex of the Busan Modern and Contemporary History Museum (1929, city monument no. 49): two tall storeys of grey
// render, a cut corner to the north west, round arched windows framed with a leaf moulding, a relief band on consoles
// and grouped sash windows above. Bays follow the museum's own scale model; heights are scaled from a photo (estimated).
import { ribbon } from '../leveled-kit.mjs';
import { oneDraw, box, fan } from './parts.mjs';

const WALL = 0xbfbab0, WALL2 = 0xb1aca0, TRIM = 0xcfcbc0, RIDGE = 0xa39d90, SOOT = 0x8f8a7e, GLASS = 0x46575d, FRAME = 0xdcdad4;
const W = 39.5, D = 16.5, CUT = 4.2, H = 11.9, BAND = 6.35, UP = 7.1, SKIRT = -2;
const C = Math.cos(.0253), S = Math.sin(.0253);
export const T = (s, y, o) => { const u = s - W / 2, v = o - D / 2; return [u * C - v * S, y, u * S + v * C]; };

/** Face from plan point p to q; F(u, y, k) with k metres inwards, n outward, t along. */
function face(p, q) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / l, z = (q[1] - p[1]) / l, turn = (a, b) => [a * C - b * S, 0, a * S + b * C];
  return { l, F: (u, y, k = 0) => T(p[0] + x * u - z * k, y, p[1] + z * u + x * k), n: turn(z, -x), t: turn(x, z) };
}
const wall = (b, f, u0, u1, y0, y1, k, hex) => { if (u1 - u0 > .01) b.pushQuad(0, f.F(u0, y0, k), f.F(u0, y1, k), f.F(u1, y1, k), f.F(u1, y0, k), hex, f.n); };

/** Arched window: opening of half width r round u, from y0 to the crown y1. */
function arch({ b, d }, f, u, r, y0, y1, lo, hi, span, small) {
  const n = 8, c = y1 - r, dep = .32, at = (m, i) => { const a = Math.PI * i / n; return [u - m * Math.cos(a), c + m * Math.sin(a)]; };
  wall(b, f, lo, u - r, .9, span, 0, WALL); wall(b, f, u + r, hi, .9, span, 0, WALL); wall(b, f, u - r, u + r, .9, y0, 0, WALL);
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(r, i), at(r, i + 1)];
    b.pushQuad(0, f.F(p[0], p[1]), f.F(p[0], span), f.F(q[0], span), f.F(q[0], q[1]), WALL, f.n);
    const m = [(p[0] + q[0]) / 2 - u, (p[1] + q[1]) / 2 - c], l = Math.hypot(...m);
    if (!small || i % 2 === 0) { const [v, w] = small ? [at(r, i), at(r, i + 2)] : [p, q]; b.pushQuad(0, f.F(v[0], v[1]), f.F(v[0], v[1], dep), f.F(w[0], w[1], dep), f.F(w[0], w[1]), WALL2, [-m[0] / l * f.t[0], -m[1] / l, -m[0] / l * f.t[2]]); }
    // Leaf moulding: a raised ring, its ridges only close up.
    const e = r + (small ? .22 : .34), [g, h] = [at(e, i), at(e, i + 1)];
    b.pushQuad(0, f.F(p[0], p[1], -.02), f.F(g[0], g[1], -.09), f.F(h[0], h[1], -.09), f.F(q[0], q[1], -.02), TRIM, f.n);
    d.pushQuad(0, f.F(g[0], g[1], -.09), f.F(g[0], g[1], 0), f.F(h[0], h[1], 0), f.F(h[0], h[1], -.09), SOOT, [m[0] / l * f.t[0], m[1] / l, m[0] / l * f.t[2]]);
    if (!small) for (const j of [i + .3, i + .8]) ribbon(d, [f.F(...at(r + .04, j), -.045), f.F(...at(e - .03, j + .12), -.105)], .06, RIDGE, { across: f.t });
  }
  const e = small ? .22 : .34;
  for (const s of [-1, 1]) {
    b.pushQuad(0, f.F(u + s * r, y0, -.02), f.F(u + s * (r + e), y0, -.09), f.F(u + s * (r + e), c, -.09), f.F(u + s * r, c, -.02), TRIM, f.n);
    b.pushQuad(0, f.F(u + s * r, y0), f.F(u + s * r, c), f.F(u + s * r, c, dep), f.F(u + s * r, y0, dep), WALL2, f.t.map(v => -v * s));
    if (!small) for (let y = y0 + .15; y < c; y += .3) ribbon(d, [f.F(u + s * (r + .03), y, -.045), f.F(u + s * (r + e - .03), y + .13, -.1)], .06, RIDGE);
  }
  b.pushQuad(0, f.F(u - r, y0), f.F(u + r, y0), f.F(u + r, y0, dep), f.F(u - r, y0, dep), TRIM, [0, 1, 0]);
  const g = c - (small ? .15 : .1), low = y0 + (c - y0) * (small ? .62 : .6);
  wall(b, f, u - r, u + r, y0, low, dep, GLASS); wall(b, f, u - r, u + r, low, g, dep - .05, WALL2);
  fan(b, [f.F(u - r, g, dep), ...Array.from({ length: n + 1 }, (_, i) => f.F(...at(r, i), dep)), f.F(u + r, g, dep)], GLASS, f.n);
  const bar = (p, q, w = .07, ac) => ribbon(d, [f.F(...p, dep - .04), f.F(...q, dep - .04)], w, FRAME, ac ? { across: ac } : {});
  if (small) { bar([u, y0], [u, y1], .06, f.t); bar([u - r, y0 + .8], [u + r, y0 + .8]); return; }
  for (const k of [-1, 1]) { bar([u + k * r / 3, y0], [u + k * r / 3, low], .07, f.t); bar([u + k * (r - .04), y0], [u + k * (r - .04), low], .1, f.t); bar([u, g], [u + k * r * .72, c + r * .7], .08, f.t); }
  for (const y of [y0 + .05, y0 + (low - y0) / 3, y0 + (low - y0) * 2 / 3, low - .05, g + .05]) bar([u - r, y], [u + r, y], .09);
  bar([u, g], [u, y1], .08, f.t);
}

function upper({ b, d }, f, lo, hi, list) {
  const y0 = 7.95, y1 = 9.75; let x = lo;
  wall(b, f, lo, hi, UP, y0, 0, WALL); wall(b, f, lo, hi, y1, 10.9, 0, WALL);
  for (const [a, c] of [...list.map(([u, w]) => [u - w / 2, u + w / 2]), [hi, hi]]) {
    wall(b, f, x, a, y0, y1, 0, WALL); x = c; if (c <= a) break;
    wall(b, f, a, c, y0, y1, .24, GLASS);
    for (const [p, s] of [[a, 1], [c, -1]]) b.pushQuad(0, f.F(p, y0), f.F(p, y1), f.F(p, y1, .24), f.F(p, y0, .24), WALL2, f.t.map(v => v * s));
    b.pushQuad(0, f.F(a, y0, -.08), f.F(c, y0, -.08), f.F(c, y0, .24), f.F(a, y0, .24), TRIM, [0, 1, 0]);
    const m = (a + c) / 2, z = (y0 + y1) / 2;
    for (const [p, q, w, k] of [[[m, y0], [m, y1], .07, 1], [[a, z], [c, z], .08], [[a, y1 - .05], [c, y1 - .05], .1], [[a, y0 + .05], [c, y0 + .05], .1], [[a + .05, y0], [a + .05, y1], .1, 1], [[c - .05, y0], [c - .05, y1], .1, 1]]) ribbon(d, [f.F(...p, .2), f.F(...q, .2)], w, FRAME, k ? { across: f.t } : {});
  }
}

export function build() {
  const L = oneDraw(1929), { b, d } = L;
  const faces = [face([0, D], [0, CUT]), face([0, CUT], [CUT, 0]), face([CUT, 0], [W, 0]), face([W, 0], [W, D])];
  const [west, cut, front, east] = faces;
  const bays = [[4.4, 'a'], [9.1, 'a'], [13.9, 'door'], [18.8, 'a'], [23.4, 'a']]; // from the cut corner eastwards
  const edges = [0, 6.8, 11.5, 16.3, 21.1, 25.8];
  const pair = u => [[u - .72, 1.12], [u + .72, 1.12]];
  bays.forEach(([u, k], i) => {
    const lo = edges[i], hi = edges[i + 1];
    if (k === 'a') arch(L, front, u, 1.15, 1.25, 5.35, lo, hi, BAND);
    else { // entrance: smaller arch above a stone porch
      arch(L, front, u, 1.05, 3.6, 5.45, lo, hi, BAND);
      wall(b, front, u - .8, u + .8, 0, 2.7, -.07, 0x4c3f30); for (const s of [-1, 1]) box(b, (x, y, o) => front.F(u + x, y, -o), s > 0 ? .8 : -1.5, s > 0 ? 1.5 : -.8, -.5, 2.75, 0, 1.25, WALL2, 'lro');
      box(b, (x, y, o) => front.F(u + x, y, -o), -1.75, 1.75, 2.75, 3.15, 0, 1.45, TRIM, 'tblro');
      ribbon(d, [front.F(u, 0, -.1), front.F(u, 2.7, -.1)], .07, 0xb6a878, { across: front.t }); for (const x of [-.45, .45]) wall(d, front, u + x - .22, u + x + .22, .5, 2.4, -.09, GLASS);
      box(d, (x, y, o) => front.F(u + x, y, -o), -1.5, 1.5, -.5, .14, 0, 1.9, 0x9a968c, 'tlro');
    }
    upper(L, front, lo, hi, pair(u));
  });
  // East part of the front with three small arches between two slits.
  const x0 = 25.8, xs = [[27.4, .62], [29.3, .62], [31.1, .62]];
  xs.forEach(([u, r], i) => arch(L, front, u, r, 1.6, 4.4, i ? (xs[i - 1][0] + u) / 2 : x0, i < 2 ? (xs[i + 1][0] + u) / 2 : front.l, BAND, true));
  for (const u of [26.35, 33.2]) wall(b, front, u - .2, u + .2, 1.9, 4, -.015, GLASS);
  upper(L, front, x0, front.l, [[27.2, 1.25], [29.3, 1.25], [31.4, 1.25]]);
  arch(L, cut, cut.l / 2, 1.3, 1.25, 5.5, 0, cut.l, BAND); upper(L, cut, 0, cut.l, pair(cut.l / 2));
  const wl = west.l, wb = [2.1, 6.15, 10.2]; wb.forEach((u, i) => arch(L, west, u, 1.05, 1.25, 5.3, i * wl / 3, (i + 1) * wl / 3, BAND)); upper(L, west, 0, wl, wb.flatMap(pair));
  wall(b, east, 0, D, SKIRT, 10.9, 0, WALL2);
  for (const u of [3, 7, 11]) for (const [lo, hi] of [[1.6, 3.6], [7.95, 9.75]]) wall(b, east, u, u + 1.6, lo, hi, -.02, GLASS);
  b.pushQuad(0, T(0, SKIRT, D), T(0, 10.9, D), T(W, 10.9, D), T(W, SKIRT, D), WALL2, [-S, 0, C]);
  for (let i = 0; i < 9; i++) for (const [lo, hi] of [[2.4, 4], [7.95, 9.6]]) b.pushQuad(0, T(2.5 + i * 4.1, lo, D + .02), T(2.5 + i * 4.1, hi, D + .02), T(4 + i * 4.1, hi, D + .02), T(4 + i * 4.1, lo, D + .02), GLASS, [-S, 0, C]);
  for (const f of [west, cut, front]) {
    // Stained base, relief band, cornice.
    wall(b, f, -.06, f.l + .06, SKIRT, .8, -.14, SOOT); b.pushQuad(0, f.F(0, .9, 0), f.F(-.06, .8, -.14), f.F(f.l + .06, .8, -.14), f.F(f.l, .9, 0), TRIM, [0, 1, 0]);
    wall(b, f, 0, f.l, BAND, UP - .18, -.05, TRIM); wall(b, f, -.09, f.l + .09, UP - .18, UP, -.22, TRIM);
    b.pushQuad(0, f.F(0, UP - .18, -.05), f.F(0, UP - .18, -.22), f.F(f.l, UP - .18, -.22), f.F(f.l, UP - .18, -.05), SOOT, [0, -1, 0]);
    b.pushQuad(0, f.F(0, UP, -.22), f.F(0, UP, 0), f.F(f.l, UP, 0), f.F(f.l, UP, -.22), TRIM, [0, 1, 0]);
    for (let u = .7; u < f.l - .4; u += .8) { // scroll and leaf relief
      fan(d, [f.F(u, BAND + .1, -.07), f.F(u - .22, BAND + .28, -.12), f.F(u, BAND + .46, -.07), f.F(u + .22, BAND + .28, -.12)], SOOT, f.n);
      ribbon(d, [f.F(u + .2, BAND + .2, -.08), f.F(u + .4, BAND + .4, -.11), f.F(u + .6, BAND + .2, -.08)], .1, WALL);
    }
  }
  for (const f of [...faces.slice(0, 3), east]) {
    wall(b, f, -.06, f.l + .06, 10.9, 11.15, -.16, TRIM); wall(b, f, 0, f.l, 11.15, H, -.02, WALL); b.pushQuad(0, f.F(0, 11.15, -.16), f.F(0, 11.15, 0), f.F(f.l, 11.15, 0), f.F(f.l, 11.15, -.16), SOOT, [0, 1, 0]);
    b.pushQuad(0, f.F(0, H, -.06), f.F(0, H, .4), f.F(f.l, H, .4), f.F(f.l, H, -.06), TRIM, [0, 1, 0]);
    wall(b, { ...f, n: f.n.map(v => -v) }, 0, f.l, 11, H, .4, WALL2);
  }
  // Consoles at the bay lines, corner strips and slim shafts between the upper windows.
  const console = (f, u) => { const Q = (x, y, o) => f.F(u + x, y, -o); fan(b, [Q(-.26, BAND + .06, .5), Q(.26, BAND + .06, .5), Q(.12, BAND - .8, .06), Q(-.12, BAND - .8, .06)], TRIM, [f.n[0], -.5, f.n[2]]); for (const s of [-1, 1]) fan(b, [Q(s * .26, BAND + .06, 0), Q(s * .26, BAND + .06, .5), Q(s * .12, BAND - .8, .06), Q(s * .12, BAND - .8, 0)], WALL2, f.t.map(v => v * s)); box(b, Q, -.32, .32, BAND + .06, BAND + .4, 0, .55, TRIM, 'tblro'); };
  for (const u of edges.slice(1)) { console(front, u); } for (const u of [wl / 3, wl * 2 / 3]) console(west, u);
  for (const [f, u] of [[front, .35], [front, 25.8], [front, front.l - .3], [cut, .35], [cut, cut.l - .35], [west, .35], [west, wl - .35]]) box(b, (x, y, o) => f.F(u + x, y, -o), -.26, .26, .9, BAND, 0, .1, WALL2, 'lro');
  for (const [f, us] of [[front, edges.slice(1)], [west, [wl / 3, wl * 2 / 3]]]) for (const u of us) for (const k of [-.3, .3]) box(d, (x, y, o) => f.F(u + k + x, y, -o), -.1, .1, UP, 10.9, 0, .07, TRIM, 'lro');
  const roof = [[CUT, .3], [W - .3, .3], [W - .3, D], [.3, D], [.3, CUT]].map(([s, o]) => T(s, 11, o)); fan(b, roof, 0x7d95a3, [0, 1, 0]);
  box(b, T, 20, 25, 11, 12.6, 9, 14, 0xc4c2ba, 'tlrio'); for (const s of [6, 8.5, 11]) box(d, T, s, s + 1.5, 11, 12.1, 10, 11.4, 0xa9adad, 'tlrio');
  // Planting beds along the street.
  for (const [p, r] of [[6, 16], [20, 36]]) { box(b, T, p, r, -.6, .42, -3, -1.1, 0x99968d, 'tlrio'); box(d, T, p + .2, r - .2, .42, .8, -2.8, -1.3, 0x626b41, 'tlrio'); }
  return L;
}
