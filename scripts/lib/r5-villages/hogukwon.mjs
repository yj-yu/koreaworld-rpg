// Sancheong National Cemetery: memorial tower, gate and columbarium walls, Danseong-myeon.
// Published (mpva.go.kr/scnc key=761): tower 22 m, two vertical pillars leaping to a new age, a body that
// spreads and rises like a star; the gate is the way in to the tower, a tiled hall with many brackets.
// Address 57, Mokhwa-ro 170beon-gil, Namsa-ri (key=766). Place: the only large cleared grass bowl beside
// Mokhwa-ro in that part of Namsa-ri (land cover, ESA WorldCover CC BY 4.0; road and one building,
// OpenStreetMap ODbL); the axis follows the valley floor. Estimated: that reading, the tower outline,
// relief walls, gate size, terrace levels fitted to the terrain model, and the rows of niche walls.
// World axes: x east, z south (down the valley); y = 0 at 134.2 m.
import { createLeveled, addBox, addPolyFrustum, lathe, surface, GLOW } from '../leveled-kit.mjs';
import { C, steps, tone, masonry, outEdges } from './hanok.mjs';
import { place, wing, board, heights } from './parts.mjs';

export const RY = 0;
export const ground = heights(-56, -32, 8, [[9, 7.7, 6.1, 4.8, 3.8, 3, 2.8, 3.3, 4.7, 6.1, 7.7, 9.5, 11.5, 13.7, 16.1], [8.5, 7.2, 5.6, 4.3, 3.3, 2.5, 2.1, 2.3, 3.4, 4.8, 6.5, 8.5, 10.5, 12.7, 14.9], [8.2, 6.7, 5.1, 3.8, 2.8, 1.9, 1.5, 1.6, 2.4, 3.9, 5.8, 7.8, 10, 12.1, 14.2], [7.6, 6.1, 4.6, 3.3, 2.3, 1.3, .8, .8, 1.6, 3.1, 5.2, 7.3, 9.4, 11.4, 13.5],
  [6.6, 5.2, 3.9, 2.8, 1.7, .7, 0, 0, 1, 2.6, 4.7, 6.8, 8.8, 10.7, 12.6], [5.6, 4.2, 3.1, 2, 1, -.1, -1, -.9, .3, 1.9, 4, 6.1, 8.2, 9.9, 11.7], [4.3, 3.1, 2.1, 1, -.1, -1.1, -2, -1.9, -.8, .9, 3, 5.1, 7.2, 9.2, 11.1], [3.1, 2.1, 1, 0, -1.2, -2.3, -3.3, -3.2, -2.2, -.6, 1.4, 3.6, 5.8, 8, 10],
  [1.9, 1, 0, -1.1, -2.6, -3.8, -4.8, -4.9, -4.2, -2.8, -1, 1.3, 3.7, 6.2, 8.4], [.5, -.2, -1.2, -2.5, -4.1, -5.6, -6.6, -6.8, -6.2, -5.1, -3.4, -1.2, 1.5, 4.2, 6.6], [-1, -1.8, -2.8, -4.1, -6.1, -7.6, -8.6, -8.9, -8.2, -7.3, -5.9, -3.8, -1.1, 1.9, 4.5]]);
const G = 0xc9c5bb, G1 = 0xb3aea3, G2 = 0x979287, RED = 0x7a3b2f, GREEN = 0x4f7565, PALE = 0xc9b98f, BRONZE = 0x6b5d47;
const Y = 1.9, YG = -2.6;
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .8, metal: .02 }, emissive: [.95, .84, .62], seed: 8 }), { b, d } = L, g = ground;
  // Tower terrace, paved, with a long stair down to the gate.
  outEdges(-14, 14, -18, 9).forEach((e, i) => { if (i !== 2) masonry(b, e, { y0: -2, y1: Y - .3, course: .78, len: 2.3, seed: 51 + i, hex: 0xb0aba0 }); e.quad(b, 0, e.len, -5, -2, 0, G2); e.bar(b, -.1, e.len + .1, Y - .3, Y, -.6, .1, G); });
  b.pushQuad(0, [-13.6, Y - .01, -17.6], [-13.6, Y - .01, 8.6], [13.6, Y - .01, 8.6], [13.6, Y - .01, -17.6], 0xb9b4a8, [0, 1, 0]);
  for (let i = 1; i < 9; i++) d.pushQuad(0, [-13.4 + i * 2.98 - .03, Y + .004, -17.4], [-13.4 + i * 2.98 - .03, Y + .004, 8.4], [-13.4 + i * 2.98 + .03, Y + .004, 8.4], [-13.4 + i * 2.98 + .03, Y + .004, -17.4], G2, [0, 1, 0]); for (let i = 1; i < 9; i++) d.pushQuad(0, [-13.4, Y + .005, -17.4 + i * 2.87], [-13.4, Y + .005, -17.34 + i * 2.87], [13.4, Y + .005, -17.34 + i * 2.87], [13.4, Y + .005, -17.4 + i * 2.87], G2, [0, 1, 0]);
  for (const s of [-1, 1]) steps(b, s < 0 ? -5.4 : .5, s < 0 ? -.5 : 5.4, 9.1, 21.4, YG, Y - .02, 14, 0xbdb8ac); steps(b, -.5, .5, 9.1, 21.4, YG + .1, Y + .1, 7, 0xa39e92);
  for (const s of [-1, 1]) { const x = s * 5.75; b.pushQuad(0, [x - .35, Y + .35, 9.1], [x + .35, Y + .35, 9.1], [x + .35, YG + .4, 21.6], [x - .35, YG + .4, 21.6], G, [0, 1, .3]); for (const o of [-.35, .35]) b.pushQuad(0, [x + o, Y + .35, 9.1], [x + o, YG + .4, 21.6], [x + o, YG - 2.4, 21.6], [x + o, -4, 9.1], G1, [o, 0, 0]); b.pushQuad(0, [x - .35, YG + .4, 21.6], [x + .35, YG + .4, 21.6], [x + .35, YG - 2.4, 21.6], [x - .35, YG - 2.4, 21.6], G1, [0, 0, 1]); }
  // Memorial tower: two tall pillars leaning together, swept out at the foot, over a stepped round base.
  place(L, { y: Y, z: -8 }, () => {
    lathe(b, 0, 0, [[5.6, 0], [5.6, .35], [4.9, .35], [4.9, .7], [4.2, .7], [4.2, 1.05], [0, 1.05]], G, { sides: 28 });
    for (const s of [-1, 1]) {
      const top = s < 0 ? 22 : 20.4, out = t => .95 + 2.35 * (1 - t) ** 3.2 + .35 * t, wz = t => 1.15 - .62 * t, y = (t, k) => 1.05 + (top - 1.05) * t - (k ? 1.9 * t ** 6 : 0);
      const P = (t, u, v) => [s * (.42 + (u ? out(t) : 0)), y(t, u), v * wz(t) * (u ? .62 : 1)];
      const N = 9; for (let i = 0; i < N; i++) { const [a, c] = [i / N, (i + 1) / N];
        for (const v of [-1, 1]) b.pushQuad(0, P(a, 0, v), P(a, 1, v), P(c, 1, v), P(c, 0, v), G, [0, 0, v]);
        b.pushQuad(0, P(a, 1, 1), P(a, 1, -1), P(c, 1, -1), P(c, 1, 1), tone(G, .97), [s, 0, 0]); b.pushQuad(0, P(a, 0, 1), P(a, 0, -1), P(c, 0, -1), P(c, 0, 1), tone(G, .9), [-s, 0, 0]);
        for (const v of [-1, 1]) { const m = [P(a, 0, v), P(a, 1, v)].map(p => [p[0], p[1], p[2] + v * .012]); d.pushQuad(0, m[0], m[1], [m[1][0], m[1][1] + .05, m[1][2]], [m[0][0], m[0][1] + .05, m[0][2]], G2, [0, 0, v]); } }
      b.pushQuad(0, P(1, 0, 1), P(1, 1, 1), P(1, 1, -1), P(1, 0, -1), tone(G, 1.03), [0, 1, 0]);
      // Slim bronze edge that catches the light on the inner side of each pillar.
      b.pushQuad(0, [s * .41, 3, 1.13], [s * .41, top - .5, .55], [s * .62, top - .8, .55], [s * .62, 3, 1.13], BRONZE, [0, 0, 1]);
    }
    for (const y of [5.4, 10.6, 15.8]) addBox(b, -.44, .44, y, y + .5, -.3, .3, G1, 0, { bottom: true });
    b.pushQuad(GLOW, [-.4, 1.2, -.05], [.4, 1.2, -.05], [.4, 19.6, -.05], [-.4, 19.6, -.05], 0x9a917c, [0, 0, 1]);
    // Eight-pointed star in bronze between the pillars.
    for (const v of [-1, 1]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? .75 : 1.3, p = (t, q) => [Math.sin(t) * q, 12.9 + Math.cos(t) * q, v * (q ? 1.02 : 1.3)]; b.pushTri(0, p(a - .39, .34), p(a, r), p(0, 0), BRONZE); b.pushTri(0, p(a, r), p(a + .39, .34), p(0, 0), tone(BRONZE, 1.3)); }
    // Relief walls to both sides and the altar with its incense burner.
    for (const s of [-1, 1]) { const A = t => [s * (6.4 + 5.6 * t), -1.6 + 3 * t * t]; for (let i = 0; i < 5; i++) { const [p, q] = [A(i / 5), A((i + 1) / 5)], f = (o, y, k) => [k[0], y, k[1] + o];
      b.pushQuad(0, f(.3, 0, p), f(.3, 0, q), f(.3, 3.2, q), f(.3, 3.2, p), G1, [0, 0, 1]); b.pushQuad(0, f(-.3, 0, p), f(-.3, 0, q), f(-.3, 3.2, q), f(-.3, 3.2, p), G1, [0, 0, -1]); b.pushQuad(0, f(-.38, 3.2, p), f(.38, 3.2, p), f(.38, 3.2, q), f(-.38, 3.2, q), G, [0, 1, 0]);
      const u = (k, y, o) => [p[0] + (q[0] - p[0]) * k, y, p[1] + (q[1] - p[1]) * k + .3 + o]; b.pushQuad(0, u(.08, .7, .03), u(.92, .7, .03), u(.92, 2.8, .03), u(.08, 2.8, .03), BRONZE, [0, 0, 1]);
      for (let j = 0; j < 3; j++) { const k = .24 + j * .26, h = 1.55 + .12 * ((i + j) % 3), c = tone(BRONZE, 1.35); d.pushQuad(0, u(k - .09, .78, .05), u(k + .1, .78, .05), u(k + .07, h + .2, .09), u(k - .06, h + .2, .09), c, [0, 0, 1]); d.pushQuad(0, u(k - .045, h + .24, .08), u(k + .055, h + .24, .08), u(k + .05, h + .52, .08), u(k - .04, h + .52, .08), c, [0, 0, 1]); } }
      for (const t of [0, 1]) { const p = A(t); addBox(b, p[0] - .34, p[0] + .34, 0, 3.45, p[1] - .42, p[1] + .42, G); } }
    addBox(b, -1.9, 1.9, 0, 1.05, 6.2, 7.2, G1); addBox(b, -2.05, 2.05, 1.05, 1.22, 6.05, 7.35, G, 0, { bottom: true });
    lathe(b, 0, 9.4, [[.34, 0], [.22, .5], [.5, .8], [.56, 1.1], [.42, 1.25]], BRONZE, { sides: 10 }); for (const s of [-1, 1]) addBox(d, s * .56 - .05, s * .56 + .05, 1, 1.45, 9.36, 9.44, BRONZE, 0, { bottom: true });
  });
  // Gate: three bays by two, painted brackets on every beam, hipped and gabled roof.
  place(L, { z: 25.4, y: YG }, () => {
    const X = 5.4, Z = 2.3, h = 4.5, xs = [-X, -2.1, 2.1, X], y = 0;
    outEdges(-6.6, 6.6, -3.5, 3.5).forEach((e, i) => { masonry(b, e, { y0: -1.6, y1: -.18, course: .72, len: 1.9, seed: 61 + i, hex: 0xb0aba0 }); e.quad(b, 0, e.len, -5, -1.6, 0, G2); e.bar(b, -.08, e.len + .08, -.18, 0, -.5, .08, G); });
    b.pushQuad(0, [-6.4, -.01, -3.3], [-6.4, -.01, 3.3], [6.4, -.01, 3.3], [6.4, -.01, -3.3], 0xb9b4a8, [0, 1, 0]); steps(b, -4.4, 4.4, 3.58, 6.6, -2, -.02, 6, 0xbdb8ac);
    for (const x of xs) for (const z of [-Z, 0, Z]) { addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: .3, r0: .44, r1: .34, sides: 8, hex: G1 }); addPolyFrustum(b, { cx: x, cz: z, y0: .3, y1: h, r0: .25, r1: .22, sides: 8, hex: RED, capTop: false }); }
    outEdges(-X, X, -Z, Z).forEach((e, i) => { e.bar(b, -.4, e.len + .4, h - .42, h, -.14, .14, GREEN); e.quad(b, -.4, e.len + .4, h - .42, h, -.14, GREEN); e.quad(b, 0, e.len, h, h + .72, 0, PALE); e.bar(b, -.2, e.len + .2, h + .66, h + .86, -.14, .5, GREEN);
      const cut = i % 2 ? [0, 2.3, 4.6] : [0, 3.3, 7.5, 10.8]; for (const s of cut) for (const k of [-.5, .5]) if (s + k > 0 && s + k < e.len) { e.quad(d, s + k - .22, s + k + .22, h - .4, h - .02, .15, 0xb1573e); e.quad(d, s + k * 1.7 - .06, s + k * 1.7 + .06, h - .4, h - .02, .15, 0xd6c9a4); }
      const n = i % 2 ? 6 : 12; for (let k = 0; k <= n; k++) { const s = e.len * k / n, q = k % 2 ? d : b; for (const [v, o, w, c] of [[h + .02, .3, .3, 0xa9553f], [h + .24, .55, .42, GREEN], [h + .46, .8, .3, 0xb06a45]]) { q.pushQuad(0, e.p(s - w / 2, v, o), e.p(s + w / 2, v, o), e.p(s + w / 2, v + .18, o), e.p(s - w / 2, v + .18, o), c, e.p(0, 0, 1).map((z, j) => z - e.p(0, 0, 0)[j])); q.pushQuad(0, e.p(s, v - .06, 0), e.p(s, v - .02, o), e.p(s, v + .18, o), e.p(s, v + .18, 0), tone(c, .8)); } } });
    for (let i = 0; i < 3; i++) for (const s of [0, 1]) { const x = s ? xs[i + 1] - .24 : xs[i] + .24, w = (xs[i + 1] - xs[i]) / 2 - .24, k = s ? -1 : 1; b.pushQuad(0, [x, .2, 0], [x + k * w * .25, .2, -w], [x + k * w * .25, 3.5, -w], [x, 3.5, 0], RED, [k, 0, 0]); for (const v of [.9, 1.8, 2.7]) d.pushQuad(0, [x + k * .02, v, -.05], [x + k * (w * .25 + .02), v, -w], [x + k * (w * .25 + .02), v + .1, -w], [x + k * .02, v + .1, -.05], BRONZE, [k, 0, 0]); }
    addBox(b, -X, X, 3.5, 3.75, -.1, .1, RED, 0, { bottom: true }); b.pushQuad(0, [-X, 3.75, 0], [X, 3.75, 0], [X, h, 0], [-X, h, 0], PALE, [0, 0, 1]);
    wing(L, 8, 4.9, h + .84, 3.5, { kind: 'paljak', nu: 6, wx: X + .4, wz: Z + .4, g: .46, gap: .85, ribW: .12, lift: .72, ridgeLift: .28, ridgeH: .56, ridgeW: .44, lime: true, ornament: .5, soffit: GREEN, rafter: 0x8a4a35, rafters: .95, rafterR: .08, gable: 0x9b5a43 }); board(L, 0, h + .28, Z + .56, 2.6, .8);
    for (const s of [-1, 1]) { const x0 = s * 6.7, x1 = s * 13.5; addBox(b, Math.min(x0, x1), Math.max(x0, x1), -3, 1.3, -.28, .28, 0xb0aba0); addBox(b, Math.min(x0, x1) - .1, Math.max(x0, x1) + .1, 1.3, 1.5, -.42, .42, G, 0, { bottom: true }); for (let k = 0; k < 3; k++) d.pushQuad(0, [x0 + s * (.4 + k * 2.2), .1, .29], [x0 + s * (2.1 + k * 2.2), .1, .29], [x0 + s * (2.1 + k * 2.2), 1, .29], [x0 + s * (.4 + k * 2.2), 1, .29], G1, [0, 0, 1]); }
  });
  // Rows of outdoor niche walls stepping up both slopes and down the valley.
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
    const x = s * (20 + r * 8), z = -13 + k * 8.4, w = 7.6, y = (g(x, z) + Math.max(g(x, z - 3.8), g(x, z + 3.8))) / 2 + .1, h = 2.05;
    addBox(b, x - .42, x + .42, y - 2.4, y + h, z - w / 2, z + w / 2, G1); addBox(b, x - .58, x + .58, y + h, y + h + .16, z - w / 2 - .12, z + w / 2 + .12, G, 0, { bottom: true });
    b.pushQuad(0, [x - 1.4, y, z - w / 2], [x + 1.4, y, z - w / 2], [x + 1.4, y, z + w / 2], [x - 1.4, y, z + w / 2], 0xa8a397, [0, 1, 0]); for (const q of [-1, 1]) b.pushQuad(0, [x + q * 1.4, y - 1.6, z - w / 2], [x + q * 1.4, y - 1.6, z + w / 2], [x + q * 1.4, y, z + w / 2], [x + q * 1.4, y, z - w / 2], G2, [q, 0, 0]);
    for (const q of [-1, 1]) { const f = x + q * .435; b.pushQuad(0, [f, y + .22, z - w / 2 + .15], [f, y + .22, z + w / 2 - .15], [f, y + h - .08, z + w / 2 - .15], [f, y + h - .08, z - w / 2 + .15], 0x74706a, [q, 0, 0]);
      for (let c = 0; c < 6; c++) for (let v = 0; v < 2; v++) { const a = z - w / 2 + .2 + c * (w - .4) / 6, u = y + .27 + v * .87; d.pushQuad(0, [f + q * .012, u, a + .03], [f + q * .012, u, a + (w - .4) / 6 - .03], [f + q * .012, u + .82, a + (w - .4) / 6 - .03], [f + q * .012, u + .82, a + .03], tone(0x8a857c, .95 + .04 * ((c + v * 2) % 4)), [q, 0, 0]); } }
  }
  // Lamps along the stair.
  for (const s of [-1, 1]) for (const [z, y] of [[7.4, Y], [21.9, YG - .4]]) { const x = s * 7.6; addBox(b, x - .22, x + .22, y - 1.2, y + .3, z - .22, z + .22, G1); addPolyFrustum(b, { cx: x, cz: z, y0: y + .3, y1: y + 2.5, r0: .09, r1: .07, sides: 5, hex: 0x4c4f50 }); addBox(b, x - .2, x + .2, y + 2.5, y + 3, z - .2, z + .2, 0xeadfc0, GLOW, { bottom: true }); addBox(b, x - .28, x + .28, y + 3, y + 3.1, z - .28, z + .28, 0x4c4f50, 0, { bottom: true }); }
  return L;
}
