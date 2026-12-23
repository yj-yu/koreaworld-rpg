// Andong Dam water culture museum beside the regulating lake, near Woryeonggyo bridge. Address
// Seokju-ro 202. Plan read from an aerial view: an open ring of white blocks round a planted court,
// stepping in height, with a low terrace on the lake side and the way in from the south-west.
// The outer radius agrees with the OpenStreetMap footprint (ODbL). No photo could be checked, so
// heights, the facade, floor levels and materials are estimated.
import { createLeveled, addBox, edge, lathe, ribbon, addPolyFrustum, GLASS, GLOW } from '../leveled-kit.mjs';

// Angles in degrees from east toward south; radii and heights in metres. w = floors.
export const BLOCKS = [
  { a: 170, e: 217, r0: 10.6, r1: 20.2, h: 9.6, w: 2 }, { a: 217, e: 266, r0: 11.2, r1: 21.6, h: 13.8, w: 3 }, { a: 266, e: 309, r0: 10.6, r1: 20.6, h: 11.2, w: 2 },
  { a: 60, e: 94, r0: 13.8, r1: 22.6, h: 9.6, w: 2 }, { a: 95.5, e: 116, r0: 14.4, r1: 21.4, h: 8.2, w: 2 },
];
export const DECK = { a: -30, e: 59, r0: 12, r1: 19.6, h: 4.3 }, LIFT = { x: 14.8, z: -7.4, ry: .3, h: 8.8 };
const PANEL = 0xd0cec6, PANEL2 = 0xc2bfb6, STONE = 0x8f8a80, DARK = 0x555a5e, PANE = 0x567280, WOOD = 0x9b7d5e, ROOF = 0xd6d5cf, LIT = 0xa9a591;
export const P = (r, deg) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .62, metal: .05 }, emissive: [1, .83, .58], seed: 5 }), { b, d } = L;
  // Wall piece on a radius facing away from (out) or toward the court.
  const seg = (r, a, e, out) => { const p = P(r, a), q = P(r, e), k = edge(p, q, 1), m = k.p(k.len / 2, 0, 1), n = k.p(k.len / 2, 0, 0); return (Math.hypot(m[0], m[2]) > Math.hypot(n[0], n[2])) === out ? k : edge(p, q, -1); };
  const end = (deg, r0, r1, side) => { const p = P(r0, deg), q = P(r1, deg), k = edge(p, q, 1), m = k.p(1, 0, 1), an = Math.atan2(m[2], m[0]) * 180 / Math.PI, dv = ((an - deg) % 360 + 540) % 360 - 180; return Math.sign(dv) === side ? k : edge(p, q, -1); };
  const ring = (B, r0, r1, a, e, y, hex, up = 1) => { const [p, q, s, t] = [P(r0, a), P(r0, e), P(r1, e), P(r1, a)]; B.pushQuad(0, [p[0], y, p[1]], [q[0], y, q[1]], [s[0], y, s[1]], [t[0], y, t[1]], hex, [0, up, 0]); };
  const pane = (e, s0, s1, y0, y1, lit, o = -.12) => e.quad(b, s0, s1, y0, y1, o, lit ? LIT : PANE, lit ? GLOW : GLASS);
  BLOCKS.forEach(({ a, e, r0, r1, h, w }, n) => {
    const N = Math.round((e - a) / 6), st = (e - a) / N, fh = (h - .9) / w;
    for (let i = 0; i < N; i++) {
      const u = a + i * st, v = u + st, out = seg(r1, u, v, true), inn = seg(r0, u, v, false), l = out.len, m = inn.len;
      // Street side: stone foot, pale panels, one long window band a floor.
      out.quad(b, 0, l, -4, .5, .05, STONE); let y = .5;
      for (let f = 0; f < w; f++) { const s = .3 + f * fh + 1.35, t = .3 + (f + 1) * fh - .75; out.quad(b, 0, l, y, s, 0, (i + f) % 2 ? PANEL : PANEL2); pane(out, 0, l, s, t, (i * 5 + f * 3 + n) % 8 === 0); out.bar(b, 0, l, s - .07, s, -.12, .1, DARK); for (const q of [0, .5]) out.quad(q ? d : b, l * q - .05, l * q + .05, s, t, 0, DARK); y = t; }
      out.quad(b, 0, l, y, h, 0, (i + w) % 2 ? PANEL : PANEL2); for (const q of [0, l / 2]) out.quad(d, q - .015, q + .015, .5, h - .5, .02, 0x9b978d);
      // Court side: glass between floor edges, a gallery post at every other line.
      inn.quad(b, 0, m, -4, .3, .04, STONE);
      for (let f = 0; f < w; f++) { const s = .3 + f * fh, t = s + fh - .45; inn.quad(b, 0, m, s, s + .3, 0, DARK); pane(inn, 0, m, s + .3, t, (i * 3 + f * 5 + n) % 6 === 1); inn.quad(b, -.05, .05, s, t, .02, DARK); inn.quad(d, m / 2 - .025, m / 2 + .025, s, t, .01, DARK); inn.quad(d, 0, m, s + 2.5, s + 2.56, .012, DARK); inn.bar(b, 0, m, t, t + .45, -.12, f < w - 1 ? .8 : .25, PANEL); }
      inn.quad(b, 0, m, .3 + w * fh, h, 0, PANEL2);
      // White roof, sunk behind a rim, one standing seam per piece up close.
      ring(b, r0 + .35, r1 - .35, u, v, h - .35, i % 2 ? ROOF : 0xcfcec8); ring(b, r0, r0 + .35, u, v, h, 0xb9b8b2); ring(b, r1 - .35, r1, u, v, h, 0xb9b8b2);
      seg(r0 + .35, u, v, true).quad(b, 0, seg(r0 + .35, u, v, true).len, h - .35, h, 0, 0x8f8f8a); seg(r1 - .35, u, v, false).quad(b, 0, seg(r1 - .35, u, v, false).len, h - .35, h, 0, 0x8f8f8a);
      { const p = P(r0 + .4, u), q = P(r1 - .4, u); ribbon(d, [[p[0], h - .28, p[1]], [q[0], h - .28, q[1]]], .12, 0xa9aaa6); }
    }
    // End walls with a tall window.
    for (const [deg, s] of [[a, -1], [e, 1]]) { const k = end(deg, r0, r1, s), W = k.len; k.quad(b, 0, W, -4, .5, .04, STONE); k.quad(b, 0, W, .5, h, 0, PANEL); k.quad(b, W * .3, W * .7, 1, h - 1.6, .03, PANE, GLASS); for (let q = 0; q <= 3; q++) k.quad(b, W * (.3 + q * .4 / 3) - .05, W * (.3 + q * .4 / 3) + .05, 1, h - 1.6, .05, DARK); for (let f = 1; f < w; f++) k.quad(b, W * .3, W * .7, f * fh, f * fh + .4, .045, PANEL2); for (let y = 2; y < h - 1; y += 1.5) for (const [p, q] of [[.1, W * .3 - .1], [W * .7 + .1, W - .1]]) k.quad(d, p, q, y, y + .025, .012, 0x9b978d); }
  });
  // Plant and roof lights seen from above.
  for (const [deg, r, w, l] of [[272, 18.6, 3.2, 1.4], [277, 16.4, 2, 1], [101, 18.2, 2.2, 1.6]]) { const [x, z] = P(r, deg), y = deg < 200 ? 8 : 10.9; addBox(b, x - w / 2, x + w / 2, y, y + .8, z - l / 2, z + l / 2, 0x7d8284); }
  // Low lake-side wing with a paved terrace on top.
  { const { a, e, r0, r1, h } = DECK, N = 13, st = (e - a) / N; for (let i = 0; i < N; i++) { const u = a + i * st, v = u + st, out = seg(r1, u, v, true), inn = seg(r0, u, v, false);
      out.quad(b, 0, out.len, -5, .4, .04, STONE); out.quad(b, 0, out.len, .4, 1, 0, PANEL); pane(out, 0, out.len, 1, h - .7, i % 4 === 1); out.quad(b, 0, out.len, h - .7, h, 0, PANEL2); out.quad(b, -.12, .12, .4, h - .7, .02, PANEL); out.quad(d, out.len / 2 - .03, out.len / 2 + .03, 1, h - .7, -.06, DARK);
      inn.quad(b, 0, inn.len, -4, .35, .03, STONE); pane(inn, 0, inn.len, .35, h - .6, i % 5 === 2); inn.quad(b, 0, inn.len, h - .6, h, 0, PANEL); inn.quad(b, -.06, .06, .35, h - .6, .02, DARK);
      ring(b, r0, r1, u, v, h, i % 2 ? 0xc4ab9b : 0xbda392); for (const [r, B] of [[r0 + .15, b], [r1 - .15, b]]) { const p = P(r, u), q = P(r, v); for (const y of [1.08, .6]) ribbon(y > 1 ? B : d, [[p[0], h + y, p[1]], [q[0], h + y, q[1]]], y > 1 ? .08 : .04, 0x8d9294); addBox(b, p[0] - .04, p[0] + .04, h, h + 1.08, p[1] - .04, p[1] + .04, DARK, 0, { top: false }); }
      ring(d, (r0 + r1) / 2 - .02, (r0 + r1) / 2 + .02, u, v, h + .012, 0x9a8476); }
    for (const [deg, s] of [[a, -1], [e, 1]]) { const k = end(deg, r0, r1, s); k.quad(b, 0, k.len, -4, h, 0, PANEL); k.quad(b, 1, 3.4, .3, 2.7, .03, PANE, GLASS); } }
  // Dark lift and stair tower between the north block and the terrace.
  { const { x, z, ry, h } = LIFT, c = Math.cos(ry), s = Math.sin(ry), R = [[-3, -2.7], [3, -2.7], [3, 2.7], [-3, 2.7]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]);
    R.forEach((p, i) => { const e = edge(p, R[(i + 1) % 4], 1); e.quad(b, 0, e.len, -4, .4, .03, STONE); e.quad(b, 0, e.len, .4, h, 0, 0x5d6264); for (let y = 1.6; y < h; y += 1.2) e.quad(d, 0, e.len, y, y + .03, .012, 0x474c4e); if (i % 2) { e.quad(b, 1.2, e.len - 1.2, .5, h - .8, .02, PANE, GLASS); e.quad(b, e.len / 2 - .05, e.len / 2 + .05, .5, h - .8, .04, DARK); } });
    b.pushQuad(0, ...R.map(p => [p[0], h, p[1]]), 0x4b4f50, [0, 1, 0]); }
  // Court: paved cross paths, two planted beds and a round stone.
  for (let i = 0; i < 24; i++) { const u = i * 15, [p, q] = [P(10.5, u), P(10.5, u + 15)]; b.pushTri(0, [0, .1, 0], [q[0], .1, q[1]], [p[0], .1, p[1]], 0xad8a75); const k = seg(10.5, u, u + 15, true); k.quad(b, 0, k.len, -4, .1, 0, STONE); }
  for (const [a, e] of [[195, 255], [285, 350]]) for (let u = a; u < e; u += 10) { ring(b, 3.6, 9, u, Math.min(e, u + 10), .28, 0x777a50); for (const [r, o] of [[3.6, false], [9, true]]) { const k = seg(r, u, Math.min(e, u + 10), o); k.quad(b, 0, k.len, .1, .3, 0, 0xaaa59a); } }
  lathe(b, 0, 0, [[1.3, .1], [1.2, .55], [.9, .7], [0, .72]], 0x9f988b, { sides: 12 });
  // Entrance canopy on the open south-west side, with slim posts.
  { const [p, q, s, t] = [P(12.5, 150), P(20, 156), P(20, 170), P(11, 170)]; for (const [y, up] of [[3.7, -1], [4, 1]]) b.pushQuad(0, ...[p, q, s, t].map(v => [v[0], y, v[1]]), up > 0 ? ROOF : WOOD, [0, up, 0]); [[p, q], [q, s], [s, t], [t, p]].forEach(([m, n]) => b.pushQuad(0, [m[0], 3.7, m[1]], [n[0], 3.7, n[1]], [n[0], 4, n[1]], [m[0], 4, m[1]], PANEL2)); for (const v of [P(13, 152), P(19.4, 157), P(16, 154.5)]) addPolyFrustum(b, { cx: v[0], cz: v[1], y0: -2, y1: 3.7, r0: .12, r1: .12, sides: 8, hex: DARK, capTop: false }); }
  return L;
}
