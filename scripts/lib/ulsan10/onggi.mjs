// Ulsan Onggi Museum in the pottery village: a brick drum like a jar, a long glazed corridor on columns
// along the square, a dark slatted block with a pale crescent, and a green frame holding a giant jar.
// Plan from an aerial view, front from a public photo (for reference only). Estimated: all heights
// (scaled from the photo), the rear walls, the colours and the ground floor behind the columns. No lettering.
import { createLeveled, lathe, ribbon, tube, slab } from '../leveled-kit.mjs';
import { loft, mix } from './crane.mjs';

const U = [.369, .930], N = [-.930, .369], C = [1.2, -13.8];
// u along the front to the south, v out to the square, metres; the origin is the drum centre.
export const at = (u, v, y = 0) => [U[0] * u + N[0] * v - C[0], y, U[1] * u + N[1] * v - C[1]];
const BEIGE = 0xb9ab98, DARK = 0x43342d, STONE = 0x9f978a;

export function build() {
  const L = createLeveled({ flat: 'all', matte: { rough: .7, metal: .03 }, seed: 7 }), { b, d } = L;
  const ring = (pts, y) => pts.map(([u, v]) => at(u, v, y));
  const block = (k, pts, y0, y1, hex, o = {}) => loft(k, ring(pts, y0), ring(pts, y1), hex, { caps: 2, ...o });
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const front = (k, u0, u1, y0, y1, v, hex) => k.pushQuad(0, at(u0, v, y0), at(u1, v, y0), at(u1, v, y1), at(u0, v, y1), hex, [N[0], 0, N[1]]);
  const bar = (k, u0, u1, y, h, v, hex) => ribbon(k, [at(u0, v, y), at(u1, v, y)], h, hex);
  const post = (k, u, y0, y1, w, v, hex) => ribbon(k, [at(u, v, y0), at(u, v, y1)], w, hex, { across: [U[0], 0, U[1]] });
  const wall = (k, p, q, o, hex) => { // panel on any wall, s0..s1 along it
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], g = (s, y) => at(p[0] + e[0] * s + e[1] * .06, p[1] + e[1] * s - e[0] * .06, y);
    k.pushQuad(0, g(o[0], o[2]), g(o[1], o[2]), g(o[1], o[3]), g(o[0], o[3]), hex);
  };

  // Drum: brick courses in slowly changing tones, a little wider at the top, pale parapet.
  const tone = [0x965a3c, 0xa5623f, 0xb06a43, 0xac6641, 0xb66f48, 0xb26b45], H = 19.6, R = y => 10.7 + .75 * y / H;
  for (let i = 0; i < 6; i++) { const y0 = i ? H * i / 6 : -3, y1 = H * (i + 1) / 6; lathe(b, 0, 0, [[R(y0), y0], [R(y1), y1]], tone[i], { sides: 40 }); }
  lathe(b, 0, 0, [[R(H), H], [R(H) - .55, H], [R(H) - .55, H - .9]], 0xc4bfb4, { sides: 40, hard: false });
  slab(b, Array.from({ length: 40 }, (_, i) => [Math.cos(i * Math.PI / 20) * (R(H) - .55), Math.sin(i * Math.PI / 20) * (R(H) - .55)]), H - .9, 0xb7b4aa);
  for (let y = 1.2; y < H; y += 1.55) lathe(d, 0, 0, [[R(y) + .02, y], [R(y) + .02, y + .09]], 0x7d4632, { sides: 40 });
  // Roof plant.
  const uv = (x, z) => [(x + C[0]) * U[0] + (z + C[1]) * U[1], (x + C[0]) * N[0] + (z + C[1]) * N[1]];
  const [du, dv] = uv(0, 0);
  block(b, rect(du + 5, du + 7.6, dv - 1, dv + 1.4), H - .9, H + 1, 0xc9c8c0);

  // Green copper frame at the front edge of the drum with a ribbed jar.
  const gu = du + 2.3, gv = dv + 8.4, green = 0x5d8a7a, deep = 0x47705f;
  for (const o of [-1, 1]) loft(b, ring(rect(gu + o * 2.35 - .22, gu + o * 2.35 + .22, gv - 2, gv + 2), H - 1), ring(rect(gu + o * 2.75 - .22, gu + o * 2.75 + .22, gv - 2.3, gv + 2.6), H + 6.9), green, { caps: 0 });
  loft(b, ring(rect(gu - 3.1, gu + 3.1, gv - 2.4, gv + 2.8), H + 6.7), ring(rect(gu - 3.1, gu + 3.1, gv - 2.4, gv + 2.8), H + 7.2), deep, { caps: 3 });
  { const p = at(gu, gv + .1), prof = [[1, 0], [1.35, .5], [1.75, 1.5], [1.85, 2.5], [1.75, 3.4], [1.35, 4.2], [1.05, 4.55], [1.2, 4.8]].map(([r, y]) => [r * .98, H + .9 + y]);
    lathe(b, p[0], p[2], [[1.5, H - .9], [1.5, H + .6], [1, H + .9]], 0x6b6258, { sides: 10 });
    lathe(b, p[0], p[2], prof, 0x7a3b2a, { sides: 14 });
    for (let i = 1; i < prof.length - 1; i += 1) lathe(d, p[0], p[2], [[prof[i][0] + .06, prof[i][1] - .12], [prof[i][0] + .06, prof[i][1] + .1]], 0x9b4c33, { sides: 14 }); }

  // Long glazed corridor on the square, its lower band falling to the south like a ramp.
  const V = 9.6, back = 5.4, u0 = -33, u1 = 22, end = 42.6, top = 10.5, sill = 6.2, soffit = 4.7;
  const base = u => u < 4 ? soffit : soffit + (.7 - soffit) * (u - 4) / (end - 4);
  const bays = 26, w = (u1 - u0) / bays, tint = [0x566b70, 0x5d7378, 0x506468, 0x657c80, 0x596f73];
  for (let i = 0; i < bays; i++) {
    const a = u0 + i * w; front(b, a, a + w, sill, top - .5, V - .22, tint[(i * 7 + (i >> 2)) % 5]);
    post(b, a, sill, top - .5, .14, V - .1, 0x30383c);
    for (const y of [7.3, 8.4, 9.3]) bar(d, a + .08, a + w - .08, y, .09, V - .16, 0x7e949c);
    for (let y = 8.5; y < 9.9; y += .28) if (i % 3 !== 1) bar(d, a + .1, a + w - .1, y, .05, V - .18, 0x9fb1b6);
  }
  front(b, u0, end, top - .5, top, V, BEIGE); front(b, u1, end, sill, top - .5, V, mix(BEIGE, 0x8a7d6d, .12));
  for (const [a, c] of [[u0, 4], [4, 17], [17, 30], [30, end]]) b.pushQuad(0, at(a, V, base(a)), at(c, V, base(c)), at(c, V, sill), at(a, V, sill), mix(BEIGE, 0xffffff, .06), [N[0], 0, N[1]]);
  bar(b, u0, u1, sill + .02, .1, V + .03, 0x6c675d); bar(d, u0, end, top - .5, .08, V + .03, 0x6c675d);
  for (let u = u1 + 4; u < end; u += 4) post(d, u, base(u) + .1, top - .5, .05, V + .03, 0x8d8272);
  b.pushQuad(0, at(u0, V, soffit), at(12, V, soffit), at(12, back, soffit), at(u0, back, soffit), 0x8c867b, [0, -1, 0]);
  block(b, [[u0, back], [u0, V], [end, V], [end, back]], top - .02, top, 0xa9a69b, { skip: [0, 1, 2, 3] });
  b.pushQuad(0, at(u0, V, soffit), at(u0, back, soffit), at(u0, back, top), at(u0, V, top), BEIGE, [-U[0], 0, -U[1]]);
  b.pushQuad(0, at(end, V, -5), at(end, back, -5), at(end, back, top), at(end, V, top), BEIGE, [U[0], 0, U[1]]);
  ribbon(d, [at(u0, V - .4, top + .9), at(end, V - .4, top + .9)], .07, 0xb9bdb8);
  for (let u = u0; u <= end; u += 3.2) post(d, u, top, top + .9, .06, V - .4, 0xb9bdb8);
  // Ground floor: columns, a set back glass front and a stone wall below the falling band.
  for (const u of [-30, -22, -13.5, -5]) tube(b, [at(u, V - .8, -2), at(u, V - .8, soffit)], .5, 0xcfcac0, { sides: 10 });
  front(b, -9, 15, -1.5, soffit, back, 0x37484f);
  for (let u = -9; u <= 15; u += 2) post(b, u, 0, soffit, .14, back + .05, 0x2c3336);
  bar(d, -9, 15, 2.6, .1, back + .06, 0x2c3336);
  front(b, 15, end, -5, soffit, V - .9, STONE); b.pushQuad(0, at(15, back, -3), at(15, V - .9, -3), at(15, V - .9, soffit), at(15, back, soffit), STONE, [-U[0], 0, -U[1]]);
  front(b, u0, -9, -2, soffit, back - 4, 0x8f8778);
  for (const u of [-28, -20.5]) front(d, u - 1.8, u + 1.8, 0, 2.7, back - 3.95, 0x3b4a50);
  { const p = at(-17.6, V - 2.2); lathe(b, p[0], p[2], [[.75, .3], [1.35, 1.3], [1.45, 2], [1.1, 2.9], [.85, 3.15], [.95, 3.3]], 0xa0522f, { sides: 14 }); lathe(b, p[0], p[2], [[1.1, -.5], [1.1, .32], [.6, .32]], 0x8d877b, { sides: 10 }); }

  // South wing under a green roof behind the corridor.
  const wing = [[6, back], [7.6, -9.2], [21.6, -9.6], [22.6, -12.6], [39.5, -5.4], [end, back]], wt = 10.2;
  block(b, wing, -5, wt, mix(BEIGE, 0x7d7263, .15), { caps: 0, skip: [5] });
  slab(b, wing.map(([u, v]) => { const p = at(u, v); return [p[0], p[2]]; }), wt - .5, 0x5f6b46);
  for (const [i, n] of [[1, 5], [3, 6]]) { const p = wing[i], q = wing[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let k = 0; k < n; k++) for (const y of [1.2, 5.6]) wall(b, p, q, [l * (k + .2) / n, l * (k + .8) / n, y, y + 2.2], tint[(k + i) % 5]); }

  // North block: beige walls, a terrace roof, a recessed grille and the dark slatted front.
  const nb = [[-44.4, V], [-49, -22.8], [-30, -22.8], [-30, V - 4.2], [-34, V - 4.2], [-34, V]];
  block(b, nb, -3, 13.6, BEIGE, { caps: 0 });
  slab(b, nb.map(([u, v]) => { const p = at(u, v); return [p[0], p[2]]; }), 12.8, 0xb3aca0);
  block(b, rect(-43.5, -32, -8, 1), 12.8, 16.6, mix(BEIGE, 0xffffff, .05));
  front(b, -41, -33.6, 13.8, 16, 1.05, 0x3c4144);
  for (let u = -40.6; u < -33.6; u += .6) post(d, u, 13.8, 16, .16, 1.12, 0xa99b87);
  for (const y of [2, 6, 10]) { for (let k = 0; k < 6; k++) wall(b, nb[1], nb[2], [1.6 + k * 3.1, 3.6 + k * 3.1, y - .6, y + 1.5], tint[(k + y) % 5]); for (let k = 0; k < 5; k++) wall(b, nb[0], nb[1], [9 + k * 4.6, 12 + k * 4.6, y - .6, y + 1.5], tint[(k * 2 + y) % 5]); }
  const f0 = -45.2, f1 = -34.6, fv = V + .9;
  block(b, rect(f0, f1, V, fv), -2, 14.4, DARK, {});
  for (let k = 0; k < 40; k++) bar(k % 4 ? d : b, f0, f1, .2 + k * .355, .16, fv + .05, [0x5c4639, 0x6a5142, 0x523e33][k % 3]);
  // Crescent: pale band between two arcs.
  { const c = [f1 + 1.2, 4.6], arc = (r, a, o) => at(c[0] - Math.cos(a) * r - o, fv + .1, c[1] + Math.sin(a) * r);
    for (let i = 0; i < 14; i++) { const a = -.62 + i * .155, e = a + .155, th = x => .9 * Math.sin((x + .62) / 2.17 * Math.PI) ** .7 || 0; b.pushQuad(0, arc(7.6, a, 0), arc(7.6, e, 0), arc(7.6 - th(e), e, 0), arc(7.6 - th(a), a, 0), 0xd6d2c8, [N[0], 0, N[1]]); } }
  for (const u of [-39.5, -36.9, -34.3]) { tube(b, [at(u, V + 5, -1.5), at(u, V + 5, 13)], .09, 0xb8bcbc, { sides: 4 }); }

  // Timber shelters with benches at the south edge of the square.
  for (const [px, pz] of [[212, 612], [302, 581], [385, 552]]) {
    const x = (px - 500) * .12 - C[0], z = (pz - 500) * .12 - C[1], e = [.934, -.357], f = [.357, .934], q = (s, t, y) => [x + e[0] * s + f[0] * t, y, z + e[1] * s + f[1] * t];
    const bx = (k, s0, s1, t0, t1, y0, y1, hex, caps = 3) => loft(k, [q(s0, t0, y0), q(s1, t0, y0), q(s1, t1, y0), q(s0, t1, y0)], [q(s0, t0, y1), q(s1, t0, y1), q(s1, t1, y1), q(s0, t1, y1)], hex, { caps });
    for (const s of [-2.9, 2.9]) for (const t of [-1.5, 1.5]) bx(b, s - .12, s + .12, t - .12, t + .12, -2.5, 2.9, 0x6a5242, 0);
    bx(b, -3.7, 3.7, -2.2, 2.2, 2.9, 3.12, 0x7a6050); bx(b, -2.4, 2.4, .7, 1.2, .38, .48, 0x7f6550);
    for (const s of [-1.9, 1.9]) bx(d, s - .08, s + .08, .75, 1.15, 0, .38, 0x4c4a47, 0);
    for (let s = -3.4; s < 3.6; s += .62) bx(d, s, s + .14, -2.35, 2.35, 3.12, 3.24, 0x5f4a3c, 2);
  }
  return L;
}
