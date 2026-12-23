// Jeju Museum of Contemporary Art in the Jeoji culture and arts village (2007,
// Kim Seok-yoon). Several separate blocks set at angles to one another: a long
// two-storey bar with a green roof valley between two white sloped strips, a
// wide middle block with a pale teal roof joined to it by a short link, a low
// deck-roofed hall to the north west, a slim one to the east, and a white
// tensile roof over the open-air stage with its earth seats. Published: every
// wall is basalt cut into slabs and laid flat with open gaps. Plan after the
// aerial picture on the mapped outline; heights and openings are estimates.
// World axes: +X east, +Z south. Pivot ground is y = 2.14.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { lavaWall, runFrame } from './lib/jeju-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2007, [.68, .58, .4]), id = 'art-jeju-jeoji', G = 2.14;
const SLAB = [0x5f5e5c, 0x6b6966, 0x565557, 0x74716b, 0x62605b], concrete = 0xa19d94, white = 0xd6d6d0, glass = 0x46585f, frame = 0x3a3f41, green = 0x7d9472, teal = 0x86aea2, deckHex = 0x8d8378;
const face = (hex, want, ...q) => { const e = q[1].map((v, i) => v - q[0][i]), g = q[2].map((v, i) => v - q[0][i]), c = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; addQuad(b, ...(c[0] * want[0] + c[1] * want[1] + c[2] * want[2] < 0 ? q.reverse() : q), hex); };

// A block in its own turned frame: u along, v across (v+ is to the right of u).
const turned = (cx, cz, ang) => { const c = Math.cos(ang), s = Math.sin(ang), at = (u, v) => [cx + u * c - v * s, cz + u * s + v * c], p3 = (u, y, v) => { const [x, z] = at(u, v); return [x, y, z]; };
  const wall = (side, u0, u1, v0, v1) => { const [p, q] = { right: [[u0, v1], [u1, v1]], left: [[u1, v0], [u0, v0]], end: [[u1, v1], [u1, v0]], start: [[u0, v0], [u0, v1]] }[side]; return runFrame(at(...p), at(...q)); };
  const box = (u0, u1, y0, y1, v0, v1, hex, { bottom = false, bucket = 0, top = true } = {}) => { for (const k of ['right', 'left', 'end', 'start']) { const { l, f } = wall(k, u0, u1, v0, v1); panel(b, f, 0, l, y0, y1, 0, hex, bucket); } if (top) face(hex, [0, 1, 0], p3(u0, y1, v0), p3(u1, y1, v0), p3(u1, y1, v1), p3(u0, y1, v1)); if (bottom) face(shade(hex, .8), [0, -1, 0], p3(u0, y0, v0), p3(u1, y0, v0), p3(u1, y0, v1), p3(u0, y0, v1)); };
  return { at, p3, wall, box }; };

// Basalt slabs laid flat: long thin courses with dark open joints.
function skin({ l, f }, y0, y1, wins = [], { row = .5, len = 3 } = {}) {
  panel(b, f, 0, l, 0, y1, -.1, 0x2c2c2d); const lo = Math.max(y0, 0), rows = Math.max(1, Math.round((y1 - lo) / row)), h = (y1 - lo) / rows;
  for (let j = 0; j < rows; j++) { const a = lo + j * h, c = a + h - .09; let cuts = [[0, l]]; for (const [u0, u1, s, e] of wins) if (c > s && a < e) cuts = cuts.flatMap(([m, n]) => [[m, Math.min(n, u0 - .08)], [Math.max(m, u1 + .08), n]].filter(([x, y]) => y - x > .1));
    for (const [m, n] of cuts) for (let u = m; u < n - .02;) { let v = u + len * (.6 + b.rng() * .9); if (v > n - .9) v = n; panel(b, f, u + .015, v - .015, a, c, b.rng() * .05, jitter(b, SLAB[Math.floor(b.rng() * 5)], .1)); u = v; } }
  for (const [u0, u1, s, e] of wins) { const n = Math.max(1, Math.round((u1 - u0) / 1.5)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const on = b.rng() < .45; panel(b, f, u0 + i * w + .04, u0 + (i + 1) * w - .04, s, e, -.06, jitter(b, glass, .14), on ? GLOW : 0); if (i) bar(b, f, u0 + i * w - .04, u0 + i * w + .04, s, e, -.06, .04, frame); }
    if (e - s > 3.4) bar(b, f, u0, u1, (s + e) / 2 - .06, (s + e) / 2 + .06, -.06, .04, frame); for (const u of [u0 - .1, u1]) bar(b, f, u, u + .1, s - .1, e + .1, -.08, .12, concrete); for (const y of [s - .1, e]) bar(b, f, u0 - .1, u1 + .1, y, y + .1, -.08, .12, concrete); }
}

// Long bar, north west to south east.
const A = Math.atan2(21, 31.55), B = turned(.5, 10, A), L = 19, W = 4.1, T = G + 8.6;
{ const y0 = 0;
  skin(B.wall('right', -L, L, -W, W), y0, T, [[3, 12.5, G + 5.2, G + 7.2], [4, 7, G + .6, G + 3], [16.6, 21.4, G + .3, G + 3.2], [16.6, 21.4, G + 4.6, G + 7.4], [25.5, 35, G + 5.2, G + 7.2], [27, 33.5, G + 1.1, G + 3.4]]);
  skin(B.wall('left', -L, L, -W, W), y0, T, [[2.5, 4, G + 1, G + 7.2], [7.4, 13, G + 5, G + 7.2], [25, 26, G + .6, G + 7.4], [29, 35, G + 5.2, G + 7.2]]);
  skin(B.wall('end', -L, L, -W, W), y0, T, [[1.2, 7, G + 4.7, G + 7.5], [1.2, 7, G + 1.2, G + 3.7]]); skin(B.wall('start', -L, L, -W, W), y0, T, [[3, 5.2, G + 1, G + 7.2]]);
  // Green valley, white strips that fall inwards, open in the middle.
  B.box(-L - .25, L + .25, T, T + .3, -W - .25, W + .25, concrete, { bottom: true }); face(green, [0, 1, 0], B.p3(-L + .1, T + .34, -W + .2), B.p3(L - .1, T + .34, -W + .2), B.p3(L - .1, T + .34, W - .2), B.p3(-L + .1, T + .34, W - .2));
  for (const s of BOTH) for (const [u0, u1] of [[-L, -3.2], [2.4, L]]) { const o = s * (W + .15), i = s * (W - 1.95), hi = T + 1.75, lo = T + 1.05;
    for (let k = 0; k < 4; k++) { const p = u0 + (u1 - u0) * k / 4, q = u0 + (u1 - u0) * (k + 1) / 4; face(jitter(b, white, .03), [0, 1, 0], B.p3(p + .02, hi, o), B.p3(q - .02, hi, o), B.p3(q - .02, lo, i), B.p3(p + .02, lo, i)); }
    const f = (v, y, w) => B.p3(v, y, w), c = B.p3(0, 0, o).map((v, k) => v - B.p3(0, 0, 0)[k]); face(white, c, f(u0, T + .3, o), f(u1, T + .3, o), f(u1, hi, o), f(u0, hi, o)); face(glass, c.map(v => -v), f(u0, T + .3, i), f(u1, T + .3, i), f(u1, lo, i), f(u0, lo, i));
    for (const [u, d] of [[u0, -1], [u1, 1]]) face(shade(white, .85), B.p3(d, 0, 0).map((v, k) => v - B.p3(0, 0, 0)[k]), f(u, T + .3, o), f(u, hi, o), f(u, lo, i), f(u, T + .3, i)); } }

// Middle block: teal roof, raised galleries with white caps, pale plant deck.
const C = turned(14.4, -1.8, -.157), CU = 14, CV = 8.2, H = G + 8.3;
{ skin(C.wall('right', -CU, CU, -CV, CV), 0, H, [[1.6, 9.6, G + 1.3, G + 4.4], [13, 14, G + 1.8, G + 7], [16, 17, G + 1.8, G + 7], [20, 26, G + 5, G + 7]]);
  skin(C.wall('left', -CU, CU, -CV, CV), 0, H, [[3, 10, G + 5, G + 7], [13.5, 14.3, G + 2, G + 7], [18, 25, G + 1.8, G + 4]]); skin(C.wall('end', -CU, CU, -CV, CV), 0, H, [[3, 5.4, G + 2.4, G + 6.8]]); skin(C.wall('start', -CU, CU, -CV, CV), 0, H, [[9.4, 14.6, G + 1.2, G + 4], [9.4, 14.6, G + 5, G + 7.2]]);
  for (const [u0, u1, v0, v1] of [[-CU, CU, CV - .3, CV], [-CU, CU, -CV, -CV + .3], [-CU, -CU + .3, -CV, CV], [CU - .3, CU, -CV, CV]]) C.box(u0 - .04, u1 + .04, H, H + .6, v0 - .04, v1 + .04, concrete);
  const top = (u0, u1, v0, v1, y, hex) => face(hex, [0, 1, 0], C.p3(u0, y, v0), C.p3(u1, y, v0), C.p3(u1, y, v1), C.p3(u0, y, v1)); top(-CU, CU, -CV, CV, H + .02, teal); top(6, CU - .4, -2.6, CV - .4, H + .1, 0xaaa398); top(-CU + .4, -CU + 4, -CV + 2.5, 3, H + .1, 0x9d968c);
  C.box(-CU + 3.4, 8, H, H + 1.5, -CV + .1, -CV + 2, white); C.box(-6, 7.6, H, H + 2.1, -2.4, -.5, white); C.box(-6, 7.6, H, H + 1.3, -.5, 2.4, 0x5d625f); top(-5.4, 7, 0, 2, H + 1.33, 0x6f7f70); C.box(-6.6, -6, H, H + 1.8, -2.4, 6.4, 0x7a7770);
  C.box(-6, 6, H, H + 1.2, 5, 6.6, white); C.box(-5, 5, H, H + .7, 2.8, 4.6, 0x8a857b); for (const [u, v, w] of [[4.4, 3.4, 1.4], [8.4, 2.4, 1.5], [9, -.8, 1]]) { C.box(u - w, u + w, H, H + 1.7, v - 1, v + 1, 0xb4b1a8); C.box(u - w + .25, u + w - .25, H + 1.7, H + 1.74, v - .75, v + .75, 0x4d5354); }
  C.box(-CU - .2, CU + .2, H - .32, H, -CV - .35, CV + .35, concrete, { bottom: true, top: true });
}
// Link between bar and middle block, with the lobby in the fold.
{ const K = turned(-.6, 3.8, A - Math.PI / 2 + .1); K.box(-5, 5.4, 0, T - .1, -2.5, 2.5, 0x4a4a4a); K.box(-5.2, 5.6, T - .1, T + .32, -2.7, 2.7, concrete); face(0x82a18a, [0, 1, 0], K.p3(-6, T + .37, -2.4), K.p3(5.4, T + .37, -2.4), K.p3(5.4, T + .37, 2.4), K.p3(-6, T + .37, 2.4)); }
{ const p = B.at(8, -W), q = C.at(-9.4, CV), r = runFrame(p, q), y = G + 1; const run = r.l > .5 ? r : null;
  if (run) { const n = Math.max(2, Math.round(r.l / 1.3)), w = r.l / n; panel(b, r.f, 0, r.l, 0, y, .1, 0x6b6861); for (let i = 0; i < n; i++) { panel(b, r.f, i * w + .05, (i + 1) * w - .05, y, y + 3.1, .1, jitter(b, 0x55686f, .1), GLOW); bar(b, r.f, i * w - .05, i * w + .05, y, y + 3.1, .1, .24, frame); } bar(b, r.f, -.2, r.l + .2, y + 3.1, y + 3.5, -.4, 2.6, concrete); } }

// Slim eastern hall and low north-western hall, both with deck roofs.
const slim = (o, U, V, y, wins, cut) => { skin(o.wall('right', -U, U, -V, V), 0, y, wins.right); skin(o.wall('left', -U, U, -V, V), 0, y, wins.left); skin(o.wall('end', -U, U, -V, V), 0, y, wins.end); skin(o.wall('start', -U, U, -V, V), 0, y, wins.start);
  o.box(-U - .5, U + .5, y, y + .36, -V - .5, V + .5, concrete, { bottom: true }); const n = Math.round(2 * U / 2.4), w = 2 * U / n; for (let i = 0; i < n; i++) face(jitter(b, i < cut ? 0x6f665d : deckHex, .05), [0, 1, 0], o.p3(-U + i * w + .03, y + .42, -V), o.p3(-U + (i + 1) * w - .03, y + .42, -V), o.p3(-U + (i + 1) * w - .03, y + .42, V), o.p3(-U + i * w + .03, y + .42, V)); };
const E = turned(31.2, -14.8, 1.369), N = turned(-23.4, -19.2, A);
slim(E, 12.6, 3.5, G + 6.6, { right: [[3, 9, G + 2.4, G + 4.6], [12, 12.8, G + 2, G + 6], [16, 22, G + 2.4, G + 4.6]], left: [[4, 5, G + 2.2, G + 6], [9, 10, G + 2.2, G + 6], [14, 20, G + 4.4, G + 5.8]], end: [[1.4, 5.6, G + 2, G + 5.6]], start: [] }, 4);
slim(N, 8.8, 4, G + 3.6, { right: [[2, 7, G + .6, G + 2.7], [10, 15, G + .6, G + 2.7]], left: [[3, 14, G + 1, G + 2.8]], end: [[2, 6, G + .4, G + 2.7]], start: [[2.5, 5.5, G + .4, G + 2.7]] }, 0);
// Free wall and paved walk that tie the low hall to the bar, small round-cornered store.
{ const p = N.at(-11, 5.4), q = B.at(-L, -W + .4); lavaWall(b, [p, q], .4, G + 2.4, { size: 1.1, course: .5 }); const s = turned(-15.6, -8.2, A); s.box(-3.6, 3, 0, G + 2.7, -1.6, 3, 0x6b6966); s.box(-3.8, 3.2, G + 2.7, G + 3, -1.8, 3.2, 0xb5aea2); }

// White tensile roof over the stage: concave edges, high and low corners.
{ const Q = [[-12, 12.6, 6.2], [1.6, 23, 3.7], [-4.8, 31, 6.2], [-19, 20.6, 3.7]], n = 8, mid = [-8.5, 21.8];
  const P = (u, v) => { const w = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v], p = [0, 1, 2].map(k => Q.reduce((a, q, i) => a + q[k] * w[i], 0)), e = Math.max(4 * u * (1 - u) * (2 * v - 1) ** 2, 4 * v * (1 - v) * (2 * u - 1) ** 2) * .3; return [p[0] + (mid[0] - p[0]) * e, G + p[2] + .9 * 16 * u * (1 - u) * v * (1 - v), p[1] + (mid[1] - p[1]) * e]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [P(i / n, j / n), P((i + 1) / n, j / n), P((i + 1) / n, (j + 1) / n), P(i / n, (j + 1) / n)]; face(jitter(b, 0xdcdcd8, .02), [0, 1, 0], ...q); face(0xb9bab5, [0, -1, 0], ...q.map(p => [p[0], p[1] - .06, p[2]])); }
  for (const [x, z, y] of Q) { const d = [x - mid[0], z - mid[1]], l = Math.hypot(...d), o = [x + d[0] / l * .7, z + d[1] / l * .7]; addStrut(b, [o[0], 0, o[1]], [o[0], G + y + .8, o[1]], .13, 0xc3c5c3); addStrut(b, [o[0], G + y + .5, o[1]], [x, G + y, z], .035, frame); addStrut(b, [o[0], G + y + .7, o[1]], [o[0] + d[0] / l * 2.2, .8, o[1] + d[1] / l * 2.2], .035, frame); }
  const S = turned(-7.4, 20.2, A); S.box(-6.2, 6.2, 0, G + .55, -3.4, 3.4, 0x77736b); face(0x7a6552, [0, 1, 0], S.p3(-6, G + .57, -3.2), S.p3(6, G + .57, -3.2), S.p3(6, G + .57, 3.2), S.p3(-6, G + .57, 3.2));
  // Earth seats edged with stone, in arcs before the stage.
  const a0 = Math.atan2(.81, -.58), R = 6, m = 9, o = [-7.4, 20.2]; for (let k = 0; k < R; k++) { const r0 = 11 + k * 2, y = G - 1 + k * .18, sp = .62 + k * .015; for (let i = 0; i < m; i++) { const t = j => a0 - sp + 2 * sp * j / m, p = (r, j, h) => [o[0] + Math.cos(t(j)) * r, h, o[1] + Math.sin(t(j)) * r], out = p(1, i + .5, 0).map((v, e) => e === 1 ? 0 : v - o[e / 2]);
    face(jitter(b, 0x5d5a55, .1), out.map(v => -v), p(r0, i, y - .22), p(r0, i + 1, y - .22), p(r0, i + 1, y), p(r0, i, y)); face(jitter(b, k % 2 ? 0x7a6a54 : 0x75694f, .06), [0, 1, 0], p(r0, i, y), p(r0, i + 1, y), p(r0 + 2, i + 1, y), p(r0 + 2, i, y));
    if (k === R - 1) face(0x625f59, out, p(r0 + 2, i, 0), p(r0 + 2, i + 1, 0), p(r0 + 2, i + 1, y), p(r0 + 2, i, y)); if (i === 0 || i === m - 1) { const j = i ? m : 0, tn = [-Math.sin(t(j)), 0, Math.cos(t(j))].map(v => i ? v : -v); face(0x625f59, tn, p(r0, j, 0), p(r0 + 2, j, 0), p(r0 + 2, j, y), p(r0, j, y)); } } }
}

// Paved walk from the east gate to the lobby, name wall and stones.
{ const pts = [[42.5, 1.6], [30, 9.6], [21, 11.6], [12.6, 12.4]], w = 2.1, y = [2.5, 1.9, 1.45, 1.05]; for (let i = 0; i < 3; i++) { const { l } = runFrame(pts[i], pts[i + 1]), n = Math.round(l / 2.2); for (let k = 0; k < n; k++) { const p = t => pts[i].map((v, e) => v + (pts[i + 1][e] - v) * t), a = p(k / n), c = p((k + 1) / n), h = t => G + .12 + y[i] + (y[i + 1] - y[i]) * t, d = [(c[1] - a[1]), -(c[0] - a[0])], q = Math.hypot(...d), s = [d[0] / q * w, d[1] / q * w];
    face(jitter(b, 0xa39b8c, .06), [0, 1, 0], [a[0] + s[0], h(k / n), a[1] + s[1]], [c[0] + s[0], h((k + 1) / n), c[1] + s[1]], [c[0] - s[0], h((k + 1) / n), c[1] - s[1]], [a[0] - s[0], h(k / n), a[1] - s[1]]); for (const e of BOTH) face(0x5f5c57, [d[0] * e, 0, d[1] * e], [a[0] + s[0] * e, 1.4, a[1] + s[1] * e], [c[0] + s[0] * e, 1.4, c[1] + s[1] * e], [c[0] + s[0] * e, h((k + 1) / n), c[1] + s[1] * e], [a[0] + s[0] * e, h(k / n), a[1] + s[1] * e]); } }
  lavaWall(b, [[40.6, 6.6], [30.6, 13.6], [22, 16]], G + 1, 1.5, { size: .8, course: .4 });
  const r = C.wall('right', -CU, CU, -CV, CV); signText(b, r.f, '제주현대미술관', 22.6, G + 3.1, .92, { d: .16, hex: 0xe2ded2, gap: .14 });
  for (const [x, z, k] of [[17.4, 15.6, 0], [26.4, 6.6, 1]]) for (let i = 0; i < 3; i++) addPolyFrustum(b, { cx: x + (i % 2 ? .1 : -.08), cz: z, y0: G + 1 + i * .72, y1: G + 1.7 + i * .72, r0: .8 - i * .12, r1: .74 - i * .12, sides: 6 + i % 2, hex: (i + k) % 2 ? 0x77736b : 0x5b5a58 });
  for (const [x, z] of [[35, 4.4], [25.6, 8.4], [17, 9.9]]) { addBox(b, x - .06, x + .06, G, G + 2.7, z - .08, z + .08, 0x3f4344); addBox(b, x - .1, x + .1, G + 2.7, G + 2.9, z - .1, z + .1, 0xe6cb95, GLOW); }
  for (const [x, z, s, y] of [[22, 18, 1.1, 1.4], [27, 16, 1.2, 1.6], [34, 12.6, 1.1, 2.1], [20, 24, 1.3, 1.2], [-12, -12.6, 1.2, 0], [-7, -8, 1, .1], [23.6, -12.6, 1.2, 1.4], [24.6, -19, 1.1, 1.4], [-20, 2, 1.2, -.5]]) addBlob(b, { x, y: G + y + s * .4, z, rx: s * 1.4, ry: s * .8, rz: s * 1.1, hex: [0x44562f, 0x4f5b38, 0x3b4c2d][Math.round(s * 10) % 3], jit: .2, sub: 1, seed: Math.round(x * 13 + z * 7) + 400 }); }
await finishModel(b, id, { fine: 1, quantum: .002 });
