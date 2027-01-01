// Yakcheonsa, Seogwipo: the Daejeokgwangjeon, a three storey temple hall 29.5 m
// high, on its terrace above a front range that carries the
// bell and the drum pavilion. Plans follow the mapped outlines (40.5 x 43 m and
// 58 x 13 m). Tiers, brackets, balustrades and pavilions follow a photograph
// taken from the south-west; storey heights and the other sides are estimated.
// Pivot: middle of the hall, ground there y = G; +Z is south, towards the sea.
import { BOTH, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1996), id = 'jeju-yakcheonsa', G = 14, C = G + .3, F = G + 2.1, TAU = Math.PI * 2, mix = (a, c, t) => a + (c - a) * t;
const tile = 0x54544f, roll = 0x6d6c66, stone = 0xa9a59a, red = 0x7c3830, green = 0x566b54, white = 0xcfcbc2;

// Curved roof with cover tiles as low prisms. From the eaves (X, Z) up to the
// rectangle (x1, z1) at y = top; `ridge` adds a gabled upper part.
function roof({ cx = 0, cz = 0, X, Z, eave, x1, z1, top, ridge = 0, lift = .9, pitch = 1.5, seg = 1, wall, soffit = .5, r = .16 }) {
  const y = (t, k) => mix(eave, top, t ** 1.3) + lift * k ** 4 * (1 - t) ** 1.5;
  const sides = [[X, Z, x1, z1, (u, d) => [cx + u, d, cz], 1, 0], [X, Z, x1, z1, 0, -1, 0], [Z, X, z1, x1, 0, 1, 1], [Z, X, z1, x1, 0, -1, 1]];
  for (const [U, D, u1, d1, , s, side] of sides) {
    const at = (u, t, up = 0) => { const d = mix(D, d1, t), w = mix(U, u1, t), v = y(t, Math.min(1, Math.abs(u) / w)) + up; return side ? [cx + s * d, v, cz - s * u] : [cx + s * u, v, cz + s * d]; };
    const n = Math.round(2 * U / pitch), w = 2 * U / n;
    for (let i = 0; i < n; i++) {
      const a = -U + i * w, e = a + w, m = (a + e) / 2, end = u => Math.min(1, (U - Math.abs(u)) / (U - u1)), ta = end(a), te = end(e), tm = end(m);
      const c = jitter(b, tile, .1), h = jitter(b, roll, .1), k = tm < .3 ? 1 : seg;
      for (let j = 0; j < k; j++) { const p = j / k, q = (j + 1) / k; addQuad(b, at(a, ta * p), at(e, te * p), at(e, te * q), at(a, ta * q), c);
        if (tm > .06) { addQuad(b, at(m - r, tm * p), at(m, tm * p, r * 1.2), at(m, tm * q, r * 1.2), at(m - r, tm * q), h); addQuad(b, at(m, tm * p, r * 1.2), at(m + r, tm * p), at(m + r, tm * q), at(m, tm * q, r * 1.2), shade(roll, .8)); } }
    }
    // Fascia and painted soffit running back to the wall.
    const N = Math.max(4, Math.round(U / 3.6)), W = side ? wall[1] : wall[0], V = side ? wall[0] : wall[1];
    const low = (u, dy) => { const p = at(u, 0); p[1] -= dy; return p; }, inn = u => { const v = u / U * W; return side ? [cx + s * V, eave - soffit, cz - s * v] : [cx + s * v, eave - soffit, cz + s * V]; };
    for (let i = 0; i < N; i++) { const p = mix(-U, U, i / N), q = mix(-U, U, (i + 1) / N); addQuad(b, low(p, .26), low(q, .26), low(q, 0), low(p, 0), 0x4b3a30); addQuad(b, inn(p), inn(q), low(q, .26), low(p, .26), shade(i % 2 ? green : 0x5f3a2c, .95)); }
  }
  const hip = (p, q, w, h, c = 0x4a4a46) => { const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w, o = (v, k, u) => [v[0] + k * nx, v[1] + u, v[2] + k * nz];
    addQuad(b, o(p, 1, -.1), o(q, 1, -.1), o(q, 1, h), o(p, 1, h), 0x62615b); addQuad(b, o(q, -1, -.1), o(p, -1, -.1), o(p, -1, h), o(q, -1, h), 0x62615b); addQuad(b, o(p, 1, h), o(q, 1, h), o(q, -1, h), o(p, -1, h), c); addQuad(b, o(p, -1, -.1), o(p, 1, -.1), o(p, 1, h), o(p, -1, h), c); };
  for (const s of BOTH) for (const k of BOTH) for (let i = 0; i < 2; i++) { const v = t => [cx + s * mix(X, x1, t), y(t, 1) + .05, cz + k * mix(Z, z1, t)]; hip(v(i / 2), v((i + 1) / 2), .2, i ? .32 : .42); }
  if (ridge) {
    const up = t => mix(top, ridge, t ** .92), n = Math.round(2 * x1 / pitch), w = 2 * x1 / n;
    for (const s of BOTH) {
      const at = (u, t, d = 0) => [cx + s * u, up(t) + d, cz + s * z1 * (1 - t)];
      for (let i = 0; i < n; i++) { const a = -x1 + i * w, m = a + w / 2, h = jitter(b, roll, .1); addQuad(b, at(a, 0), at(a + w, 0), at(a + w, 1), at(a, 1), jitter(b, tile, .1)); addQuad(b, at(m - r, 0), at(m, 0, r * 1.2), at(m, 1, r * 1.2), at(m - r, 1), h); addQuad(b, at(m, 0, r * 1.2), at(m + r, 0), at(m + r, 1), at(m, 1, r * 1.2), shade(roll, .8)); }
      const g = cx + s * (x1 - .25), p = [g, top - .3, cz - s * -z1], q = [g, top - .3, cz - s * z1], v = [g, ridge, cz]; addTri(b, p, q, v, 0x6b2f25);
      for (const k of BOTH) hip([cx + s * x1, top, cz + k * z1], [cx + s * x1, ridge, cz], .2, .34);
      const e = cx + s * (x1 - .1); addBox(b, e - .22, e + .22, ridge, ridge + .85, cz - .28, cz + .28, 0x4a4a46, 0);
    }
    hip([cx - x1, ridge, cz], [cx + x1, ridge, cz], .24, .62);
  }
}
// One storey: round columns, painted tie beam, bracket blocks and door leaves.
function storey({ cx = 0, cz = 0, X, Z, y0, y1, nx, nz, r = .3, open = false, head = .9, leaves = 3, lite = false, clear = false }) {
  for (const [side, U, D, n] of [['front', X, Z, nx], ['back', X, Z, nx], ['right', Z, X, nz], ['left', Z, X, nz]]) {
    const f = wallFrame(side, D, side === 'right' || side === 'left' ? cx : cx, cz), w = 2 * U / n, yb = y1 - head;
    for (let i = 0; i < n; i++) { const u = -U + i * w, q = [[-1, i || open ? 0 : -1], [-.62, .8], [.62, .8], [1, 0]]; for (let k = 0; k < 3; k++) for (const o of open ? [1, -1] : [1]) { const [u0, d0] = q[k], [u1, d1] = q[k + 1], P = (v, y, d) => f(u + o * v * r, y, o * d * r); addQuad(b, P(u0, y0, d0), P(u1, y0, d1), P(u1, yb, d1), P(u0, yb, d0), k === 1 ? red : shade(red, .88)); } }
    panel(b, f, -U, U, yb - .42, yb, r * .82, green); addQuad(b, f(-U, yb - .42, -.1), f(U, yb - .42, -.1), f(U, yb - .42, r * .82), f(-U, yb - .42, r * .82), 0x2c4f42); panel(b, f, -U, U, yb, y1, .02, 0x4c4a38);
    for (let i = 0; i < n; i++) { const u = -U + i * w, m = u + w / 2;
      for (const v of [u + .02, m - .02]) for (const [h0, h1, d0, d1, a0, a1] of head > 1.3 ? [[0, .5, .05, .55, .3, .62], [.5, 1, .4, 1.15, .42, .84]] : [[0, 1, .03, .75, .28, .5]]) { const Y = t => mix(yb, y1, t), c = v < m - .1 ? 0x66704f : 0x7b7450; addQuad(b, f(v - a0, Y(h0), d0), f(v + a0, Y(h0), d0), f(v + a1, Y(h1), d1), f(v - a1, Y(h1), d1), h0 ? c : shade(c, .82)); if (h1 === 1) panel(b, f, v - a1 * .9, v + a1 * .9, Y(.86), Y(1), d1 + .02, 0x9b8f68); }
      for (const [k, c] of [[.6, 0xb08a45], [w - .6, 0xb08a45]]) panel(b, f, u + k - .13, u + k + .13, yb - .38, yb - .04, r * .8 + .012, c);
      if (open) continue;
      if (clear) { const t = yb - .42, g = u + r + .15, k = u + w - r - .15; panel(b, f, u + r, u + w - r, y0, t, -.1, red); panel(b, f, g, k, t - .62, t - .1, -.07, white); for (const q of [1, 2, 3]) panel(b, f, mix(g, k, q / 4) - .05, mix(g, k, q / 4) + .05, t - .62, t - .1, -.05, red); continue; }
      const a = u + r, e = u + w - r, l = (e - a) / leaves, top = yb - .42, sill = y0 + (top - y0) * .32; panel(b, f, a - .1, e + .1, y0, top, -.1, 0x4e3123);
      for (let k = 0; k < leaves; k++) { panel(b, f, a + k * l + .07, a + (k + 1) * l - .07, sill, top - .5, -.07, jitter(b, 0xb7a98a, .07)); }
      panel(b, f, a + .1, e - .1, y0 + .15, sill - .14, -.07, jitter(b, 0x7a4c33, .1));
      if (!lite) panel(b, f, a, e, top - .42, top - .08, -.06, 0x9c8f75); if (!lite) panel(b, f, a, e, (sill + top) / 2 - .24, (sill + top) / 2 - .14, -.04, 0x4e3123);
    }
  }
}

// Hall: stylobate, then three storeys that step in.
addBox(b, -18.9, 18.9, G - 5, F - .2, -20.1, 20.1, stone, 0); addBox(b, -19.1, 19.1, F - .2, F, -20.3, 20.3, shade(stone, 1.12), 0);
for (let k = 0; k < 2; k++) for (const [side, U, D] of [['front', 18.9, 20.1], ['back', 18.9, 20.1], ['right', 20.1, 18.9], ['left', 20.1, 18.9]]) for (let i = 0; i < 5; i++) panel(b, wallFrame(side, D), -U + i * U / 2.5 + .04, -U + (i + 1) * U / 2.5 - .04, G - .4 + k * 1.15, G + .7 + k * 1.15, .012, jitter(b, stone, .12));
storey({ X: 16.2, Z: 17.5, y0: F, y1: G + 8.7, nx: 7, nz: 7, r: .4, head: 2 });
roof({ pitch: 1.8, X: 20.2, Z: 21.5, eave: G + 9.3, x1: 14.3, z1: 15.6, top: G + 12.5, wall: [16.2, 17.5], soffit: .6 });
storey({ X: 14.2, Z: 15.5, y0: G + 12.2, y1: G + 15.8, nx: 5, nz: 5, r: .32, head: 1.8, lite: true, clear: true });
roof({ pitch: 1.8, X: 19.6, Z: 20.9, eave: G + 16.2, x1: 11.7, z1: 13, top: G + 19, wall: [14.2, 15.5], lift: 1.1 });
storey({ X: 11.6, Z: 12.9, y0: G + 18.8, y1: G + 21.7, nx: 5, nz: 5, r: .28, head: 1.55, leaves: 3, lite: true, clear: true });
roof({ X: 16.6, Z: 17.9, eave: G + 22, x1: 10.2, z1: 8.4, top: G + 25, ridge: G + 28.5, wall: [11.6, 12.9], lift: 1.5, pitch: 1.75 });
// Name board under the second eaves.
{ const f = wallFrame('front', 15.5); bar(b, f, -2.9, 2.9, G + 13.1, G + 14.8, .5, .72, 0x2c2a28); for (const [p, q, r, s] of [[-3, 3, 14.72, 14.9], [-3, 3, 13, 13.18]]) bar(b, f, p, q, G + r, G + s, .5, .8, 0xa9823c); signText(b, f, '대적광전', 0, G + 13.45, 1.02, { d: .75, hex: 0xc8a659, bucket: 0 }); }
// Steps with carved cheeks, and the granite rail of the stylobate.
const flight = (x, w, z0, y0, y1, n, tread = .36) => { for (let i = 0; i < n; i++) { const h = (y1 - y0) / (n + 1), y = y1 - (i + 1) * h, z = z0 + i * tread, e = z + tread, l = x - w / 2, m = x + w / 2; addQuad(b, [l, y, e], [m, y, e], [m, y, z], [l, y, z], shade(stone, 1.06)); addQuad(b, [l, y - h, e], [m, y - h, e], [m, y, e], [l, y, e], shade(stone, .9)); } for (const s of BOTH) { const u = x + s * (w / 2 + .22), e = z0 + n * tread, q = (z, y) => [[u - .22, y, z], [u + .22, y, z]]; const [a, c] = q(z0, y1 + .5), [d, g] = q(e, y0 + .5); addQuad(b, d, g, c, a, shade(stone, 1.15)); for (const k of BOTH) { const m = u + k * .22, p = [[m, y0 - .5, z0], [m, y0 - .5, e], [m, y0 + .5, e], [m, y1 + .5, z0]]; addQuad(b, ...(k > 0 ? p.reverse() : p), stone); } addQuad(b, [u - .22, y0, e], [u + .22, y0, e], g, d, stone); } };
flight(0, 9, 20.3, C, F, 9); for (const s of BOTH) flight(s * 13.4, 3, 20.3, C, F, 9);
const rail = (p, q) => { const L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(L / 5)), a = t => p.map((v, i) => mix(v, q[i], t)); for (let i = 0; i <= n; i++) { const v = a(i / n); addBox(b, v[0] - .13, v[0] + .13, v[1], v[1] + 1.15, v[2] - .13, v[2] + .13, shade(stone, 1.12), 0); } for (const h of [.5, .92]) addStrut(b, [p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], .09, shade(stone, 1.05), 0); };
for (const s of BOTH) { rail([s * 4.9, F, 20], [s * 11.6, F, 20]); rail([s * 15.2, F, 20], [s * 18.8, F, 20]); rail([s * 18.8, F, 20], [s * 18.8, F, -20]); }

// Court on its terrace, with lawns, a middle path, lanterns, a pagoda and palms.
const Z0 = 20, Z1 = 63.4;
addBox(b, -28.2, 30, 0, C - .02, Z0, Z1, 0x8d897e, 0);
for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) { const x = -28.2 + i * 8.314, z = Z0 + j * 7.233; addQuad(b, [x + .04, C, z + 7.19], [x + 8.27, C, z + 7.19], [x + 8.27, C, z + .04], [x + .04, C, z + .04], jitter(b, i === 3 ? 0xb1ada2 : j > 0 && j < 5 && i > 0 && i < 6 ? 0x77734f : 0x8f7a6c, .06)); }
for (const s of BOTH) { const x = s * 9; for (const [r0, r1, y0, y1, c] of [[.75, .7, 0, .35, 1], [.22, .2, .35, 1.7, .95], [.5, .55, 1.7, 1.95, 1.05], [.36, .36, 1.95, 2.6, .7], [.85, .15, 2.6, 3.15, 1], [.12, .05, 3.15, 3.6, 1]]) addPolyFrustum(b, { cx: x, cz: 31, y0: C + y0, y1: C + y1, r0, r1, sides: 6, hex: shade(stone, c) }); }
{ const P = (w, y0, y1, c = 1) => addBox(b, -17 - w, -17 + w, C + y0, C + y1, 38 - w, 38 + w, shade(stone, c), 0); P(1.7, 0, .5); P(1.25, .5, 1.6, .93); for (let k = 0; k < 5; k++) { const w = 1 - k * .13, y = 1.6 + k * 1.05; P(w * .72, y, y + .68, .95); P(w + .16, y + .68, y + .84, 1.08); addPolyFrustum(b, { cx: -17, cz: 38, y0: C + y + .84, y1: C + y + 1.05, r0: (w + .1) * 1.41, r1: w * .7, sides: 4, phase: TAU / 8, hex: stone }); } P(.12, 6.85, 7.9, .9); }
for (const [x, z, h] of [[-23, 27, 6.4], [24.5, 27, 5.9], [13, 57, 5.6]]) { addPolyFrustum(b, { cx: x, cz: z, y0: C, y1: C + .4, r0: 1.5, r1: 1.5, sides: 8, hex: HUE.basalt }); addPolyFrustum(b, { cx: x, cz: z, y0: C + .3, y1: C + h, r0: .3, r1: .2, sides: 6, hex: 0x6f6252 });
  for (let k = 0; k < 8; k++) { const a = k * 2.4, e = .7 - (k % 3) * .5, L = 2.3, q = (t, w) => [x + Math.cos(a) * L * t - Math.sin(a) * w, C + h + Math.sin(e) * L * t - 1.5 * t * t, z + Math.sin(a) * L * t + Math.cos(a) * w], c = jitter(b, 0x4b5a35, .15); for (const [p, r, w0, w1] of [[0, .55, .12, .42], [.55, 1, .42, .04]]) { const Q = [q(p, w0), q(r, w1), q(r, -w1), q(p, -w0)]; addQuad(b, ...Q, c); addQuad(b, ...Q.reverse(), shade(0x4b5a35, .8)); } } }
// West steps down to the hillside path; rail round the open edges.
for (let i = 0; i < 12; i++) addBox(b, -28.2 - (i + 1) * .4, -28.2 - i * .4, 7, C - (i + 1) * .3, 33, 37, shade(stone, i % 2 ? 1.05 : .93), 0);
rail([-28, C, 21], [-28, C, 32.8]); rail([-28, C, 37.2], [-28, C, 54]); rail([29.8, C, 21], [29.8, C, 54]);

// Front range: two storeys of red columns and wide windows under the court, each
// with a gallery behind a white balustrade, a low tiled roof in the middle and a
// two-storey pavilion on each end (photograph on visitkorea.or.kr).
const M = 8.4, f = wallFrame('front', 67); addBox(b, -28.2, 30, 0, C - .02, Z1, 66.98, 0x8a4a40, 0);
const fence = (g, u0, u1, y, n = Math.max(1, Math.round((u1 - u0) / 1.35))) => { bar(b, g, u0, u1, y, y + .2, -.09, .09, white); bar(b, g, u0, u1, y + .82, y + 1, -.09, .09, white); panel(b, g, u0, u1, y + .2, y + .82, -.02, 0x8a4a40); for (let i = 0; i <= n; i++) { const u = mix(u0 + .09, u1 - .09, i / n); panel(b, g, u - .09, u + .09, y + .2, y + .82, .08, white); } addQuad(b, g(u1, y + .2, -.1), g(u0, y + .2, -.1), g(u0, y + .82, -.1), g(u1, y + .82, -.1), 0xa89b90); };
panel(b, f, -28.2, 30, 0, 3, .03, HUE.basaltLight);
for (let i = 0; i < 13; i++) { const u = -28.2 + i * 4.477 + 2.24, door = i === 6; for (const [y, h] of [[4.4, 2.6], [M + .75, 2.75]]) { const lo = door ? y - .7 : y; panel(b, f, u - 1.55, u + 1.55, lo, y + h, .03, 0xc3beb2); for (let k = 0; k < 4; k++) panel(b, f, u - 1.45 + k * .735, u - 1.45 + k * .735 + .69, lo + .1, y + h - .1, .05, jitter(b, 0x5f7480, .14)); } }
for (const y of [3.35, M]) { addBox(b, -28.6, 30.4, y - .35, y, 66.9, 68.5, y > 5 ? white : HUE.basaltLight, 0, { bottom: true }); }
for (let i = 0; i <= 13; i++) { const u = clampU(-28.2 + i * 4.477); addBox(b, u - .24, u + .24, 0, C - .9, 67.75, 68.2, red, 0, { top: false }); }
function clampU(u) { return Math.min(29.7, Math.max(-27.9, u)); }
bar(b, f, -28.2, 30, M - .95, M - .35, 0, 1.2, 0x6d3a31); bar(b, f, -28.2, 30, C - 1.1, C - .5, 0, 1.2, green);
{ const g = wallFrame('front', 68.35); fence(g, -28.5, -5.4, M, 17); fence(g, 7.2, 30.3, M, 17); }
// White stairs climb from both sides to the middle door of the main floor.
for (const s of BOTH) { const n = 14, X0 = .9 + s * 2.6, run = 8.4, y0 = 3; for (let i = 0; i < n; i++) { const a = X0 + s * run * i / n, c = X0 + s * run * (i + 1) / n, y = M - (M - y0) * (i + 1) / (n + 1); addBox(b, Math.min(a, c), Math.max(a, c), y - .9, y, 68.5, 70.5, i % 2 ? white : shade(white, .92), 0, { bottom: true }); }
  const g = wallFrame('front', 70.5), q = [[X0, M], [X0 + s * run, y0 + .3]], v = [[...q[0], 0], [...q[1], 0], [...q[1], 1], [...q[0], 1]].map(([u, y, h]) => g(u, y + h, .06)); addQuad(b, ...(s > 0 ? v : v.reverse()), white); const w = v.map(p => [p[0], p[1], p[2] - .14]); addQuad(b, ...(s > 0 ? w.reverse() : w), shade(white, .9)); }
addBox(b, -1.75, 3.55, M - .4, M, 68.4, 70.5, white, 0, { bottom: true }); fence(wallFrame('front', 70.45), -1.7, 3.5, M);
signText(b, f, '약천사', .9, C - 1.08, .56, { d: 1.24, hex: 0xc8b98c, bucket: 0 });
roof({ cx: 1.65, cz: 66.2, X: 17, Z: 3, eave: C - .15, x1: 16.9, z1: .1, top: C + 1.25, wall: [16.4, 1.5], lift: .15, pitch: 1.6, seg: 1, soffit: .2 });
for (const [cx, kind] of [[-21.5, 0], [24, 1]]) {
  const cz = 61, h = 4.6, B = 5.85, T2 = C + 3.6; addBox(b, cx - 6, cx + 6, C - 1, C + .1, cz - 6, cz + 6, stone, 0); addBox(b, cx - 6, cx + 6, 0, C - .9, cz - 6.2, Z1 + .02, 0x8d897e, 0);
  // Closed storey with a wide window, then the open bell or drum floor under deep brackets.
  for (const [y, w] of [[C - .1, 7.2], [T2, B]]) { const z1 = y < C + 1 ? 68.3 : cz + B; addBox(b, cx - Math.min(w, 6.3), cx + Math.min(w, 6.3), y - .35, y, cz - B, z1, white, 0, { bottom: true }); for (const side of ['front', 'back', 'left', 'right']) { if (y < C + 1 && side !== 'front') continue; const W = Math.min(w, 6.3), g = side === 'front' ? wallFrame(side, z1 - .1) : wallFrame(side, side === 'back' ? B - .1 : W - .1, cx, cz), o = side === 'front' ? cx : 0, H = side === 'front' || side === 'back' ? W : B; fence(g, o - H, o + H, y, 6); } }
  for (const side of ['front', 'back', 'left', 'right']) {
    const g = wallFrame(side, h, cx, cz); panel(b, g, -h, h, C, T2 - .35, 0, red); bar(b, g, -h - .1, h + .1, T2 - .95, T2 - .35, 0, .3, 0x6d3a31);
    panel(b, g, -2.7, 2.7, C + .5, T2 - 1.05, .03, 0xc3beb2); for (let k = 0; k < 4; k++) panel(b, g, -2.6 + k * 1.32, -2.6 + k * 1.32 + 1.24, C + .6, T2 - 1.15, .05, jitter(b, 0x5f7480, .14)); for (const e of BOTH) bar(b, g, e * 4.3 - .35, e * 4.3 + .35, C, T2 - .4, 0, .35, red);
  }
  storey({ cx, cz, X: h - .1, Z: h - .1, y0: T2, y1: C + 9.4, nx: 2, nz: 2, r: .34, head: 2.2, open: true, lite: true });
  roof({ cx, cz, X: 6.9, Z: 6.9, eave: C + 9.75, x1: 4, z1: 3, top: C + 11.4, ridge: C + 13.2, wall: [4.5, 4.5], lift: .8, pitch: 1.5, seg: 1, soffit: .3, r: .14 });
  if (!kind) { for (const [y0, y1, r0, r1] of [[.5, .75, .8, .78], [.75, 1.7, .78, .7], [1.7, 2.1, .7, .45]]) addPolyFrustum(b, { cx, cz, y0: C + 3.6 + y0, y1: C + 3.6 + y1, r0, r1, sides: 12, hex: 0x55604f }); addStrut(b, [cx, C + 5.6, cz], [cx, C + 7.2, cz], .06, 0x3a3a36, 0); }
  else { for (const s of BOTH) addBox(b, cx - .9, cx + .9, C + 3.6, C + 4.5, cz + s * .6 - .1, cz + s * .6 + .1, 0x5f3a2c, 0); for (const [z0, z1, c] of [[-.85, .85, 0x7f3d2c]]) { const n = 12, r = .85, y = C + 5.1; for (let k = 0; k < n; k++) { const p = k / n * TAU, q = (k + 1) / n * TAU, v = (a, z, m = r) => [cx + Math.cos(a) * m, y + Math.sin(a) * m, cz + z]; addQuad(b, v(p, z1), v(p, z0), v(q, z0), v(q, z1), c); addTri(b, v(0, z1, 0), v(p, z1), v(q, z1), 0xc3b28c); addTri(b, v(0, z0, 0), v(q, z0), v(p, z0), 0xc3b28c); } } }
}
await finishModel(b, id, { quantum: .004, fine: 1, slack: .03 });
