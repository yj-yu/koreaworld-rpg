// Donghwasa Unification Medicine Buddha (1992): 17 m standing figure on a 13 m
// octagonal lotus base, round terrace with rails, relief wall, two lanterns,
// two three storey pagodas and the hall at the south end of the court.
// Local axes: figure at the origin, front +z. Plan and bearing follow an aerial
// view, form and proportions a front photo (both looked at only, not stored).
// Estimated: carving, back side, wall panels, pagoda parts, hall heights. The
// floor levels follow the coarse terrain of the game and are not surveyed.
import { addBox, addPolyFrustum, createLeveled, lathe, ribbon, tube, GLOW } from '../leveled-kit.mjs';
import { group } from './parts.mjs';
import { ball, loft, mix } from './buddha.mjs';
import { C, tiledRoof } from './hanok.mjs';

const G = 0xcfcabd, G2 = 0xc0bbad, G3 = 0xaaa598, DEEP = 0x7c776b, DARK = 0x6e6a60;
export const T = 1.8, PF = 3.5, FEET = 13.8, SW = 20.6;       // court floor, round terrace, feet of the figure, bearing
export const PAGODAS = [[21.6, 56.5, -6.4], [-21.6, 56.5, -3.4]], HALL = [-2.9, 90.8, -3.0];
const MUTE = { pushIndexedMesh() {}, pushQuad() {}, pushTri() {} };
const o8 = (r, k = 0) => Array.from({ length: 8 }, (_, i) => { const a = (i + .5 + k) * Math.PI / 4; return [Math.sin(a) * r, Math.cos(a) * r]; });
/** Octagon with a flat face to the front: r is the distance to the face. */
const oct = (B, r0, r1, y0, y1, hex, top = true) => { const a = o8(r0 / Math.cos(Math.PI / 8)), c = o8(r1 / Math.cos(Math.PI / 8)); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; B.pushQuad(0, [a[i][0], y0, a[i][1]], [a[j][0], y0, a[j][1]], [c[j][0], y1, c[j][1]], [c[i][0], y1, c[i][1]], hex, [a[i][0] + a[j][0], (r0 - r1) * 2, a[i][1] + a[j][1]]); if (top) B.pushTri(0, [0, y1, 0], [c[i][0], y1, c[i][1]], [c[j][0], y1, c[j][1]], hex, [0, 1, 0]); } };

function figure({ b, d }, y0) {
  const Y = r => r.map(q => [q[0] + y0, ...q.slice(1)]), P = p => p.map(q => [q[0], q[1] + y0, q[2]]);
  // Body: pleats fall straight below the hands, broad smooth chest above.
  const pleat = (x, y, c) => { const h = y - y0, k = Math.max(0, Math.min(1, (7.8 - h) / 1.2)); return k * .085 * Math.cos(Math.acos(Math.max(-1, Math.min(1, c))) * 12); };
  const shade = (x, y, c) => mix(G, DEEP, Math.max(0, Math.min(.5, -pleat(x, y, c) * 5)));
  loft(b, Y([[0, 0, .15, 2.35, 1.75], [2, 0, .15, 2.25, 1.72], [6.2, 0, .15, 2.22, 1.76], [7.8, 0, .12, 2.32, 1.75], [9.4, 0, .05, 2.45, 1.7], [11.2, 0, -.05, 2.6, 1.55], [12.1, 0, -.1, 2.3, 1.35], [12.65, 0, -.1, 1.5, 1.15], [12.9, 0, 0, 1.08, 1.02], [13.6, 0, .05, 1.02, 1.0]]), 24, 13, { fold: pleat, tint: shade });
  // Mantle over the shoulders down to the feet, its front edge a deep fold.
  for (const s of [-1, 1]) {
    const f = (x, y, c, a) => .07 * Math.cos(a * 5) * Math.min(1, Math.max(0, (y0 + 11 - y) / 2));
    loft(b, Y([[0, s * 2.35, .1, .62, 1.55], [2.5, s * 2.15, .1, .6, 1.45], [5, s * 2.2, .15, .62, 1.5], [7.8, s * 2.35, .15, .7, 1.6], [9.6, s * 2.3, .1, .74, 1.55], [11.1, s * 2.15, 0, .78, 1.35], [12, s * 1.75, -.05, .75, 1.1], [12.55, s * 1.2, -.05, .6, .85]]), 10, 7, { fold: f, tint: (x, y, c, a) => mix(G, DEEP, Math.max(0, -f(x, y, c, a) * 5)) });
    // rippled outer hem
    const e = Array.from({ length: 7 }, (_, i) => [s * (2.72 + .13 * Math.cos(i * 2.4) + i * .02), .3 + i * 1.25, .75]); tube(d, P(e), .16, G2, { sides: 4 });
    tube(b, P([[s * 1.15, 12.75, .75], [s * 1.2, 11.9, 1.36], [s * 1.32, 10.4, 1.66], [s * 1.5, 8.6, 1.72]]), .11, G2, { sides: 3 });
    
  }
  // Inner robe across the chest, its folds, the long belly folds and the curved apron hem.
  tube(b, P([[-1.25, 10.2, 1.66], [-.5, 10.45, 1.78], [.5, 10.95, 1.62], [1.2, 11.35, 1.35]]), .1, G2, { sides: 3 });
  for (let i = 0; i < 4; i++) tube(d, P([[-1.1, 9.85 - i * .42, 1.72], [0, 9.8 - i * .5, 1.86 + i * .01], [1.2, 10.55 - i * .5, 1.62]]), .055, i % 2 ? G3 : G2, { sides: 3 });
  tube(b, P(Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI; return [-Math.cos(a) * 1.85, 2.95 - Math.sin(a) * 1.45, 1.6 + Math.sin(a) * .36]; })), .12, G2, { sides: 3 });
  tube(d, P(Array.from({ length: 5 }, (_, i) => { const a = i / 4 * Math.PI; return [-Math.cos(a) * 1.5 + .1, 8.05 - Math.sin(a) * .55, 1.6 + Math.sin(a) * .34]; })), .1, G2, { sides: 4 });
  for (const s of [-1, 1]) { ball(b, s * .95, .2 + y0, 1.75, .85, .42, .75, G, 8, 3); for (let i = 0; i < 5; i++) ball(d, s * .95 + (i - 2) * .29, y0 + .16, 2.42 - Math.abs(i - 2) * .07, .15, .17, .2, G, 4, 2); }
  // Right hand raised, palm to the front, with the sleeve hanging from the wrist.
  tube(b, P([[-2.35, 8.3, .9], [-2.2, 8.8, 1.6], [-2.05, 9.35, 2.0]]), t => .62 - t * .2, G2, { sides: 8 });
  loft(b, Y([[4.45, -1.85, 1.62, .1, .12], [4.8, -1.88, 1.62, .24, .2], [6.5, -2.0, 1.6, .36, .3], [8.2, -2.1, 1.55, .48, .45], [9.2, -2.08, 1.75, .5, .42], [9.4, -2.06, 1.8, .4, .32]]), 8, 6, { tint: (x) => mix(G, G3, Math.abs(x) > .2 ? .35 : 0) });
  ball(b, -2.02, y0 + 10, 2.12, .52, .66, .23, G, 7, 4);
  [-.38, -.13, .12, .36].forEach((x, i) => { const l = [.95, 1.15, 1.08, .8][i]; tube(b, P([[-2.02 + x, 10.4, 2.13], [-2.02 + x * 1.05, 10.45 + l, 2.28]]), t => .125 - t * .035, G, { sides: 5 }); });
  tube(b, P([[-1.6, 9.8, 2.15], [-1.36, 10.3, 2.3], [-1.38, 10.75, 2.36]]), t => .15 - t * .05, G, { sides: 4 });
  // Left hand level at the waist, the round jar on the palm.
  tube(b, P([[2.45, 8.3, .8], [1.95, 8.35, 1.7], [1.3, 8.42, 2.1]]), t => .74 - t * .34, G2, { sides: 8 });
  loft(b, Y([[4.9, 2.5, .95, .2, .5], [6.4, 2.45, .95, .42, .8], [7.8, 2.2, 1.1, .6, .9], [8.6, 2.0, 1.15, .6, .8]]), 9, 4, { tint: (x) => mix(G, G3, x > .1 ? .3 : 0) });
  ball(b, .45, y0 + 8.42, 2.35, .95, .2, .45, G, 8, 3); for (let i = 0; i < 4; i++) tube(d, P([[.2, 8.4, 2.68 - i * .19], [-.35, 8.42, 2.72 - i * .19], [-.68, 8.55, 2.66 - i * .19]]), .1, G, { sides: 4 });
  ball(b, .28, y0 + 8.98, 2.3, .5, .42, .5, G, 9, 5);
  // Head: broad square face, smooth hair cap with a low wide knot, ears to the jaw.
  const H = y0 + 14.45, h = r => r.map(q => [q[0] + H, ...q.slice(1)]);
  loft(b, h([[-1.36, 0, .32, .25, .2], [-1.25, 0, .26, .78, .7], [-.85, 0, .16, 1.16, 1.12], [-.2, 0, .08, 1.24, 1.24], [.6, 0, .02, 1.22, 1.24], [1.35, 0, -.04, 1.16, 1.17]]), 16, 7);
  loft(b, h([[1.28, 0, -.05, 1.27, 1.28], [1.5, 0, -.05, 1.27, 1.26], [1.85, 0, -.06, 1.1, 1.1], [2.02, 0, -.06, .86, .88], [2.16, 0, -.06, .8, .8], [2.42, 0, -.06, .62, .62], [2.55, 0, -.06, .15, .15]]), 14, 7, { tint: () => 0xc6bfae });
  loft(b, h([[-.9, 0, -.45, .95, .85], [.2, 0, -.3, 1.26, 1.05], [1.35, 0, -.12, 1.24, 1.18]]), 10, 2, { tint: () => G2 });
  tube(d, Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - .5) * 3; return [Math.sin(a) * 1.27, H + 1.3, Math.cos(a) * 1.27 - .04]; }), .06, G2, { sides: 4 });
  const on = (x, y) => { const k = y < -.3 ? 1 - .22 * ((-y - .3) / 1) ** 2 : 1; return .07 + 1.24 * k * Math.sqrt(Math.max(.05, 1 - (x / (1.26 * k)) ** 2)); };
  for (const s of [-1, 1]) {
    loft(b, h([[-1.45, s * 1.42, .05, .03, .1], [-1.2, s * 1.38, .02, .17, .2], [-.5, s * 1.3, 0, .15, .2], [.2, s * 1.36, -.02, .22, .34], [.75, s * 1.38, -.04, .2, .36], [.95, s * 1.3, -.06, .05, .15]]), 7, 6, { tint: (x, y, c) => mix(G, G3, c > .8 ? .5 : 0) }); ball(d, s * 1.55, H + .4, .06, .06, .3, .16, G3, 5, 3);
    const L = (pts, r, c, B, sides = 4) => tube(B, pts.map(([x, y]) => [s * x, H + y, on(x, y) + .01]), r, c, { sides });
    L([[.24, .2], [.46, .14], [.7, .15], [.92, .26]], .032, DARK, b, 3); L([[.24, .24], [.5, .27], [.75, .28], [.94, .29]], .085, G, d); L([[.15, .52], [.4, .7], [.7, .74], [1.02, .56]], .035, G2, d, 3);
    ball(d, s * .15, H - .2, on(.16, -.2) + .1, .13, .1, .15, G, 6, 3);
  }
  const n0 = [0, H + .55, on(0, 0) + .02], n1 = [0, H - .14, on(0, 0) + .36]; for (const s of [-1, 1]) { b.pushTri(0, n0, [s * .25, H - .22, on(.2, 0) - .02], n1, G, [s, 0, .8]); b.pushTri(0, n0, [s * .13, H + .55, on(.1, .5) - .02], [s * .25, H - .22, on(.2, 0) - .02], G, [s, 0, .6]); } b.pushTri(0, [-.25, H - .22, on(.2, 0) - .02], [.25, H - .22, on(.2, 0) - .02], n1, G3, [0, -1, 0]);
  tube(b, [-.4, -.2, 0, .2, .4].map((x, i) => [x, H - .66 + [.05, .01, 0, .01, .05][i], on(x, -.66) + .03]), .028, DARK, { sides: 3 });
  ball(b, 0, H - .59, on(0, -.6) - .02, .36, .075, .12, G, 7, 3); ball(d, 0, H - .77, on(0, -.77) - .02, .28, .09, .13, G, 7, 3); ball(d, 0, H + .86, on(0, .8), .1, .1, .07, G3, 6, 4);
  for (const y of [-1.42, -1.62, -1.84]) tube(d, Array.from({ length: 7 }, (_, i) => { const a = (i / 6 - .5) * 2.8; return [Math.sin(a) * 1.05, H + y, Math.cos(a) * 1.03 + .03]; }), .05, G2, { sides: 3 });
}

/** Carved cloud and lotus panel on the plane z = at, front +z: always a sunk frame, relief up close. */
function carve({ b, d }, x, y, at, w, h) {
  b.pushQuad(0, [x - w / 2, y, at + .02], [x + w / 2, y, at + .02], [x + w / 2, y + h, at + .02], [x - w / 2, y + h, at + .02], G3, [0, 0, 1]);
  // scalloped cartouche with a stem and leaves inside, drawn as thin raised bands
  const band = (l, c, t = h * .035) => ribbon(d, l.map(([u, v]) => [x + u * w, y + v * h, at + .05]), t, c), M = 20, sc = Array.from({ length: M + 1 }, (_, i) => { const a = i / M * Math.PI * 2, k = 1 + .07 * Math.cos(i * Math.PI); return [Math.sin(a) * .42 * k, .5 - Math.cos(a) * .42 * k]; });
  band(sc, G); band([[0, .12], [.01, .35], [-.02, .6]], G, h * .1); for (const q of [-1, 1]) { band([[0, .3], [q * .12, .42], [q * .26, .4], [q * .33, .5]], G); band([[0, .5], [q * .1, .66], [q * .2, .68]], G); }
  for (const [u, v] of [[-.3, .52], [-.2, .72], [0, .75], [.2, .72], [.3, .52], [-.12, .48], [.12, .48]]) blot(d, x + u * w, y + v * h, at + .05, h * .085, h * .085, 6, u ? G2 : G);
}
/** Flat raised patch with n corners, facing +z. */
function blot(B, x, y, z, rx, ry, n, hex) { for (let i = 1; i + 1 < n; i++) { const p = k => [x + Math.cos(k / n * Math.PI * 2) * rx, y + Math.sin(k / n * Math.PI * 2) * ry, z]; B.pushTri(0, p(0), p(i), p(i + 1), hex, [0, 0, 1]); } }
/** Robed guardian in low relief: halo, head, body and hanging sleeves. */
function guard(d, x, y, z, h) {
  blot(d, x, y + h * .84, z + .01, h * .19, h * .19, 9, G2); blot(d, x, y + h * .85, z + .04, h * .08, h * .1, 6, G);
  const f = (l, c, o) => { for (let i = 1; i + 1 < l.length; i++) d.pushTri(0, ...[l[0], l[i], l[i + 1]].map(([u, v]) => [x + u * h, y + v * h, z + o]), c, [0, 0, 1]); };
  f([[0, .75], [-.13, .7], [-.12, .45], [-.17, .03], [.17, .03], [.12, .45], [.13, .7]], G, .03); for (const q of [-1, 1]) f([[q * .13, .7], [q * .24, .5], [q * .25, .22], [q * .14, .4]], G2, .02);
}
/** Stone rail along a path: posts with buds, two bars, always a pale band. */
function rail({ b, d }, pts, y, { h = 1, gap = 2.4, solid = false } = {}) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i], q = pts[i + 1], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(len / gap)), at = (t, o, Y) => [p[0] + (q[0] - p[0]) * t + (q[1] - p[1]) / len * o, Y, p[1] + (q[1] - p[1]) * t - (q[0] - p[0]) / len * o];
    const bar = (y0, y1, w, c) => { for (const o of [-w, w]) b.pushQuad(0, at(0, o, y0), at(1, o, y0), at(1, o, y1), at(0, o, y1), c); b.pushQuad(0, at(0, -w, y1), at(1, -w, y1), at(1, w, y1), at(0, w, y1), c, [0, 1, 0]); };
    bar(y + h * .72, y + h * .88, .1, G); b.pushQuad(0, at(0, 0, solid ? y : y + h * .3), at(1, 0, solid ? y : y + h * .3), at(1, 0, y + h * (solid ? .6 : .45)), at(0, 0, y + h * (solid ? .6 : .45)), G2);
    for (let k = 0; k < n + (i + 2 === pts.length ? 1 : 0); k++) { const c = at(k / n, 0, y); addPolyFrustum(d, { cx: c[0], cz: c[2], y0: y, y1: y + h + .16, r0: .2, r1: .15, sides: 4, hex: G }); }
  }
}
/** Lantern of 7.6 m: tiered octagon foot, waisted post, lamp room with slits, spread roof, ringed finial. */
function lantern({ b, d }, x, z, y) {
  const S = (B, p, c, hard = true) => lathe(B, x, z, p.map(([r, h]) => [r, y + h]), c, { sides: 8, hard, from: Math.PI / 8, to: Math.PI * 2 + Math.PI / 8 });
  S(b, [[1.5, -3], [1.5, .45], [1.28, .5], [1.28, 1.05], [1.4, 1.05], [1.4, 1.2], [.9, 1.2]], G2);
  S(b, [[1.05, 1.2], [.7, 1.7], [.5, 2.6], [1.0, 3.35], [1.0, 3.5], [.62, 3.5]], G, false);
  S(b, [[.7, 3.5], [.7, 4.75]], G); S(b, [[.7, 4.75], [1.45, 4.95], [1.45, 5.08], [.72, 5.42], [.28, 5.62]], G);
  lathe(b, x, z, [[.28, 5.6], [.42, 6.0], [.17, 6.2], [.52, 6.66], [.18, 6.85], [.24, 7.25], [.04, 7.62]].map(([r, h]) => [r, y + h]), G2, { sides: 5 });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), r = .665; b.pushQuad(GLOW, ...[[-.12, 3.75], [.12, 3.75], [.12, 4.5], [-.12, 4.5]].map(([u, h]) => [x + c * r - s * u, y + h, z + s * r + c * u]), 0x6f6653, [c, 0, s]); }
}
/** Three storey stone pagoda, 17 m, on a two step base. */
function pagoda({ b, d }, x, z, y) {
  const B = (k, r, y0, y1, c) => addBox(k, x - r, x + r, y + y0, y + y1, z - r, z + r, c);
  B(b, 5.6, -8, .4, G3); B(b, 4.5, .4, 1.9, G2); B(b, 4.8, 1.9, 2.2, G); B(b, 3.35, 2.2, 4.5, G2); B(b, 3.75, 4.5, 4.85, G);
  for (const [R, y0, y1, l] of [[4.5, .45, 1.85, [-1, -.5, 0, .5, 1]], [3.35, 2.25, 4.45, [-1, 0, 1]]]) for (const s of [-1, 1]) for (const k of l) { const u = k * (R - .22), w = .2; d.pushQuad(0, [x + u - w, y + y0, z + s * (R + .03)], [x + u + w, y + y0, z + s * (R + .03)], [x + u + w, y + y1, z + s * (R + .03)], [x + u - w, y + y1, z + s * (R + .03)], G, [0, 0, s]); d.pushQuad(0, [x + s * (R + .03), y + y0, z + u - w], [x + s * (R + .03), y + y0, z + u + w], [x + s * (R + .03), y + y1, z + u + w], [x + s * (R + .03), y + y1, z + u - w], G, [s, 0, 0]); }
  let h = 4.85; [[2.2, 2.75, 3.45], [1.95, 1.3, 3.05], [1.7, 1.15, 2.65]].forEach(([r, t, R], i) => {
    B(b, r, h, h + t, G2); for (const s of [-1, 1]) for (const k of [-1, 1]) addBox(d, x + s * r - .18, x + s * r + .05 * s + .18, y + h, y + h + t, z + k * r - .18, z + k * r + .18, G);
    if (!i) for (const s of [-1, 1]) addBox(d, x - .55, x + .55, y + h + .6, y + h + 1.95, z + s * (r + .03) - .03, z + s * (r + .03) + .03, G3);
    h += t; [.3, .55, .8].forEach((k, j) => B(j < 2 ? d : b, r + (R - r) * k, h + j * .13, h + (j + 1) * .13, G2)); h += .39;
    B(b, R, h, h + .24, G); addPolyFrustum(b, { cx: x, cz: z, y0: y + h + .24, y1: y + h + .92, r0: R * 1.4142, r1: (r - .15) * 1.4142, sides: 4, hex: G }); h += .92;
  });
  B(b, .7, h, h + .4, G2); lathe(b, x, z, [[.3, .4], [.62, .8], [.2, 1.1], [.42, 1.35], [.18, 1.65], [.04, 2.3]].map(([r, v]) => [r, y + h + v]), G3, { sides: 6 });
}
/** Wide steps from the court down to the avenue. */
function stair(b, x0, x1, z, yTop, n, rise, run) {
  for (let i = 0; i < n; i++) { const y = yTop - i * rise, q = z + i * run; b.pushQuad(0, [x0, y, q], [x1, y, q], [x1, y, q + run], [x0, y, q + run], i % 2 ? G : G2, [0, 1, 0]); b.pushQuad(0, [x0, y - rise, q + run], [x1, y - rise, q + run], [x1, y, q + run], [x0, y, q + run], DARK, [0, 0, 1]); }
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .9, metal: 0 }, emissive: [1, .84, .6] }), { b, d } = L;
  group(L, 0, 0, SW * Math.PI / 180, () => {
    // Court floor in slabs of two tones, with its own retaining sides.
    const X = 20, zf = 24, zb = -20, n = 5, m = 5; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x0 = -X + 2 * X * i / n, x1 = x0 + 2 * X / n, z0 = zb + (zf - zb) * j / m, z1 = z0 + (zf - zb) / m; b.pushQuad(0, [x0, T, z0], [x0, T, z1], [x1, T, z1], [x1, T, z0], (i * 3 + j * 5) % 4 < 2 ? 0xbdb8ab : 0xb5b0a3, [0, 1, 0]); }
    b.pushQuad(0, [X, -7, zb], [X, -7, zf], [X, T, zf], [X, T, zb], G3, [1, 0, 0]); b.pushQuad(0, [-X, -5, zf], [X, -7, zf], [X, T, zf], [-X, T, zf], G3, [0, 0, 1]);
    for (let i = 0; i < 6; i++) d.pushQuad(0, [X + .01, T - .9 - i, zb], [X + .01, T - .9 - i, zf], [X + .01, T - .86 - i, zf], [X + .01, T - .86 - i, zb], DARK, [1, 0, 0]);
    // Round terrace, its rail and altar.
    lathe(b, 0, 0, [[12, T - 1.5], [12, PF - .3], [12.25, PF - .3], [12.25, PF], [7, PF]], G2, { sides: 24 });
    const ring = (R, a0, a1, k) => Array.from({ length: k + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / k; return [Math.sin(a) * R, Math.cos(a) * R]; });
    rail(L, ring(11.9, -.72, .72, 5), PF, { gap: 2.4 }); rail(L, ring(11.9, 1.0, 5.28, 11), PF, { gap: 3 });
    for (const s of [-1, 1]) { // stairs at the sides of the front, dragon cheeks
      const a = s * .86, c = Math.cos(a), q = Math.sin(a), P = (u, y, r) => [q * r + c * u, y, c * r - q * u];
      for (let i = 0; i < 6; i++) { const y = PF - i * .283, r = 11.9 + i * .46; b.pushQuad(0, P(-1.5, y, r), P(1.5, y, r), P(1.5, y, r + .46), P(-1.5, y, r + .46), G, [0, 1, 0]); b.pushQuad(0, P(-1.5, y - .283, r + .46), P(1.5, y - .283, r + .46), P(1.5, y, r + .46), P(-1.5, y, r + .46), DARK, [q, 0, c]); }
      for (const k of [-1.75, 1.75]) { tube(b, [P(k, PF + 1.15, 11.7), P(k, PF + .75, 12.6), P(k, T + 1.2, 13.8), P(k, T + .6, 14.8)], t => .34 + .1 * Math.sin(t * 9), G2, { sides: 4 }); const e = P(k, 0, 15); ball(d, e[0], T + .55, e[2], .48, .55, .5, G, 7, 4); }
    }
    addBox(b, -4.6, 4.6, PF - 1.8, PF + .15, 12.1, 13.3, G2); addBox(b, -4.8, 4.8, PF + .15, PF + .3, 12, 13.4, G); for (let i = 0; i < 6; i++) { const x = -3.9 + i * 1.56; addPolyFrustum(d, { cx: x, cz: 12.7, y0: PF + .3, y1: PF + .6 + (i % 2) * .15, r0: .14, r1: .26, sides: 7, hex: i % 2 ? 0x8a7448 : 0xb9a46a }); }
    // Octagon plinth with carved panels, stepped cap, turned down petals, waist, rising petals, slab.
    oct(b, 7.1, 7.1, PF - .1, 7.8, G, false); oct(b, 7.45, 7.1, PF - .1, PF + .6, G2, false); oct(b, 7.9, 7.9, 7.75, 8.5, G, true);
    for (let i = 0; i < 8; i++) group(L, 0, 0, i * Math.PI / 4, () => { carve(i > 2 && i < 6 ? { b, d: MUTE } : L, 0, 4.35, 7.1, 4.4, 2.9); for (const s of [-1, 1]) d.pushQuad(0, [s * 2.62 - .28, PF + .5, 7.13], [s * 2.62 + .28, PF + .5, 7.13], [s * 2.62 + .28, 7.75, 7.13], [s * 2.62 - .28, 7.75, 7.13], G2, [0, 0, 1]); b.pushQuad(0, [-3.27, 7.75, 7.9], [3.27, 7.75, 7.9], [2.94, 7.75, 7.1], [-2.94, 7.75, 7.1], G3, [0, -1, 0]); carve({ b, d: MUTE }, 0, 10.75, 3.2, 1.7, .7); ball(d, 0, 11.1, 3.22, .5, .24, .1, G, 6, 2); });
    oct(b, 6.7, 6.7, 8.45, 8.85, G2); oct(b, 5.7, 5.7, 8.8, 9.3, G); lathe(b, 0, 0, [[4.9, 9.25], [4.7, 9.7], [3.9, 10.25], [3.1, 10.55]], G2, { sides: 16 });
    oct(b, 3.2, 3.2, 10.5, 11.75, G, false); lathe(b, 0, 0, [[3.3, 11.7], [4.0, 12.25], [4.35, 12.9], [4.35, 13.25]], G2, { sides: 16 }); oct(b, 4.55, 4.55, 13.2, FEET, G); for (let i = 0; i < 8; i++) { /* underside of the slab */ const a = o8(4.55 / Math.cos(Math.PI / 8)), j = (i + 1) % 8; b.pushTri(0, [0, 13.2, 0], [a[i][0], 13.2, a[i][1]], [a[j][0], 13.2, a[j][1]], G3, [0, -1, 0]); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), pt = l => l.map(([r, y]) => [s * r, y, c * r]); tube(i % 2 ? b : d, pt([[3.75, 10.38], [4.5, 9.98], [4.98, 9.5]]), t => [.3, .5, .12][Math.round(t * 2)], G, { sides: 5 }); tube(i % 2 ? b : d, pt([[3.75, 11.95], [4.2, 12.35], [4.42, 12.9]]), t => [.3, .52, .14][Math.round(t * 2)], G, { sides: 5 }); }
    figure(L, FEET);
    // Relief wall round the back and the east side, as far as it stands clear of the hill.
    const W = [[-15, -25], [-7.5, -28.2], [0, -29.2], [8, -28], [15, -24.6], [21, -18.5], [24.6, -10], [25.8, 0], [26.2, 10], [26.4, 20]], wt = T + 2.7;
    for (let i = 0; i + 1 < W.length; i++) { const [p, q] = [W[i], W[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ang = Math.atan2(-(q[1] - p[1]), q[0] - p[0]);
      group(L, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, ang, () => { const h = l / 2 + .03; b.pushQuad(0, [-h, -8, 0], [h, -8, 0], [h, wt, 0], [-h, wt, 0], G2, [0, 0, 1]); b.pushQuad(0, [-h, -8, -.7], [h, -8, -.7], [h, wt, -.7], [-h, wt, -.7], G3, [0, 0, -1]); addBox(b, -h, h, wt, wt + .32, -.8, .45, DARK, 0, { bottom: true }); 
        const k = Math.round(l / 3.3); for (let j = 0; j < k; j++) { const x = -h + (j + .5) * 2 * h / k; b.pushQuad(0, [x - .8, T + .35, .02], [x + .8, T + .35, .02], [x + .8, wt - .3, .02], [x - .8, wt - .3, .02], G3, [0, 0, 1]); guard(d, x, T + .42, .03, 1.95); }
        rail(L, [[-h, .2], [h, .2]], wt + .32, { h: .95, gap: 3.3, solid: true }); }); }
    // ground between wall and court
    b.pushQuad(0, [-15, T, -25], [15, T, -24.6], [X, T, zb], [-X, T, zb], 0x8a8a5c, [0, 1, 0]); b.pushQuad(0, [-7.5, T, -28.2], [8, T, -28], [15, T, -24.6], [-15, T, -25], 0x86865a, [0, 1, 0]); b.pushQuad(0, [X, T - .02, zb], [21, T - .02, -18.5], [26.4, T - .02, 20], [X, T - .02, 22], 0x8a8a5c, [0, 1, 0]); b.pushQuad(0, [X, T - .02, 22], [26.4, T - .02, 20], [26.4, -8, 20], [X, -8, 22], G3, [0, 0, 1]);
    lantern(L, -13, 18, T); lantern(L, 13, 18, T);
    // Front stairs between carved cheeks, relief block in the middle.
    stair(b, -17, 17, zf, T, 24, .19, .33); for (const s of [-1, 1]) { const x = s * 17.6; for (const o of [-.6, .6]) b.pushQuad(0, [x + o, -8, zf], [x + o, T + .8, zf], [x + o, T - 3.6, zf + 8], [x + o, -8, zf + 8], G3, [o, 0, 0]); b.pushQuad(0, [x - .6, T + .8, zf], [x + .6, T + .8, zf], [x + .6, T - 3.6, zf + 8], [x - .6, T - 3.6, zf + 8], G, [0, .8, .5]); b.pushQuad(0, [x - .6, -8, zf + 8], [x + .6, -8, zf + 8], [x + .6, T - 3.6, zf + 8], [x - .6, T - 3.6, zf + 8], G3, [0, 0, 1]);
      for (let i = 0; i < 5; i++) ball(i % 4 ? d : b, x, T + 1 - i * 1.0, zf + .6 + i * 1.75, .6, .62, 1.05, i % 2 ? G2 : G, 6, 3); }
    addBox(b, -2.6, 2.6, T - 3, T + .9, zf - .4, zf + 1.6, G2); addBox(b, -2.8, 2.8, T + .9, T + 1.08, zf - .5, zf + 1.7, G); for (const s of [-1, 1]) carve(L, s * 1.3, T - .9, zf + 1.6, 2.2, 1.6);
    for (const p of PAGODAS) pagoda(L, ...p);
    // Hall at the south end: stone platform, red posts and lattice doors under a wide grey roof.
    const [hx, hz, hy] = HALL; group(L, hx, hz, 0, () => {
      addBox(b, -17.5, 17.5, -12, -.2, -13.4, 13.4, G3, 0, { top: false }); addBox(b, -17.7, 17.7, -.2, 0, -13.6, 13.6, G); for (const s of [-1, 1]) stair(s > 0 ? b : { pushQuad: (k, ...a) => b.pushQuad(k, ...a.map((v, i) => i < 4 ? [v[0], v[1], -v[2]] : i === 5 ? [v[0], v[1], -v[2]] : v)) }, -5, 5, 13.6, -.17, 8, .17, .34);
      const wx = 15.4, wz = 10.6, H = 6.2, nx = 7, nz = 5; addBox(b, -wx + .1, wx - .1, 0, H, -wz + .1, wz - .1, 0x8d6a55, 0, { top: false });
      for (const s of [-1, 1]) { for (let i = 0; i <= nx; i++) addPolyFrustum(b, { cx: -wx + i * 2 * wx / nx, cz: s * wz, y0: 0, y1: H, r0: .36, r1: .32, sides: 5, hex: C.post, capTop: false }); for (let i = 1; i < nz; i++) addPolyFrustum(b, { cx: s * wx, cz: -wz + i * 2 * wz / nz, y0: 0, y1: H, r0: .36, r1: .32, sides: 5, hex: C.post, capTop: false });
        for (let i = 0; i < nx; i++) { const x0 = -wx + i * 2 * wx / nx + .5, x1 = x0 + 2 * wx / nx - 1, z = s * (wz - .06); b.pushQuad(0, [x0, 1, z], [x1, 1, z], [x1, 4.6, z], [x0, 4.6, z], C.paper, [0, 0, s]); for (let k = 0; k <= 4; k++) { const x = x0 + (x1 - x0) * k / 4; (k % 2 ? d : b).pushQuad(0, [x - .09, .1, z + s * .06], [x + .09, .1, z + s * .06], [x + .09, 4.7, z + s * .06], [x - .09, 4.7, z + s * .06], C.green, [0, 0, s]); } for (let k = 1; k < 6; k += 2) d.pushQuad(0, [x0, .95 + k * .6, z + s * .05], [x1, .95 + k * .6, z + s * .05], [x1, 1 + k * .6, z + s * .05], [x0, 1 + k * .6, z + s * .05], C.green, [0, 0, s]); }
        for (const [y0, y1, w, c] of [[H - 1, H - .4, .16, C.green], [H - .3, H, .24, C.red], [H, H + .9, .1, 0x6f7f68]]) { addBox(b, -wx - w, wx + w, y0, y1, s * wz - w, s * wz + w, c, 0, { top: false }); addBox(b, s * wx - w, s * wx + w, y0, y1, -wz - w, wz + w, c, 0, { top: false }); }
        for (let i = 0; i < 14; i++) { const x = -wx + (i + .5) * 2 * wx / 14; addBox(d, x - .2, x + .2, H + .1, H + .95, Math.min(s * wz, s * (wz + 1.1)), Math.max(s * wz, s * (wz + 1.1)), i % 2 ? C.green2 : C.ochre); }
      }
      tiledRoof(L, { X: 20, Z: 15.4, gx: 13.4, y0: H + 1.1, y1: H + 10.2, lift: 1.7, wall: [wx, wz], top: H + .95, step: 3.6, rafters: false, gable: C.red, tg: .5 });
    }, hy);
  });
  return L;
}
const t0 = SW * Math.PI / 180, turn = (x, z) => [x * Math.cos(t0) + z * Math.sin(t0), -x * Math.sin(t0) + z * Math.cos(t0)];
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => turn(...p)), S = Math.sin(t0), K = Math.cos(t0);
/** Rise along local +z: y = y0 + k (z local - z0) written for world axes [c, dy/dz, z offset, dy/dx]. */
const slope = (y0, k, z0) => [y0 - k * z0, k * K, 0, k * S];
export { rect, slope, turn };
const circle = r => Array.from({ length: 12 }, (_, i) => [Math.sin(i * Math.PI / 6) * r, Math.cos(i * Math.PI / 6) * r]);
export const plat = [{ pts: rect(-20, 20, -20, 24), h: T }, { pts: circle(12), h: PF }, { pts: rect(-17, 17, 24, 31.9), slope: slope(T, -.576, 24) }, { pts: rect(HALL[0] - 17.7, HALL[0] + 17.7, HALL[1] - 13.6, HALL[1] + 13.6), h: HALL[2] }];
export const coll = [{ pts: circle(8), h: 9 }, { pts: circle(4.5), h: 30 }, { pts: rect(-4.6, 4.6, 12.1, 13.3), h: PF + .3 }, { pts: rect(-2.6, 2.6, 23.6, 25.6), h: T + 1 },
  ...[-13, 13].map(x => ({ pts: rect(x - 1.3, x + 1.3, 16.7, 19.3), h: T + 7 })), ...PAGODAS.flatMap(([x, z, y]) => [{ pts: rect(x - 4.6, x + 4.6, z - 4.6, z + 4.6), h: y + 2.2 }, { pts: rect(x - 3.4, x + 3.4, z - 3.4, z + 3.4), h: y + 15 }]),
  { pts: rect(HALL[0] - 15.4, HALL[0] + 15.4, HALL[1] - 10.6, HALL[1] + 10.6), h: HALL[2] + 9 }, { pts: rect(24.2, 26.6, -10, 20), h: T + 3.8 }];
