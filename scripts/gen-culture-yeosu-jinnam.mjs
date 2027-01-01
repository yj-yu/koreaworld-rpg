// Jinnam Culture and Arts Hall, Yeosu (1993), beside the Citizens' Hall. The
// front looks west over the car park: pale granite slabs, a deep three storey
// portal with a dark canopy, narrow windows left and right, a cut south-west
// corner and a set-back attic. The plan is the mapped 21.5 by 30.5 m outline.
import { BOTH, GLOW, addBox, addQuad, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1993, [.62, .54, .4]), id = 'culture-yeosu-jinnam';
const G = 2.6, X = 10.7, Z = 15.2, C = 4.5, H = G + 13, T = G + 15.2;
const stone = 0xb7b2ac, trim = 0x9a938b, cope = 0x8fa9a6, dark = 0x2b2f33, glass = 0x36444c, deck = 0x94745a;
// Wall frame from p to q (seen from outside, left to right).
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; const f = (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d]; f.l = l; return f; };
const cut = (r, holes) => { let out = [r]; for (const [a, c, e, g] of holes) out = out.flatMap(([u0, u1, y0, y1]) => a >= u1 || c <= u0 || e >= y1 || g <= y0 ? [[u0, u1, y0, y1]] : [[u0, u1, y0, Math.max(y0, e)], [u0, u1, Math.min(y1, g), y1], [u0, Math.max(u0, a), Math.max(y0, e), Math.min(y1, g)], [Math.min(u1, c), u1, Math.max(y0, e), Math.min(y1, g)]].filter(q => q[1] - q[0] > .01 && q[3] - q[2] > .01)); return out; };
// Granite slabs in stretcher bond round openings [u0, u1, y0, y1, depth, kind].
function wall(f, y0, y1, holes = [], { w = 1.5, h = .75, hex = stone, u0 = 0, u1 = f.l, d = 0 } = {}) {
  const n = Math.round((y1 - y0) / h), k = (y1 - y0) / n;
  for (let j = 0; j < n; j++) for (let u = u0 - (j % 2 ? w / 2 : 0); u < u1 - .01; u += w) { const c = jitter(b, hex, .075); for (const [a, e, p, q] of cut([Math.max(u0, u), Math.min(u1, u + w), y0 + j * k, y0 + (j + 1) * k], holes)) panel(b, f, a, e, p, q, d, c); }
  for (const [a, c, e, g, z = .5, lit = 0, hood = 0] of holes) {
    const D = d - z, side = shade(hex, .8), top = Math.min(y1, g);
    addQuad(b, f(a, e, d), f(a, e, D), f(a, g, D), f(a, g, d), side); addQuad(b, f(c, e, D), f(c, e, d), f(c, g, d), f(c, g, D), side); addQuad(b, f(a, e, d), f(c, e, d), f(c, e, D), f(a, e, D), shade(hex, 1.08)); addQuad(b, f(a, top, D), f(c, top, D), f(c, top, d), f(a, top, d), shade(hex, .6));
    if (lit < 0) continue; const hi = g - hood; if (hood) addQuad(b, f(a, hi, D), f(c, hi, D), f(c, g, d), f(a, g, d), shade(hex, .72));
    panel(b, f, a, c, e, hi, D, dark); const m = Math.max(1, Math.round((c - a) / 1.1)), v = Math.max(1, Math.round((hi - e) / 1.5)), s = (c - a) / m, t = (hi - e) / v;
    for (let i = 0; i < m; i++) for (let j = 0; j < v; j++) panel(b, f, a + i * s + .05, a + (i + 1) * s - .05, e + j * t + .05, e + (j + 1) * t - .05, D + .02, jitter(b, lit && (i * 3 + j) % 4 < lit ? 0x9fb0ae : glass, .2), lit && (i * 3 + j) % 4 < lit ? GLOW : 0);
  }
}
const cop = (f, y, hex = cope) => { bar(b, f, -.08, f.l + .08, y, y + .22, -.5, .1, hex); };

const P = [[-X, Z], [X - C, Z], [X, Z - C], [X, -Z], [-X, -Z]], [F, K, S, B, N] = P.map((p, i) => edge(p, P[(i + 1) % 5]));
// Narrow window columns: ground, first and second floor, small one on top.
const col = (u, base = 0) => [[u - .42, u + .42, G + .9 + base, G + 3.4, .55, 0], [u - .42, u + .42, G + 4.9, G + 7.1, .55, 1, .6], [u - .42, u + .42, G + 8, G + 10.6, .55, 1, .7], [u - .42, u + .42, G + 11.2, G + 11.75, .4, 0]];

// Front: left bay with two window columns, portal, narrow pier at the cut corner.
const p0 = 5.6, p1 = 14.6, L = F.l;
wall(F, G, H, [...col(1.9), ...col(3.8), [p0, p1, G, G + 10.4, 0, -1]]);
{ // Portal: splayed reveals and soffit, three bands of glass and a granite band.
  const D = -2.1, i0 = p0 + .75, i1 = p1 - .75, y = v => G + v, t = y(10.4), s = y(9.4);
  addQuad(b, F(p0, G, 0), F(i0, G, D), F(i0, s, D), F(p0, t, 0), shade(stone, .84)); addQuad(b, F(i1, G, D), F(p1, G, 0), F(p1, t, 0), F(i1, s, D), shade(stone, .92)); addQuad(b, F(i0, s, D), F(i1, s, D), F(p1, t, 0), F(p0, t, 0), shade(stone, .62));
  for (let k = 0; k < 6; k++) panel(b, F, i0 + (k + .5) * (i1 - i0) / 6 - .5, i0 + (k + .5) * (i1 - i0) / 6 + .5, s - .12, s - .05, D + .05, 0xfff0d6, GLOW);
  wall(F, y(5.5), y(7.1), [], { u0: i0, u1: i1, d: D + .12 }); panel(b, F, i0, i1, G, y(5.5), D, dark); panel(b, F, i0, i1, y(7.1), s, D, dark);
  for (let k = 0; k < 6; k++) { const w = (i1 - i0) / 6; panel(b, F, i0 + k * w + .05, i0 + (k + 1) * w - .05, y(7.2), s - .05, D + .02, jitter(b, 0x8fa0a2, .12), k % 3 ? GLOW : 0); }
  for (let k = 0; k < 8; k++) { const w = (i1 - i0) / 8; panel(b, F, i0 + k * w + .05, i0 + (k + 1) * w - .05, y(4), y(5.42), D + .02, jitter(b, glass, .2)); }
  for (const [a, c] of [[i0, i0 + 1], [i1 - 1, i1]]) for (let k = 0; k < 2; k++) panel(b, F, a + .06, c - .06, y(.35 + k * 1.75), y(2 + k * 1.75), D + .02, jitter(b, glass, .2));
  // Glazed lobby box with blue floor band, under the dark steel canopy.
  const e = i0 + 1.1, g = i1 - 1.1, dw = (g - e) / 5; bar(b, F, e, g, G, y(2.95), D, D + .5, 0x596a70); for (let k = 0; k < 5; k++) { panel(b, F, e + k * dw + .05, e + (k + 1) * dw - .05, y(.32), y(2.3), D + .52, jitter(b, 0x73898f, .1), k > 0 && k < 4 ? GLOW : 0); panel(b, F, e + k * dw + .05, e + (k + 1) * dw - .05, y(2.38), y(2.88), D + .52, jitter(b, 0x586a72, .1)); panel(b, F, e + k * dw + .05, e + (k + 1) * dw - .05, y(.05), y(.3), D + .52, 0x3b6f94); if (k > 0 && k < 4) for (const q of [.42, .58]) bar(b, F, e + (k + q) * dw - .02, e + (k + q) * dw + .02, y(.9), y(1.6), D + .52, D + .6, 0xb9bdbb); }
  bar(b, F, i0 + .75, i1 - .75, y(3), y(3.85), D, 1.1, 0x34363c); for (let k = 1; k < 7; k++) bar(b, F, i0 + .75, i1 - .75, y(3) + k * .12, y(3.02) + k * .12, 1.1, 1.13, 0x4a4d54); for (let k = 0; k < 4; k++) addQuad(b, F(i0 + 1.6 + k * 1.6, y(2.99), .2), F(i0 + 2 + k * 1.6, y(2.99), .2), F(i0 + 2 + k * 1.6, y(2.99), .6), F(i0 + 1.6 + k * 1.6, y(2.99), .6), 0xffedc8, GLOW);
  for (const q of [i0 + .8, i1 - 1.25]) bar(b, F, q, q + .45, G, y(3), .3, 1, 0x34363c);
  // Gilded letters on the parapet, over the portal.
  signText(b, F, '진남문예회관', (p0 + p1) / 2, y(11.25), 1.12, { d: .09, hex: 0xb58f3c, w: .17, gap: .55 });
  bar(b, F, 4.55, 5.1, y(1.9), y(2.9), .02, .07, 0xa93c34); panel(b, F, 4.6, 5.05, y(2.9), y(3.3), .07, 0xd4d6d2);
}
wall(K, G, H, [...col(2), ...col(4)]); { // stone with the hall's record at the corner
  addBox(b, 4.6, 6.2, G, G + .3, Z + .5, Z + 1.3, 0x6b6964); addBox(b, 4.75, 6.05, G + .3, G + 1.2, Z + .7, Z + 1.05, 0x2f3135); panel(b, edge([4.75, Z + 1.06], [6.05, Z + 1.06]), .12, 1.18, G + .72, G + .82, 0, 0x99958a); panel(b, edge([4.75, Z + 1.06], [6.05, Z + 1.06]), .25, 1.05, G + .5, G + .58, 0, 0x99958a); }
// South: a shaded slot, then three tall recesses between granite blades.
wall(S, 0, H, [[1, 3.4, G + 9.2, G + 11.6, 1.2, 1], ...[6.2, 12.2, 18.2].map(u => [u, u + 3.4, G + 2.2, H - .75, 2, 1])]);
for (const u of [7.9, 13.9, 19.9]) { bar(b, S, u - .07, u + .07, G + 2.2, H - .8, -2, -1.8, trim); for (const y of [6.4, 10]) bar(b, S, u - 1.7, u + 1.7, G + y, G + y + .8, -2, -1.75, stone); }
// East end to the street and north side to the Citizens' Hall: plain window bands.
wall(B, 0, H, [2.2, 8.6, 15].flatMap(u => [4.6, 8.4].map(y => [u, u + 4.2, G + y, G + y + 2, .35, 1])).concat([[9.6, 11.9, G + .8, G + 3.2, .4, -1]])); panel(b, B, 9.6, 11.9, G + .8, G + 3.2, -.38, 0x6f787a); panel(b, B, 10.72, 10.78, G + .8, G + 3.2, -.36, dark); bar(b, B, 9.2, 12.3, G + 3.35, G + 3.5, 0, 1.1, 0x5b6063);
wall(N, 0, H, [3, 9, 15, 21, 27].flatMap(u => [4.9, 8.7].map(y => [u - .9, u + .9, G + y, G + y + 1.5, .3, 0])));
for (const u of [6, 24]) bar(b, N, u - .07, u + .07, G, H, .02, .16, 0x8c8f8e);
for (const f of [F, K, S, B, N]) { cop(f, H); bar(b, f, 0, f.l, 0, G + .32, 0, .06, trim); }
// Set-back attic with its own cut corner; tan decks inside parapets.
{ const z = 11.6, c = 3.2, Q = [[-X + 2.2, z], [X - c, z], [X, z - c], [X, -Z], [-X + 2.2, -Z]], q = Q.map((p, i) => edge(p, Q[(i + 1) % 5])), R = (d, y, hex) => { const o = [[-X + 2.2 + d, z - d], [X - c - d * .4, z - d], [X - d, z - c - d * .4], [X - d, -Z + d], [-X + 2.2 + d, -Z + d]].map(([x, v]) => [x, y, v]); addTri(b, o[0], o[1], o[2], hex); addTri(b, o[0], o[2], o[3], hex); addTri(b, o[0], o[3], o[4], hex); };
  const dk = P.map(([x, v]) => [x * .985, H - .55, v * .985]); addTri(b, dk[0], dk[1], dk[2], deck); addTri(b, dk[0], dk[2], dk[3], deck); addTri(b, dk[0], dk[3], dk[4], deck); for (const f of [F, K, S, B, N]) { const v = u => f(u, H - .6, -.5), w = u => f(u, H + .02, -.5); addQuad(b, v(f.l), v(0), w(0), w(f.l), shade(stone, .85)); }
  q.forEach((f, i) => { wall(f, i === 2 ? H + .2 : H - .55, T, [], { h: .82 }); cop(f, T); const v = u => f(u, T - .7, -.5), w = u => f(u, T + .02, -.5); addQuad(b, v(f.l), v(0), w(0), w(f.l), shade(stone, .85)); if (i < 3) handrail(b, [f(.2, T + .2, -.25), f(f.l - .2, T + .2, -.25)], { h: .55, step: 2.6, rails: 2, r: .022 }); });
  R(.1, T - .65, deck); handrail(b, [F(.3, H + .2, -.25), F(L - .2, H + .2, -.25)], { h: .55, step: 2.4, rails: 2, r: .022 });
  // The two sunk decks are split by a wide pale upstand; plant and stair head.
  addBox(b, -X + 2.3, X - .3, T - .65, T + .1, 1.2, 2.4, stone); addBox(b, -5.6, -1.6, T - .65, T + 1.9, -12, -8, stone); addBox(b, -5.8, -1.4, T + 1.9, T + 2.1, -12.2, -7.8, cope); for (const v of [-6, -3.4]) { addBox(b, 3, 5, T - .5, T + .8, v - .8, v + .8, 0x9aa0a0); addBox(b, 3.4, 4.6, T + .8, T + .9, v - .5, v + .5, dark); }
  for (let k = 0; k < 2; k++) { const y = T - .3, x = -6 + k * 4.6; addQuad(b, [x, y, 9.6], [x + 4, y, 9.6], [x + 4, y + 1.5, 6.8], [x, y + 1.5, 6.8], 0x2c3d52); addQuad(b, [x + 4, y, 9.58], [x, y, 9.58], [x, y + 1.5, 6.78], [x + 4, y + 1.5, 6.78], 0x8b9090); } }
// Forecourt slab with steps down to the car park, side rails.
{ const z0 = Z, z1 = Z + 3.4; addBox(b, -X, X - C + .4, 0, G, z0 - .1, z1, trim); addQuad(b, [-5.1, G + .01, z0], [-5.1, G + .01, z0 - 2.1], [3.9, G + .01, z0 - 2.1], [3.9, G + .01, z0], 0x8f8a83); for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { const x = -X + i * 1.9; addQuad(b, [x + .02, G + .012, z0 + (j + 1) * 1.7 - .02], [x + 1.88, G + .012, z0 + (j + 1) * 1.7 - .02], [x + 1.88, G + .012, z0 + j * 1.7 + .02], [x + .02, G + .012, z0 + j * 1.7 + .02], jitter(b, 0xa39d94, .08)); }
  for (let k = 0; k < 8; k++) addBox(b, -6, 5, 0, G - (k + 1) * .17, z1 + k * .33, z1 + (k + 1) * .33, k % 2 ? 0xa7a19a : 0x9a948c); for (const x of [-6, 5]) handrail(b, [[x, G, z1], [x, G - 1.36, z1 + 2.64]], { h: .95, step: 1.3, rails: 2 }); handrail(b, [[-X + .1, G, z0 + .1], [-X + .1, G, z1 - .1], [-6.1, G, z1 - .1]], { h: 1, step: .9, rails: 3, r: .022 }); }
await finishModel(b, id, { indoors: 3, fine: 1 });
