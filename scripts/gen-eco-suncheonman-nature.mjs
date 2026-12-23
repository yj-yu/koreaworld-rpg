// Nature and ecology hall of the Suncheon Bay wetland. The building tiles hold
// one long block at 34.88553 N, 127.50967 E, about 59 x 18 m and 16.5 m high,
// with bevelled ends and two sharp prows on the side of the access road. The
// outline and total height follow the tiles. The shell roof, boarded walls,
// glazed prows, observatory dome, deck and winter reeds are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2004, [.6, .48, .3]), id = 'eco-suncheonman-nature', G = 2.2;   // floor; y = 0 is 2 m above sea level
const wood = 0x7f6c57, woodD = 0x453a30, stone = 0x827c70, zinc = 0x72797a, white = 0xc6c3b9, glass = 0x4b626a, frame = 0x4e5557;
const run = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [l, (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d]]; };
const E = G + 9.2, body = [[-23.1, 8.5], [24, 8.6], [29.9, 1], [23.4, -7.7], [-23.4, -9.6], [-29.3, -3], [-28.6, 2.7]];
const lerp = (c, x) => { for (let i = 1; i < c.length; i++) if (x <= c[i][0]) { const [a, y] = c[i - 1], [d, z] = c[i]; return y + (z - y) * (x - a) / (d - a); } return c.at(-1)[1]; };
const zF = x => lerp([[-30.6, 1.2], [-29.6, 4], [-23.6, 10.1], [24.5, 10.2], [31.4, 1]], x), zB = x => lerp([[-30.6, -3.6], [-24, -11.2], [24, -9.3], [31.4, 1]], x);
// Shell roof, higher in the middle, like a bird with folded wings.
const roofY = (x, t) => E + .5 + 3.5 * Math.cos(x / 33 * Math.PI / 2) * (1 - Math.abs(2 * t - 1) ** 2.2) + 1.1 * (x / 31) ** 2;
const X = Array.from({ length: 27 }, (_, i) => -30.6 + i * 62 / 26), P = (x, t, u = 0) => [x, roofY(x, t) + u, zB(x) + (zF(x) - zB(x)) * t], K = 8;
for (let i = 0; i < 26; i++) for (const e of [0]) { const x = X[i], v = X[i + 1];
  for (let k = 0; k < K; k++) { const s = k / K, t = (k + 1) / K; addQuad(b, P(x, t), P(v, t), P(v, s), P(x, s), jitter(b, zinc, .05));
    const c = (o, a, u) => { const p = P(v, a, u); return [p[0] + o, p[1], p[2]]; };   // standing seams
    if (i < 25) { addQuad(b, c(-.05, t, 0), c(-.05, t, .13), c(-.05, s, .13), c(-.05, s, 0), 0x5f6667); addQuad(b, c(.05, t, .13), c(.05, t, 0), c(.05, s, 0), c(.05, s, .13), 0x5f6667); addQuad(b, c(-.05, t, .13), c(.05, t, .13), c(.05, s, .13), c(-.05, s, .13), 0x8b9292); } }
  for (const [t, s] of [[1, 1], [0, -1]]) { const p = P(x, t), q = P(v, t), lo = a => [a[0], a[1] - .45, a[2]], i0 = [x * .95, E - .02, p[2] - s * 1.5], i1 = [v * .95, E - .02, q[2] - s * 1.5];
    const o = (...a) => addQuad(b, ...(s > 0 ? a : a.reverse()), a.hex); const w = [lo(p), lo(q), q, p], m = [i0, i1, lo(q), lo(p)]; addQuad(b, ...(s > 0 ? w : w.reverse()), white); addQuad(b, ...(s > 0 ? m : m.reverse()), shade(wood, .95)); } }
{ const a = P(-30.6, 0), c = P(-30.6, 1); addQuad(b, [-28.4, E - .02, -4], [-28.4, E - .02, 3.6], [c[0], c[1] - .45, c[2]], [a[0], a[1] - .45, a[2]], shade(wood, .95)); addQuad(b, [a[0], a[1] - .45, a[2]], [c[0], c[1] - .45, c[2]], c, a, white); for (let k = 0; k < K; k++) addTri(b, a, P(-30.6, k / K), P(-30.6, (k + 1) / K), white); }

// Boarded upper storey over a stone and glass ground storey.
body.forEach((p, i) => {
  const [l, f] = run(p, body[(i + 1) % body.length]), front = i === 0, back = i === 3, n = Math.max(1, Math.round(l / 3.9)), w = l / n;
  panel(b, f, 0, l, 0, E + .6, 0, woodD);
  for (let j = 0; j < 4; j++) for (let k = 0; k < l / 1.5; k++) { const a = Math.max(0, k * 1.5 - (j % 2) * .7) + .015, c = Math.min(l, (k + 1) * 1.5 - (j % 2) * .7) - .015; if (c > a) panel(b, f, a, c, j * .78 + .02, (j + 1) * .78, .16, jitter(b, stone, .12)); }
  bar(b, f, 0, l, 3.12, 3.24, 0, .24, shade(stone, 1.15));
  for (let k = 0; k < n; k++) { const a = k * w + .35, c = (k + 1) * w - .35;
    if (front && a > 23.4 - 5 && c < 23.1 + 10.4) continue;   // behind the prows
    const door = back && (k === 3 || k === 8);
    curtainWall(b, f, a, c, G + (door ? .05 : 1.05), G + 3.6, { cols: door ? 2 : 3, rows: door ? 1 : 2, glass, frame, lit: .4, d: door ? .18 : .04, bar: .06, depth: .1 });
    if (door) { bar(b, f, a - .3, c + .3, G + 3.62, G + 3.8, 0, 1.5, white); bar(b, f, a - .4, c + .4, 0, G + .02, 0, 1.8, stone); } }
  bar(b, f, 0, l, G + 3.75, G + 4.15, 0, .3, white);
  const strip = l > 30 ? [G + 6.3, G + 7.7] : null, m = Math.round(l / .42);
  for (const [a, c] of front ? [[.8, 6.4], [18.4, l - .8]] : [[.8, l - .8]]) if (strip) curtainWall(b, f, a, c, ...strip, { cols: Math.round((c - a) / 1.9), rows: 1, glass, frame, lit: .35, d: .03, bar: .05, depth: .06 });
  for (let k = 0; k < m; k++) { const u = (k + .5) * l / m, c = jitter(b, wood, .16), spans = strip && k % 4 ? [[G + 4.2, strip[0] - .05], [strip[1] + .05, E + .5]] : [[G + 4.2, E + .5]];
    if (front && u > 6.6 && u < 18.2) { panel(b, f, u - .19, u + .19, G + 4.2, E + .5, .1, c); continue; }
    for (const [a, e] of spans) { panel(b, f, u - .13, u + .13, a, e, .2, c); for (const s of BOTH) { const g = [f(u + s * .13, a, .02), f(u + s * .13, a, .2), f(u + s * .13, e, .2), f(u + s * .13, e, .02)]; addQuad(b, ...(s < 0 ? g : g.reverse()), shade(c, .7)); } } }
});
{ const S = wallFrame('front', 8.55, -10.7); bar(b, S, -5.8, 5.8, G + 5, G + 6.55, .1, .24, 0x3f352b); signText(b, S, '순천만 자연생태관', 0, G + 5.27, 1.02, { d: .27, bucket: GLOW, gap: .2, hex: 0xe6dcc2, w: .11 }); }

// Two glazed prows with roofs that rise to the tip; the doors sit in the notch.
function prow(a, tip, c, h0, h1, door) {
  const hs = [h0, h1, h0], pts = [a, tip, c];
  for (const j of [0, 1]) { const p = pts[j], q = pts[j + 1], [l, f] = run(p, q), n = Math.round(l / 1.45), w = l / n, H = u => hs[j] + (hs[j + 1] - hs[j]) * u / l;
    bar(b, f, 0, l, 0, G + .12, -.1, .12, stone);
    for (let k = 0; k < n; k++) { const u = k * w, v = u + w, D = door === j && k >= 2 && k < 6, ys = [G + .12, G + 2.9, G + 5.5];
      for (let r = 0; r < 3; r++) { const on = b.rng() < .5, y0 = ys[r], y1 = r < 2 ? ys[r + 1] : H(u) - .3, y2 = r < 2 ? ys[r + 1] : H(v) - .3; addQuad(b, f(u, y0), f(v, y0), f(v, y2), f(u, y1), jitter(b, on ? HUE.glassPale : glass, .16), on ? GLOW : 0); bar(b, f, u, v, y0 - .04, y0 + .04, 0, .1, frame); }
      bar(b, f, u - .04, u + .04, G + .1, H(u) - .2, 0, .14, frame);
      if (D) { bar(b, f, u + .04, v - .04, G + .05, G + 2.7, .02, .12, 0x3f4648); panel(b, f, u + .14, v - .14, G + .14, G + 2.55, .13, 0x879a9b, GLOW); bar(b, f, k % 2 ? u + .22 : v - .27, k % 2 ? u + .27 : v - .22, G + .8, G + 1.8, .13, .21, 0xa9aeac); } }
    if (door === j) { const q0 = 2 * w - .5, q1 = 6 * w + .5; bar(b, f, q0, q1, G + 3, G + 3.22, 0, 1.7, white); panel(b, f, q0, q1, G + 3.05, G + 3.17, 1.71, 0x8a6f50); }
    const e = .55, L = [f(-.2, H(0), e), f(l + .2, H(l), e)], M = L.map(v => [v[0], v[1] - .38, v[2]]); addQuad(b, M[0], M[1], L[1], L[0], white);
    const I = [f(0, H(0) - .3, -.02), f(l, H(l) - .3, -.02)]; addQuad(b, I[0], I[1], M[1], M[0], shade(wood, .9)); }
  const up = pts.map((p, i) => { const g = [(p[0] - (a[0] + c[0]) / 2) * .06, (p[1] - 9) * .05]; return [p[0] + g[0], hs[i] + .02, p[1] + g[1]]; }); addTri(b, up[0], up[1], up[2], zinc);
  const o = pts.map((p, i) => [p[0], hs[i], p[1]]); addTri(b, ...o, zinc);
}
prow([.1, 11.1], [10.5, 17.2], [10, 8.4], G + 7.6, G + 10.9, 0);
prow([-5.2, 8.7], [-2.1, 19.4], [.1, 11.1], G + 7.2, G + 11.8, -1);
addTri(b, [-5.2, G + 7.2, 8.5], [.1, G + 7.4, 11.1], [10, G + 7.6, 8.4], zinc);

// Observatory drum and dome over the east half, with its open slit.
{ const cx = 14, cz = -.4, y = E + 2, r = 2.75, T = 16.2 - 0, N = 20, top = 18.5;
  addPolyFrustum(b, { cx, cz, y0: y, y1: T - .5, r0: r + .15, r1: r + .15, sides: N, hex: 0x9b9a92, capTop: false }); addPolyFrustum(b, { cx, cz, y0: T - .5, y1: T - .25, r0: r + .45, r1: r + .45, sides: N, hex: white, capBot: true });
  const q = (i, k) => { const a = (i + .5) / N * 6.2832, e = k / 6 * Math.PI / 2; return [cx + Math.cos(a) * Math.cos(e) * r, T - .25 + Math.sin(e) * (top - T + .25), cz + Math.sin(a) * Math.cos(e) * r]; };
  for (let i = 0; i < N; i++) for (let k = 0; k < 6; k++) { const s = (i === 4 || i === 3) && k > 0; const g = [q(i + 1, k), q(i, k), q(i, k + 1), q(i + 1, k + 1)]; if (k < 5) addQuad(b, ...g, s ? 0x2d3437 : jitter(b, 0xb4b7b3, .04)); else addTri(b, g[0], g[1], [cx, top, cz], 0xb4b7b3); } }
for (const [x, z] of [[-17, -4], [-12, -4], [-4, -4.5]]) { const y = roofY(x, .3); addBox(b, x - .7, x + .7, y - .5, y + .75, z - .6, z + .6, 0x92978f); addBox(b, x - .85, x + .85, y + .75, y + .85, z - .75, z + .75, 0x62696a); }

// Timber forecourt with rails, benches and beds of dry reeds.
const Z1 = 27; addBox(b, -13, 17, 0, G - .1, 8, Z1, 0x5a5044);
for (let i = 0; i < 76; i++) { const z = 8.6 + i * .24; if (z < Z1) addQuad(b, [-13, G, z + .22], [17, G, z + .22], [17, G, z], [-13, G, z], jitter(b, 0x8a765d, .1)); }
panel(b, wallFrame('front', Z1, 2), -15, 15, 0, G, .02, 0x6d5b47);
for (const s of BOTH) handrail(b, [[s < 0 ? -12.9 : 16.9, G, 10.4], [s < 0 ? -12.9 : 16.9, G, Z1 - .1], [s < 0 ? -5 : 9, G, Z1 - .1]], { hex: 0x6b5643, r: .04, step: 1.9, rails: 3 });
for (const x of [-9.5, 13]) for (const z of [19.5, 23.5]) { for (let k = 0; k < 4; k++) addBox(b, x - 1.1, x + 1.1, G + .4, G + .46, z + k * .14, z + .11 + k * .14, 0x76604a, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * .8 - .06, x + s * .8 + .06, G, G + .4, z + .04, z + .5, 0x6b675f); }
for (const x of [-7, 10.5]) { addPolyFrustum(b, { cx: x, cz: 25.6, y0: G, y1: G + 3.6, r0: .07, r1: .05, sides: 8, hex: frame }); addPolyFrustum(b, { cx: x, cz: 25.6, y0: G + 3.6, y1: G + 3.95, r0: .16, r1: .2, sides: 8, hex: 0xe9dcb8, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: 25.6, y0: G + 3.95, y1: G + 4.02, r0: .26, r1: .1, sides: 8, hex: frame, capBot: true }); }
const beds = [[-27, -13.6, 11.5, 14], [17.6, 27, 11.5, 14], [-12.2, -8, 11, 13]];
for (const [x0, x1, z0, z1] of beds) { const y = x1 < -8.1 || x0 > 17 ? 2.3 : G; addBox(b, x0, x1, 0, y + .22, z0, z1, 0x6e685c); addBox(b, x0 + .15, x1 - .15, y + .2, y + .26, z0 + .15, z1 - .15, 0x574a38);
  for (let i = 0; i < (x1 - x0) * 11; i++) { const x = x0 + .3 + b.rng() * (x1 - x0 - .6), z = z0 + .3 + b.rng() * (z1 - z0 - .6), h = 1.3 + b.rng() * .8, a = b.rng() * 3.14, c = Math.cos(a) * .045, s = Math.sin(a) * .045, dx = (b.rng() - .3) * .5, dz = (b.rng() - .5) * .4, y0 = y + .24, t = [x + dx, y0 + h, z + dz], hex = jitter(b, 0x9c8358, .16);
    addTri(b, [x - c, y0, z - s], [x + c, y0, z + s], t, hex); addTri(b, [x + c, y0, z + s], [x - c, y0, z - s], t, hex);
    const n = [t[0] + dx * .5, t[1] + .3, t[2] + dz * .5], m = [t[0] + dx * .2, t[1] + .1, t[2] + dz * .2], v = [c * 1.5, s * 1.5]; for (const g of BOTH) addQuad(b, t, [m[0] + g * v[0], m[1], m[2] + g * v[1]], n, [m[0] - g * v[0], m[1], m[2] - g * v[1]], 0xb09c78); } }
await finishModel(b, id, { quantum: .001, fine: 1 });
