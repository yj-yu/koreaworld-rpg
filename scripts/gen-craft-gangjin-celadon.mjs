// Goryeo Celadon Museum, Sadang-ri, Gangjin (opened 1997, exhibition rooms on two floors).
// Seen from above and in one public photograph of the front: a long green metal vault with a lower half vault in front of it, a low hall with a
// dark green roof, and a short cross vault whose arched gable is faced with celadon tiles and carries the outline of a plain vase. The entrance
// stands beside it behind a dark stone canopy. The 45.5 m by 37 m outline and bearing are mapped; storey heights are scaled from the photograph.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(918), id = 'craft-gangjin-celadon', G = 1.5, F = G + .75; // ground and floor
const X0 = -22.9, X1 = 23.6, ZB = -22.6, ZM = -6.7, ZF = 12.2;
const stone = 0xb9ae9a, pale = 0xccc4b3, dark = 0x44474a, green = 0x5d9384, deep = 0x2f5a52, seam = 0x79a99a, bronze = 0x4b3d34, glaze = 0x6f9c86;
const mix = (a, c, t) => a + (c - a) * t;
// Stone facing with open joints, leaving out window ranges.
function slabs(f, u0, u1, y0, y1, w = 1.8, h = .9, holes = []) {
  const n = Math.max(1, Math.round((u1 - u0) / w)), m = Math.max(1, Math.round((y1 - y0) / h)), W = (u1 - u0) / n, H = (y1 - y0) / m; panel(b, f, u0, u1, y0, y1, 0, shade(stone, .55));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = u0 + i * W, y = y0 + j * H; if (holes.some(([p, q, r, s]) => a + W * .5 > p && a + W * .5 < q && y + H * .5 > r && y + H * .5 < s)) continue; panel(b, f, a + .015, a + W - .015, y + .015, y + H - .015, .02, jitter(b, stone, .06)); }
}
const glassRow = (f, u0, u1, y0, y1, w, lit = .4) => { const n = Math.max(1, Math.round((u1 - u0) / w)), W = (u1 - u0) / n; for (let i = 0; i < n; i++) { const on = b.rng() < lit; panel(b, f, u0 + i * W, u0 + (i + 1) * W, y0, y1, .03, on ? 0xb5a27c : jitter(b, 0x40585c, .16), on ? GLOW : 0); bar(b, f, u0 + i * W - .04, u0 + i * W + .04, y0, y1, .03, .11, dark); } bar(b, f, u0 - .1, u1 + .1, y1, y1 + .14, 0, .18, pale); bar(b, f, u0 - .1, u1 + .1, y0 - .14, y0, 0, .18, pale); };
// Metal roof bent along a profile [z, y], with standing seams.
function metal(prof, x0, x1, hex, sh, w = 1.15) {
  const n = Math.round((x1 - x0) / w), W = (x1 - x0) / n; for (let k = 0; k < prof.length - 1; k++) { const [z0, y0] = prof[k], [z1, y1] = prof[k + 1], m = 6;
    for (let i = 0; i < m; i++) { const a = mix(x0, x1, i / m), c = mix(x0, x1, (i + 1) / m); addQuad(b, [a, y1, z1], [c, y1, z1], [c, y0, z0], [a, y0, z0], jitter(b, hex, .07)); }
    for (let i = 0; i <= n; i++) { const x = x0 + i * W, r = .035, h = .09; addQuad(b, [x - r, y1, z1], [x, y1 + h, z1], [x, y0 + h, z0], [x - r, y0, z0], sh); addQuad(b, [x, y1 + h, z1], [x + r, y1, z1], [x + r, y0, z0], [x, y0 + h, z0], sh); } }
}
const arc = (z0, z1, y0, y1, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n), s0 = Math.cos(a0), s1 = Math.cos(a1); return [mix(z0, z1, (Math.cos(a) - s0) / (s1 - s0)), y0 + (y1 - y0) * (Math.sin(a) - Math.min(Math.sin(a0), Math.sin(a1))) / (1 - Math.min(Math.sin(a0), Math.sin(a1)))]; });

// Main body: exhibition halls under the long vault.
const E1 = G + 10.4, TOP = G + 13.3, zc = -14.4, front = z => wallFrame('front', z), wallH = G + 6.2;
addBox(b, X0 + .1, X1 - .1, 0, E1, ZB + .1, ZM - .1, 0x6f6a5f);
const back = wallFrame('back', -ZB); slabs(back, -X1, -X0, 0, E1, 2.9, 1.5); for (let i = 0; i < 6; i++) glassRow(back, -20 + i * 7.2, -16.6 + i * 7.2, G + 7.4, G + 8.6, 1.7, .3);
bar(b, back, 8, 10, G + .6, G + 2.9, 0, .12, 0x6b7375); steps(b, { u: -9, w: 2.4, edge: ZB, y0: G, y1: G + .6, n: 3, dir: 'z-', base: 0 });
const big = arc(ZB - .7, ZM + .5, E1, TOP, Math.PI * .84, Math.PI * .16, 8); metal(big, X0 - .5, X1 + .5, green, seam);
for (const s of BOTH) { const x = s < 0 ? X0 : X1, f = wallFrame(s < 0 ? 'left' : 'right', Math.abs(x)); slabs(f, s < 0 ? ZB : -ZM, s < 0 ? ZM : -ZB, 0, E1, 2.3, 1.3);
  for (let k = 0; k < 8; k++) { const [z0, y0] = big[k], [z1, y1] = big[k + 1], e = x + s * .5; for (const X of [x + s * .02, e]) { const h = X === e ? .42 : 9, lo = X === e ? [y0 - .42, y1 - .42] : [E1 - .1, E1 - .1], q = [[X, lo[0], z0], [X, lo[1], z1], [X, y1, z1], [X, y0, z0]]; addQuad(b, ...(s < 0 ? q : q.reverse()), h < 1 ? bronze : stone); } } }
for (const z of [ZB - .7, ZM + .5]) addBox(b, X0 - .5, X1 + .5, E1 - .3, E1 + .02, z - .1, z + .1, bronze, 0, { bottom: true });
addBox(b, X0 - .4, X1 + .4, E1 - .3, E1 - .24, ZB - .6, ZB, 0x8b867a, 0, { bottom: true });
for (let i = 0; i < 7; i++) addPolyFrustum(b, { cx: -19 + i * 6.4, cz: zc, y0: TOP - .1, y1: TOP + .45, r0: .3, r1: .3, sides: 8, hex: 0xb3c2bb }); // vents along the ridge

// Half vault in front, with a clerestory under its eave; the east third stays a plain upper wall.
const XH = 8.8, E2 = G + 7.6, half = arc(ZM, .9, E2, G + 10, Math.PI / 2, Math.PI * .12, 6); metal(half, X0 - .3, XH, green, seam);
addBox(b, X0 + .15, XH - .15, 0, E2 - .1, ZM, .35, 0x6f6a5f); addBox(b, X0 - .3, XH, E2 - .28, E2 + .03, .75, .98, bronze, 0, { bottom: true });
{ const f = front(.35); panel(b, f, X0 + .1, XH - .1, wallH - .4, E2, .01, pale); glassRow(f, X0 + .6, XH - .5, G + 6.35, G + 7.2, 1.5, .5); }
for (const s of BOTH) { const x = s < 0 ? X0 - .3 : XH; for (let k = 0; k < 6; k++) { const [z0, y0] = half[k], [z1, y1] = half[k + 1], q = [[x, E2 - .28, z0], [x, E2 - .28, z1], [x, y1, z1], [x, y0, z0]]; addQuad(b, ...(s < 0 ? q : q.reverse()), stone); } }
{ const f = front(ZM); slabs(f, XH, X1, wallH - .3, E1, 2.1, 1.05, [[11, 21, G + 7.2, G + 9.2]]); glassRow(f, 11, 21.2, G + 7.3, G + 9.1, 1.7, .4); bar(b, f, XH, X1, wallH + .05, wallH + .35, 0, 2.4, pale); }
{ const f = wallFrame('left', -X0); slabs(f, ZM, .35, 0, E2 - .1, 2.3, 1.3); const r = wallFrame('right', XH - .15); slabs(r, -.35, -ZM, wallH - .3, E2, 2.3, 1); }

// Low hall with a dark green roof falling to the front.
const low = [[-6.6, wallH + .02], [3, wallH + .1], [8, wallH - .15], [ZF + .25, G + 5.45]]; metal(low.map(([z, y]) => [Math.max(z, z), y]), X0, X1, deep, 0x44736a, 1.55);
addBox(b, X0 + .1, X1 - .1, 0, G + 5.2, .3, ZF - .1, 0x6f6a5f);
{ const f = front(ZF); slabs(f, 3.6, X1, 0, G + 5.1, 1.55, .85, [[4, 22.6, G + 3.55, G + 4.75]]); glassRow(f, 4.3, 22.3, G + 3.5, G + 4.7, 1.8, .45); bar(b, f, 3.4, X1 + .1, G + 5.1, G + 5.45, -.1, .3, bronze); slabs(f, X0, -18.8, 0, G + 5.1, 1.6, .85);
  for (const s of BOTH) { const r = wallFrame(s > 0 ? 'right' : 'left', s > 0 ? X1 : -X0), a = s > 0 ? -ZF : .3, c = s > 0 ? -ZM + .1 : ZF; slabs(r, a, c, 0, G + 5.2, 2, .9); for (let i = 0; i < 3; i++) glassRow(r, mix(a, c, .14 + i * .28), mix(a, c, .14 + i * .28) + 2.6, G + 2.2, G + 4, 1.3, .4); } }
// Pale stone towers over the low roof; the east one carries a small glass pyramid.
for (const [x, z, w, d, h] of [[-20.6, 8.6, 1.9, 2.3, 6.9], [-4.2, 9.2, .95, 1.4, 6.9], [16.2, 8.9, 2.2, 2.5, 6.8]]) { addBox(b, x - w, x + w, G + 4, G + h, z - d, z + d, stone); addBox(b, x - w - .12, x + w + .12, G + h, G + h + .22, z - d - .12, z + d + .12, pale, 0, { bottom: true }); }
{ const [x, z, y] = [16.2, 8.9, G + 7.02], q = [[-1.8, 2], [1.8, 2], [1.8, -2], [-1.8, -2]]; for (let i = 0; i < 4; i++) { const p = q[i], r = q[(i + 1) % 4], t = [x, y + 2, z]; addQuad(b, [x + p[0], y, z + p[1]], [x + r[0], y, z + r[1]], t, t, jitter(b, 0x5d8790, .1)); addStrut(b, [x + p[0], y, z + p[1]], t, .06, 0xd4d8d4); addStrut(b, [x + p[0], y + .03, z + p[1]], [x + r[0], y + .03, z + r[1]], .06, 0xd4d8d4); } }

// Cross vault with the tiled gable.
const cx = -11.9, R = 6.75, Z2 = 17.4, S = G + 4.9, H = 3.2, K = 14, P = (t, r = 0) => { const a = Math.PI * (.06 + .88 * t); return [cx - Math.cos(a) / Math.cos(Math.PI * .06) * (R + r), S + (Math.sin(a) - Math.sin(Math.PI * .06)) / (1 - Math.sin(Math.PI * .06)) * H + r]; };
for (const s of BOTH) { const x = cx + s * (R - .35), f = wallFrame(s > 0 ? 'right' : 'left', 0, x); slabs(f, s > 0 ? -Z2 + .5 : 2, s > 0 ? -2 : Z2 - .5, 0, S + .1, 1.7, .9); }
for (let k = 0; k < K; k++) { const [x0, y0] = P(k / K, .12), [x1, y1] = P((k + 1) / K, .12), z0 = 1.2, z1 = Z2 + .55; for (let j = 0; j < 3; j++) addQuad(b, [x0, y0, mix(z0, z1, (j + 1) / 3)], [x1, y1, mix(z0, z1, (j + 1) / 3)], [x1, y1, mix(z0, z1, j / 3)], [x0, y0, mix(z0, z1, j / 3)], jitter(b, 0x3c6a68, .08));
  const [a0, b0] = P(k / K, .2), [a1, b1] = P(k / K, .12); if (k) { addQuad(b, [a1 - .05, b1, z1], [a0, b0 + .02, z1], [a0, b0 + .02, z0], [a1 - .05, b1, z0], 0x5a8883); addQuad(b, [a0, b0 + .02, z1], [a1 + .05, b1, z1], [a1 + .05, b1, z0], [a0, b0 + .02, z0], 0x5a8883); }
  const [i0, j0] = P(k / K, -.62), [i1, j1] = P((k + 1) / K, -.62), [o0, q0] = P(k / K, .16), [o1, q1] = P((k + 1) / K, .16); addQuad(b, [i0, j0, z1], [i1, j1, z1], [o1, q1, z1], [o0, q0, z1], bronze); addQuad(b, [i1, j1, z1], [i0, j0, z1], [i0, j0, Z2 - .1], [i1, j1, Z2 - .1], shade(bronze, .7));
  addQuad(b, [i1, j1, z0], [i0, j0, z0], [o0, q0, z0], [o1, q1, z0], bronze); }
{ const f = wallFrame('front', Z2, cx), U = R - 1.15, gy = G + .15, hAt = u => { let best = S; for (let k = 0; k < 60; k++) { const [x, y] = P(k / 60, -.5), [x2, y2] = P((k + 1) / 60, -.5); if (cx + u >= x && cx + u <= x2) best = mix(y, y2, (cx + u - x) / (x2 - x)); } return best; };
  const nx = 13, w = 2 * U / nx, h = .84; // celadon tiles, cut to the arch
  for (let i = 0; i < nx; i++) { const a = -U + i * w, c = a + w; addQuad(b, f(a, gy, 0), f(c, gy, 0), f(c, hAt(c), 0), f(a, hAt(a), 0), 0x4f6f61); for (let j = 0; j < 10; j++) { const y = gy + j * h; if (y > Math.max(hAt(a), hAt(c)) - .15) break; const t = u => Math.min(y + h - .02, hAt(u) - .02); if (t(a) < y + .05 || t(c) < y + .05) continue; addQuad(b, f(a + .02, y + .02, .025), f(c - .02, y + .02, .025), f(c - .02, t(c), .025), f(a + .02, t(a), .025), jitter(b, glaze, .13)); } }
  // Outline of a plain vase: small mouth, wide shoulder, narrow foot.
  const v = [[.62, 0], [.6, .5], [.72, 1.6], [1.02, 2.9], [1.38, 4], [1.46, 4.6], [1.22, 5.1], [.62, 5.4], [.36, 5.6], [.36, 5.85], [.62, 6]], y0 = gy + .55, line = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * .035, (q[0] - p[0]) / l * .035]; addQuad(b, f(p[0] + n[0], p[1] + n[1], .045), f(p[0] - n[0], p[1] - n[1], .045), f(q[0] - n[0], q[1] - n[1], .045), f(q[0] + n[0], q[1] + n[1], .045), 0xd9e0d2); };
  for (const s of BOTH) for (let i = 1; i < v.length; i++) line([s * v[i - 1][0], y0 + v[i - 1][1]], s > 0 ? [v[i][0], y0 + v[i][1]] : [-v[i][0], y0 + v[i][1]]); line([-.62, y0], [.62, y0]); line([-.62, y0 + 6], [.62, y0 + 6]);
  for (const s of BOTH) { bar(b, f, s * (R - .62) - .62, s * (R - .62) + .62, 0, S - .1, -.6, .22, pale); for (let k = 1; k < 5; k++) panel(b, f, s * (R - .62) - .62, s * (R - .62) + .62, G + k, G + k + .04, .235, shade(pale, .7)); }
  bar(b, f, -U, U, 0, gy + .02, 0, .35, 0x8f887b); }

// The ground climbs to the east along the front.
const gr = x => x < 0 ? .03 * x : Math.min(.85, .062 * x);

// Entrance beside the cross vault: dark stone canopy with the name, glazed screen, steps and planters.
{ const c = -1, f = wallFrame('front', ZF, c), w = 3.9; addBox(b, c - 4.4, c + 4.6, 0, F, ZF - .2, ZF + 1.9, 0x8e887d);
  panel(b, f, -4.3, 4.6, F, G + 5.1, .01, 0x55585a); glassRow(f, -4.1, 4.4, F + .05, F + 3.6, 1.06, .7); panel(b, f, -4.1, 4.4, F + 2.45, F + 2.55, .12, dark);
  for (const s of BOTH) { bar(b, f, s * 1.15 - .62, s * 1.15 + .62, F, F + 2.45, .05, .14, 0xc9ccc8); panel(b, f, s * 1.15 - .52, s * 1.15 + .52, F + .1, F + 2.35, .15, 0x9db0aa, GLOW); addStrut(b, f(s * .72, F + .9, .22), f(s * .72, F + 1.6, .22), .03, dark); }
  for (const s of BOTH) bar(b, f, s * 3.3 - .45, s * 3.3 + .45, G - .2, F + 3.2, 1.1, 2, 0x5a5c5c); addBox(b, c - w - .3, c + w + .3, F + 3.2, F + 4.25, ZF, ZF + 2.4, 0x515454, 0, { bottom: true });
  const n = wallFrame('front', ZF + 2.4, c); panel(b, n, -w - .1, w + .1, F + 3.3, F + 4.15, .015, 0x66696a); signText(b, n, '고려청자박물관', 0, F + 3.44, .58, { d: .04, hex: 0xe4e0d0, bucket: GLOW, w: .12, gap: .32 });
  for (const u of [-1.6, 1.6]) addBox(b, c + u - .5, c + u + .5, F + 3.14, F + 3.21, ZF + 1, ZF + 1.3, 0xfaedc8, GLOW, { bottom: true });
  steps(b, { u: c, w: 5.6, edge: ZF + 1.9, y0: G, y1: F, n: 4, tread: .36, dir: 'z+', base: 0 });
  for (const [x, z, l, d] of [[4.6, 14.6, 2.6, 1], [-4.75, 16.3, .9, 1.6]]) { addBox(b, x - l / 2, x + l / 2, 0, G + .85 + Math.max(0, gr(x)), z - d / 2, z + d / 2, 0xbdb4a2); addPolyFrustum(b, { cx: x, cz: z, y0: G + .8, y1: G + 1.4 + gr(x), r0: Math.min(l, d) * .62, r1: .35, sides: 7, hex: 0x4c5a35 }); }
  for (const s of BOTH) for (let k = 0; k < 4; k++) { const x = c + s * 3.05, z = ZF + 2.1 + k * .45, y = G + .7 - k * .15; addPolyFrustum(b, { cx: x, cz: z, y0: y - .5, y1: y + .12, r0: .16, r1: .2, sides: 6, hex: 0x8a4b33 }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .1, y1: y + .4, r0: .24, r1: .1, sides: 6, hex: jitter(b, 0xa8583a, .15) }); } }
// Clipped hedges in front of the gable and the hall wall, sign boards and the red brick court edge.
const hedge = (x0, x1, z0, z1) => { const n = Math.round((x1 - x0) / 1.7), W = (x1 - x0) / n; for (let i = 0; i < n; i++) { const h = .72 + gr(x0 + i * W) + b.rng() * .16; addBox(b, x0 + i * W + .02, x0 + (i + 1) * W - .02, .5, G + h, z0 + b.rng() * .12, z1 - b.rng() * .12, jitter(b, 0x46532f, .16)); } };
hedge(-19.5, -5.4, 18.1, 19.2); hedge(6.4, 23.4, 13.4, 14.5);
for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = -5 + i * 3.1, z = 15 + j * 2.4; const y = v => G + .06 + gr(v); addQuad(b, [x, y(x), z + 2.4], [x + 3.1, y(x + 3.1), z + 2.4], [x + 3.1, y(x + 3.1), z], [x, y(x), z], jitter(b, 0x7f4a40, .08)); }
{ const f = wallFrame('front', 15.4, 8.6); addBox(b, 7.7, 9.5, 0, G + .8, 15, 15.4, 0x8a8275); bar(b, f, -.8, .8, G + .8, G + 2.6, -.3, 0, 0x5c564c); for (let k = 0; k < 5; k++) panel(b, f, -.6, .6 - (k % 2) * .25, G + 1.2 + k * .2, G + 1.24 + k * .2, .01, 0xcac3b0); addStrut(b, [-13, G - .4, 19.6], [-13, G + 1.2, 19.6], .05, 0x4a3324); addStrut(b, [-11.6, G - .4, 19.6], [-11.6, G + 1.2, 19.6], .05, 0x4a3324); addBox(b, -13.2, -11.4, G + .75, G + 1.35, 19.56, 19.66, 0x5d3a26); }
await finishModel(b, id, { fine: 1 });
