// Lee Hyo-seok literature hall on its hill, the curved garden wing, buckwheat field, thatched birthplace house and watermill.
// node scripts/gen-lit-pyeongchang-leehyoseok.mjs && node scripts/regional-landmarks/gangwon/finish.mjs lit-pyeongchang-leehyoseok
import { hexToLinear, mulberry32 } from './lib/heritage-park-kit.mjs';
import { painted, frame, block, bar, lathe, tint, lattice, save, isMain, tris } from './gen-pyeongchang-woljeongsa-pagoda.mjs';
import { ground, along, path3 } from './gen-ranch-pyeongchang-daegwallyeong.mjs';
import { wing, pitched, facade } from './gen-obs-pyeongchang-balwangsan.mjs';

const { PI, cos, sin, min, max, abs, hypot } = Math;
const RY = -.52, BASE = 586;

export function thatch(b, { ex, ez, rh, eave, rise, hex = '#a89160' }) { // rounded straw roof with rope ties
  const M = 36, R = [1.04, 1, .86, .68, .48, .26, .02], P = [], N = [], C = [], I = [];
  const pt = (d, i) => { const a = i / M * 2 * PI, c = cos(a), s = sin(a), sx = Math.sign(c) * abs(c) ** .8, sz = Math.sign(s) * abs(s) ** .8; return [sx * (rh * min(1, d * 1.6 + .35) + (ex - rh) * d) * (d < .05 ? rh / ex : 1), sz * ez * d]; };
  const Y = d => eave + rise * (1 - min(1, d) ** 1.75);
  R.forEach((d, j) => { for (let i = 0; i < M; i++) { const [x, z] = pt(d, i); P.push([x, j ? Y(d) : eave - .34, z]); const n = [x / ex * rise / ex * d, .75, z / ez * rise / ez * d * 1.6], l = hypot(...n); N.push(j ? n.map(v => v / l) : [x / hypot(x, z), 0, z / hypot(x, z)]);
    const k = (j ? 1 : .62) * (.8 + .36 * abs(sin(i * 5.7 + j * 2.9))); C.push(hexToLinear(hex).map(v => min(1, v * k))); if (j) { const q = (i + 1) % M, a = (j - 1) * M, c = j * M; I.push(a + q, a + i, c + i, a + q, c + i, c + q); } } });
  b.pushIndexedMesh(0, P, N, C, I);
  for (let i = 0; i < M; i++) { const a = pt(1.04, i), c = pt(1.04, i + 1), k = .62; b.pushQuad(0, [a[0], eave - .34, a[1]], [c[0], eave - .34, c[1]], [c[0] * k, eave - .1, c[1] * k], [a[0] * k, eave - .1, a[1] * k], '#6b5434'); }
  for (let i = 0; i < M / 2; i += 2) for (const s of [1, -1]) for (let j = 1; j < R.length - 1; j++) { const k = s > 0 ? i : M - i, A = pt(R[j], k), B = pt(R[j + 1], k); bar(b, [A[0], Y(R[j]) + .03, A[1]], [B[0], Y(R[j + 1]) + .03, B[1]], .022, '#6d5836'); }
  bar(b, [-rh * .75, eave + rise + .02, 0], [rh * .75, eave + rise + .02, 0], .2, tint(hex, .85));
}

function choga(b) { // four bay thatched house facing +z
  const W = 11, D = 4.4, H = 2.35, y = .55, mud = '#b98f62', wood = '#6a4a30';
  block(b, 0, -2.4, .25, W + 1.8, 2.8, D + 2.3, '#8b8375'); for (let i = 0; i < 17; i++) lathe(b, -W / 2 - .6 + i * .76, D / 2 + 1.35, [[-1, .4], [.3, .36], [.42, .2]], ['#8b8375', '#9b9384', '#7b7467'][i % 3], 6, { smooth: false });
  const xs = [-5.5, -2.9, 0, 2.7, 5.5]; for (const x of xs) for (const z of [-D / 2, D / 2]) { lathe(b, x, z, [[.38, .2], [.56, .17]], '#99917f', 7, { smooth: false }); block(b, x, y, z, .17, H, .17, wood); }
  for (const z of [-D / 2, D / 2]) block(b, 0, y + H - .2, z, W + .3, .2, .2, wood, 0, { bottom: true });
  const wall = (f, w, o) => { f.pushQuad(0, [-w / 2, y, 0], [w / 2, y, 0], [w / 2, y + H, 0], [-w / 2, y + H, 0], mud); block(f, 0, y, 0, w, .12, .12, wood); block(f, 0, y + 1.15, 0, w, .09, .08, wood); if (o) { const g = frame(f, 0, y + .25, .05); lattice(g, o[0], o[1], { leaves: o[2], frameHex: wood, paper: '#ddd0ae', panel: .04, bars: 5 }); block(f, 0, y + .14, .06, o[0] + .2, .12, .12, wood); block(f, 0, y + .25 + o[1], .06, o[0] + .2, .1, .12, wood); } };
  for (let i = 0; i < 4; i++) { const w = xs[i + 1] - xs[i], m = (xs[i] + xs[i + 1]) / 2; wall(frame(b, m, 0, -D / 2, PI), w, i === 1 ? [.8, 1, 1] : null);
    if (i === 2) { wall(frame(b, m, 0, D / 2 - 1.5), w, [1.9, 1.7, 2]); } else if (i === 0) { wall(frame(b, m, 0, D / 2), w); for (let k = 0; k < 6; k++) b.pushQuad(0, ...[[k * .24, 0], [k * .24 + .22, 0], [k * .24 + .22, 1.8], [k * .24, 1.8]].map(([u, v]) => [m - .72 + u, y + .1 + v, D / 2 + .05]), k % 2 ? '#7d6243' : '#6d5439'); } else wall(frame(b, m, 0, D / 2), w, [1.3, 1.65, 2]); }
  for (const s of [-1, 1]) wall(frame(b, s * W / 2, 0, 0, s * PI / 2), D, s > 0 ? [.7, .8, 1] : null);
  for (let i = 0; i < 9; i++) block(b, .15 + i * .3, y + .28, D / 2 - .4, .285, .1, 2.2, i % 2 ? '#8a6a46' : '#7d5f3f', 0, { bottom: true });
  thatch(frame(b, 0, 0, 0), { ex: 7.1, ez: 3.7, rh: 3.6, eave: y + H + .05, rise: 1.75 });
  lathe(b, 7.4, -1.4, [[-1, .42], [1.9, .34], [2.4, .3]], '#a57f58', 8); lathe(b, 7.4, -1.4, [[2.4, .4], [2.55, .4], [2.6, .1]], '#6b5a45', 8, { smooth: false });
  // Crocks on a stone stand, brushwood fence
  block(b, -8.6, -2, -1.2, 2.6, 2.3, 2.2, '#8b8375'); for (let i = 0; i < 6; i++) { const s = .8 + (i * 7 % 5) * .09; lathe(b, -9.4 + (i % 3) * .8, -1.7 + (i > 2) * .95, [[.3, .2 * s], [.3 + .4 * s, .37 * s], [.3 + .75 * s, .24 * s], [.3 + .8 * s, .28 * s], [.3 + .88 * s, .05]], i % 2 ? '#5b3a28' : '#6a452e', 9); }
}

function mill(b) { // hut on posts with the wheel on its -x side, fed by a flume
  const W = 5, D = 4, H = 2.5, wood = '#6b5138', b0 = .7;
  block(b, 0, -2.4, 0, W + .6, 3.1, D + .6, '#857d70');
  for (const [w, d, r] of [[W, D, 0], [D, W, PI / 2], [W, D, PI], [D, W, -PI / 2]]) { const f = frame(frame(b, 0, b0, 0, r), 0, 0, d / 2), n = 12; for (let i = 0; i < n; i++) { const a = -w / 2 + w * i / n, open = r === 0 && i > 3 && i < 8; f.pushQuad(0, [a, open ? 1.95 : 0, 0], [a + w / n - .02, open ? 1.95 : 0, 0], [a + w / n - .02, H, 0], [a, H, 0], tint(i % 2 ? '#8a6d4c' : '#785c3e', .9 + .2 * abs(sin(i * 3)))); } if (!r) f.pushQuad(0, [-.9, 0, -.8], [.9, 0, -.8], [.9, 2, -.8], [-.9, 2, -.8], '#2a221a'); for (const s of [-1, 1]) block(f, s * w / 2, -.1, 0, .2, H + .1, .2, wood); }
  thatch(b, { ex: 3.9, ez: 3.3, rh: 1.6, eave: b0 + H + .05, rise: 1.8 });
  const w = frame(b, -W / 2 - 1.1, 1.75, .2, PI / 2), R = 2.15, n = 16, P = (a, r, z) => [cos(a) * r, sin(a) * r, z];
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, c = (i + 1) / n * 2 * PI; for (const z of [-.45, .45]) { const q = [P(a, R - .32, z), P(c, R - .32, z), P(c, R, z), P(a, R, z)]; w.pushQuad(0, ...q, i % 2 ? '#6d5339' : '#5d4630'); if (i % 2 === 0) bar(w, P(a, 0, z), P(a, R - .3, z), .06, wood); }
    w.pushQuad(0, P(c, R - .32, -.45), P(a, R - .32, -.45), P(a, R - .32, .45), P(c, R - .32, .45), '#4b3826'); w.pushQuad(0, P(a, R - .3, -.45), P(a + .14, R + .04, -.45), P(a + .14, R + .04, .45), P(a, R - .3, .45), '#7c6042'); }
  bar(w, [0, 0, -1.4], [0, 0, 1.6], .15, '#4b3826'); for (const z of [-1, 1]) block(w, 0, -3.6, z, .3, 3.6, .3, wood);
  const fl = [-W / 2 - 1.1, 4.12, 1.2]; for (const [x, y] of [[-.35, .14], [.35, .14], [0, 0]]) block(b, fl[0] + x, fl[1] + y - .1, -2.6, x ? .08 : .76, x ? .36 : .08, 6.6, '#7c6042', 0, { bottom: true }); block(b, fl[0], fl[1] + .1, -2.6, .6, .04, 6.6, '#6e9196');
  for (const z of [-2.2, -5.2]) for (const s of [-1, 1]) bar(b, [fl[0] + s * .7, -1.5, z], [fl[0] + s * .3, 4.1, z], .09, wood);
  b.pushQuad(0, [fl[0] - .28, .1, 1.05], [fl[0] + .28, .1, 1.05], [fl[0] + .28, 4.15, .75], [fl[0] - .28, 4.15, .75], '#a9c0c2');
  for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, x = -5.2 + cos(a) * 3, z = 1.2 + sin(a) * 4.4; if (x > -W / 2 - .6) continue; lathe(b, x, z, [[-2, .5], [.2, .46], [.34, .2]], i % 2 ? '#8f887b' : '#7d766a', 6, { smooth: false }); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, c = (i + 1) / 12 * 2 * PI, p = u => [min(-W / 2 - .3, -5.2 + cos(u) * 2.8), .1, 1.2 + sin(u) * 4.2]; b.pushTri(0, [-5.2, .1, 1.2], p(c), p(a), '#55777b'); }
}

function hall(b) {
  const o = { wall: '#ddd3c0', trim: '#efe9dc', baseHex: '#8d5f4b', base: 0 }, roof = '#59463f', f = frame(b, -2, 1.5, -19), y = 2.4;
  block(f, 0, -4, 1, 32, 6.4, 24, '#9d978a');
  wing(f, { w: 27, d: 11, h: 6.6, y, skirt: 0, ny: 2, nx: 9, nz: 3, size: [1.5, 1.7], ...o, baseHex: '#a0644d', base: 3.4, pick: (k, i, j) => k === 0 && !j && i > 2 && i < 6 ? null : undefined, roof: { rise: 4.2, hex: roof, rows: 7, over: .9, trim: '#efe9dc', wall: '#ddd3c0' } });
  // Projecting gallery gables on both sides of a glazed entrance
  for (const s of [-1, 1]) { const g = frame(f, s * 9, y, 8.4); wing(g, { w: 8, d: 7, h: 4.4, skirt: 0, nx: 2, nz: 2, size: [1.7, 2.3], ...o, wall: '#a9684f', pick: (k) => k === 2 ? null : undefined }); pitched(frame(g, 0, 0, -1.2, PI / 2), { w: 9.4, d: 8, y: 4.4, rise: 3.1, rows: 6, hex: roof, over: .6, trim: '#efe9dc', wall: '#ddd3c0' }); const r = frame(g, 0, 5.4, 3.53); r.pushQuad(2, [-.6, 0, .02], [.6, 0, .02], [.6, 1, .02], [-.6, 1, .02], '#cdbb8c'); block(r, 0, -.1, .04, 1.5, .12, .14, '#efe9dc'); block(r, 0, 0, .05, .06, 1, .06, '#efe9dc'); block(r, 0, .45, .05, 1.2, .06, .06, '#efe9dc'); }
  const e = frame(f, 0, y, 7.4); for (let i = 0; i < 6; i++) { const x = -4.6 + i * 1.6; e.pushQuad(i % 2 ? 2 : 0, [x, .1, 0], [x + 1.5, .1, 0], [x + 1.5, 3.6, 0], [x, 3.6, 0], i % 2 ? '#c4bb9c' : '#63808a'); block(e, x - .05, 0, .02, .1, 3.7, .14, '#5a4a40'); } block(e, 0, 2.3, .03, 9.6, .1, .12, '#5a4a40');
  block(e, 0, 3.7, .6, 10.6, .35, 5.4, '#6b5247', 0, { bottom: true }); for (const s of [-1, 1]) lathe(e, s * 4.4, 2.8, [[-1, .22], [3.7, .2]], '#efe9dc', 10); block(e, 0, 4.2, 3.32, 5, .75, .12, '#4a3a33'); for (let i = 0; i < 7; i++) { const x = -1.95 + i * .65; block(e, x, 4.34, 3.4, .36, .07, .04, '#eadfc4'); block(e, x + (i % 3 - 1) * .1, 4.34, 3.4, .07, .44, .04, '#eadfc4'); block(e, x, 4.6, 3.4, .34, .06, .04, '#eadfc4'); }
  for (let i = 0; i < 12; i++) block(b, -2, -3, -5.8 + i * .34, 8, 6.75 - i * .3, .36, i % 2 ? '#aaa395' : '#9d978a');
  // Curved garden wing: brick back wall, colonnade and low metal roof along an arc
  const cx = 13, cz = -4, A = i => 1.95 + i * .085 * 1, n = 14, Q = (a, r, h) => [cx + cos(a) * r, h, cz + sin(a) * r];
  for (let i = 0; i < n; i++) { const a = A(i) - .55, c = A(i + 1) - .55, r0 = 17.5, r1 = 24.5, g = -2.7;
    b.pushQuad(0, Q(c, r1, g - 3), Q(a, r1, g - 3), Q(a, r1, g + 3.6), Q(c, r1, g + 3.6), i % 2 ? '#a9684f' : '#9c5f48'); b.pushQuad(0, Q(a, r0, g - 3), Q(c, r0, g - 3), Q(c, r0, g + .3), Q(a, r0, g + .3), '#9d978a'); b.pushQuad(0, Q(a, r0, g + .3), Q(c, r0, g + .3), Q(c, r1, g + .3), Q(a, r1, g + .3), '#b0a898');
    b.pushQuad(i % 3 ? 0 : 2, Q(a, r0 + 2, g + .3), Q(c, r0 + 2, g + .3), Q(c, r0 + 2, g + 3.2), Q(a, r0 + 2, g + 3.2), i % 3 ? '#67838c' : '#c4bb9c'); const p = Q(a, r0 + .5, 0), m = Q(a, r0 + 1.96, 0); lathe(b, p[0], p[2], [[g + .3, .16], [g + 3.3, .14]], '#efe9dc', 8); block(b, m[0], g + .3, m[2], .12, 2.9, .12, '#5a4a40');
    const T = (u, r, h) => Q(u, r, h); b.pushQuad(0, T(a, r0 - .4, g + 3.3), T(c, r0 - .4, g + 3.3), T(c, r1 + .5, g + 4.5), T(a, r1 + .5, g + 4.5), i % 2 ? '#6b7270' : '#626966'); b.pushQuad(0, T(c, r0 - .4, g + 3.05), T(a, r0 - .4, g + 3.05), T(a, r1 + .5, g + 4.2), T(c, r1 + .5, g + 4.2), '#7a6a58'); b.pushQuad(0, T(a, r0 - .4, g + 3.05), T(c, r0 - .4, g + 3.05), T(c, r0 - .4, g + 3.3), T(a, r0 - .4, g + 3.3), '#efe9dc'); b.pushQuad(0, T(c, r1 + .5, g + 4.2), T(a, r1 + .5, g + 4.2), T(a, r1 + .5, g + 4.5), T(c, r1 + .5, g + 4.5), '#efe9dc'); }
  for (const i of [0, n]) { const a = A(i) - .55, q = [Q(a, 19.5, -5.7), Q(a, 24.5, -5.7), Q(a, 24.5, 1.5), Q(a, 19.5, .8)]; b.pushQuad(0, ...(i ? q.reverse() : q), '#a9684f'); }
}

function field(b, G) { // buckwheat in flower: low rows laid on the slope
  const rnd = mulberry32(9), dx = 1.7, dz = 1.35, x0 = -30, z0 = 34, nx = 26, nz = 14, P = [], N = [], C = [], I = [], w = hexToLinear('#e9e6da'), g = hexToLinear('#728c4a');
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * dx, z = z0 + j * dz, edge = !i || !j || i === nx || j === nz; P.push([x, G(x, z) + (edge ? -.3 : j % 2 ? .82 : .5) + (edge ? 0 : rnd() * .16), z]); const n = [rnd() - .5, 1.4, rnd() - .5 + (j % 2 ? .25 : -.25)], l = hypot(...n); N.push(n.map(v => v / l)); const k = edge ? 0 : j % 2 ? .8 + rnd() * .2 : .35 + rnd() * .3; C.push(w.map((v, q) => v * k + g[q] * (1 - k)));
    if (i && j) { const a = (j - 1) * (nx + 1) + i, c = a + nx + 1; I.push(a - 1, c - 1, c, a - 1, c, a); } }
  b.pushIndexedMesh(0, P, N, C, I);
}

if (isMain(import.meta.url)) {
  const g0 = ground(37.613323, 128.370154, 130, BASE), C = cos(RY), S = sin(RY), G = (x, z) => g0(x * C + z * S, -x * S + z * C);
  const root = painted(51), b = frame(root, 0, 16, 0), at = (x, z, ry, q = 4) => frame(b, x, (max(G(x - q, z), G(x + q, z), G(x, z - q), G(x, z + q)) + G(x, z)) / 2 + .1, z, ry);
  console.log('ground', G(0, 0) + BASE, G(-2, -19), G(8, 17), G(-3, 65), G(-30, 71));
  for (const [name, fn] of [['hall', () => hall(b)], ['choga', () => choga(at(4, 66, .25))], ['mill', () => mill(at(-29, 70, .5, 3))], ['field', () => field(b, G)], ['path', () => path3(b, G, along([[-12, -3], [-30, 12], [-38, 34], [-36, 56], [-18, 63], [-6, 72], [8, 74]], 2.5), 2.2, '#b3a486')]]) { const n = tris(root); fn(); console.log(name, tris(root) - n); }
  await save(root, 'lit-pyeongchang-leehyoseok');
}
