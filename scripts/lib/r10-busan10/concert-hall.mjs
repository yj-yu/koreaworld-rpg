// Busan Concert Hall in Citizens Park: a rounded drum behind a leaning screen of slender pale blades whose lower edge
// rises like a wave over the glass foyer at the round east end, brick walls that sweep out at the foot along both
// sides, a thin dark canopy and a roof with looped lines. Plan from the map and an aerial view, heights estimated.
import { ribbon } from '../leveled-kit.mjs';
import { oneDraw, fan, bar3 } from './parts.mjs';
import { foyer as attachFoyer } from './concert-foyer.mjs';
import { at, shell } from './concert-door.mjs';
export { at, LENGTH, writeWalk } from './concert-door.mjs';
export { finish } from './concert-foyer.mjs';

const BLADE = 0xccd1d3, BLADE2 = 0xb4bbbf, RIM = 0xd9dcdd, DARK = 0x353a41, GLASS2 = 0x465a63, BRICK = 0x74503f, BRICK2 = 0x654536, FIN = 0x22242a, ROOF = 0x6d655c;
const TOP = 19.4, DECK = 17.8, LEAN = .17;
const { L1, L2, L3, LEN, sides } = shell;
const P = (p, y, i) => { const [x, z] = at(p, i); return [x, y, z]; };
const out = p => { const [x, z] = at(p, 0), [u, v] = at(p, 1), l = Math.hypot(x - u, z - v); return [(x - u) / l, 0, (z - v) / l]; };
// Lower edge of the screen: low along the sides, a high wave at the north east.
const EDGE = [[0, 6.2], [36, 4.1], [L1 + 46, 10.6], [L2 - 12, 3], [L2 + 24, 4.2], [L3, 5.8], [LEN, 6.2]];
const low = p => { p = (p + LEN) % LEN; const k = EDGE.findIndex(e => e[0] >= p) || 1, [p0, y0] = EDGE[k - 1], [p1, y1] = EDGE[k], t = (p - p0) / (p1 - p0); return y0 + (y1 - y0) * (1 - Math.cos(Math.PI * t)) / 2; };
const screen = (p, y) => P(p, y, (TOP - y) * LEAN);

export function build() {
  const L = oneDraw(2025, { matte: { rough: .5, metal: .2 } }), { b, d } = L;
  const stops = []; const run = (from, to, n) => { for (let i = 0; i < n; i++) stops.push(from + (to - from) * i / n); };
  run(0, L1, 5); run(L1, L2, 34); run(L2, L3, 5); run(L3, LEN, 4); stops.push(LEN - 1e-6);
  const quad = (t, p, q, y0, y1, i0, i1, hex) => { const o = out((p + q) / 2), l = Math.hypot(y1 - y0, i0 - i1) || 1, s = (i1 - i0) / l, c = (y1 - y0) / l; t.pushQuad(0, P(p, y0, i0), P(p, y1, i1), P(q, y1, i1), P(q, y0, i0), hex, [o[0] * c, s, o[2] * c]); };
  // Drum behind the screen: glass below, dark panels above, brick along the sides.
  for (let k = 0; k + 1 < stops.length; k++) {
    const [p, q] = [stops[k], stops[k + 1]], m = (p + q) / 2, foyer = m > L1 - 4 && m < L2 + 4;
    if (foyer) {
      // The lower two tiers and their vertical mullions now follow the Blender chords.
      quad(b, p, q, 11.2, DECK, 4.2, 4.2, DARK);
    }
    else { quad(b, p, q, -3, 8.6, 4.2, 4.2, m > L3 ? 0x54585c : GLASS2); quad(b, p, q, 8.6, DECK, 4.2, 4.2, DARK); }
    const o = out(m); b.pushQuad(0, P(p, DECK, 4.2), P(p, DECK, 3), P(q, DECK, 3), P(q, DECK, 4.2), 0x85888a, [0, 1, 0]); b.pushQuad(0, P(p, DECK - .7, 3), P(p, DECK, 3), P(q, DECK, 3), P(q, DECK - .7, 3), 0x55595e, o);
    // Rails at the head and the foot of the screen.
    for (const [y0, y1] of [[TOP - .22, TOP], [TOP - 1.15, TOP - 1]]) b.pushQuad(0, screen(p, y0), screen(p, y1), screen(q, y1), screen(q, y0), RIM, o);
    b.pushQuad(0, screen(p, TOP), P(p, TOP, .45), P(q, TOP, .45), screen(q, TOP), RIM, [0, 1, 0]);
    b.pushQuad(0, screen(p, low(p)), screen(p, low(p) + .28), screen(q, low(q) + .28), screen(q, low(q)), BLADE2, o);
    const under = (r, i) => P(r, low(r) + .1, (TOP - low(r)) * LEAN + i);
    b.pushQuad(0, under(p, .75), under(p, .95), under(q, .95), under(q, .75), 0x74797c, [0, -1, 0]);
    for (const [r, s] of [[p, m], [q, m]]) ribbon(d, [under(r, 0), under(s, .85)], .12, 0x8b9194, { across: o });
    for (const r of [p, m]) ribbon(d, [under(r, .85), P(r, low(r) + 1.4, 4.2)], .13, 0x74797c);
    // The truss under the high wave reads in silhouette from the lawn.
    if (foyer) {
      for (const r of [p, q]) {
        bar3(d, under(r, .14), P(m, low(m) + .83, 4.16), .068, 0x454d55);
        bar3(d, under(m, .85), P(r, low(r) + .83, 4.16), .047, 0x65747e);
      }
      bar3(d, under(p, .95), under(q, .95), .055, 0x354353);
    }
  }
  // Blades. Each leans a little to one side or the other, which gives the screen its shimmer.
  const N = 270;
  for (let i = 0; i < N; i++) {
    const p = LEN * (i + .5) / N, y0 = low(p), y1 = TOP - .1;
    // From the grass the glazing and joints show between near-parallel fins.
    const w = .113, k = i % 2 ? .052 : -.052, o = out(p), hex = i % 3 ? BLADE : BLADE2;
    const A = [screen(p - w + k, y0), screen(p - w - k, y1), screen(p + w - k, y1), screen(p + w + k, y0)];
    b.pushQuad(0, ...A, hex, o);
    const deep = v => v.map((c, j) => c - o[j] * .36);
    d.pushQuad(0, A[2], deep(A[2]), deep(A[3]), A[3], 0x959da2, [-o[2], 0, o[0]]);
    if (p > L1 && p < L2) {
      d.pushQuad(0, A[0], deep(A[0]), deep(A[1]), A[1], 0x727c88, [o[2], 0, -o[0]]);
      d.pushQuad(0, A[0], A[3], deep(A[3]), deep(A[0]), 0x586370, [0, -1, 0]);
    }
    if (i % 2 === 0) ribbon(d, [screen(p, TOP - 1.08), P(p, TOP - 1.6, 4.1)], .12, 0x8b9194);
  }
  // Transoms of the foyer.
  const arc = stops.filter(p => p >= L1 && p <= L2);
  for (const y of [5.5, 7.4, 9.3]) ribbon(d, arc.map(p => P(p, y, 4.12)), .1, 0xaeb7ba);
  // Canopy round the east end.
  const cs = stops.filter(p => p > L1 + 29 && p < L2 - 20);
  for (let k = 0; k + 1 < cs.length; k++) { const [p, q] = [cs[k], cs[k + 1]], o = out((p + q) / 2);
    b.pushQuad(0, P(p, 3, .4), P(p, 3.55, .4), P(q, 3.55, .4), P(q, 3, .4), FIN, o); b.pushQuad(0, P(p, 3.55, .4), P(p, 3.55, 4.2), P(q, 3.55, 4.2), P(q, 3.55, .4), 0x3c4046, [0, 1, 0]); b.pushQuad(0, P(p, 3, .4), P(p, 3, 4.2), P(q, 3, 4.2), P(q, 3, .4), 0x4b4640, [0, -1, 0]); }
  for (const [p, s] of [[cs[0], -1], [cs.at(-1), 1]]) { const o = out(p); b.pushQuad(0, P(p, 3, .4), P(p, 3.55, .4), P(p, 3.55, 4.2), P(p, 3, 4.2), FIN, [-o[2] * s, 0, o[0] * s]); }
  // Brick walls that curve out at the foot, with dark fins and one glazed gap on each side.
  const curve = [[-2, -1.6], [0, -1.2], [.5, .6], [1.6, 2], [3.4, 2.9], [8.6, 3.5]];
  for (const [k, side] of sides.entries()) side.forEach(([p, q], j) => {
    const [u, v] = [Math.min(p, q), Math.max(p, q)], n = j ? 1 : k ? 5 : 8;
    for (let c = 0; c + 1 < curve.length; c++) for (let i = 0; i < n; i++) { const [f, g] = [u + (v - u) * i / n, u + (v - u) * (i + 1) / n], [y0, i0] = curve[c], [y1, i1] = curve[c + 1], hold = j ? 0 : 1.2; quad(b, f, g, y0, y1, Math.max(i0, hold), Math.max(i1, hold), c % 2 ? BRICK : BRICK2); }
    for (const [r, s] of [[u, -1], [v, 1]]) { // dark cheek at both ends
      const o = out(r), hold = j ? 0 : 1.2; fan(b, [...curve.map(([y, i]) => P(r, y, Math.max(i, hold))), P(r, 8.6, 4.2), P(r, -2, 4.2)], FIN, [-o[2] * s, 0, o[0] * s]);
    }
    for (let y = 1; y < 6; y += .55) { const c = curve.findIndex(e => e[0] > y), t = (y - curve[c - 1][0]) / (curve[c][0] - curve[c - 1][0]), i = Math.max(curve[c - 1][1] + (curve[c][1] - curve[c - 1][1]) * t, j ? 0 : 1.2) - .02; ribbon(d, Array.from({ length: n + 1 }, (_, e) => P(u + (v - u) * e / n, y, i)), .05, 0x8c6458); }
  });
  // Keep the original roof under the planted terraces and their closed paths.
  const base = stops.slice(0, -1).map(p => P(p, DECK, 4.2));
  for (let k = 0; k < base.length; k++)
    b.pushTri(0, [0, DECK - .05, 0], base[(k + 1) % base.length], base[k], ROOF);
  attachFoyer(L);
  L.everyDevice = true;
  return L;
}
