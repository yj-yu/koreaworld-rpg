// Gyodong Market, Yeosu: one house of the fish market with its covered walk by the lane.
// Published: a fish market by day (raw and dried fish, vegetables, fruit, herbs), cart bars in
// the evening, an arcade over the shops and more open pitches than shops. The outline follows
// the mapped house. Storeys, facade, canopy, trades and colours are estimates. Real ground is y = 1.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(59734, [.72, .62, .46]), id = 'yeosu-gyodong-market', G = 1, F = G + .12;
const X = 7.3, ZB = -3.9, ZF = 1.1, ZS = 3.78, HD = F + 2.95, TOP = 11, N = 4, W = 2 * X / N, DEEP = 1.5;
const steel = 0x8f9695, dark = 0x3b4042, cream = 0xf0e8d2, tile = 0xb3ab99;
const f = wallFrame('front', ZF), back = wallFrame('back', -ZB), kerb = wallFrame('front', 2.75);
const box = (g, u, y, w, h, d0, d1, hex, k) => bar(b, g, u - w / 2, u + w / 2, y, y + h, d0, d1, hex, k);
const drum = (g, u, d, y0, y1, r0, r1, hex, sides = 10, k = 0) => { const p = g(u, 0, d); addPolyFrustum(b, { cx: p[0], cz: p[2], y0, y1, r0, r1, sides, hex, bucket: k }); };
const both = (q, hex, k = 0, under = hex) => { addQuad(b, ...q, hex, k); addQuad(b, ...q.slice().reverse().map(v => [v[0], v[1] - .02, v[2]]), under, k); };
const text = (g, s, u, y, size, o) => signText(b, g, s, u, y, size, { gap: .2, hex: cream, ...o });

// The lane falls to the right: every part made after lot(i) is moved to the level of that plot.
const FALL = [.36, .1, -.16, -.4], done = b.buckets.map(() => 0); let level = 0;
const lot = i => { b.buckets.forEach((k, j) => { for (let p = done[j] + 1; p < k.pos.length; p += 3) k.pos[p] += level; done[j] = k.pos.length; }); level = i === undefined ? 0 : FALL[i]; };
addBox(b, -X, X, 0, F - .02, ZB, ZF - DEEP, 0x716d66);
for (let i = 0; i < N; i++) { const x0 = -X + i * W, x1 = x0 + W; lot(i); addBox(b, x0, x1, -FALL[i], F - .02, ZF - DEEP, ZF, 0x716d66); addBox(b, x0, x1, -FALL[i], G - .02, ZF, ZS, 0x66635e);
  paving(b, x0, x1, ZF, ZS - .2, G + .03, { size: .74, hex: 0x7f7c75 }); addBox(b, x0, x1, G - .1, G + .05, ZS - .2, ZS, 0x9d978b); }
lot();
function courses(g, u0, u1, y0, y1, w, h, hex, amt = .12, d = .012, gap = .018, skip = null) {
  const n = Math.max(1, Math.round((y1 - y0) / h)), H = (y1 - y0) / n;
  for (let j = 0; j < n; j++) for (let u = u0; u < u1 - .02; u += w) { const q = Math.min(u1, u + w), y = y0 + j * H; if (q - u > .05 && !skip?.((u + q) / 2, y + H / 2)) panel(b, g, u + gap / 2, q - gap / 2, y + gap / 2, y + H - gap / 2, d, jitter(b, hex, amt)); }
}
function sash(g, u, y, w, h, { cols = 3, lit = 0, frame = 0xb9b9b1 } = {}) {
  for (let i = 0; i < cols; i++) { const p = u - w / 2 + i * w / cols, on = (lit >> i) & 1; panel(b, g, p, p + w / cols, y, y + h, .03, on ? 0xb39c6c : jitter(b, 0x40555f, .15), on ? GLOW : 0); box(g, p, y, .06, h, .02, .09, frame); }
  box(g, u + w / 2, y, .06, h, .02, .09, frame); for (const q of [y, y + h * .68, y + h - .05]) box(g, u, q, w, .055, .02, .085, frame); box(g, u, y - .11, w + .22, .11, 0, .15, 0x9d978a);
}
const cooler = (g, u, y) => { box(g, u, y, .85, .6, .04, .36, 0xb4b4ac); const p = g(u, 0, .37); for (let i = 0; i < 8; i++) { const a = i * .7854, c = a + .7854; addQuad(b, g(u, y + .3, .37), g(u + Math.cos(a) * .22, y + .3 + Math.sin(a) * .22, .37), g(u + Math.cos(c) * .22, y + .3 + Math.sin(c) * .22, .37), g(u, y + .3, .37), 0x4b5254); } };

// One fish lying towards the buyer: body in two planes, tail and belly.
function fish(g, u, y, d, len, wide, hex) { const a = [d + len * .5, d + len * .22, d - len * .28, d - len * .5], h = wide * .55, e = shade(hex, 1.35);
  addQuad(b, g(u - .012, y, a[0]), g(u + .012, y, a[0]), g(u + wide / 2, y + h, a[1]), g(u - wide / 2, y + h, a[1]), hex); addQuad(b, g(u - wide / 2, y + h, a[1]), g(u + wide / 2, y + h, a[1]), g(u + .025, y + h * .7, a[2]), g(u - .025, y + h * .7, a[2]), hex);
  addQuad(b, g(u + .012, y, a[0]), g(u + wide / 2 + .02, y, a[1]), g(u + wide / 2 + .02, y, a[1]), g(u + wide / 2, y + h, a[1]), e); addQuad(b, g(u + wide / 2 + .02, y, a[1]), g(u + .03, y, a[2]), g(u + .025, y + h * .7, a[2]), g(u + wide / 2, y + h, a[1]), e);
  addQuad(b, g(u - .02, y + h * .7, a[2]), g(u + .02, y + h * .7, a[2]), g(u + wide * .45, y + h * .7, a[3]), g(u - wide * .45, y + h * .7, a[3]), shade(hex, .75)); }
function ice(g, u, y, w, d0, d1, n, hex, len = .42) { box(g, u, y, w, .09, d0, d1, 0x73868c); box(g, u, y + .07, w - .08, .06, d0 + .04, d1 - .04, 0xbcc8ca); for (let k = 0; k < n; k++) fish(g, u - w / 2 + .14 + k * (w - .28) / (n - 1), y + .13, (d0 + d1) / 2, len, Math.min(.15, (w - .2) / n * .82), jitter(b, hex, .1)); }
// Wide rubber basin with shellfish.
function basin(g, u, d, r, hex, kind) { const y = G + .03; drum(g, u, d, y, y + .24, r * .8, r, hex, 12); drum(g, u, d, y + .2, y + .243, r * .92, r * .92, shade(hex, .6), 12); const c = [0x35393b, 0x9c8b6b, 0x7f6f55, 0x8d4f3d][kind]; for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * .27 * Math.sqrt(i); drum((v, h, e) => g(u + Math.cos(a) * q + v, h, d + Math.sin(a) * q + e), 0, 0, y + .22, y + .33, r * .24, r * .1, jitter(b, c, .16), 5); } }

// House: rear block, two upper floors, stair hut and side walls.
const x = i => -X + (i + .5) * W, inner = wallFrame('front', ZF - DEEP), L2 = 5.35, L3 = 8.3;
addBox(b, -X, X, F - .1, HD, ZB, ZF - DEEP, 0xa79e8b); addBox(b, -X, X, HD, TOP, ZB, ZF, 0xb0a794, 0, { bottom: true });
for (let i = 0; i <= N; i++) { const u = Math.max(-X + .19, Math.min(X - .19, -X + i * W)); box(f, u, F - .55, .38, HD - F + .57, -DEEP, .03, 0x7a7d78); courses(f, u - .19, u + .19, F - .5, HD, .19, .19, 0x72807f, .12, .045, .012); }
const lit2 = [2, 0, 5, 0], lit3 = [0, 1, 0, 6];
for (let i = 0; i < N; i++) { sash(f, x(i), L2 + .6, 2.8, 1.55, { cols: 4, lit: lit2[i] }); sash(f, x(i), L3 + .45, 2.8, 1.45, { cols: 4, lit: lit3[i] }); }
courses(f, -X, X, L2 - .15, L2 + .42, .62, .19, 0xa79f8c, .08); courses(f, -X, X, L2 + 2.3, L3 + .28, .62, .19, 0xa79f8c, .08); courses(f, -X, X, L3 + 2, TOP - .32, .62, .19, 0xa79f8c, .08);
for (let i = 0; i <= N; i++) { const u = Math.max(-X + .24, Math.min(X - .24, -X + i * W)); for (const [y0, y1] of [[L2 + .44, L2 + 2.28], [L3 + .3, L3 + 1.98]]) box(f, u, y0, .46, y1 - y0, 0, .07, 0x6f807f); }
box(f, 0, TOP - .3, 2 * X, .5, -.25, .12, 0x918c80); box(f, 0, L3 - .02, 2 * X, .1, 0, .08, 0x918c80);
for (const [u, y] of [[x(0) + 1.1, L3 - .75], [x(2) - .9, L3 - .75], [x(3) + 1, L3 - .75]]) cooler(f, u, y);
for (const s of BOTH) { const g = wallFrame(s > 0 ? 'right' : 'left', X), z = v => s > 0 ? -v : v; panel(b, g, Math.min(z(ZB), z(ZF)), Math.max(z(ZB), z(ZF)), F, HD, .006, 0xa79e8b); courses(g, Math.min(z(ZB), z(ZF)), Math.max(z(ZB), z(ZF)), F, F + .95, .5, .24, 0x72807f, .1);
  for (const y of [L2 + .6, L3 + .45]) { sash(g, z(-2.55), y, 1.5, 1.4, { cols: 2, lit: s > 0 && y > 7 ? 1 : 0 }); sash(g, z(-.35), y, 1.5, 1.4, { cols: 2, lit: s < 0 && y < 7 ? 2 : 0 }); } box(g, z((ZB + ZF) / 2), L3 - .02, ZF - ZB - .02, .1, 0, .06, 0x918c80);
  sash(g, z(-.6), F + 1.45, 1.4, .95, { cols: 2 }); box(g, z(-2.7), F, 1, 2.1, 0, .05, 0x55696b); box(g, z(-2.7), F + 2.25, 1.5, .08, 0, .6, 0x7e8583); cooler(g, z(-1.5), 4.35); const p = g(z(-3.6), 0, .09); addStrut(b, [p[0], F, p[2]], [p[0], TOP, p[2]], .05, steel);
  box(wallFrame(s > 0 ? 'right' : 'left', X - .12), z((ZB + ZF) / 2), TOP - .05, ZF - ZB, .25, -.12, .12, 0x918c80); }
courses(back, -X, X, F, F + .95, .74, .24, 0x72807f, .1); box(back, 0, TOP - .05, 2 * X, .25, -.2, .05, 0x918c80);
for (let i = 0; i < N; i++) { box(back, x(i) - .9, F, .95, 2.1, 0, .06, 0x55696b); sash(back, x(i) + .6, F + 1.2, 1.2, 1, { cols: 2 }); for (const y of [L2 + .6, L3 + .45]) sash(back, x(i), y, 1.9, 1.35, { cols: 2, lit: i === 1 && y > 7 ? 2 : 0 }); if (i % 2) cooler(back, x(i), 4.3); }
for (const u of [-X + .25, .02, X - .25]) { const p = back(u, 0, .08); addStrut(b, [p[0], F, p[2]], [p[0], TOP, p[2]], .05, steel); }
addBox(b, 2.6, 5.6, TOP, TOP + 2.15, -3.4, -.9, 0xa79e8b); addBox(b, 2.45, 5.75, TOP + 2.15, TOP + 2.3, -3.55, -.7, 0x918c80); box(wallFrame('front', -.9), 4.7, TOP + .05, .85, 1.95, 0, .05, 0x55696b);
addPolyFrustum(b, { cx: -4.6, cz: -2, y0: TOP + .3, y1: TOP + 1.6, r0: .75, r1: .72, sides: 14, hex: 0x5d7c88 }); addPolyFrustum(b, { cx: -4.6, cz: -2, y0: TOP + 1.6, y1: TOP + 1.8, r0: .74, r1: .15, sides: 14, hex: 0x567280 }); addBox(b, -5.4, -3.8, TOP, TOP + .3, -2.8, -1.2, 0x84827a);
{ // Vertical sign of the upstairs dining room, seen along the lane.
  addBox(b, X - .62, X - .4, 5.9, 9.1, ZF + .16, ZF + .95, 0x47565a); for (const y of [6.4, 8.6]) addStrut(b, [X - .5, y, ZF], [X - .5, y, ZF + .2], .035, dark); for (const s of BOTH) { const g = wallFrame(s > 0 ? 'right' : 'left', s > 0 ? X - .4 : -(X - .62)), c = s > 0 ? -(ZF + .555) : ZF + .555; panel(b, g, c - .34, c + .34, 5.98, 9.02, .012, 0x2f5f70, GLOW); [...'생선회'].forEach((t, i) => text(g, t, c, 8.18 - i * .98, .58, { d: .03, bucket: GLOW, w: .13 })); } }

// Shop bays, open to the walk.
const trades = ['건어물', '생선', '활어', '채소'], signs = [0x8a5b35, 0x2f5f70, 0x34566f, 0x4f6d42];
for (let i = 0; i < N; i++) { const u = x(i), w = W - .4;
  lot(); panel(b, inner, u - w / 2, u + w / 2, F - .5, HD, .01, 0xb7b0a0); for (const k of BOTH) box(inner, u + k * w * .25, HD - .28, w * .36, .07, .5, .62, 0xfff0d4, GLOW);
  box(f, u, HD - .04, W, .72, 0, .16, 0x4b4f4e); box(f, u, HD + .02, W - .24, .58, .14, .19, signs[i]); text(f, trades[i], u, HD + .1, .42, { d: .2, bucket: GLOW, gap: .45 });
  lot(i);
  if (i === 0) { for (const [d, n] of [[-.3, 11]]) { addStrut(b, f(u - w / 2, F + 2.4, d), f(u + w / 2, F + 2.4, d), .025, steel); for (let k = 0; k < n; k++) { const p = u - w / 2 + .2 + k * (w - .4) / (n - 1), y = F + 2.38, c = jitter(b, k % 3 ? 0xa58d62 : 0x8b6f58, .12); if (k % 3) { both([f(p - .1, y - .75, d), f(p + .1, y - .75, d), f(p + .13, y - .3, d), f(p - .13, y - .3, d)], c); both([f(p - .13, y - .3, d), f(p + .13, y - .3, d), f(p + .02, y, d), f(p - .02, y, d)], c); } else for (let j = 0; j < 5; j++) both([f(p + (j - 2) * .045 - .015, y - .85, d), f(p + (j - 2) * .045 + .015, y - .85, d), f(p + .05, y - .15, d), f(p - .05, y - .15, d)], c); } }
    for (let r = 0; r < 3; r++) { box(f, u, F, w, .45 + r * .25, -.42 - r * .42, 0 - r * .42, 0x7d6850); for (let k = 0; k < 5; k++) { const p = u - w / 2 + (k + .5) * w / 5, y = F + .45 + r * .25; box(f, p, y, w / 5 - .06, .13, -.4 - r * .42, -.02 - r * .42, 0xb39c72); drum(f, p, -.21 - r * .42, y + .12, y + .25, .24, .1, jitter(b, [0x8f8c80, 0xa9895a, 0x4c4a3c, 0xb09a74][(k + r) % 4], .1), 7); } } }
  if (i === 1) for (let r = 0; r < 2; r++) { box(f, u, F, w, .5 + r * .28, -.62 - r * .6, -.02 - r * .6, 0x7f8f94); for (let k = 0; k < 3; k++) ice(f, u - w / 3 + k * w / 3, F + .5 + r * .28, w / 3 - .05, -.6 - r * .6, -.02 - r * .6, 5, [[0x5e737d, 0x9a5f4e, 0x86908e], [0x9b9a86, 0x55666d, 0x8c5f52]][r][k], .46); }
  if (i === 2) { for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { const p = u - w / 3 + k * w / 3, y = F + .12 + r * 1.05, tw = w / 3 - .05, d = -.35 - r * .12; box(f, p, y - .1, tw + .04, .1, -1.2, d + .03, 0x5b6567); panel(b, f, p - tw / 2, p + tw / 2, y, y + .8, d, r ? 0x4f8590 : 0x457783, r ? GLOW : 0); for (let q = 0; q < 3; q++) { const e = p - tw / 2 + .22 + q * .26, h = y + .15 + ((q * 5 + k * 3 + r) % 4) * .15; addQuad(b, f(e - .14, h, d + .012), f(e, h - .055, d + .012), f(e + .13, h, d + .012), f(e, h + .06, d + .012), 0x2f4046); addQuad(b, f(e - .22, h - .05, d + .012), f(e - .13, h, d + .012), f(e - .13, h, d + .012), f(e - .22, h + .05, d + .012), 0x2f4046); } box(f, p, y + .8, tw + .04, .06, -1.2, d + .03, 0x9aa3a3); for (const s of BOTH) box(f, p + s * tw / 2, y, .035, .8, d, d + .03, 0x9aa3a3); } box(f, u, F + 2.25, w, .1, -.5, -.42, 0x9aa3a3); }
  if (i === 3) { for (let r = 0; r < 2; r++) { box(f, u, F, w, .42 + r * .3, -.6 - r * .58, 0 - r * .58, 0x6c5a44); for (let k = 0; k < 4; k++) { const p = u - w / 2 + (k + .5) * w / 4, y = F + .42 + r * .3, t = (k + r * 2) % 5, [c, rad, h] = [[0x7f9058, .19, .2], [0xc4c1a8, .11, .18], [0x9b7d53, .12, .12], [0x9a4a2c, .11, .14], [0x55693f, .15, .16]][t]; box(f, p, y, w / 4 - .05, .16, -.57 - r * .58, -.02 - r * .58, [0x4f6d62, 0x8a4a3a, 0x4d6882][(k + r) % 3]); const cs = Math.max(2, Math.floor(.8 / (rad * 2.1))), rs = Math.max(1, Math.floor(.55 / (rad * 2.1))); for (let a = 0; a < cs; a++) for (let e = 0; e < rs; e++) drum(f, p - .4 + (a + .5) * .8 / cs, -.57 - r * .58 + (e + .5) * .55 / rs, y + .12, y + .16 + h, rad, rad * .55, jitter(b, c, .13), 6); } } for (const y of [1.55, 2.05]) { box(inner, u, F + y, w - .2, .05, .02, .35, 0x7a6046); for (let k = 0; k < 7; k++) box(inner, u - 1.3 + k * .43, F + y + .05, .36, .24, .05, .3, jitter(b, [0x9a7a4a, 0x7c4334, 0x6b7a50][k % 3], .12)); } }
}

lot();
// Covered walk: posts at the kerb, curved ribs, clear sheets and the long name board above it.
const K = 6, zc = t => ZF + .05 + t * (ZS - .15 - ZF), yc = t => 5.2 - t * t * .75, ribs = 8;
for (let j = 0; j < K; j++) for (let i = 0; i < ribs; i++) { const p = -X + i * 2 * X / ribs, q = p + 2 * X / ribs; both([[p, yc((j + 1) / K), zc((j + 1) / K)], [q, yc((j + 1) / K), zc((j + 1) / K)], [q, yc(j / K), zc(j / K)], [p, yc(j / K), zc(j / K)]], jitter(b, i % 4 === 1 ? 0x7f9ca3 : 0x9db0b1, .04), 0, 0xaebbb9); }
for (let i = 0; i <= ribs; i++) { const u = -X + .06 + i * (2 * X - .12) / ribs; for (let j = 0; j < K; j += 2) addStrut(b, [u, yc(j / K) + .02, zc(j / K)], [u, yc((j + 2) / K) + .02, zc((j + 2) / K)], .045, steel); if (i % 2 === 0) { const z = ZS - .32, G = 1 + FALL[Math.min(3, i / 2)]; addPolyFrustum(b, { cx: u, cz: z, y0: G + .03, y1: G + .4, r0: .14, r1: .13, sides: 8, hex: 0x5d6b6e }); addPolyFrustum(b, { cx: u, cz: z, y0: G + .4, y1: 4.55, r0: .075, r1: .07, sides: 8, hex: steel }); addStrut(b, [u, 3.75, z], [u, 4.62, z - .85], .035, steel); addStrut(b, [u, 4.5, z], [u, 4.5, ZF], .04, steel); } }
box(wallFrame('front', ZS - .12), 0, 4.12, 2 * X, .36, -.05, .06, 0x2f5f70); text(wallFrame('front', ZS - .12), '싱싱한 수산물 건어물 채소 과일', 0, 4.18, .24, { d: .075, bucket: GLOW, gap: .4, w: .13 });
{ const u = -.4; box(f, u, 5.1, 9.6, 1.42, .3, .56, 0x4b5a5d); box(f, u, 5.18, 9.4, 1.26, .54, .575, 0x24505f); text(f, '여수 교동시장', u, 5.35, .92, { d: .59, bucket: GLOW, gap: .34, w: .13 }); for (const p of [-4.2, 0, 4.2]) addStrut(b, f(u + p, 5.9, 0), f(u + p, 5.9, .32), .05, dark); for (const s of BOTH) { drum(f, u + s * 4.35, .6, 5.45, 5.47, .01, .01, dark, 4); } }
for (const s of BOTH) { const g = wallFrame(s > 0 ? 'right' : 'left', X), c = s * -2.35; box(g, c, 3.62, 2.3, .72, -.12, .03, 0x24505f); text(g, '교동시장', c, 3.77, .4, { d: .045, bucket: GLOW, w: .13 }); }
for (let i = 0; i < 4; i++) { const u = x(i); addStrut(b, [u, 4.95, 1.95], [u, 3.72, 1.95], .013, dark); addPolyFrustum(b, { cx: u, cz: 1.95, y0: 3.48, y1: 3.72, r0: .27, r1: .07, sides: 9, hex: 0x41565a }); addPolyFrustum(b, { cx: u, cz: 1.95, y0: 3.44, y1: 3.48, r0: .2, r1: .2, sides: 9, hex: 0xfff0d0, bucket: GLOW, capBot: true }); }

// Open pitches at the kerb: iced fish on low tables and rubber basins of shellfish.
for (const [u, hs] of [[-5.55, [0x5e737d, 0x8e9a99, 0x9a5f4e]], [-1.55, [0x9b9a86, 0x55666d, 0x5e737d]]]) { lot(u < -4 ? 0 : 1); for (const p of [-1.1, 1.1]) for (const d of [.1, .75]) box(kerb, u + p, G + .03, .07, .5, d, d + .07, 0x6b7476); box(kerb, u, G + .5, 2.55, .06, 0, .9, 0x77878b); hs.forEach((c, k) => ice(kerb, u - .84 + k * .84, G + .56, .8, .06, .86, 5, c, .5)); box(kerb, u, G + .2, 2.4, .04, .05, .85, 0x6b7476); for (const p of [-.7, .1, .75]) box(kerb, u + p, G + .24, .55, .24, .15, .75, 0xb9beb9); }
for (const [u, d, r, c, k] of [[-3.3, .3, .32, 0x7d3a30, 0], [-3.1, .82, .26, 0x40657a, 1], [.42, .3, .32, 0x7d3a30, 2], [.55, .85, .24, 0x7d3a30, 3], [1.15, .4, .3, 0x40657a, 0], [1.3, .9, .22, 0x7d3a30, 1]]) { lot(u < 0 ? 1 : 2); basin(kerb, u, d, r, c, k); }
for (const u of [-3.4, .4]) { lot(u < 0 ? 1 : 2); drum(kerb, u + .05, -.35, G + .03, G + .36, .14, .18, 0x4d6882, 9); }
lot(3);
{ // Evening cart bar: counter on wheels under a low orange awning, with stools.
  const u = 5.4, w = 3; box(kerb, u, G + .32, w, .62, .15, .85, 0x9a9f9c); box(kerb, u, G + .94, w + .1, .05, .02, .95, 0xb1b6b3); for (let k = 0; k < 8; k++) panel(b, kerb, u - w / 2 + k * w / 8 + .015, u - w / 2 + (k + 1) * w / 8 - .015, G + .36, G + .9, .862, jitter(b, 0x4f7480, .08)); for (const p of [-1.2, 1.2]) for (const d of [.2, .8]) { const e = kerb(u + p, G + .19, d); for (let i = 0; i < 8; i++) { const a = i * .7854, c = a + .7854; addStrut(b, [e[0] + Math.cos(a) * .15, e[1] + Math.sin(a) * .15, e[2]], [e[0] + Math.cos(c) * .15, e[1] + Math.sin(c) * .15, e[2]], .03, dark); } }
  for (let k = 0; k < 3; k++) ice(kerb, u - 1.15 + k * 1.05, G + .99, .85, .25, .8, 4, [0x9a5f4e, 0x5e737d, 0xa39a80][k], .4); drum(kerb, u + 1.5, .5, G + .99, G + 1.24, .13, .15, 0x8d9492, 10);
  for (const p of [-w / 2, w / 2]) for (const d of [.05, .95]) addStrut(b, kerb(u + p, G + .9, d), kerb(u + p, G + 2.3, d), .025, steel); const n = 10; for (let k = 0; k < n; k++) { const p = u - w / 2 - .1 + k * (w + .2) / n, q = p + (w + .2) / n, c = jitter(b, 0x96492e, .07); both([kerb(p, G + 2.22, 1.1), kerb(q, G + 2.22, 1.1), kerb(q, G + 2.55, .5), kerb(p, G + 2.55, .5)], c); both([kerb(p, G + 2.55, .5), kerb(q, G + 2.55, .5), kerb(q, G + 2.22, -.1), kerb(p, G + 2.22, -.1)], c); for (const [d, s] of [[1.1, 1], [-.1, -1]]) both([kerb(p + .01, G + 1.98, d), kerb(q - .01, G + 1.98, d), kerb(q, G + 2.22, d), kerb(p, G + 2.22, d)], k % 2 ? 0xbfb59d : c); }
  box(kerb, u, G + 2.0, 1.9, .3, 1.1, 1.13, 0x7a3626); text(kerb, '포장마차', u, G + 2.05, .2, { d: 1.145, bucket: GLOW, gap: .4, w: .14 });
  for (const p of [-1, 1]) { const e = kerb(u + p, 0, .5); addPolyFrustum(b, { cx: e[0], cz: e[2], y0: G + 1.98, y1: G + 2.12, r0: .06, r1: .09, sides: 7, hex: 0xffdf9c, bucket: GLOW, capBot: true }); addStrut(b, [e[0], G + 2.1, e[2]], [e[0], G + 2.5, e[2]], .01, dark); }
  for (const p of [-1.2, -.4, .4, 1.2]) { drum(kerb, u + p, -.35, G + .03, G + .42, .17, .13, 0x8a3b2f, 9); drum(kerb, u + p, -.35, G + .42, G + .47, .17, .17, 0x9b4a3c, 9); } }
lot();
await finishModel(b, id, { indoors: 9, fine: 1, slack: .012 });
