// Medicine Buddha of Donghwasa (1992): granite standing figure on a hall-sized
// base, facing north north west to two three storey pagodas and lanterns.
import { addBox, addPolyFrustum, createLeveled, ribbon, surface, tube, GLOW } from '../leveled-kit.mjs';
import { group } from './parts.mjs';

const G = 0xc6c1b5, G2 = 0xb3aea2, G3 = 0x9c978b, DEEP = 0x77736a, HAIR = 0x8d8a83;
export const mix = (a, b, t) => { const f = s => Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * t); return f(16) << 16 | f(8) << 8 | f(0); };

/** Closed skin over ellipse rings [y, cx, cz, rx, rz]; push(a, y, p) may shift a point outwards. */
export function loft(B, rings, nu, nv, { fold = () => 0, tint = () => G, sq = 1 } = {}) {
  const at = v => {
    const t = v * (rings.length - 1), i = Math.min(rings.length - 2, Math.floor(t)), f = t - i, P = k => rings[Math.max(0, Math.min(rings.length - 1, k))];
    return rings[0].map((_, m) => { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)].map(r => r[m]); return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); });
  };
  const pt = (u, v) => { const [y, cx, cz, rx, rz] = at(v), a = u * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), p = (q) => Math.sign(q) * Math.pow(Math.abs(q), sq), x = p(s) * rx, z = p(c) * rz, k = fold(x, y, c, a); return [cx + x + s * k, y, cz + z + c * k]; };
  surface(B, pt, nu, nv, (u, v) => { const [y, , , rx] = at(v), a = u * Math.PI * 2; return tint(Math.sin(a) * rx, y, Math.cos(a), a); });
}
export const ball = (B, x, y, z, rx, ry, rz, hex, nu = 10, nv = 6, tilt = 0) => surface(B, (u, v) => { const a = u * Math.PI * 2, e = (v - .5) * Math.PI, X = Math.cos(e) * Math.sin(a) * rx, Y = Math.sin(e) * ry; return [x + X * Math.cos(tilt) - Y * Math.sin(tilt), y + X * Math.sin(tilt) + Y * Math.cos(tilt), z + Math.cos(e) * Math.cos(a) * rz]; }, nu, nv, hex);

/** Standing figure, feet at y0, 20 m to the top of the head. */
function figure({ b, d }, y0) {
  const drape = (x, y, c) => { const h = y - y0; if (h > 15) return 0; const w = Math.min(1, h / 1.5) * Math.min(1, (15 - h) / 1.5), fr = Math.max(0, c); return w * (.15 * Math.cos((h - .17 * x * x) * 3.5) * fr * Math.min(1, fr * 1.6) + .08 * Math.cos(x * 3.6) * (1 - fr)); };
  const shade = (x, y, c) => { const k = drape(x, y, c); return mix(G, DEEP, Math.max(0, Math.min(.55, -k * 3.2))); };
  loft(b, [[.35, 0, 0, 2.75, 1.85], [2.5, 0, 0, 2.6, 1.8], [5.5, 0, .05, 2.65, 1.95], [8.5, 0, .05, 2.85, 2.1], [10.6, 0, .05, 2.8, 2.0], [12.8, 0, 0, 3.15, 2.05], [14.4, 0, -.1, 3.3, 1.9], [15.4, 0, -.15, 2.6, 1.6], [16, 0, -.1, 1.35, 1.2], [16.4, 0, 0, 1.05, 1.02], [17, 0, 0, 1.0, 1.0]].map(r => [r[0] + y0, ...r.slice(1)]), 28, 33, { fold: drape, tint: shade });
  // hem in long pleats and the feet
  loft(b, [[.2, 0, 0, 2.95, 2.05], [1.0, 0, 0, 2.8, 1.95], [1.9, 0, 0, 2.62, 1.82]].map(r => [r[0] + y0, ...r.slice(1)]), 30, 2, { fold: (x) => .08 * Math.cos(x * 5), tint: x => mix(G, DEEP, Math.max(0, -Math.cos(x * 5) * .4)) });
  for (const s of [-1, 1]) { ball(b, s * .95, y0 + .3, 2.15, .68, .36, 1.0, G, 8, 4); for (let i = 0; i < 5; i++) ball(d, s * .95 + (i - 2) * .24, y0 + .22, 3.0 - Math.abs(i - 1.2) * .06, .13, .15, .22, G, 4, 3); }
  // open chest and the collar of the robe
  const col = [[-1.15, 16.1, .5], [-1.3, 15.1, 1.45], [-.95, 13.9, 1.98], [0, 13.2, 2.12], [.95, 13.9, 1.98], [1.3, 15.1, 1.45], [1.15, 16.1, .5]];
  tube(b, col.map(p => [p[0], p[1] + y0, p[2]]), .2, G2, { sides: 6 });
  tube(d, col.map(p => [p[0] * 1.3, p[1] + y0 - .1 - (3 - Math.abs(p[0])) * .12, p[2] - .02]), .12, G3, { sides: 5 });
  // sleeves falling from the forearms
  for (const s of [-1, 1]) {
    const up = s < 0, R = up ? [[4.2, -3.35, .3, .35, .75], [6, -3.55, .35, .62, 1.05], [8.5, -3.75, .45, .85, 1.25], [10.4, -3.85, .5, 1.0, 1.3], [12.2, -3.6, .2, 1.05, 1.15], [13.8, -3.0, -.05, 1.05, 1.15], [15, -2.2, -.1, .9, .95]] : [[4.0, 3.3, .4, .35, .75], [6, 3.5, .5, .65, 1.1], [8.2, 3.65, .65, .9, 1.4], [9.8, 3.7, .6, 1.02, 1.4], [12, 3.55, .15, 1.05, 1.15], [13.8, 3.0, -.05, 1.05, 1.15], [15, 2.2, -.1, .9, .95]];
    const f = (x, y, c, a) => .08 * Math.cos(a * 4 + y * .4) * Math.min(1, (y0 + 14 - y) / 3 > 0 ? 1 : 0);
    loft(b, R.map(r => [r[0] + y0, ...r.slice(1)]), 12, 7, { fold: f, tint: (x, y, c, a) => mix(G, DEEP, Math.max(0, -f(x, y, c, a) * 5)) });
  }
  // right hand raised with the palm out, left hand holding the jar
  tube(b, [[-3.9, 10.6, 1.0], [-3.75, 11.3, 2.0], [-3.55, 12.1, 2.7]].map(p => [p[0], p[1] + y0, p[2]]), t => .72 - t * .3, G2, { sides: 8 });
  ball(b, -3.5, y0 + 12.9, 2.85, .56, .72, .24, G, 8, 5);
  [-.4, -.14, .13, .38].forEach((x, i) => tube(b, [[-3.5 + x, 13.4, 2.86], [-3.5 + x * 1.08, 14 + [.0, .16, .12, -.05][i], 2.9], [-3.5 + x * 1.08, 14.5 + [.0, .22, .15, -.1][i], 3.0]].map(p => [p[0], p[1] + y0, p[2]]), t => .13 - t * .04, G, { sides: 5 }));
  tube(b, [[-3.05, 12.7, 2.9], [-2.75, 13.2, 3.05], [-2.72, 13.6, 3.1]].map(p => [p[0], p[1] + y0, p[2]]), t => .15 - t * .05, G, { sides: 6 });
  tube(b, [[3.75, 9.9, 1.2], [2.9, 10.0, 2.3], [1.75, 10.15, 2.75]].map(p => [p[0], p[1] + y0, p[2]]), t => .74 - t * .32, G2, { sides: 8 });
  ball(b, 1.1, y0 + 10.1, 2.95, .75, .24, .56, G, 8, 4);
  for (let i = 0; i < 4; i++) tube(d, [[.85, 10.12, 3.3 - i * .24], [.35, 10.22, 3.35 - i * .24], [.12, 10.45, 3.3 - i * .24]].map(p => [p[0], p[1] + y0, p[2]]), .11, G, { sides: 5 });
  addPolyFrustum(b, { cx: .95, cz: 3, y0: y0 + 10.25, y1: y0 + 10.6, r0: .3, r1: .52, sides: 10, hex: G2 }); addPolyFrustum(b, { cx: .95, cz: 3, y0: y0 + 10.6, y1: y0 + 11.0, r0: .52, r1: .34, sides: 10, hex: G2 }); addPolyFrustum(b, { cx: .95, cz: 3, y0: y0 + 11.0, y1: y0 + 11.35, r0: .4, r1: .06, sides: 10, hex: G3 });
  // head: full cheeks, hair cap, top knot, long ears
  const H = y0 + 18.0;
  loft(b, [[-1.62, 0, .16, .3, .3], [-1.45, 0, .16, .85, .85], [-.95, 0, .1, 1.24, 1.3], [-.3, 0, .06, 1.4, 1.48], [.4, 0, 0, 1.42, 1.5], [1.0, 0, -.05, 1.25, 1.35], [1.5, 0, -.08, .8, .9], [1.66, 0, -.08, .2, .2]].map(r => [r[0] + H, ...r.slice(1)]), 18, 9, {});
  loft(b, [[.42, 0, -.06, 1.52, 1.58], [.7, 0, -.08, 1.5, 1.55], [1.15, 0, -.1, 1.28, 1.36], [1.55, 0, -.1, .85, .92], [1.72, 0, -.1, .66, .7], [2.0, 0, -.1, .56, .58], [2.2, 0, -.1, .1, .1]].map(r => [r[0] + H, ...r.slice(1)]), 16, 6, { tint: () => HAIR });
  loft(b, [[-1.0, 0, -.5, .9, 1.0], [-.2, 0, -.35, 1.42, 1.3], [.45, 0, -.2, 1.5, 1.45]].map(r => [r[0] + H, ...r.slice(1)]), 12, 2, { tint: () => HAIR });
  for (let r = 0; r < 5; r++) for (let i = 0, n = 11 - r * 2; i < n; i++) { const a = (i / (n - 1) - .5) * 3.6, R = [1.53, 1.48, 1.32, 1.1, .82][r]; ball(d, Math.sin(a) * R, H + .5 + r * .26, Math.cos(a) * (R + .04) - .08, .17, .16, .14, 0x99968e, 4, 2); }
  for (const s of [-1, 1]) {
    ball(b, s * 1.46, H - .42, -.05, .13, .78, .3, G2, 6, 4); ball(d, s * 1.56, H - .3, .02, .05, .4, .14, G3, 6, 4);
    const eye = [-.42, -.2, .02, .24, .44].map((t, i) => { const x = s * (.58 + t), y = H + .02 - [0, .07, .09, .06, -.02][i]; return [x, y, .06 + 1.49 * Math.sqrt(Math.max(0, 1 - (x / 1.42) ** 2)) + .02]; });
    ribbon(b, eye, .07, 0x6a665f); tube(d, eye.map(p => [p[0], p[1] + .13, p[2] - .03]), .09, G, { sides: 5 });
    tube(b, [-.5, -.25, 0, .3, .52].map((t, i) => { const x = s * (.56 + t), y = H + [.22, .36, .42, .36, .2][i]; return [x, y, .03 + 1.48 * Math.sqrt(Math.max(0, 1 - (x / 1.42) ** 2))]; }), .05, G3, { sides: 4 });
  }
  b.pushTri(0, [0, H + .22, 1.5], [-.24, H - .5, 1.5], [0, H - .42, 1.86], G, [-.8, 0, .6]); b.pushTri(0, [0, H + .22, 1.5], [.24, H - .5, 1.5], [0, H - .42, 1.86], G, [.8, 0, .6]); b.pushTri(0, [-.24, H - .5, 1.5], [.24, H - .5, 1.5], [0, H - .42, 1.86], G3, [0, -1, 0]);
  ball(b, 0, H - .8, 1.42, .4, .075, .12, 0xaea594, 8, 4); ball(b, 0, H - .95, 1.36, .3, .085, .13, 0xb5ab9a, 8, 4); ball(d, 0, H + .42, 1.5, .09, .09, .06, G3, 6, 4);
  for (const y of [-1.75, -1.5]) tube(d, Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - .5) * 2.6; return [Math.sin(a) * 1.04, H + y, Math.cos(a) * 1.04]; }), .045, G3, { sides: 4 });
}

/** Three storey stone pagoda, 17 m, foot at y. */
function pagoda({ b, d }, x, z, y) {
  const B = (B2, r, y0, y1, c) => addBox(B2, x - r, x + r, y + y0, y + y1, z - r, z + r, c);
  B(b, 4.6, -9, .5, G3); B(b, 3.5, .5, 2.1, G2); B(b, 3.75, 2.1, 2.4, G); B(b, 2.75, 2.4, 4.6, G2); B(b, 3.1, 4.6, 4.95, G);
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { const w = .16, u = k * 2.55; for (const [p, q] of [[[u - w, u + w], 2.76]]) { addBox(d, x + p[0], x + p[1], y + 2.42, y + 4.58, z + s * q - .03, z + s * q + .03, G); addBox(d, x + s * q - .03, x + s * q + .03, y + 2.42, y + 4.58, z + p[0], z + p[1], G); } }
  let h = 4.95; [[1.95, 2.5, 2.95], [1.7, 1.25, 2.6], [1.45, 1.1, 2.25]].forEach(([r, t, R], i) => {
    B(b, r, h, h + t, G2); if (i < 1) for (const s of [-1, 1]) for (const k of [-1, 1]) addBox(d, x + s * r - .16, x + s * r + .16, y + h, y + h + t, z + k * r - .16, z + k * r + .16, G);
    if (!i) for (const s of [-1, 1]) { addBox(d, x - .5, x + .5, y + h + .5, y + h + 1.8, z + s * (r + .03) - .03, z + s * (r + .03) + .03, G3); }
    h += t; [.35, .65, .95].forEach((k, j) => B(j < 2 ? d : b, r + (R - r) * k * .8, h + j * .14, h + (j + 1) * .14, G2)); h += .42;
    B(b, R, h, h + .22, G); addPolyFrustum(b, { cx: x, cz: z, y0: y + h + .22, y1: y + h + .85, r0: R * 1.4142, r1: (r - .15) * 1.4142, sides: 4, hex: G }); h += .85;
  });
  B(b, .6, h, h + .35, G2); [[.55, .4, .6], [.5, .3, .6], [.35, .08, 1]].forEach(([p, q, t]) => { addPolyFrustum(b, { cx: x, cz: z, y0: y + h + .35, y1: y + h + .35 + t, r0: p, r1: q, sides: 6, hex: G3, capTop: false }); h += t; });
}

function lantern({ b, d }, x, z, y) {
  const f = (B, y0, y1, r0, r1, c, k = 0, s = 6) => addPolyFrustum(B, { cx: x, cz: z, y0: y + y0, y1: y + y1, r0, r1, sides: s, hex: c, bucket: k, capTop: r1 < r0 * .7 || r1 > r0 });
  f(b, -6, .4, 1.3, 1.3, G3); f(b, .4, 1.1, 1.05, .55, G2); f(b, 1.1, 3.9, .42, .36, G); f(b, 3.9, 4.5, .45, 1.0, G2); f(b, 4.5, 5.7, .62, .62, G); f(b, 5.7, 6.5, 1.25, .35, G2); f(b, 6.5, 7.6, .3, .08, G3);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2 - Math.PI / 4, c = Math.cos(a), s = Math.sin(a), r = .59; b.pushQuad(GLOW, ...[[-.17, 4.75], [.17, 4.75], [.17, 5.45], [-.17, 5.45]].map(([u, h]) => [x + c * r - s * u, y + h, z + s * r + c * u]), 0x8c8069, [c, 0, s]); }
}

/** Relief panel with a seated guardian on the plane z = at, facing +z. */
function relief({ b, d }, x, y, at, w, h, fine = true) {
  b.pushQuad(0, [x - w / 2, y, at + .02], [x + w / 2, y, at + .02], [x + w / 2, y + h, at + .02], [x - w / 2, y + h, at + .02], G3, [0, 0, 1]);
  const k = h / 3; for (const [dx, dy, rx, ry, c] of [[0, .5, 1.0, .42, G2], [0, 1.35, .62, .75, G], [0, 2.35, .32, .38, G], [-.62, 1.4, .2, .55, G2], [.62, 1.5, .2, .55, G2]].slice(0, fine ? 5 : 3)) ball(d, x + dx * k, y + dy * k, at + .02, rx * k, ry * k, .16, c, 6, 3);
  if (!fine) return;
  tube(d, Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI; return [x + Math.cos(a) * w * .36, y + h * .55 + Math.sin(a) * h * .38, at + .05]; }), .05, G2, { sides: 4 });
}

/** Stone rail with square posts. */
function rail({ b, d }, p, q, y) {
  const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3.8)), ax = Math.abs(q[0] - p[0]) > .1, w = .11;
  const bar = (B, y0, y1, c) => addBox(B, Math.min(p[0], q[0]) - (ax ? 0 : w), Math.max(p[0], q[0]) + (ax ? 0 : w), y + y0, y + y1, Math.min(p[1], q[1]) - (ax ? w : 0), Math.max(p[1], q[1]) + (ax ? w : 0), c, 0, { bottom: true });
  bar(b, .85, 1.02, G); bar(b, 0, .18, G2);
  for (let i = 0; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; addBox(d, x - .16, x + .16, y, y + 1.2, z - .16, z + .16, G2); if (i < n) { const u = x + (q[0] - p[0]) / n / 2, v = z + (q[1] - p[1]) / n / 2; addBox(d, u - (ax ? .3 : .06), u + (ax ? .3 : .06), y + .18, y + .85, v - (ax ? .06 : .3), v + (ax ? .06 : .3), G); } }
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .9, metal: 0 } }), { b, d } = L;
  group(L, 0, 0, Math.atan2(-.359, -.934), () => {
    // hall-sized base, second tier with reliefs, lotus seat
    const X = 19.2, Z = 14.2, A = 4.6, X2 = 9.5, Z2 = 8.2, C = 9.6;
    addBox(b, -X, X, -10, .5, -Z, Z, G3); addBox(b, -X + .35, X - .35, .5, A - .4, -Z + .35, Z - .35, G2); addBox(b, -X, X, A - .4, A, -Z, Z, G);
    for (let i = 0; i <= 12; i++) { const x = -X + .5 + i * (2 * X - 1) / 12; if (Math.abs(x) > 3.4) d.pushQuad(0, [x - .22, .5, Z - .2], [x + .22, .5, Z - .2], [x + .22, A - .4, Z - .2], [x - .22, A - .4, Z - .2], G, [0, 0, 1]); if (i % 2 === 0) addBox(d, x - .22, x + .22, .5, A - .4, -Z + .2, -Z + .36, G); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -Z + .6 + i * (2 * Z - 1.2) / 5; addBox(d, s * (X - .28) - .08, s * (X - .28) + .08, .5, A - .4, z - .22, z + .22, G); }
    for (let i = 0; i < 12; i++) { const x = -X + .5 + (i + .5) * (2 * X - 1) / 12; if (Math.abs(x) > 3.4) relief(L, x, 1.0, Z - .35, 2.3, 2.7, false); }
    addBox(b, -X2 - .5, X2 + .5, A, A + .6, -Z2 - .5, Z2 + .5, G3); addBox(b, -X2, X2, A + .6, C - .5, -Z2, Z2, G2); addBox(b, -X2 - .45, X2 + .45, C - .5, C, -Z2 - .45, Z2 + .45, G);
    for (let i = 0; i < 5; i++) relief(L, (i - 2) * 3.6, A + .95, Z2, 2.9, 3.2);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 3.8; b.pushQuad(0, [s * (X2 + .02), A + 1, z - 1.5], [s * (X2 + .02), A + 1, z + 1.5], [s * (X2 + .02), C - .9, z + 1.5], [s * (X2 + .02), C - .9, z - 1.5], G3, [s, 0, 0]); }
    // lotus: waist, then two rows of petals
    addPolyFrustum(b, { cx: 0, cz: 0, y0: C, y1: C + .7, r0: 5.6, r1: 5.2, sides: 18, hex: G2 }); addPolyFrustum(b, { cx: 0, cz: 0, y0: C + .7, y1: C + 1.5, r0: 3.9, r1: 3.9, sides: 16, hex: G3, capTop: false }); addPolyFrustum(b, { cx: 0, cz: 0, y0: C + 1.5, y1: C + 3.1, r0: 4.0, r1: 4.6, sides: 20, hex: G3 }); addPolyFrustum(b, { cx: 0, cz: 0, y0: C + 3.1, y1: C + 3.4, r0: 4.5, r1: 4.2, sides: 18, hex: G });
    for (const [n, r, y, h, o] of [[16, 4.35, C + 1.5, 1.75, 0], [16, 4.55, C + 1.9, 1.35, .5]]) for (let i = 0; i < n; i++) {
      const a = (i + o) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), P = (u, v, k) => [c * k - s * u, v, s * k + c * u], w = r * Math.PI / n * .95;
      const B = o ? d : b, t = P(0, y + h, r + .75), m = P(0, y + h * .45, r + .5), f = P(0, y, r - .1); for (const g of [-1, 1]) { const e = P(g * w, y + h * .5, r + .2); B.pushTri(0, f, e, m, G, [c - s * g * .5, 0, s + c * g * .5]); B.pushTri(0, e, t, m, G, [c - s * g * .5, .3, s + c * g * .5]); }
    }
    figure(L, C + 3.4);
    // front stairs to the terrace, altar, rails
    const n = 34; for (let i = 1; i < n; i++) { const h = A - i * .18, z = Z + (i - 1) * .34; b.pushQuad(0, [-3, h, z], [3, h, z], [3, h, z + .34], [-3, h, z + .34], G, [0, 1, 0]); b.pushQuad(0, [-3, h - .18, z + .34], [3, h - .18, z + .34], [3, h, z + .34], [-3, h, z + .34], G3, [0, 0, 1]); }
    for (const s of [-1, 1]) { b.pushQuad(0, [s * 3.02, -10, Z], [s * 3.02, A + .5, Z], [s * 3.02, -1, Z + 11.3], [s * 3.02, -10, Z + 11.3], G3, [s, 0, 0]); addBox(b, s * 3.3 - .28, s * 3.3 + .28, -10, -.6, Z + 11, Z + 11.6, G2); b.pushQuad(0, [s * 3, A + .5, Z], [s * 3.58, A + .5, Z], [s * 3.58, -1, Z + 11.3], [s * 3, -1, Z + 11.3], G, [0, .8, .5]); b.pushQuad(0, [s * 3.58, -10, Z], [s * 3.58, A + .5, Z], [s * 3.58, -1, Z + 11.3], [s * 3.58, -10, Z + 11.3], G3, [s, 0, 0]); }
    addBox(b, -3.2, 3.2, A, A + 1.2, 10.2, 11.6, G); addBox(d, -3.4, 3.4, A + 1.2, A + 1.35, 10, 11.8, G2); for (const x of [-2.2, 2.2]) addPolyFrustum(d, { cx: x, cz: 10.9, y0: A + 1.35, y1: A + 2.1, r0: .22, r1: .3, sides: 8, hex: 0x8a7448 }); addPolyFrustum(d, { cx: 0, cz: 10.9, y0: A + 1.35, y1: A + 2.0, r0: .35, r1: .5, sides: 10, hex: 0x6f6148 });
    const e = .3; rail(L, [-X + e, Z - e], [-3.6, Z - e], A); rail(L, [3.6, Z - e], [X - e, Z - e], A); rail(L, [-X + e, -Z + e], [-X + e, Z - e], A); rail(L, [X - e, -Z + e], [X - e, Z - e], A); rail(L, [-X + e, -Z + e], [X - e, -Z + e], A);
    pagoda(L, -16, 42.2, -1.4); pagoda(L, 23.2, 39.6, 4.5); lantern(L, -7.5, 31, -2.4); lantern(L, 9.5, 31, -.3);
  });
  return L;
}
