// Jeju Aerospace Museum, Seogwang-ri. The plan is the mapped outline, a large
// triangle with cut corners. The roof follows the aerial view: three pale shells
// that rise from the outer walls, steel trusses in the valleys between them, a
// six-sided canopy where they meet, and retired aircraft on two asphalt strips
// along the south-east side. The architect's page gives one basement and three
// storeys. The plaza front follows a visitor photograph: a ribbed silver skin with
// rounded corners and a rounded top edge hangs over the glass, its lower edge
// sweeps up from the entrance to the north-east corner, the glass under it is
// teal, and the doors stand in a slanted dark frame. Heights are scaled by eye
// from that view; the south and west sides are estimated. The aircraft are plain
// types without markings. Pivot: ground there is y = G.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2014, [.6, .56, .46]), id = 'seogwipo-aerospace-museum', G = 4.3, RY = .41, E = G + 18.6;
const white = 0xc9c5bb, silver = 0xa9acac, silverD = 0x7d8488, dark = 0x3d4449, glass = 0x3f5a68, frame = 0x596269, steel = 0x5c6368, asphalt = 0x55525a;
const mix = (a, c, t) => a + (c - a) * t, m3 = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
// Plan data is in metres east and south of the pivot; the model is turned by RY.
const loc = (x, z) => [x * Math.cos(RY) - z * Math.sin(RY), x * Math.sin(RY) + z * Math.cos(RY)];
const px = ([u, v], y) => { const [x, z] = loc((u - 550) * .2364, (v - 550) * .2364); return [x, y, z]; };
const norm = (p, q, r) => { const a = q.map((v, i) => v - p[i]), c = r.map((v, i) => v - p[i]); return [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]]; };
// Quads turned to face up, or away from a point.
const up = (p, q, r, s, hex, k = 0) => addQuad(b, ...(norm(p, q, r)[1] + norm(p, r, s)[1] >= 0 ? [p, q, r, s] : [s, r, q, p]), hex, k);
const off = (o, p, q, r, s, hex, k = 0) => { const n = norm(p, q, r), m = norm(p, r, s), d = p.map((v, i) => (v + r[i]) / 2 - o[i]); addQuad(b, ...((n[0] + m[0]) * d[0] + (n[1] + m[1]) * d[1] + (n[2] + m[2]) * d[2] >= 0 ? [p, q, r, s] : [s, r, q, p]), hex, k); };

// Outer walls, counter-clockwise from the south corner; the roof edge overhangs.
const edge = [[-54.4, 80.6], [77.6, 23.6], [70.4, -57.9], [11.8, -85.8], [3.5, -81.4], [-76, 68.2]].map(p => loc(...p));
const inset = d => edge.map((p, i) => { const a = edge[(i + 5) % 6], c = edge[(i + 1) % 6], t = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(r[0] - q[0]) / l, (r[1] - q[1]) / l]; }, u = t(a, p), v = t(p, c), n = [u[1], -u[0]], m = [v[1], -v[0]], k = d / (1 + n[0] * m[0] + n[1] * m[1]); return [p[0] + (n[0] + m[0]) * k, p[1] + (n[1] + m[1]) * k]; });
const wall = inset(1.7), inner = inset(6.2), run = ([x0, z0], [x1, z1]) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d]]; };
const floor = [1.5, 3.05, 3.4, 1.4, 1.2, .8], frames = [], LOW = G + 9.2, HIGH = G + 16.4, teal = 0x4d8790;
const ease = (a, c, t) => { const k = Math.max(0, Math.min(1, (t - a) / (c - a))); return k * k * (3 - 2 * k); };
// Lower edge of the skin along each side (t from 0 to 1, left to right seen from outside).
const sweep = (i, t) => i === 1 ? mix(LOW, HIGH, ease(.5, .74, t) ** .8) : i === 2 ? mix(HIGH, LOW, ease(.42, .8, t)) : LOW;
for (let i = 0; i < 6; i++) {
  const k = (i + 1) % 6, [l, f] = run(wall[i], wall[k]), y0 = G + floor[i]; frames.push([l, f]); panel(b, f, 0, l, 0, y0, 0, 0x6c6861); if (l < 20) { panel(b, f, 0, l, y0, LOW + .5, 0, silverD); continue; }
  // Teal glass with flat posts, set back under the skin.
  const west = i > 2, n = Math.round(l / 4.1), w = l / n, H = 2.6;
  for (let r = 0; r < 6; r++) { const lo = y0 + r * H, need = j => sweep(i, (j + .5) / n) + 1 > lo; for (let j = 0; j < n; j++) { if (!need(j)) continue; const hi = Math.min(lo + H, E - 1), on = (j * 3 + r) % 5 === 0; panel(b, f, j * w, (j + 1) * w, lo, hi, 0, west && j % 3 ? jitter(b, silver, .04) : jitter(b, shade(teal, .84 + r * .07), .07), on && !west ? GLOW : 0); if (r < 5 && !(west && j % 3)) panel(b, f, j * w, (j + 1) * w, hi - .06, hi + .06, .03, 0x9fb4b4); if (r === 0) { const top = Math.min(E - 1, Math.max(...[-.5, .5].map(q => sweep(i, Math.max(0, Math.min(1, (j + q) / n))))) + 1); panel(b, f, j * w - .07, j * w + .07, y0, top, .05, 0x9fb4b4); if (!west) panel(b, f, (j + .5) * w - .035, (j + .5) * w + .035, y0, top, .04, 0x86a3a5); } } }
}
// The skin: a rounded outline walked round the plan, ribbed face, soft top edge, soffit back to the glass.
{ const RR = 9, S = [], N = edge.length, dirs = edge.map((p, i) => { const q = edge[(i + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return { t: [(q[0] - p[0]) / l, (q[1] - p[1]) / l], l }; }), cut = edge.map((p, i) => { const u = dirs[(i + N - 1) % N].t, v = dirs[i].t; return RR * Math.tan(Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2); });
  for (let i = 0; i < N; i++) { const { t, l } = dirs[i], j = (i + 1) % N, a = Math.min(cut[i], l * .45), c = l - Math.min(cut[j], l * .45), n = Math.max(1, Math.round((c - a) / (i === 1 || i === 2 ? 1.3 : i === 0 ? 2.2 : 3.2))), nr = [-t[1], t[0]]; for (let k = 0; k <= n; k++) { const u = mix(a, c, k / n); S.push([edge[i][0] + t[0] * u, edge[i][1] + t[1] * u, ...nr, sweep(i, u / l)]); }
    const v = dirs[j].t, nv = [-v[1], v[0]], p0 = [edge[i][0] + t[0] * c, edge[i][1] + t[1] * c], a1 = Math.min(cut[j], dirs[j].l * .45), p1 = [edge[j][0] + v[0] * a1, edge[j][1] + v[1] * a1], q = 5; for (let k = 1; k < q; k++) { const s = k / q, m = (1 - s) ** 2, o = 2 * s * (1 - s), e = s * s, x = mix(nr[0], nv[0], s), z = mix(nr[1], nv[1], s), h = Math.hypot(x, z); S.push([m * p0[0] + o * edge[j][0] + e * p1[0], m * p0[1] + o * edge[j][1] + e * p1[1], x / h, z / h, mix(sweep(i, 1), sweep(j, 0), s)]); } }
  const V = (p, y, d) => [p[0] - p[2] * d, y, p[1] - p[3] * d];
  S.forEach((p, i) => { const q = S[(i + 1) % S.length], h = i % 2 ? 0xa7adb4 : 0x9ba1a8, top = E - .9;
    addQuad(b, V(p, p[4], 0), V(q, q[4], 0), V(q, top, 0), V(p, top, 0), h); addQuad(b, V(p, top, 0), V(q, top, 0), V(q, E + .5, .9), V(p, E + .5, .9), shade(0xaeb3b8, i % 2 ? 1 : .95)); addQuad(b, V(p, E + .5, .9), V(q, E + .5, .9), V(q, E + 1.1, 7), V(p, E + 1.1, 7), 0xb4b4b1);
    addQuad(b, V(q, q[4], 0), V(p, p[4], 0), V(p, p[4] + .55, 2.6), V(q, q[4] + .55, 2.6), 0x55666a); }); }
{ const v = inner.map(([x, z]) => [x, E + .9, z]), o = [6, E + .9, 4]; for (let i = 0; i < 6; i++) { const p = v[i], q = v[(i + 1) % 6]; addTri(b, ...(norm(o, p, q)[1] > 0 ? [o, p, q] : [o, q, p]), 0x6e6d6b); } }

// Three shells: outer line on the wall, inner line lifted towards the middle.
const hub = [614, 482], lift = p => E + 1.4 + 6.2 * Math.max(0, 1 - Math.hypot(p[0] - hub[0], p[1] - hub[1]) / 330) ** 1.25;
const shell = (In, Out, hexOf) => { const S = 4, at = (i, s) => { const p = m2(Out[i], In[i], s); return px(p, mix(E + 1.25, lift(In[i]), Math.sin(s * Math.PI / 2) ** .85)); };
  for (let i = 0; i < In.length - 1; i++) { const h = hexOf(i); for (let s = 0; s < S; s++) up(at(i, s / S), at(i + 1, s / S), at(i + 1, (s + 1) / S), at(i, (s + 1) / S), jitter(b, h, .02));
    const p = at(i, 1), q = at(i + 1, 1), o = px(m2(Out[i], Out[i + 1], .5), E), lo = v => [v[0], E + .9, v[2]], n = 2; for (let k = 0; k < n; k++) { const c = m3(p, q, k / n), e = m3(p, q, (k + 1) / n); off(o, lo(c), lo(e), [e[0], e[1] - .8, e[2]], [c[0], c[1] - .8, c[2]], jitter(b, glass, .15), (i + k) % 3 ? 0 : GLOW); } off(o, [p[0], p[1] - .8, p[2]], [q[0], q[1] - .8, q[2]], q, p, white); addStrut(b, p, q, .14, white); }
  for (const i of [0, In.length - 1]) { const p = at(i, 0), q = at(i, 1), o = px(m2(In[5], Out[5], .5), E); if (Math.hypot(p[0] - q[0], p[2] - q[2]) > 1) for (let s = 0; s < S; s++) { const c = at(i, s / S), e = at(i, (s + 1) / S); off(o, [c[0], E + .9, c[2]], [e[0], E + .9, e[2]], e, c, silver); } } };
const m2 = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];
shell([[318, 770], [370, 722], [430, 665], [500, 600], [560, 558], [625, 540], [690, 547], [750, 578], [805, 612], [830, 640], [836, 663]], [[302, 855], [350, 845], [410, 822], [480, 795], [550, 768], [620, 742], [690, 715], [745, 694], [790, 677], [815, 668], [835, 663]], i => i % 2 ? 0xafa89e : 0xb5aea3);
shell([[310, 735], [360, 700], [430, 625], [500, 550], [548, 488], [575, 420], [584, 360], [590, 300], [592, 276]], [[262, 815], [300, 745], [345, 662], [395, 572], [440, 490], [480, 417], [520, 344], [552, 286], [580, 258]], i => i % 2 ? 0x8f8d88 : 0x95938e);
shell([[604, 272], [610, 320], [620, 370], [642, 415], [690, 482], [735, 527], [775, 560], [806, 588]], [[626, 226], [700, 254], [765, 284], [828, 318], [838, 380], [844, 450], [850, 530], [853, 590]], i => i < 3 ? (i % 2 ? 0x918f8a : 0x979590) : i % 2 ? 0xc3b9ab : 0xb8afa3);
// Corner plates that take the feet of the trusses.
for (const [q, y, h] of [[[[806, 586], [848, 622], [834, 652], [822, 630]], [3.4, .9, 1.4, 2.6], 0xd6d2c9], [[[588, 240], [618, 238], [608, 278], [586, 278]], [.9, .9, 2.8, 2.8], 0x96958f], [[[264, 814], [316, 842], [330, 768], [300, 738]], [.9, .9, 2.4, 2.4], 0xb6b0a5]]) up(...q.map((p, i) => px(p, E + y[i] + .5)), h);

// Six-sided canopy over a glazed lantern.
{ const H = [[580, 415], [641, 418], [688, 485], [660, 541], [595, 546], [552, 488]], Y = E + 6.9, top = px(hub, Y + 3), c = px(hub, Y - 3);
  for (let i = 0; i < 6; i++) { const p = H[i], q = H[(i + 1) % 6], P = px(p, Y), Q = px(q, Y), v = (s, t) => m3(m3(P, Q, s), top, t), hex = [0x9f9d97, 0xbdb6ab, 0xc6bfb3, 0xc0b9ad, 0xa7a49d, 0x8d8c88][i];
    for (const [s0, s1] of [[0, .5], [.5, 1]]) { const m = v((s0 + s1) / 2, .5); m[1] -= .5; const a = v(s0, 0), d = v(s1, 0), g = v(.5, .55); g[1] -= .45; addTri(b, ...(norm(a, d, g)[1] > 0 ? [a, d, g] : [d, a, g]), jitter(b, hex, .02)); const e = s0 ? [d, top, g] : [a, top, g]; addTri(b, ...(norm(...e)[1] > 0 ? e : [e[1], e[0], e[2]]), hex); }
    const dn = (w, k) => [w[0], w[1] - k, w[2]]; off(c, dn(P, 1.1), dn(Q, 1.1), Q, P, 0xd6d2c9); addStrut(b, P, top, .16, 0xd6d2c9); addStrut(b, P, Q, .2, 0xd6d2c9);
    const a = px(m2(p, hub, .12), Y - .6), d = px(m2(q, hub, .12), Y - .6); for (let k = 0; k < 3; k++) { const s = m3(a, d, k / 3), e = m3(a, d, (k + 1) / 3); off(c, [s[0], E + .9, s[2]], [e[0], E + .9, e[2]], e, s, jitter(b, glass, .12), k % 2 ? GLOW : 0); } const u = c; addTri(b, ...(norm(dn(P, 1.1), dn(Q, 1.1), dn(u, -1.9))[1] < 0 ? [dn(P, 1.1), dn(Q, 1.1), dn(u, -1.9)] : [dn(Q, 1.1), dn(P, 1.1), dn(u, -1.9)]), silverD); }
  addPolyFrustum(b, { cx: top[0], cz: top[2], y0: top[1] - .2, y1: top[1] + .9, r0: 1.3, r1: .9, sides: 8, hex: 0xd6d2c9 });
}
// Trusses: two upper chords spreading towards the canopy, one lower chord.
for (const [A, B, T] of [[[582, 415], [638, 418], [597, 278]], [[553, 492], [594, 543], [320, 752]], [[687, 488], [662, 538], [810, 590]]]) {
  const N = T[0] < 400 ? 9 : 6, bow = t => t ** 1.45, P = (Q, t) => px([mix(T[0], Q[0], t) + 0, mix(T[1], Q[1], t)], E + 2.4 + 4.3 * bow(t)), M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], Lw = t => { const p = px(m2(T, M, t), E + 1.6 + 2.2 * bow(t)); return p; };
  const wide = t => .06 + .94 * t ** 1.25, U = (Q, t) => { const p = m2(T, M, t), k = wide(t); return px([p[0] + (Q[0] - M[0]) * k, p[1] + (Q[1] - M[1]) * k], E + 2.4 + 4.3 * bow(t)); };
  for (let i = 0; i < N; i++) { const t = i / N, s = (i + 1) / N, a = U(A, t), c = U(B, t), a1 = U(A, s), c1 = U(B, s), l = Lw(t), l1 = Lw(s);
    for (const [p, q] of [[a, a1], [c, c1], [l, l1]]) addStrut(b, p, q, .24, steel); for (const [p, q] of [[a1, c1], i % 2 ? [a, c1] : [a1, c], [l, a1], [l, c1]]) addStrut(b, p, q, .12, shade(steel, 1.1)); }
}

// Entrance on the plaza: a slanted dark frame round teal glass with the doors, the name in blue on the skin.
{ const [l, f] = frames[1], y = G + 3.05, u0 = l * .47, u1 = l * .74, H = 6.6, D = 6.5, d0 = 0x40464c;
  // Outline of the frame: left leg leans in below, right leg slants outwards to the ground.
  const out = [[u0 + .8, 0], [u0, H - .9], [u0 + .9, H], [u1 - 6.2, H], [u1 - 5, H - .6], [u1, 0]], inn = [[u0 + 2.6, 0], [u0 + 6, H - 1.5], [u0 + 6.2, H - 1.3], [u1 - 7, H - 1.3], [u1 - 6.4, H - 1.7], [u1 - 1.5, 0]], v = ([u, h], d) => f(u, y + h, d);
  for (let i = 0; i < 5; i++) { const p = out[i], q = out[i + 1], a = inn[i], c = inn[i + 1]; addQuad(b, v(p, D), v(a, D), v(c, D), v(q, D), d0); addQuad(b, v(p, 0), v(p, D), v(q, D), v(q, 0), shade(d0, 1.15)); addQuad(b, v(a, D), v(a, .6), v(c, .6), v(c, D), shade(d0, .75)); }
  // Glass front inside the frame, doors, white post row.
  const g = (u, yy, d = 0) => f(u, yy, d + 1.4), a = u0 + 2.6, c = u1 - 1.5; for (let i = 0; i < 12; i++) { const p = mix(a, c, i / 12), q = mix(a, c, (i + 1) / 12), cap = u => Math.min(H - 1.4, u < u0 + 6 ? (u - a) / 3.4 * (H - 1.4) : u > u1 - 7 ? (c - u) / 5.5 * (H - 1.4) : 9); if (cap(p) + cap(q) < .4) continue; addQuad(b, g(p, y), g(q, y), g(q, y + Math.max(.05, cap(q))), g(p, y + Math.max(.05, cap(p))), jitter(b, shade(teal, .8), .1), i % 3 ? GLOW : 0); if (i) panel(b, g, p - .05, p + .05, y, y + cap(p), .04, 0xa9b9b8); }
  bar(b, g, a + 2.2, c - 2.4, y + 2.6, y + 2.8, 0, .1, 0xa9b9b8); for (const k of [-3, 0, 3]) { const m = (a + c) / 2 + k; bar(b, g, m - 1.15, m + 1.15, y, y + 2.6, .02, .14, 0x31393e); for (const s of BOTH) panel(b, g, m + s * .55 - .5, m + s * .55 + .5, y + .1, y + 2.5, .16, 0x6f949a, GLOW); }
  addQuad(b, f(u0 + .8, y + .02, 0), f(u0 + .8, y + .02, D + 1), f(u1, y + .02, D + 1), f(u1, y + .02, 0), 0x9b9890); addQuad(b, f(u0 + .8, y - .8, D + 1), f(u1, y - .8, D + 1), f(u1, y + .02, D + 1), f(u0 + .8, y + .02, D + 1), 0x7b7871);
  // On the skin: vents, name, picture board (plain).
  const [L, s] = run(edge[1], edge[2]), Y = LOW; for (const u of [11.5, 19]) { panel(b, s, u - 2.6, u + 2.6, E - 3.4, E - 1.6, .05, 0x858a8c); for (let k = 1; k < 5; k++) panel(b, s, u - 2.5, u + 2.5, E - 3.4 + k * .36, E - 3.3 + k * .36, .07, 0x6b7072); }
  signText(b, s, '제주항공우주박물관', 18.5, Y + 2.7, 1.75, { d: .12, hex: 0x2c4a86, w: .15 }); bar(b, s, 29.2, 36.6, Y + 1.5, Y + 7.2, 0, .18, 0x4f8d78); bar(b, s, 31.6, 35.8, Y + 3.3, Y + 6.6, .18, .22, 0x2f3b42); }

// Asphalt strips laid on the ground: [from, to, half width, heights in three rows].
const strips = [
  [[-27.6, 87.8], [68.6, 44.4], 4.3, [[-2.84, -2.24, -1.37, -.94, -.8, -.52, -.44, -.8, -.98, -.76, -.53, -.3, -.07], [-2.99, -2.35, -1.5, -1.04, -1.01, -.77, -.78, -1.21, -1.3, -1.01, -.76, -.55, -.32], [-3.17, -2.46, -1.58, -1.05, -1.12, -1.05, -1.16, -1.61, -1.62, -1.23, -.96, -.78, -.54]]],
  [[-24, 121], [76, 76], 5, [[-3.89, -3.37, -2.87, -2.27, -1.74, -1.84, -2.17, -2.16, -2.45, -2.76, -2.6, -2.25, -2], [-3.7, -3.18, -2.88, -2.5, -2.06, -2.05, -2.35, -2.47, -2.72, -3.01, -2.95, -2.41, -2.07], [-3.54, -3.06, -2.9, -2.76, -2.41, -2.29, -2.67, -2.81, -2.94, -3.18, -3.05, -2.43, -2.01]]],
  [[69.5, 50], [77, 76], 5, [[-.52, -.95, -1.43, -1.81, -2.02], [-.65, -1.07, -1.53, -1.92, -2.06], [-.75, -1.15, -1.58, -1.98, -2.17]]]];
for (const [p, q, h, H] of strips) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L], N = H[0].length - 1, at = (i, r, d = .12) => { const t = i / N, k = r - 1, [x, z] = loc(mix(p[0], q[0], t) + n[0] * k * h, mix(p[1], q[1], t) + n[1] * k * h); return [x, Math.max(0, G + H[Math.round(r)][i] + d), z]; };
  for (let i = 0; i < N; i++) { for (let r = 0; r < 2; r++) up(at(i, r), at(i + 1, r), at(i + 1, r + 1), at(i, r + 1), jitter(b, asphalt, .03)); for (const r of [0, 2]) { const a = at(i, r), c = at(i + 1, r), o = at(i, 1); off([o[0], a[1], o[2]], a, c, at(i + 1, r, -.35), at(i, r, -.35), 0x8b877f); } if (N > 6 && i % 2) { const m = (t, s) => { const v = m3(at(i, 1, .135), at(i + 1, 1, .135), t); const [x, z] = loc(n[0] * s, n[1] * s); return [v[0] + x, v[1], v[2] + z]; }; up(m(.2, .12), m(.7, .12), m(.7, -.12), m(.2, -.12), 0xb9b6ad); } } }
const ground = ([p, q, , H], x, z) => { const L2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2, N = H[1].length - 1, t = Math.max(0, Math.min(.999, ((x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1])) / L2)) * N, i = Math.floor(t); return G + mix(H[1][i], H[1][i + 1], t - i) + .13; };
function plane({ x, z, turn, y, s = 1, body, under, hull, wings, gear, props = [], canopy = null }) {
  const c = Math.cos(turn), n = Math.sin(turn), A = ([u, h, d]) => [x + (u * c + d * n) * s, y + h * s, z + (-u * n + d * c) * s], E = 8;
  // hull stations from nose (+d) to tail: [d, half width, half height, centre]
  for (let i = 1; i < hull.length; i++) for (let e = 0; e < E; e++) {
    const q = [[i - 1, e], [i - 1, e + 1], [i, e + 1], [i, e]].map(([k, j]) => { const [d, rx, ry, cy] = hull[k], a = j / E * 2 * Math.PI; return A([Math.sin(a) * rx, cy + Math.cos(a) * ry, d]); });
    addQuad(b, ...q, canopy && i >= canopy[0] && i <= canopy[1] && (e === 0 || e === E - 1) ? 0x33434b : e > 2 && e < 5 ? under : shade(body, i % 2 ? 1 : .96));
  }
  // surfaces: root and tip chords [d front, d back], both faces plus the edges
  for (const { root, tip, r, t, th = .16, both = true, hex = body } of wings) for (const k of both ? BOTH : [1]) {
    const v = (p, d, e) => A([p[0] * k + (r === 'fin' ? e : 0), p[1] + (r === 'fin' ? 0 : e), d]), a = v(root.p, root.d[0], 0), a2 = v(root.p, root.d[1], 0), mu = v(root.p, mix(...root.d, .4), th), md = v(root.p, mix(...root.d, .4), -th), c0 = v(tip.p, tip.d[0], 0), c1 = v(tip.p, tip.d[1], 0), tu = v(tip.p, mix(...tip.d, .4), th * .5), td = v(tip.p, mix(...tip.d, .4), -th * .5);
    for (const [q, g] of [[[a, mu, tu, c0], 1], [[mu, a2, c1, tu], .97], [[md, a, c0, td], .8], [[a2, md, td, c1], .8]]) addQuad(b, ...(k > 0 ? q.reverse() : q), shade(hex, g));
    addQuad(b, c0, tu, c1, td, shade(hex, .9));
  }
  for (const [u, d, h, w] of gear) { addStrut(b, A([u, w, d]), A([u, h, d]), .07 * s + .03, 0x6d7274); for (const k of BOTH) { const ring = (o, a) => A([o, w + Math.sin(a) * w, d + Math.cos(a) * w]); for (let e = 0; e < 6; e++) { const a = e / 6 * 6.283, g = (e + 1) / 6 * 6.283; if (k > 0) addQuad(b, ring(-.14, a), ring(.14, a), ring(.14, g), ring(-.14, g), 0x2d2e2f); addTri(b, ring(k * .14, a), ring(k * .14, g), A([k * .14, w, d]), 0x55585a); } } }
  for (const [u, h, d, r0, len] of props) {
    for (let e = 0; e < 8; e++) { const a = e / 8 * 6.283, g = (e + 1) / 8 * 6.283, R = (dd, rr, aa) => A([u + Math.cos(aa) * rr, h + Math.sin(aa) * rr, dd]); addQuad(b, R(d - len, r0 * .5, a), R(d, r0, a), R(d, r0, g), R(d - len, r0 * .5, g), e < 4 ? shade(body, 1.03) : under); addTri(b, R(d, r0, a), A([u, h, d + .7]), R(d, r0, g), dark); }
    for (let e = 0; e < 3; e++) { const a = e * 2.094 + .4, q = (rr, o) => A([u + Math.cos(a) * rr - Math.sin(a) * o, h + Math.sin(a) * rr + Math.cos(a) * o, d + .45]); addQuad(b, q(.2, -.12), q(2.1, -.16), q(2.15, .16), q(.2, .12), 0x3c3f41); }
  }
}
const park = (strip, x, z, hx, hz, kind) => { const [u, v] = loc(hx, hz), [lx, lz] = loc(x, z); plane({ x: lx, z: lz, y: ground(strips[strip], x, z), turn: Math.atan2(u, v), ...kind }); };
const jet = { body: 0x8b9396, under: 0xa9aeb0, canopy: [2, 2], s: .92,
  hull: [[9.4, .05, .05, 2], [5.8, .72, .8, 2.2], [4.2, .95, 1.1, 2.35], [1.6, 1.45, 1.1, 2.3], [-5.5, 1.2, .75, 2.1], [-9.2, .12, .2, 2.6]],
  wings: [{ root: { p: [1, 1.85], d: [2.2, -4.6] }, tip: { p: [4.1, 1.95], d: [-2.2, -5] } }, { root: { p: [4.1, 1.95], d: [-1.9, -5] }, tip: { p: [5.85, 2.55], d: [-4, -5.3] } }, { root: { p: [.4, 2.5], d: [-5.6, -8] }, tip: { p: [2.7, 1.8], d: [-7.4, -8.9] } }, { root: { p: [0, 2.7], d: [-3, -8.6] }, tip: { p: [0, 5], d: [-7.4, -9] }, r: 'fin', both: false }],
  gear: [[2.2, -1.6, 1.9, .42], [-2.2, -1.6, 1.9, .42], [0, 5.2, 1.7, .32]] };
const swept = { body: 0xc3c4c0, under: 0xa9acab, canopy: [2, 2],
  hull: [[5.6, .5, .5, 1.75], [3.4, .66, .75, 1.8], [2, .7, 1, 1.9], [0, .8, .85, 1.8], [-3.4, .6, .65, 1.8], [-5.4, .4, .42, 1.85]],
  wings: [{ root: { p: [.6, 1.4], d: [2.2, -.6] }, tip: { p: [5.7, 1.7], d: [-1.9, -3.3] } }, { root: { p: [0, 2.2], d: [-3.6, -5] }, tip: { p: [2.3, 2.5], d: [-5, -5.9] } }, { root: { p: [0, 2], d: [-2.4, -5.2] }, tip: { p: [0, 4.3], d: [-5, -6.2] }, r: 'fin', both: false }],
  gear: [[1.3, -.6, 1.4, .33], [-1.3, -.6, 1.4, .33], [0, 3.6, 1.3, .25]] };
const twin = { s: .62, body: 0x7d8583, under: 0x9ea2a0, canopy: [1, 1],
  hull: [[11.4, .9, .9, 2.4], [9.6, 1.6, 1.65, 2.7], [7.6, 1.75, 1.95, 2.9], [-1.5, 1.75, 1.95, 2.9], [-9, .75, .9, 4.2], [-11.6, .2, .5, 4.6]],
  wings: [{ root: { p: [0, 4.7], d: [4.3, .2] }, tip: { p: [12, 5.2], d: [3, 1] }, th: .3 }, { root: { p: [0, 5], d: [-8.6, -11.4] }, tip: { p: [5.2, 5.3], d: [-9.3, -11.1] } }, { root: { p: [0, 4.9], d: [-7, -11.8] }, tip: { p: [0, 9], d: [-10, -12] }, r: 'fin', both: false }],
  gear: [[1.9, .6, 2, .55], [-1.9, .6, 2, .55], [0, 8.6, 1.6, .4]], props: [[4.4, 4.6, 6.4, .85, 5.4], [-4.4, 4.6, 6.4, .85, 5.4]] };
const light = { body: 0xcac8c0, under: 0xb1b0aa, canopy: [2, 2],
  hull: [[2.6, .45, .45, 1.35], [1.5, .55, .6, 1.4], [.6, .6, .8, 1.55], [-1.2, .5, .7, 1.5], [-5, .12, .25, 1.75]],
  wings: [{ root: { p: [0, 2.3], d: [1, -.6] }, tip: { p: [5.3, 2.4], d: [.8, -.4] }, th: .12 }, { root: { p: [0, 1.7], d: [-4, -5] }, tip: { p: [1.7, 1.75], d: [-4.3, -5] } }, { root: { p: [0, 1.8], d: [-3.4, -5] }, tip: { p: [0, 3.1], d: [-4.4, -5.2] }, r: 'fin', both: false }],
  gear: [[1.2, -.1, 1.1, .25], [-1.2, -.1, 1.1, .25], [0, 2, 1.1, .22]], props: [] };
park(1, 42.5, 91.2, -1, -.05, swept); park(1, 58, 84.1, -1, -.08, swept); park(1, 20.5, 101.2, -1, -.16, jet); park(1, -.6, 110.6, -1, -.16, jet); park(0, 33.6, 60.4, 1, -.95, twin); park(0, 20.6, 66.3, .75, -1, light);
await finishModel(b, id, { quantum: .004, fine: 1 });
