// Ballpark with an open concourse, an upper deck round the infield and low outfield seats. Built with home plate west and
// centre field east, then turned 45 degrees: seen from the air home plate lies north-west and centre field south-east.
import { addBox, addStrut, addPolyFrustum, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { turn } from './giwa.mjs';

const SEAT = 0x3c5068, SEAT2 = 0x4a5f78, CONC = 0xb7b4ac, DARK = 0x6d6f70, WHITE = 0xd2d1cb, STEEL = 0xc3c6c7, PANE = 0x56707f;
const HX = -52, HZ = 0, Q = Math.SQRT1_2;

/** Front edge of the infield bowl from the right field pole round home to the left field pole. */
export function bowl() {
  const p = [], n = 11;
  for (let i = 0; i <= n; i++) { const d = 103 - i * 85 / n, o = 8 + 11 * (1 - (d - 18) / 85); p.push({ x: HX + Q * d - Q * o, z: Q * d + Q * o, nx: -Q, nz: Q, d }); }
  const m = 8, a = p.at(-1), cx = a.x + Q * 19, r = 19;
  // The arc is centred on the axis so both sides meet it square.
  const cz = a.z - Q * 19, k = cx - (cz) * 1; // centre moved to the axis along the seat line
  for (let i = 1; i < m; i++) { const t = Math.PI / 4 * (1 - 2 * i / m), R = r + cz / Q; p.push({ x: k + cz * 2 - Math.cos(t) * R, z: Math.sin(t) * R, nx: -Math.cos(t), nz: Math.sin(t), d: 0 }); }
  return p.concat(p.slice(0, n + 1).reverse().map(q => ({ ...q, z: -q.z, nz: -q.nz })));
}
export const fence = t => { const a = Math.abs(t) / (Math.PI / 4); return 122 + 3.5 * Math.sin(Math.min(1, a) * Math.PI) - 21 * a ** 2.6; };

export function ballpark(L) {
  const { b, d } = L, P = bowl(), N = P.length - 1;
  const at = (i, o, y) => [P[i].x + P[i].nx * o, y, P[i].z + P[i].nz * o];
  const strip = (k, i0, i1, o0, y0, o1, y1, hex, bucket = 0, hint) => { for (let i = i0; i < i1; i++) k.pushQuad(bucket, at(i, o0, y0), at(i, o1, y1), at(i + 1, o1, y1), at(i + 1, o0, y0), hex, hint ? [P[i].nx * hint, 0, P[i].nz * hint] : [0, 1, 0]); };
  const arc = (t0, t1, n, f) => { for (let i = 0; i < n; i++) f(t0 + (t1 - t0) * i / n, t0 + (t1 - t0) * (i + 1) / n, i); };
  const pol = (t, r, y) => [HX + Math.cos(t) * r, y, HZ + Math.sin(t) * r];

  // Playing field in thin layers.
  const T = Math.PI / 4, ring = [...P.map(p => [p.x, p.z])].reverse();
  const out = []; for (let i = 1; i < 24; i++) { const t = -T + 2 * T * i / 24, r = fence(t); out.push([HX + Math.cos(t) * r, Math.sin(t) * r]); }
  slab(b, [...ring, ...out.reverse()], .2, 0x8a5f43);
  // Grass inside a dirt warning track.
  const inner = [...P.map(p => [p.x - p.nx * 4.5, p.z - p.nz * 4.5])].reverse(), o2 = []; for (let i = 0; i <= 24; i++) { const t = -T + 2 * T * i / 24, r = fence(t) - 5; o2.push([HX + Math.cos(t) * r, Math.sin(t) * r]); }
  slab(b, [...inner.slice(1, -1), ...o2.reverse()], .27, 0x57793f);
  for (let k = 0; k < 4; k++) arc(-T, T, 12, (a, c) => { const r = 46 + k * 16; b.pushQuad(0, pol(a, r, .32), pol(a, r + 8, .32), pol(c, r + 8, .32), pol(c, r, .32), 0x64874a, [0, 1, 0]); });
  const disc = (x, z, r, y, hex, n = 16) => addPolyFrustum(b, { cx: x, cz: z, y0: y - .02, y1: y, r0: r, r1: r, sides: n, hex, altHex: hex });
  const dirt = []; for (let i = 0; i <= 16; i++) { const t = -T * 1.02 + 2.04 * T * i / 16, m = 18.4, c = Math.cos(t), s = Math.sin(t), r = m * c + Math.sqrt(29 * 29 - m * m * s * s); dirt.push([HX + c * r, s * r]); }
  slab(b, [[HX - 1, 0], ...dirt], .37, 0x9b6a49);
  slab(b, [[HX + 5, 0], [HX + 19.4, 14.4], [HX + 33.8, 0], [HX + 19.4, -14.4]].map(([x, z]) => [x, z]), .42, 0x5f8246);
  disc(HX, 0, 4, .44, 0x9b6a49); disc(HX + 18.4, 0, 2.7, .52, 0x9b6a49, 12);
  for (const s of [-1, 1]) { b.pushQuad(0, [HX + .1, .48, 0], [HX + .25, .48, 0], [HX + Q * 101 + .1, .48, s * Q * 101], [HX + Q * 101 - .1, .48, s * Q * 101], 0xe2e0d8, [0, 1, 0]); addBox(b, HX + 19.2, HX + 19.6, .4, .52, s * 19.4 - .2, s * 19.4 + .2, 0xe2e0d8); disc(HX + 11, s * 24.5, 1.6, .33, 0x9b6a49, 8); }
  addBox(b, HX + 38.6, HX + 39, .4, .52, -.2, .2, 0xe2e0d8);

  // Lower bowl: padded wall, terraced seats up to the open concourse.
  const C = 7, rows = 9, D = 15.3;
  strip(b, 0, N, 0, -.3, 0, 1.5, 0x35506b, 0, -1);
  for (let r = 0; r < rows; r++) { const o = r * D / rows, y = 1.4 + r * (C - 1.4) / rows, y1 = y + (C - 1.4) / rows; strip(b, 0, N, o, y, o + D / rows, y, r % 2 ? SEAT : SEAT2); strip(b, 0, N, o + D / rows, y, o + D / rows, y1, 0x8f908c, 0, -1); }
  for (let i = 0; i <= N; i++) for (let r = 0; r < rows; r++) { const o = r * D / rows, y = 1.4 + r * (C - 1.4) / rows, p = at(i, o, y), q = at(i, o + D / rows, y), t = [-P[i].nz * .55, P[i].nx * .55]; d.pushQuad(0, [p[0] - t[0], y + .05, p[2] - t[1]], [q[0] - t[0], y + .05, q[2] - t[1]], [q[0] + t[0], y + .05, q[2] + t[1]], [p[0] + t[0], y + .05, p[2] + t[1]], 0xc9c7bf, [0, 1, 0]); }
  strip(b, 0, N, D, C, 35, C, 0xa9a69e); strip(b, 0, N, D, C - .5, 35, C - .5, 0x8c8b86, 0);
  for (const i of [0, N]) { // end walls of the bowl
    for (let r = 0; r < rows; r++) { const o = r * D / rows, y = 1.4 + r * (C - 1.4) / rows; b.pushQuad(0, at(i, o, -9), at(i, o, y), at(i, o + D / rows, y), at(i, o + D / rows, -9), CONC); }
    b.pushQuad(0, at(i, D, -9), at(i, D, C), at(i, 35, C), at(i, 35, -9), CONC);
  }
  // Street front below the concourse: shops and gates between piers.
  strip(b, 0, N, 34.6, -9, 34.6, -5.4, DARK, 0, 1); strip(b, 0, N, 34.6, -5.4, 34.6, -1.3, PANE, GLASS, 1); strip(b, 0, N, 34.75, -1.3, 34.75, .5, WHITE, 0, 1); strip(b, 0, N, 34.6, -1.3, 34.75, -1.3, WHITE); strip(b, 0, N, 34.6, .5, 34.6, 5.4, PANE, GLASS, 1); strip(b, 0, N, 35, 5.4, 35, C + 1, WHITE, 0, 1); strip(b, 0, N, 34.6, 5.4, 35, 5.4, WHITE);
  strip(b, 0, N, 34.8, C + 1, 35, C + 1, WHITE); strip(b, 0, N, 34.8, C, 34.8, C + 1, WHITE, 0, -1);
  const post = (k, i, f, o, y0, y1, w, dep, hex, bucket = 0) => { const p = P[i], q = P[Math.min(N, i + 1)], x = p.x + (q.x - p.x) * f, z = p.z + (q.z - p.z) * f; let nx = p.nx + (q.nx - p.nx) * f, nz = p.nz + (q.nz - p.nz) * f; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    const c = [[-w, 0], [w, 0], [w, dep], [-w, dep]].map(([u, v]) => [x + nx * (o + v) - nz * u, z + nz * (o + v) + nx * u]);
    for (let e = 0; e < 4; e++) { const [u, v] = [c[e], c[(e + 1) % 4]], m = [(u[0] + v[0]) / 2 - (c[0][0] + c[2][0]) / 2, 0, (u[1] + v[1]) / 2 - (c[0][1] + c[2][1]) / 2]; k.pushQuad(bucket, [u[0], y0, u[1]], [u[0], y1, u[1]], [v[0], y1, v[1]], [v[0], y0, v[1]], hex, m); }
    k.pushQuad(bucket, ...c.map(([u, v]) => [u, y1, v]), hex, [0, 1, 0]); };
  for (let i = 0; i <= N; i++) post(b, i, 0, 34.5, -9, C + .4, .45, .8, CONC);
  for (let i = 0; i < N; i++) for (const f of [.2, .4, .6, .8]) { post(d, i, f, 34.6, .5, 5.4, .05, .14, 0xc9cbca); if (f === .4) post(d, i, f, 34.6, -5.4, -1.3, .08, .14, 0xc9cbca); }
  for (let i = 0; i < N; i++) { strip(d, i, i + 1, 34.6, 2.9, 34.72, 2.9, 0xc9cbca); if (i % 2) post(b, i, .5, 34.62, 3.1, 5.1, 2.6, .05, 0xffe9c4, GLOW); if (i % 2 === 0) post(b, i, .5, 34.4, 3.3, 3.55, 3.2, 2.4, 0x7a4636); }
  // Concourse rail toward the street and the seats.
  for (const o of [D + .2, 34.9]) { strip(d, 0, N, o, (o < 20 ? C : C + 1) + (o < 20 ? 1 : .35), o + .07, (o < 20 ? C : C + 1) + (o < 20 ? 1 : .35), STEEL); strip(d, 0, N, o, (o < 20 ? C + .95 : C + 1.3), o, (o < 20 ? C + 1.03 : C + 1.38), STEEL, 0, 1); if (o < 20) for (let i = 0; i < N; i++) for (const f of [0, .33, .66]) post(d, i, f, o, C, C + 1, .03, .06, STEEL); }

  // Upper deck and suites round the infield, columns standing free on the concourse.
  const a = 4, z = N - 4, U0 = 18, U1 = 35, V0 = 12.6, V1 = 21.5, ur = 9;
  for (let i = a; i < z; i++) if (i % 2 === 0) post(b, i, .5, 25.5, C, 10.1, 3.1, 4.5, i % 4 ? 0xb9a184 : 0xa9adb0); // kiosks
  strip(b, a, z, U0 + .6, 10.1, U1, 10.1, 0x9b9a95, 0); strip(b, a, z, U0 + .6, 10.1, U0 + .6, 10.6, WHITE, 0, -1); strip(b, a, z, U0 + 1, 10.6, U0 + 1, 12.3, PANE, GLASS, -1);
  strip(b, a, z, U0, 12.3, U0, 13.4, WHITE, 0, -1); strip(b, a, z, U0, 12.3, U0 + 1, 12.3, WHITE);
  strip(b, a, z, U0, 12.28, U0, 12.42, 0xdfeaff, GLOW, -1);
  for (let r = 0; r < ur; r++) { const s = (U1 - U0 - 1) / ur, o = U0 + .4 + r * s, h = (V1 - V0) / ur, y = V0 + r * h; strip(b, a, z, o, y, o + s, y, r % 2 ? SEAT : SEAT2); strip(b, a, z, o + s, y, o + s, y + h, 0x8f908c, 0, -1);
    for (let i = a; i <= z; i++) { const p = at(i, o, y + .05), q = at(i, o + s, y + .05), t = [-P[i].nz * .5, P[i].nx * .5]; d.pushQuad(0, [p[0] - t[0], p[1], p[2] - t[1]], [q[0] - t[0], p[1], q[2] - t[1]], [q[0] + t[0], p[1], q[2] + t[1]], [p[0] + t[0], p[1], p[2] + t[1]], 0xc9c7bf, [0, 1, 0]); } }
  strip(b, a, z, U0 + .6, 12.3, U1, V1 - .6, 0xa3a29d); // raked underside
  // Back of the deck: glazed gallery floor, louvred panel band.
  strip(b, a, z, U1, 10.1, U1, 11.2, WHITE, 0, 1); strip(b, a, z, U1 - .3, 11.2, U1 - .3, 15.2, PANE, GLASS, 1); strip(b, a, z, U1, 15.2, U1, V1 + 1.2, 0xb4b8ba, 0, 1); strip(b, a, z, U1, V1 + 1.2, U1 - .4, V1 + 1.2, WHITE); strip(b, a, z, U1 - .4, V1, U1 - .4, V1 + 1.2, WHITE, 0, -1);
  for (let i = a; i < z; i++) { for (const f of [.25, .5, .75]) post(b, i, f, U1 - .25, 11.2, 15.2, .06, .18, WHITE); for (let k = 0; k < 6; k++) strip(d, i, i + 1, U1 + .03, 15.9 + k, U1 + .12, 15.9 + k, 0x7f8587); for (let k = 0; k < 6; k++) strip(d, i, i + 1, U1 + .06, 15.75 + k, U1 + .06, 15.9 + k, 0x989da0, 0, 1);
    if (i % 3 === 1) post(b, i, .5, U1 - .28, 11.5, 13.6, 2.2, .05, 0xffe9c4, GLOW); }
  for (const i of [a, z]) { for (let r = 0; r < ur; r++) { const s = (U1 - U0 - 1) / ur, o = U0 + .4 + r * s, h = (V1 - V0) / ur, y = V0 + r * h, u = 12.3 + (V1 - 12.9) * (o - U0 - .6) / (U1 - U0 - .6); b.pushQuad(0, at(i, o, u), at(i, o, y + h), at(i, o + s, y + h), at(i, o + s, u + (V1 - 12.9) / ur), CONC); } b.pushQuad(0, at(i, U0 + 1, 10.1), at(i, U0 + 1, 12.3), at(i, U1, V1), at(i, U1, 10.1), CONC); }
  // Raking frames, back masts and a thin white canopy.
  for (let i = a; i <= z; i++) { post(b, i, 0, 22.2, C, 14, .38, .8, CONC); post(b, i, 0, U1 + .05, C, V1 + 1, .3, .7, WHITE);
    addStrut(b, at(i, U1 + .4, V1 + 1), at(i, U1 - 1.5, 29.3), .24, WHITE); addStrut(b, at(i, U1 + .6, 17), at(i, U1 + 3, 29.8), .17, WHITE); addStrut(b, at(i, U1 - 13, 27.6), at(i, U1 + 3.4, 30.2), .26, WHITE); addStrut(d, at(i, U1 - 1, 26), at(i, U1 - 7, 28.3), .1, WHITE); }
  strip(b, a, z, U1 - 14, 27.7, U1 + 3.6, 30.6, 0xdad9d4); strip(b, a, z, U1 - 14, 27.35, U1 + 3.6, 30.25, 0xc4c5c2); for (const [o, y] of [[U1 - 14, 27.35], [U1 + 3.6, 30.25]]) strip(b, a, z, o, y, o, y + .35, WHITE, 0, o < U1 ? -1 : 1);
  for (let i = a; i < z; i++) for (const o of [U1 - 9, U1 - 4, U1 + .5]) strip(d, i, i + 1, o, 27.75 + (o - U1 + 14) * .165, o + .12, 27.8 + (o - U1 + 14) * .165, 0x9da1a2);
  strip(b, a, z, U1 - 13.6, 27.3, U1 - 13.1, 27.36, 0xf4f4ff, GLOW);

  // Dugouts and the backstop net.
  for (const [i0, i1] of [[7, 9], [N - 9, N - 7]]) { strip(b, i0, i1, -2.6, 1.55, .4, 1.75, 0x4c5a66); strip(b, i0, i1, -2.6, 1.35, -2.6, 1.55, 0x4c5a66, 0, -1); strip(b, i0, i1, -.2, .2, -.2, 1.5, 0x2f373d, 0, -1); }
  for (let i = 10; i <= N - 10; i++) { const p = at(i, .1, 1.5), q = at(i, 1.2, 12); addStrut(b, p, q, .06, 0x55595c); if (i < N - 10) for (let k = 0; k < 8; k++) addStrut(d, at(i, .1 + k * .15, 1.6 + k * 1.45), at(i + 1, .1 + k * .15, 1.6 + k * 1.45), .012, 0x44484b); }

  // Outfield: fence, low seats, walk and a street wall. Dark batter's eye in the middle.
  const eye = t => Math.abs(t + .02) < .085;
  arc(-T * .97, T * .97, 26, (u, v) => {
    const m = (u + v) / 2, dark = eye(m), r0 = fence(u), r1 = fence(v), q = (a0, y0, a1, y1, hex, hint, bucket = 0) => b.pushQuad(bucket, pol(u, r0 + a0, y0), pol(u, r0 + a1, y1), pol(v, r1 + a1, y1), pol(v, r1 + a0, y0), hex, hint ? [Math.cos(m) * hint, 0, Math.sin(m) * hint] : [0, 1, 0]);
    q(0, -.3, 0, 3.3, 0x2f4a42, -1); q(0, 3.3, .3, 3.3, 0xd6b443);
    if (dark) { q(.3, 3.3, 6, 7.4, 0x34463a); q(6, 7.4, 13, 7, 0x45584a); q(6, 7, 6, 9.5, 0x2c3b32, -1); }
    else for (let k = 0; k < 6; k++) { q(.3 + k * 1.9, 3.2 + k * .63, 2.2 + k * 1.9, 3.2 + k * .63, k % 2 ? SEAT : SEAT2); q(2.2 + k * 1.9, 3.2 + k * .63, 2.2 + k * 1.9, 3.83 + k * .63, 0x8f908c, -1); }
    q(11.7, 7, 21, 7, 0xa9a69e); q(21, -9, 21, .5, DARK, 1); q(21, .5, 21, 5.2, m > .1 && !dark ? 0xc0bdb5 : 0xb1aea6, 1); q(21, 5.2, 21, 7.9, WHITE, 1); q(20.8, 7.9, 21, 7.9, WHITE); q(20.8, 7, 20.8, 7.9, WHITE, -1);
    for (const f of [0, .5]) { const t = u + (v - u) * f, r = r0 + (r1 - r0) * f + 21, c = Math.cos(t), s = Math.sin(t), g = [HX + c * r, s * r]; addStrut(b, [g[0], -9, g[1]], [g[0], 7.5, g[1]], .35, CONC); }
    q2(d, pol, u, v, r0 + 21.04, r1 + 21.04);
  });
  for (const s of [-1, 1]) { const t = s * T * .97, r = fence(t); b.pushQuad(0, pol(t, r, -9), pol(t, r, 3.3), pol(t, r + 11.7, 7), pol(t, r + 11.7, -9), CONC); b.pushQuad(0, pol(t, r + 11.7, -9), pol(t, r + 11.7, 7), pol(t, r + 21, 7), pol(t, r + 21, -9), CONC);
    // Foul poles and the ramp stair between the bowl and the outfield walk.
    const p = pol(s * T, 101.5, 0); addStrut(b, p, [p[0], 18, p[2]], .12, 0xd6b443); }

  // Scoreboard in left centre field.
  const st = -.24, sr = fence(st) + 24, face = 33.1, c = Math.cos(st), s = Math.sin(st), sb = (u, y, o) => [HX + c * (sr + o) - s * u, y, s * (sr + o) + c * u];
  const pane = (k, u0, u1, y0, y1, o, hex, bucket, m = -1) => k.pushQuad(bucket, sb(u0, y0, o), sb(u0, y1, o), sb(u1, y1, o), sb(u1, y0, o), hex, [c * m, 0, s * m]);
  const w = face / 2 + .7; pane(b, -w, w, 11, 30.4, 0, 0x3a4046, 0); pane(b, -w, w, 11, 30.4, 1.6, 0x9da2a5, 0, 1);
  for (const u of [-w, w]) b.pushQuad(0, sb(u, 11, 0), sb(u, 30.4, 0), sb(u, 30.4, 1.6), sb(u, 11, 1.6), 0x8b9194);
  b.pushQuad(0, sb(-w, 30.4, 0), sb(w, 30.4, 0), sb(w, 30.4, 1.6), sb(-w, 30.4, 1.6), 0x8b9194, [0, 1, 0]); b.pushQuad(0, sb(-w, 11, 0), sb(w, 11, 0), sb(w, 11, 1.6), sb(-w, 11, 1.6), 0x8b9194, [0, -1, 0]);
  pane(b, -w + .7, w - .7, 11.7, 29.7, -.06, 0x2b3a4e, 0);
  for (let k = 0; k < 5; k++) pane(b, -14, 6 - (k % 2) * 3, 14 + k * 2.6, 14.6 + k * 2.6, -.12, 0xcfe0ff, GLOW); pane(b, 8.5, 15, 14, 26, -.12, 0x9fb8dc, GLOW);
  for (const u of [-11, 0, 11]) for (const o of [.8, 3.6]) addStrut(b, sb(u, -9, o), sb(u, o < 1 ? 11 : 28, o < 1 ? .8 : 1.6), .4, STEEL);
  for (const u of [-11, 0, 11]) for (let k = 0; k < 4; k++) addStrut(d, sb(u, 8 + k * 5, 2.9 - k * .4), sb(u, 13 + k * 4, 1.6), .12, STEEL);

  // Light masts.
  const mast = (x, z, h, y) => {
    const tx = -8 - x, tz = -z, l = Math.hypot(tx, tz), ux = tx / l, uz = tz / l, v = (a0, y0, o) => [x + ux * o - uz * a0, y0, z + uz * o + ux * a0];
    addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: h, r0: .75, r1: .4, sides: 8, hex: STEEL, capTop: false });
    b.pushQuad(0, v(-4.2, h - 1.5, .5), v(-4.2, h + 5, 1.3), v(4.2, h + 5, 1.3), v(4.2, h - 1.5, .5), 0x6f7679, [-ux, 0, -uz]);
    for (let r = 0; r < 4; r++) for (let q = 0; q < 6; q++) { const y0 = h - 1.2 + r * 1.6, o = .62 + r * .2, a0 = -3.8 + q * 1.3; b.pushQuad(GLOW, v(a0, y0, o), v(a0, y0 + 1, o + .12), v(a0 + 1, y0 + 1, o + .12), v(a0 + 1, y0, o), 0xeef1f4, [ux, 0, uz]); }
    for (const a0 of [-4.2, 0, 4.2]) addStrut(d, v(a0, h - 1.5, .5), v(a0, h + 5, 1.3), .12, STEEL);
    addStrut(b, v(0, h - 3, 0), v(0, h + 3, 1), .2, STEEL);
  };
  for (const i of [3, 10, N - 10, N - 3]) { const p = at(i, 37.5, 0); mast(p[0], p[2], 41, -9); }
  for (const t of [-.52, .5]) { const p = pol(t, fence(t) + 23, 0); mast(p[0], p[2], 40, -9); }
  // The ground data is higher under the field than along the street, so the field sits 1.5 m up and the lower rows close up.
  for (const k of [b, d]) for (const { pos } of k.buckets) for (let i = 1; i < pos.length; i += 3) if (pos[i] > -.4 && pos[i] < 7) pos[i] = 7 - (7 - pos[i]) * 5.5 / 7;
  turn(L, 45);
}

function q2(d, pol, u, v, r0, r1) {
  for (let k = 0; k < 3; k++) { const f0 = .12 + k * .3, f1 = f0 + .2, L = f => pol(u + (v - u) * f, r0 + (r1 - r0) * f, 0), a = L(f0), c = L(f1); d.pushQuad(0, [a[0], 1, a[2]], [a[0], 4.4, a[2]], [c[0], 4.4, c[2]], [c[0], 1, c[2]], 0x8e9190, [1, 0, 0]); }
}

