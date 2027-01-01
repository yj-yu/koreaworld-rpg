// Andong Gu-sijang (old market), Seobu-dong: the covered braised chicken alley. Published
// (kyongbuk.co.kr 2003588): roofed lanes crossing each other with a gate on every side;
// trvlogue.com: about 100 m of chicken restaurants at Seobu-dong 185; news.gknu.ac.kr 1350: the
// gate shows a chicken. Lane line, width and ends: OpenStreetMap roads (ODbL). Estimated: roof
// shape, height, post spacing, shop rows and sign colours. Signs are blank. The gates follow a visitor
// photo on korean.visitkorea.or.kr; their picture boards are plain colour shapes.
// Local frame: x along the lane to its east mouth, z across it, y = 0 at the low middle.
import { createLeveled, addBox, addPolyFrustum, tube, GLOW } from '../leveled-kit.mjs';
import { face, lettering } from '../r8-andong/parts.mjs';
import { place, rewind, tone } from './hanok.mjs';

export const RY = -.3396, F = { ry: RY }, X0 = -33, X1 = 30.4, H = 3.05, EAVE = 5.3, RISE = 2.1;
const YS = [[-36, 1], [-30, .7], [-24, .4], [-12, 0], [0, 0], [12, .2], [24, .8], [36, 1.6]]; // ground along the lane
export const ground = x => { let i = 0; while (i < YS.length - 2 && x > YS[i + 1][0]) i++; const [a, b] = [YS[i], YS[i + 1]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); };
const STEEL = 0x8b9294, DARK = 0x4a5054, SHEET = 0xb9c6ca;
const SIGN = [0xa8493a, 0xc59a4a, 0x4d6e62, 0xb8b2a4, 0x3f5874, 0x9c5a35, 0x6d3a34, 0xc4bda9];

// Side lanes joining here (no posts or signs).
export const MOUTH = (i, s) => s < 0 ? i >= 7 && i <= 9 : i <= 1;
/** Depth and height of the shop in a bay: two storeys at the west end and near the side lane. */
export const SHOP = (i, s) => { const two = s < 0 ? i <= 2 || i === 10 : i >= 5 && i <= 6; return { depth: s > 0 && (i === 4 || i === 5) ? 3 : s < 0 && i >= 10 && i <= 12 ? 4.2 : i % 4 === 3 ? 4.6 : 5.4, two, top: two ? 6.9 : 3.6 + (i % 3) * .25 }; };

/** One storey shop behind the posts: glass doors, display case, plain walls and a flat roof. */
function shop({ b, d }, x, x1, s, i) {
  const { depth, two, top } = SHOP(i, s), y = Math.min(ground(x), ground(x1)), g = Math.max(ground(x), ground(x1)), z = s * (H + .2), back = s * (H + .2 + depth), T = g + top, w = x1 - x, wall = [0xb5ada0, 0xa89a86, 0xbdb7ab, 0x9f8f80][(i + (s > 0 ? 2 : 0)) % 4];
  const box = (k, a, e, u, v, p, q, hex) => addBox(k, a, e, u, v, Math.min(p, q), Math.max(p, q), hex);
  box(b, x, x1, y - 1, T, z + s * (two ? .6 : 0), back, wall); if (two) box(b, x, x1, y - 1, g + 3.5, z, z + s * .6, wall);
  box(b, x - .02, x1 + .02, T, T + .28, z + s * (two ? .5 : -.05), back + s * .08, tone(wall, .8)); // parapet
  // Back wall: door, window, awning and the air conditioner.
  const r = (k, a, e, u, v, o, hex, q = 0) => k.pushQuad(q, [a, u, back + s * o], [e, u, back + s * o], [e, v, back + s * o], [a, v, back + s * o], hex, [0, 0, s]);
  r(b, x + .5, x + 1.45, y - .1, y + 2.1, .02, 0x6d7479); r(b, x + 2, x1 - .5, y + 1.1, y + 2.2, .02, 0x53666d, 1); for (const v of [y + 1.04, y + 2.2]) r(d, x + 1.94, x1 - .44, v, v + .06, .04, 0xb9bcba); r(d, (x + 1.5 + x1) / 2 - .03, (x + 1.5 + x1) / 2 + .03, y + 1.1, y + 2.2, .04, 0xb9bcba);
  box(d, x + 1.65, x + 2.4, y + 2.5, y + 3.05, back, back + s * .32, 0xc2c4c0); r(b, x + .04, x + .1, y - .5, T, .03, 0x7e8385);
  if (two) { r(b, x + .7, x1 - .7, g + 4.5, g + 5.8, .02, 0x53666d, 1); r(d, x + w / 2 - .03, x + w / 2 + .03, g + 4.5, g + 5.8, .04, 0xb9bcba); }
  // End walls that show at the lane mouths get a window too.
  for (const [q, nb] of [[x, i - 1], [x1, i + 1]]) if (nb < 0 || nb > 14 || MOUTH(nb, s)) { const o = q === x ? -.02 : .02, m = z + s * 1.4, n = z + s * 3.4; b.pushQuad(1, [q + o, g + 1.1, m], [q + o, g + 1.1, n], [q + o, g + 2.3, n], [q + o, g + 2.3, m], 0x53666d, [Math.sign(o), 0, 0]); for (const v of [1.04, 2.3]) d.pushQuad(0, [q + o * 2, g + v, m], [q + o * 2, g + v, n], [q + o * 2, g + v + .06, n], [q + o * 2, g + v + .06, m], 0xb9bcba, [Math.sign(o), 0, 0]); }
  const f = (k, a, e, u, v, o, hex, q = 0) => k.pushQuad(q, [a, u, z - s * o], [e, u, z - s * o], [e, v, z - s * o], [a, v, z - s * o], hex, [0, 0, -s]);
  f(b, x + .25, x1 - .25, g + .12, g + 2.75, .02, i % 4 === 1 ? 0xb3a783 : 0x5d6f74, i % 4 === 1 ? GLOW : 1);
  for (let k = 0; k <= 4; k++) f(k % 2 ? d : b, x + .25 + (w - .5) * k / 4 - .04, x + .25 + (w - .5) * k / 4 + .04, g + .12, g + 2.75, .05, 0xa9adac);
  f(b, x + .25, x1 - .25, g + 2.1, g + 2.18, .05, 0xa9adac); f(d, x + .25, x + w * .5 - .1, g + .12, g + .75, .04, [0x8d4a38, 0x4f6759, 0x86704a][(i + (s > 0 ? 1 : 0)) % 3]);
  if (i % 2) { const a = x + .5, e = x + w * .48; addBox(b, a, e, g - .3, g + .85, Math.min(z - s * .75, z - s * .1), Math.max(z - s * .75, z - s * .1), 0xb9b5aa); for (let k = 0; k < 4; k++) addPolyFrustum(d, { cx: a + (e - a) * (k + .5) / 4, cz: z - s * .42, y0: g + .85, y1: g + 1, r0: .13, r1: .2, sides: 7, hex: k % 2 ? 0x9a6a3c : 0x7a3a2a }); }
}

const Yr = v => EAVE + RISE * Math.sin(Math.PI * v), Zr = v => -Math.cos(Math.PI * v) * (H + .25); // roof arch, v 0..1

/** Street gate after a visitor photo of the first south gate: a curved dark metal roof front with the
 * name in white and a gable over a faceted pink rooster head, a blank screen between two orange plates,
 * and on the big gate two picture boards beside it. Faces +x; u runs to the viewer's right. */
function gate(L, x, dir, big) {
  place(L, { x, y: ground(x), ry: dir > 0 ? 0 : Math.PI }, L => {
    const { b, d } = L, K = big ? 1 : .82, P = o => (u, y) => [o, y, -u], N = [1, 0, 0], TIN = 0x474b52, TIN2 = 0x33363c, q = (k, u0, u1, y0, y1, o, hex, bucket = 0, n = N) => k.pushQuad(bucket, P(o)(u0, y0), P(o)(u1, y0), P(o)(u1, y1), P(o)(u0, y1), hex, n), box = (k, u0, u1, y0, y1, o0, o1, hex) => addBox(k, o0, o1, y0, y1, -u1, -u0, hex, 0, { bottom: true });
    // Steel legs, cross beams and bracing.
    const Y0 = 7.1 * K + (big ? 0 : 1.2), D = y => Y0 + (y - 7.1) * K;
    for (const s of [-1, 1]) { box(b, s * 3.35 - .16, s * 3.35 + .16, -.8, D(9.8), -.16, .16, 0x5b6064); box(b, s * 3.35 - .26, s * 3.35 + .26, -.8, .5, -.26, .26, 0x8b867b); box(d, s * 3.35 - .1, s * 3.35 + .1, 2.2, 2.7, .16, .24, 0xb8b4a8); for (const y of [6.1, 7.2]) tube(d, [P(0)(s * 3.35, y), P(0)(s * 2.2, D(8))], .05, 0x5b6064, { sides: 4 }); }
    box(b, -6.2 * K, 6.2 * K, D(9.35), D(9.75), -.5, 1.1, TIN2);
    // Screen, orange plates with blank signs.
    box(b, -2.35 * K, 2.35 * K, D(7.1), D(9.4), .1, .55, 0x6a6259); for (let i = 1; i < 12; i++) q(d, -2.35 * K, 2.35 * K, D(7.1 + i * .19), D(7.1 + i * .19) + .02, .56, 0x575047);
    for (const s of [-1, 1]) { box(b, s * 3.35 * K - .98 * K, s * 3.35 * K + .98 * K, D(8.75), D(9.35), .2, .6, 0xc07d33); q(d, s * 3.35 * K - .7 * K, s * 3.35 * K + .7 * K, D(8.98), D(9.13), .61, 0xe6d9bf); }
    // Roof: front and back slopes, hipped ends, sagging ridge, standing seams.
    const n = 10, W = 6.6 * K, T = 4.6 * K, low = t => D(9.72) + .75 * Math.abs(t) ** 3 * K, hi = t => D(12.45) + .22 * t * t * K, F = (t, v, f) => [f > 0 ? 1.75 + (.12 - 1.75) * v : -1.15 + 1.27 * v, low(t) + (hi(t) - low(t)) * (v - .18 * v * (1 - v)), -t * (W + (T - W) * v)];
    for (const f of [1, -1]) for (let i = 0; i < n; i++) { const t = i / n * 2 - 1, e = (i + 1) / n * 2 - 1, nn = [f, .7, 0]; for (const [v, w] of f > 0 ? [[0, .5], [.5, 1]] : [[0, 1]]) b.pushQuad(0, F(t, v, f), F(e, v, f), F(e, w, f), F(t, w, f), TIN, nn);
      const o = p => [p[0] + f * .02, p[1] - .3, p[2]]; b.pushQuad(0, F(t, 0, f), F(e, 0, f), o(F(e, 0, f)), o(F(t, 0, f)), TIN2, [f, 0, 0]); if (f > 0) { const m = p => [p[0] - 2.9, p[1] - .3, p[2]]; b.pushQuad(0, o(F(t, 0, 1)), o(F(e, 0, 1)), m(F(e, 0, 1)), m(F(t, 0, 1)), 0x5e5a53, [0, -1, 0]); } }
    for (const s of [-1, 1]) { b.pushQuad(0, F(s, 0, 1), F(s, 1, 1), F(s, 1, -1), F(s, 0, -1), tone(TIN, .85), [0, .3, -s]); const c = F(s, 0, 1), e = F(s, 0, -1); b.pushQuad(0, c, e, [e[0], e[1] - .3, e[2]], [c[0], c[1] - .3, c[2]], TIN2, [0, 0, -s]); }
    for (let i = 0; i < 26; i++) { const t = (i + .5) / 13 - 1, r = [0, .5, 1].map(v => F(t, v, 1)); for (let j = 0; j < 2; j++) for (const s of [-1, 1]) (i % 2 && s > 0 ? b : d).pushQuad(0, r[j], r[j + 1], [r[j + 1][0] + .05, r[j + 1][1] + .09, r[j + 1][2] + s * .001], [r[j][0] + .05, r[j][1] + .09, r[j][2] + s * .001], s > 0 ? 0x666b73 : 0x2b2e33, [.2, 0, s]); }
    for (const v of [1, 0]) for (let i = 0; i < n; i += 1) { const t = i / n * 2 - 1, e = (i + 1) / n * 2 - 1, p = F(t, v, 1), m = F(e, v, 1), h = v ? .16 : .1; b.pushQuad(0, [p[0] + .05, p[1] - .04, p[2]], [m[0] + .05, m[1] - .04, m[2]], [m[0] + .05, m[1] + h, m[2]], [p[0] + .05, p[1] + h, p[2]], 0x5a5f66, N); }
    // Gable to the right of the middle with the rooster head.
    const G = [[.1, 11.05], [1.4, 11.75], [2.55, 13.55], [3.75, 11.7], [5.2, 10.75], [4.6, 10.3], [.7, 10.5]].map(([u, y]) => [u * K, D(y)]), go = 1.55; face(b, G, P(go), N, 0x3d4147); for (let i = 0; i < 4; i++) { const [p, m] = [G[i], G[i + 1]]; b.pushQuad(0, P(go + .16)(...p), P(go + .16)(...m), P(-.1)(...m), P(-.1)(...p), 0x565b62, [0, 1, i < 2 ? .6 : -.6]); b.pushQuad(0, P(go + .16)(...p), P(go + .16)(...m), P(go + .16)(m[0], m[1] - .24), P(go + .16)(p[0], p[1] - .24), 0x5a5f66, N); }
    for (let i = 0; i < 7; i++) { const u = (1.1 + i * .5) * K, h = D(i < 3 ? 11.6 + i * .7 : 12.7 - (i - 3) * .55); q(d, u, u + .05, D(10.4), h, go + .02, 0x666b73); }
    const PINK = [0xd9a0aa, 0xc47a8a, 0xe2b9bf, 0xb8667a, 0xd08a98, 0xcf95a0], R = l => l.map(([u, y]) => [u * K, D(y)]);
    [[[[2.05, 11.75], [2.5, 12.05], [2.95, 12.3], [3.4, 12.05], [3.75, 11.3], [4.05, 10.5], [4.15, 9.95], [3.5, 9.75], [3, 10.15], [2.75, 10.8], [2.6, 11.4]], .3], [[[2.45, 12.05], [2.05, 12.35], [2.45, 12.5], [2.3, 12.9], [2.75, 12.85], [2.85, 13.2], [3.15, 12.85], [3.55, 12.95], [3.45, 12.5], [3.8, 12.3], [3.45, 11.95], [2.95, 12.25]], .22], [[[2.35, 11.6], [2.62, 11.45], [2.75, 11], [2.5, 10.75], [2.3, 11.1]], .4]].forEach(([l, o], j) => { const r = R(l), z = go + .1; face(b, r, P(z + o), N, i => j ? PINK[(i % 2) + 3 - (i % 3 ? 0 : 2)] : PINK[i % 6]); r.forEach((p, i) => { const m = r[(i + 1) % r.length]; (i % 2 ? d : b).pushQuad(0, P(z)(...p), P(z)(...m), P(z + o)(...m), P(z + o)(...p), 0xa85a6c, [0, p[0] - m[0], -(m[1] - p[1])]); }); });
    b.pushTri(0, P(go + .42)(1.75 * K, D(11.68)), P(go + .42)(2.15 * K, D(11.9)), P(go + .42)(2.2 * K, D(11.6)), 0xc9a24c, N); q(d, 2.72 * K, 2.86 * K, D(11.85), D(11.99), go + .42, 0x2c2628);
    // Name in white, two lines, standing off the roof slope.
    for (const [t, u, y, o] of [['안동', -2.75, 11.42], ['구시장', -2.35, 10.32]]) for (const [k, dx, hex] of [[d, .04, 0x26282c], [b, 0, 0xe3e0d8]]) lettering(k, t, .92 * K, (v, w) => P(2.02 - 1.63 * Math.min(1, (D(y) + w - D(9.8)) / (2.55 * K)) - dx * 2)(u * K + v + dx, D(y) + w - dx), N, hex, { w: .085, bucket: dx ? 0 : GLOW });
    // Plain dark back of the roof frame.
    q(b, -5.8 * K, 5.8 * K, D(9.35), D(9.75), -.52, 0x55585c, 0, [-1, 0, 0]);
    if (!big) return;
    // Picture boards: river with a long bridge on the left, tiled houses and autumn hills on the right.
    for (const s of [-1, 1]) {
      const a = s < 0 ? -9 : 4.7, e = a + 4.3, y0 = 6.35, y1 = 10.75; box(b, a - .15, e + .15, y0 - .15, y1 + .15, -.35, .2, 0xb9b4a6); for (const u of [a + .5, e - .5]) box(b, u - .1, u + .1, 3.4, y0, -.25, -.05, 0x5b6064);
      const m = (l, hex, o = .23, k = b) => face(k, l.map(([u, v]) => [a + u * 4.3, y0 + v * 4.4]), P(o), N, hex);
      if (s < 0) { m([[0, 0], [1, 0], [1, 1], [0, 1]], 0xb9a99e); m([[0, .52], [.3, .62], [.62, .55], [1, .66], [1, .84], [.7, .76], [.35, .86], [0, .74]], 0x8d7f78, .25); m([[0, 0], [1, 0], [1, .4], [0, .46]], 0x8e97a0, .25); m([[0, .33], [1, .16], [1, .22], [0, .39]], 0x5e5049, .27); m([[.55, .24], [.75, .21], [.75, .36], [.65, .44], [.55, .39]], 0x4b4140, .28); m([[0, .87], [1, .87], [1, 1], [0, 1]], 0xcfc4bb, .25, d); }
      else { m([[0, 0], [1, 0], [1, 1], [0, 1]], 0x8c4f3c); m([[0, .72], [.4, .9], [.75, .78], [1, .92], [1, 1], [0, 1]], 0xb8a08c, .25); m([[.2, .56], [.35, .7], [.65, .7], [.8, .56]], 0x4a4a50, .26); m([[.28, .5], [.72, .5], [.72, .57], [.28, .57]], 0xa88a6a, .26); m([[0, 0], [1, 0], [1, .47], [0, .47]], 0x666a4a, .25); for (let i = 0; i < 6; i++) { const u = .16 + (i % 3) * .26 + (i > 2 ? .1 : 0), v = i > 2 ? .27 : .1; m([[u, v], [u + .2, v], [u + .15, v + .1], [u + .05, v + .1]], i % 2 ? 0x55555c : 0x6b6a6c, .27, i % 2 ? b : d); } for (let i = 0; i < 9; i++) q(d, 9.15, 9.75, 7.6 + i * .3, 7.8 + i * .3, .05, 0xc8a83c); }
      // Shop front of the corner house: sign band without a name, glazing and white posts.
      const f0 = s < 0 ? -8.4 : 3.75, f1 = f0 + 4.65; box(b, f0, f1, 3, 3.95, -.5, .15, s < 0 ? 0x2b2c2f : 0xcfcdc6); box(b, f0, f1, 2.82, 3, -.5, .18, s < 0 ? 0xc3a23c : 0x6a6288); q(b, f0, f1, .35, 2.8, -.44, 0x55666c, 1); q(b, f0, f1, -.8, .35, -.42, 0x8f8a80);
      for (let i = 0; i <= 4; i++) { const u = f0 + (f1 - f0 - .14) * i / 4; q(i % 2 ? d : b, u, u + .14, .35, 2.8, -.4, 0xb9bab6); } for (let i = 0; i < 6; i++) q(d, f0 + .4 + i * .68, f0 + .8 + i * .68, .6, 1.5 + (i % 3) * .25, -.41, s < 0 ? [0x9c5a50, 0x4d5a70, 0x8b7a55][i % 3] : [0xa9a29a, 0x4c5a5c, 0x6e4a48][i % 3]);
      // Market parasol on the corner.
      const c = P(1.9)(s * 5.2, 0), col = s < 0 ? [0xb9566a, 0xcfa23e, 0x55714e, 0xb0a8b0] : [0x5c5684, 0x6e6796]; addPolyFrustum(b, { cx: c[0], cz: c[2], y0: -.4, y1: 2.5, r0: .03, r1: .03, sides: 4, hex: 0xa9adac, capTop: false }); for (let i = 0; i < 8; i++) { const A = k => [c[0] + Math.cos(k / 8 * 6.2832) * 1.25, 2.12, c[2] + Math.sin(k / 8 * 6.2832) * 1.25]; b.pushTri(0, A(i), A(i + 1), [c[0], 2.62, c[2]], col[i % col.length], [Math.cos((i + .5) / 8 * 6.28) * .4, 1, Math.sin((i + .5) / 8 * 6.28) * .4]); }
    }
  });
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .7, metal: .05 }, emissive: [1, .8, .48], seed: 13 });
  place(L, F, L => {
    const { b, d } = L, N = 15, dx = (X1 - X0) / N, V = [0, .17, .34, .5, .66, .83, 1];
    for (let i = 0; i <= N; i++) {
      const x = X0 + i * dx, g = ground(x);
      for (const s of [-1, 1]) if (i % N === 0 || !(MOUTH(i, s) && MOUTH(i - 1, s))) { addBox(b, x - .09, x + .09, g - .8, g + EAVE, s * H - .09, s * H + .09, DARK); addBox(d, x - .16, x + .16, g - .1, g + .35, s * H - .16, s * H + .16, 0x8e8a80); }
      // Arched rib and tie rod.
      for (let k = 0; k < 6; k++) { const [u, v] = [V[k], V[k + 1]], q = (t, o) => [g + Yr(t) - .08 - o, Zr(t) * (1 - o * .06)]; for (const o of [-.05, .05]) { const [p, r, m, n] = [q(u, 0), q(v, 0), q(v, .16), q(u, .16)]; (o < 0 ? b : d).pushQuad(0, [x + o, ...p], [x + o, ...r], [x + o, ...m], [x + o, ...n], STEEL, [Math.sign(o), 0, 0]); } }
      tube(d, [[x, g + EAVE + .1, -H], [x, g + EAVE + .1, H]], .03, STEEL, { sides: 4 });
      if (i < N && i % 2 === 0) { const c = x + dx / 2, y = ground(c) + EAVE + .55; addBox(b, c - .5, c + .5, y, y + .12, -.12, .12, 0xf0e0b8, GLOW, { bottom: true }); for (const o of [-.4, .4]) d.pushQuad(0, [c + o - .012, y + .1, 0], [c + o + .012, y + .1, 0], [c + o + .012, y + 1.45, 0], [c + o - .012, y + 1.45, 0], DARK, [0, 0, 1]); }
      if (i === N) continue;
      const x1 = x + dx, g1 = ground(x1);
      // Sheet roof: pale panels, a clear strip at the crown, raised vent every third bay.
      for (let k = 0; k < 6; k++) { const [u, v] = [V[k], V[k + 1]], clear = k === 2 || k === 3, nn = [0, Math.sin(Math.PI * (u + v) / 2), -Math.cos(Math.PI * (u + v) / 2)]; b.pushQuad(0, [x, g + Yr(u), Zr(u)], [x1, g1 + Yr(u), Zr(u)], [x1, g1 + Yr(v), Zr(v)], [x, g + Yr(v), Zr(v)], clear ? 0xc9d6d8 : (i + k) % 2 ? SHEET : 0xafbdc2, nn);
        for (const t of [.33, .67]) { const a = x + dx * t, h = g + (g1 - g) * t; d.pushQuad(0, [a - .025, h + Yr(u) + .02, Zr(u) * 1.004], [a + .025, h + Yr(u) + .02, Zr(u) * 1.004], [a + .025, h + Yr(v) + .02, Zr(v) * 1.004], [a - .025, h + Yr(v) + .02, Zr(v) * 1.004], 0x8fa0a6, nn); } }
      if (i % 3 === 1) { const y = Math.max(g, g1) + EAVE + RISE; addBox(b, x + .5, x1 - .5, y - .3, y + .5, -.75, .75, 0x98a2a5); addBox(b, x + .3, x1 - .3, y + .5, y + .6, -1, 1, 0xb8c0c2, 0, { bottom: true }); for (const s of [-1, 1]) for (const q of [.12, .26]) d.pushQuad(0, [x + .55, y + q, s * .756], [x1 - .55, y + q, s * .756], [x1 - .55, y + q + .06, s * .756], [x + .55, y + q + .06, s * .756], DARK, [0, 0, s]); }
      for (const s of [-1, 1]) {
        // Gutter beam, then a row of blank shop signs with awnings below.
        const z = s * H, q = (a, h, y) => [a, h + y, z]; for (const o of [-.1, .1]) b.pushQuad(0, [x, g + EAVE - .22, z + o], [x1, g1 + EAVE - .22, z + o], [x1, g1 + EAVE + .1, z + o], [x, g + EAVE + .1, z + o], 0x7d8688, [0, 0, o]);
        b.pushQuad(0, [x, g + EAVE + .1, z - .1], [x1, g1 + EAVE + .1, z - .1], [x1, g1 + EAVE + .1, z + s * .3], [x, g + EAVE + .1, z + s * .3], 0x7d8688, [0, 1, 0]);
        if (MOUTH(i, s)) continue;
        shop(L, x, x1, s, i);
        const m = (i * 5 + (s > 0 ? 3 : 0)) % 8, y = ground((x + x1) / 2) + 3.15, a = x + .22, e = x1 - .22, zi = z - s * .16; addBox(b, a, e, y, y + 1.05, z - .1, z + .1, SIGN[m], 0, { bottom: true }); d.pushQuad(0, [a + .1, y + .12, z - s * .106], [e - .1, y + .12, z - s * .106], [e - .1, y + .93, z - s * .106], [a + .1, y + .93, z - s * .106], tone(SIGN[m], .82), [0, 0, -s]);
        if (m % 3 !== 1) { const p = [z - s * .1, z - s * .85], cl = [0xa5473a, 0x54705f, 0xb48b45][m % 3], cw = (e - a) / 4; for (let k = 0; k < 4; k++) b.pushQuad(0, [a + cw * k, y - .05, p[0]], [a + cw * (k + 1), y - .05, p[0]], [a + cw * (k + 1), y - .5, p[1]], [a + cw * k, y - .5, p[1]], k % 2 ? 0xd2cbbb : cl, [0, 1, -s * .6]); b.pushQuad(0, [a, y - .5, p[1]], [e, y - .5, p[1]], [e, y - .68, p[1]], [a, y - .68, p[1]], cl, [0, 0, -s]); }
        // Small projecting box signs and hanging lanterns.
        if (i % 2 === (s > 0 ? 0 : 1)) { addBox(b, x + .15, x + .3, y + 1.15, y + 1.85, zi - s * .85, zi, SIGN[(m + 3) % 8], 0, { bottom: true }); }
        else addPolyFrustum(b, { cx: x + dx / 2, cz: z - s * .5, y0: y + 1.2, y1: y + 1.55, r0: .15, r1: .15, sides: 6, hex: 0xe7b27a, bucket: GLOW, capBot: true });
      }
    }
    gate(L, X1 + .5, 1, true); gate(L, X0 - .5, -1, false);
  });
  return rewind(L);
}
