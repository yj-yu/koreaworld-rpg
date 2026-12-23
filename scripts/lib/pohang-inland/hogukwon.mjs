// Yeongcheon National Cemetery, memorial tower and gate, 1720 Hoguk-ro, Gogyeong-myeon.
// Published: tower 26 m tall, angel reliefs on the front, soldier reliefs on the sides, a gate as the
// entrance to the tower (https://mpva.go.kr/ycnc/contents.do?key=470). National road 28 runs past the site (namu.wiki page).
// Plan: aerial views (Esri World Imagery, viewed only): a paved square west of the inner road, a wide
// tiled gate on its east side, a paved way climbing east from the gate to a fan shaped plaza, and the
// tower in front of a curved wall at the foot of the wooded hill; broad steps lead down to the west.
// Estimated: tower outline, relief figures, gate details, levels, paving, lamps.
// Local frame: z toward the square (west), x to the south, x = 0 on the axis.
import { GLOW, createLeveled, place, at, tube, addBox, surface, quadUp, lathe, lerp, TAU, addPolyFrustum } from './shared.mjs';
import { giwaRoof, body, steps, outEdges, terrace } from './hanok.mjs';

const G = 0xcbc7bd, G1 = 0xb7b2a7, G2 = 0x9f9a90, G3 = 0x837f77, REL = 0xa49d91, DARK = 0x55534f, RED = 0x84402f, GREEN = 0x55705f, STEEL = 0x8f979a;
export const FRAME = { ry: Math.atan2(-.9975, .0705), x: -.22, z: -3.09 };
const TZ = -73.1, GZ = -25, Y0 = 1.5, P = 15.3, PL = 12.2, PF = 2.7; // square, tower base, plaza and gate floor levels

const loft = (b, rows, hex, n = 8) => surface(b, (u, v) => { const t = v * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(t)), f = t - i, r = rows[i].map((a, k) => lerp(a, rows[i + 1][k], f)), a = -u * TAU; return [r[3] + Math.cos(a) * r[1], r[0], r[4] + Math.sin(a) * r[2]]; }, n, rows.length - 1, hex);

/** Relief figure 1.8 units tall, facing +z. pose: angel or soldier. */
function figure(L, f, k, pose, i = 0) {
  const { b, d } = L;
  place(L, f, () => {
    const S = r => [r[0] * k, r[1] * k, r[2] * k, (r[3] || 0) * k, (r[4] || 0) * k], Q = (x, y, z) => [x * k, y * k, z * k];
    if (pose === 'angel') {
      loft(b, [[0, .2, .14], [.5, .17, .12], [.95, .12, .1], [1.2, .17, .11], [1.42, .15, .09], [1.5, .05, .05]].map(S), REL);
      const s = i ? -1 : 1; // wings sweep up behind the shoulders
      for (const w of [-1, 1]) { const pts = [[.05, 1.35], [.45, 1.75], [.62, 2.35], [.5, 1.7], [.48, 1.3], [.34, 1.0], [.12, .95]]; for (let j = 1; j + 1 < pts.length; j++) b.pushTri(0, Q(w * pts[0][0], pts[0][1], -.01), Q(w * pts[j][0], pts[j][1], -.04), Q(w * pts[j + 1][0], pts[j + 1][1], -.04), G2, [0, 0, 1]);
        for (let j = 0; j < 4; j++) d.pushQuad(0, Q(w * (.16 + j * .08), 1.12 + j * .06, -.02), Q(w * (.18 + j * .08), 1.12 + j * .06, -.02), Q(w * (.3 + j * .09), 1.6 + j * .16, -.02), Q(w * (.27 + j * .09), 1.62 + j * .16, -.02), G3, [0, 0, 1]); }
      tube(d, [Q(.15, 1.4, 0), Q(.26, 1.2, .1), Q(.05 * s, 1.28, .2)], .04 * k, REL, { sides: 5 }); tube(d, [Q(-.15, 1.4, 0), Q(-.26, 1.2, .1), Q(-.02, 1.28, .2)], .04 * k, REL, { sides: 5 });
      for (const x of [-.08, 0, .08]) tube(d, [Q(x, .05, .13), Q(x * .8, .85, .1)], .012 * k, G3, { sides: 3 });
    } else {
      for (const x of [-.12, .14]) loft(b, [[0, .07, .1, x, x > 0 ? .1 : -.05], [.45, .08, .09, x, x > 0 ? .08 : -.02], [.85, .1, .1, x * .7, 0]].map(S), REL, 5);
      loft(b, [[.8, .17, .12], [1.1, .16, .12], [1.38, .2, .12], [1.48, .07, .06]].map(S), REL, 6);
      const up = i % 2; tube(d, [Q(-.18, 1.38, 0), Q(-.3, 1.14, .1), up ? Q(-.24, 1.05, .28) : Q(-.05, 1.1, .24)], .052 * k, REL, { sides: 4 }); tube(d, [Q(.18, 1.38, 0), up ? Q(.32, 1.62, .06) : Q(.3, 1.16, .1), up ? Q(.3, 1.92, .1) : Q(.12, 1.02, .26)], .052 * k, REL, { sides: 4 });
      tube(d, up ? [Q(-.34, .95, .3), Q(-.05, 1.2, .26)] : [Q(-.3, .92, .22), Q(.32, 1.3, .22)], .028 * k, G3, { sides: 4 });
      loft(d, [[1.62, .125, .14], [1.7, .115, .13], [1.79, .06, .07], [1.8, .001, .001]].map(S), G2, 6); // helmet
    }
    loft(b, [[1.46, .05, .05], [1.56, .078, .088, 0, .01], [1.68, .07, .08], [1.73, .02, .02]].map(S), REL, 5);
  });
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .78, metal: .02 }, emissive: [1, .86, .62], seed: 12 }), { b, d } = L;
  place(L, FRAME, () => {
    // Tower base on the mapped footprint, broad steps to the front, low side walls.
    const X = 9.25, z0 = TZ - 5.75, z1 = TZ + 5.75; addBox(b, -X, X, 8, P, z0, z1, G1); quadUp(b, -X + .4, X - .4, z0 + .4, z1 - .3, P + .012, G);
    steps(b, -6.5, 6.5, z1, z1 + 4.4, PL, P - .01, 11, G1); for (const s of [-1, 1]) { b.pushQuad(0, [s * 7.3, 9, z1], [s * 7.3, P + .4, z1], [s * 7.3, PL + .4, z1 + 4.6], [s * 7.3, 9, z1 + 4.6], G2, [s, 0, 0]); b.pushQuad(0, [s * 6.5, PL, z1], [s * 6.5, P + .4, z1], [s * 6.5, PL + .4, z1 + 4.6], [s * 6.5, PL, z1 + 4.6], G2, [-s, 0, 0]); b.pushQuad(0, [s * 6.5, P + .4, z1], [s * 7.3, P + .4, z1], [s * 7.3, PL + .4, z1 + 4.6], [s * 6.5, PL + .4, z1 + 4.6], G, [0, 1, 0]); b.pushQuad(0, [s * 6.5, 9, z1 + 4.6], [s * 7.3, 9, z1 + 4.6], [s * 7.3, PL + .4, z1 + 4.6], [s * 6.5, PL + .4, z1 + 4.6], G2, [0, 0, 1]); }
    addBox(b, -5.4, 5.4, P, P + .5, TZ - 4.6, TZ + 1.8, G2); addBox(b, -4.6, 4.6, P + .5, P + 1, TZ - 4.1, TZ + 1.3, G1);

    // Shaft: two granite blades that draw in and up, with a shadowed core between them.
    const top = P + 24.1, y0 = P + 1, cz = TZ - 1.4, N = 9, V = i => i / N, Y = v => lerp(y0, top, v);
    const outer = v => .55 + 2.5 * (1 - v) ** 1.5 + .35 * v, inner = v => .28 + .3 * v, dep = v => 1.75 - .75 * v;
    for (const s of [-1, 1]) {
      const yt = v => Y(v) - (s > 0 ? 0 : 2.2 * v); // the north blade stops a little lower
      for (let i = 0; i < N; i++) { const [p, q] = [V(i), V(i + 1)], pt = (v, x, z) => [s * x, yt(v), cz + z];
        for (const z of [-1, 1]) b.pushQuad(0, pt(p, inner(p), z * dep(p)), pt(q, inner(q), z * dep(q)), pt(q, outer(q), z * dep(q) * .72), pt(p, outer(p), z * dep(p) * .72), i % 2 ? G : 0xc6c2b8, [s * .2, 0, z]);
        b.pushQuad(0, pt(p, outer(p), -dep(p) * .72), pt(q, outer(q), -dep(q) * .72), pt(q, outer(q), dep(q) * .72), pt(p, outer(p), dep(p) * .72), G1, [s, .1, 0]); b.pushQuad(0, pt(p, inner(p), -dep(p)), pt(q, inner(q), -dep(q)), pt(q, inner(q), dep(q)), pt(p, inner(p), dep(p)), G2, [-s, 0, 0]);
        for (const z of [-1, 1]) d.pushQuad(0, pt(q, inner(q), z * (dep(q) + .012)), [s * inner(q), yt(q) + .035, cz + z * (dep(q) + .012)], [s * outer(q), yt(q) + .035, cz + z * (dep(q) * .72 + .012)], pt(q, outer(q), z * (dep(q) * .72 + .012)), G3, [0, 0, z]); }
      const t = (x, z, u) => [s * x, yt(1) + u, cz + z]; b.pushQuad(0, t(inner(1), -dep(1), 0), t(inner(1), dep(1), 0), t(outer(1), dep(1) * .72, 0), t(outer(1), -dep(1) * .72, 0), G, [0, 1, 0]);
    }
    for (const z of [-.9, .9]) b.pushQuad(0, [-.32, y0, cz + z], [-.5, P + 19.5, cz + z * .7], [.5, P + 19.5, cz + z * .7], [.32, y0, cz + z], DARK, [0, 0, z]); b.pushQuad(0, [-.5, P + 19.5, cz - .63], [-.5, P + 19.5, cz + .63], [.5, P + 19.5, cz + .63], [.5, P + 19.5, cz - .63], G2, [0, 1, 0]);
    b.pushQuad(GLOW, [-.06, y0 + 4.2, cz + .87], [-.06, P + 18.5, cz + .67], [.06, P + 18.5, cz + .67], [.06, y0 + 4.2, cz + .87], 0xe6decb, [0, 0, 1]);
    // Front panel with two rising angels, altar and incense burner.
    addBox(b, -2.7, 2.7, y0, y0 + 3.9, TZ + .1, TZ + .75, G); addBox(b, -2.85, 2.85, y0 + 3.9, y0 + 4.12, TZ, TZ + .85, G2, 0, { bottom: true }); addBox(d, -2.45, 2.45, y0 + .25, y0 + .32, TZ + .75, TZ + .8, G3);
    for (const s of [-1, 1]) figure(L, { x: s * 1.2, y: y0 + .3, z: TZ + .86, ry: 0 }, 1.5, 'angel', s < 0 ? 1 : 0);
    addBox(b, -1.7, 1.7, P, P + 1, TZ + 2.7, TZ + 3.7, G3); addBox(b, -1.85, 1.85, P + 1, P + 1.14, TZ + 2.6, TZ + 3.8, G, 0, { bottom: true });
    lathe(b, 0, TZ + 4.7, [[.26, P], [.2, P + .55], [.34, P + .7], [.42, P + .95], [.36, P + 1.06], [.3, P + 1.02]], 0x6b5b3f, { sides: 12 }); for (const s of [-1, 1]) tube(d, [[s * .38, P + .85, TZ + 4.7], [s * .55, P + 1, TZ + 4.7], [s * .5, P + 1.22, TZ + 4.7]], .035, 0x6b5b3f, { sides: 5 });
    // Wing walls with soldiers in high relief, on the front and round the outer sides.
    for (const s of [-1, 1]) {
      addBox(b, s * 4, s * 8.6, P, P + .55, TZ - 2.2, TZ + 1.6, G2); addBox(b, s * 4.2, s * 8.3, P + .55, P + 4.3, TZ - 1.8, TZ - .4, G); addBox(b, s * 4.05, s * 8.45, P + 4.3, P + 4.55, TZ - 1.95, TZ - .25, G1, 0, { bottom: true });
      for (let i = 0; i < 4; i++) figure(L, { x: s * (4.95 + i * .92), y: P + .55, z: TZ + (i % 2) * .4, ry: s * (.1 + i * .08) }, 1.72 + (i % 2) * .1, 'soldier', i + (s > 0 ? 1 : 0));
      for (const y of [1.6, 2.9]) addBox(d, s * 4.2, s * 8.3, P + y, P + y + .03, TZ - 1.815, TZ - 1.8, G3);
      for (const z of [z1 - .8]) { addBox(b, s * 8.35 - .25, s * 8.35 + .25, P, P + .25, z - .25, z + .25, G3); addBox(b, s * 8.35 - .16, s * 8.35 + .16, P + .25, P + .4, z - .16, z + .16, 0xe6decb, GLOW); }
    }

    // Curved wall behind the tower, a pillar at each end.
    { const arc = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (i / 8 * .72 + .14); return [Math.cos(a) * 13, -71.5 - Math.sin(a) * 9.6]; }), y1 = P + 3.4;
      for (let i = 0; i < 8; i++) { const [p, q] = [arc[i], arc[i + 1]], o = ([x, z]) => [x * 1.05, z - .6]; b.pushQuad(0, [p[0], 9, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], [q[0], 9, q[1]], i % 2 ? 0x8d8980 : 0x928e85, [-p[0], 0, 10]); b.pushQuad(0, [o(p)[0], 9, o(p)[1]], [o(p)[0], y1, o(p)[1]], [o(q)[0], y1, o(q)[1]], [o(q)[0], 9, o(q)[1]], G3, [p[0], 0, -10]); b.pushQuad(0, [p[0], y1, p[1]], [q[0], y1, q[1]], [o(q)[0], y1, o(q)[1]], [o(p)[0], y1, o(p)[1]], G, [0, 1, 0]); }
      for (const s of [-1, 1]) { addBox(b, s * 12.1 - .7, s * 12.1 + .7, 7, P + 4.4, -76.3, -74.9, G); addBox(b, s * 12.1 - .85, s * 12.1 + .85, P + 4.4, P + 4.65, -76.45, -74.75, G1, 0, { bottom: true }); } }
    // Fan shaped plaza with low L shaped kerbs at its front corners.
    const fan = [[-5.2, -61], [5.2, -61], [11.6, -72.6], [11.6, -75.4], [-11.6, -75.4], [-11.6, -72.6]]; fan.forEach((p, i) => { const q = fan[(i + 1) % 6]; b.pushQuad(0, [p[0], 5, p[1]], [p[0], PL, p[1]], [q[0], PL, q[1]], [q[0], 5, q[1]], G2, [p[0] + q[0], 0, p[1] + q[1] + 138]); });
    b.pushQuad(0, [-5.2, PL, -61], [5.2, PL, -61], [11.6, PL, -72.6], [-11.6, PL, -72.6], 0xaaa79f, [0, 1, 0]); for (let i = 0; i < 6; i++) { const w = 5.2 + i * 1.1; quadUp(d, -w, w, -61.1 - i * 2, -61 - i * 2, PL + .012, G3); }
    for (const s of [-1, 1]) { tube(b, [[s * 7.4, 10.3, -58], [s * 10.6, 10.9, -60.6], [s * 6.9, 12.4, -65.4]], .32, G, { sides: 4 }); }
    // Paved way from the gate up to the plaza: shallow steps in five flights.
    for (let k = 0; k < 5; k++) { const za = -34.4 - k * 5.32, yb = PF + (PL - PF) * k / 5, yt = PF + (PL - PF) * (k + 1) / 5; steps(b, -5.4, 5.4, za - 5.32, za - 1.4, yb - .01, yt, 6, 0xbab7ae); quadUp(b, -5.4, 5.4, za - 1.4, za, yb + .005, 0xc3c0b7); for (const s of [-1, 1]) { b.pushQuad(0, [s * 5.4, yb - 4, za], [s * 5.4, yb + .3, za], [s * 5.4, yt + .3, za - 5.32], [s * 5.4, yt - 4, za - 5.32], G2, [s, 0, 0]); b.pushQuad(0, [s * 5.4, yb + .3, za], [s * 5.75, yb + .3, za], [s * 5.75, yt + .3, za - 5.32], [s * 5.4, yt + .3, za - 5.32], G, [0, 1, 0]); b.pushQuad(0, [s * 5.75, yb - 4, za], [s * 5.75, yb + .3, za], [s * 5.75, yt + .3, za - 5.32], [s * 5.75, yt - 4, za - 5.32], G2, [s, 0, 0]); } }
    addBox(b, -5.4, 5.4, -1, PF, -34.4, -30.4, 0xc0bdb4);

    // Square: light paving with joint lines, planted bank on the low south side, lamps, flag poles.
    const y = Y0, W0 = -30, W1 = 27.5, S0 = -6.8, S1 = 31; quadUp(b, W0, W1, S0, S1, y, 0xbdb8ab); addBox(b, W0, W1, -3, y - .01, S0 - .3, S0, G2); addBox(b, W0, W1, -6, y - .01, S1, S1 + .4, G2); addBox(b, W0 - .3, W0, -3, y - .01, S0, S1, G2);
    b.pushQuad(0, [W1, y - .02, S0], [W1, y - .02, S1], [W1 + 8, -6, S1], [W1 + 8, -5, S0], 0x6f7853, [1, 1, 0]); for (const [z, k, lo] of [[S0, -1, -5], [S1, 1, -6]]) b.pushTri(0, [W1, y - .02, z], [W1, lo, z], [W1 + 8, lo, z], 0x6b7350, [0, 0, k]);
    for (const x of [-13, 11.8]) quadUp(b, x, x + .35, S0, S1, y + .012, G3); for (const z of [2.6, 13, 23.4]) quadUp(b, -13, 12, z, z + .3, y + .012, G3); quadUp(b, -2.6, 1.4, 11.2, 15.2, y + .016, 0x8f8a7f);
    for (let x = -27; x < 27; x += 3) quadUp(d, x, x + .03, S0, S1, y + .008, G2); for (let z = -4; z < 31; z += 3) quadUp(d, W0, W1, z, z + .03, y + .008, G2);
    for (const x of [-26, 23.5]) for (const z of [-3, 12, 27]) { addBox(b, x - .22, x + .22, y, y + .3, z - .22, z + .22, G3); tube(b, [[x, y + .3, z], [x, y + 3.4, z]], .06, DARK, { sides: 4 }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 3.4, y1: y + 3.85, r0: .14, r1: .2, sides: 6, hex: 0xe6decb, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 3.85, y1: y + 4.05, r0: .3, r1: .05, sides: 6, hex: DARK, capBot: true }); }
    for (let i = 0; i < 3; i++) tube(b, [[-18 - i * 1.6, y, -5], [-18 - i * 1.6, 10.4 + (i === 1 ? 1 : 0), -5]], .055, STEEL, { sides: 5 });
    // Broad steps down to the west in three flights.
    for (const [za, zb, yt, yb, zc] of [[31.4, 35, 1.5, 0, 39.5], [39.5, 43.1, 0, -1.4, 48.5], [48.5, 52, -1.4, -2.8, 57]]) { steps(b, -9.4, 8.4, za, zb, yb, yt - .01, 7, G1); addBox(b, -9.4, 8.4, yb - 3, yb, zb, zc, 0xb3aea2); for (const s of [-9.4, 8.4]) addBox(b, s - .25, s + .25, yb - 3, yt + .25, za, zc, G2); }

    // Gate: five bays in tile and painted timber form on a stone base.
    const F = PF, xs = [-9.4, -5.6, -1.9, 1.9, 5.6, 9.4], zs = [GZ - 4, GZ + 4]; terrace(b, -11.4, 11.4, GZ - 5.6, GZ + 5.6, -2.5, F, { course: .8, len: 3.2, cap: G, floor: G1, hex: 0xaca69b });
    steps(b, -7.6, 7.6, GZ + 5.6, GZ + 8.9, .2, F - .01, 10, G1); for (const s of [-1, 1]) addBox(b, s * 7.6, s * 8.3, -2.5, F - .4, GZ + 5.6, GZ + 8.7, G1);
    body(L, { xs, zs, y0: F, y1: F + 4.1, r: .3, wood: RED, base: .3, head: .42, round: 6, footing: G1, sides: { left: 'plaster', right: 'plaster' } });
    for (const x of xs) addPolyFrustum(b, { cx: x, cz: GZ, y0: F, y1: F + 4.1, r0: .22, r1: .2, sides: 7, hex: RED, capTop: false });
    for (let i = 0; i < 5; i++) { const a = xs[i] + .25, c = xs[i + 1] - .25; addBox(b, a, c, F + 3.3, F + 3.6, GZ - .12, GZ + .12, RED, 0, { bottom: true }); for (let k = 0; k < 9; k++) addBox(k % 4 ? d : b, lerp(a, c, (k + .5) / 9) - .05, lerp(a, c, (k + .5) / 9) + .05, F + 3.6, F + 4.1, GZ - .05, GZ + .05, RED);
      if (i % 4) for (const s of [0, 1]) { const x = s ? c : a, q = s ? -1 : 1; addBox(b, x - .05, x + .05, F + .12, F + 3.3, GZ - 1.75, GZ - .1, 0x5b3a2c); for (const v of [.6, 1.6, 2.6]) addBox(d, x + q * .05, x + q * .075, F + v, F + v + .12, GZ - 1.7, GZ - .15, 0x3a3734); } }
    for (const e of outEdges(-9.4, 9.4, GZ - 4, GZ + 4)) { e.bar(b, -.35, e.len + .35, F + 4.1, F + 4.42, -.22, .24, GREEN); e.quad(b, 0, e.len, F + 4.42, F + 5.05, -.06, 0xc9bfa8); const n = Math.round(e.len / 1.05); for (let i = 0; i <= n; i++) { const s = e.len * i / n; e.bar(i % 3 ? d : b, s - .15, s + .15, F + 4.42, F + 4.7, -.1, .3, i % 2 ? GREEN : RED); e.bar(d, s - .11, s + .11, F + 4.7, F + 5, -.1, .62, i % 2 ? RED : GREEN); } e.bar(d, 0, e.len, F + 4.2, F + 4.3, .24, .255, 0xb58a4a); }
    addBox(b, -1.5, 1.5, F + 4.15, F + 4.95, GZ + 4.45, GZ + 4.55, 0x2f3331); for (const v of [4.07, 4.95]) addBox(d, -1.62, 1.62, F + v, F + v + .09, GZ + 4.43, GZ + 4.62, GREEN);
    for (const x of [-7.5, 0, 7.5]) addPolyFrustum(b, { cx: x, cz: GZ + 1.3, y0: F + 3.45, y1: F + 3.85, r0: .17, r1: .2, sides: 6, hex: 0xe6decb, bucket: GLOW, capBot: true });
    place(L, { z: GZ }, () => giwaRoof(L, { X: 12, Z: 6.9, y: F + 4.95, h: 4.7, wx: 9.4, wz: 4, flat: true, rafters: .85, gap: .92, lift: .5, soffit: 0x7d5b44, rafter: GREEN, ornament: .5, nu: 6 }));
  });
  return L;
}
const p2 = (x, z) => at(FRAME, [x, z]), bx = (x0, x1, z0, z1, h) => ({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => p2(...p)), h });
export const SITE = { ring: [[-14, -84], [14, -84], [14, -71], [8, -58], [12.5, -34], [12.5, -16], [29, -8], [29, 32], [9.5, 32], [9.5, 57.5], [-10.5, 57.5], [-10.5, 32], [-31, 32], [-31, -8], [-12.5, -16]].map(p => p2(...p)), h: 40, r: 88, near: 1800, night: 1,
  coll: [bx(-9.25, 9.25, TZ - 5.75, TZ + 5.75, P), bx(-3.4, 3.4, TZ - 3.2, TZ + .75, P + 24), ...[-1, 1].map(s => bx(Math.min(s * 4.2, s * 8.3), Math.max(s * 4.2, s * 8.3), TZ - 1.8, TZ + .6, P + 4.5)), bx(-1.75, 1.75, TZ + 2.65, TZ + 3.75, P + 1.15), bx(-11.4, 11.4, GZ - 5.6, GZ + 5.6, PF), bx(-30, 27.5, -6.8, 31, Y0),
    ...[0, 1, 2, 3, 4].map(k => bx(-5.6, 5.6, -39.7 - k * 5.32, -34.4 - k * 5.32, PF + 9.5 * (k + .5) / 5)), bx(-7.5, 7.5, -67.4, -61, PL), bx(-5.4, 5.4, -34.4, -30.6, PF), bx(-9.4, 8.4, 35, 39.5, 0), ...[-9.4, -5.6, -1.9, 1.9, 5.6, 9.4].flatMap(x => [-4, 4].map(z => bx(x - .3, x + .3, GZ + z - .3, GZ + z + .3, PF + 4.1)))],
  notes: 'Tower height, angel and soldier reliefs and the gate from https://mpva.go.kr/ycnc/contents.do?key=470. Plan of square, gate, paved way, plaza and tower follows aerial views (Esri World Imagery, viewed only). Tower outline, figures, gate details, levels, paving and lamps are estimated.',
  note: '국립영천호국원의 현충문과 현충탑을 실제 자리에 맞춰 다시 놓았습니다. 서쪽의 넓은 포장 광장, 길가의 큰 기와 현충문, 언덕으로 오르는 참배로, 굽은 벽 앞의 현충탑이 이어집니다.' };
