// Balwangsan summit house: tapered white tower on rubble stone, glass lift, long red roofed hall,
// and the skywalk on branching columns with its round deck, mast and arched tunnel.
// Local z runs from the north end of the skywalk (-) to the tower (+), x to the east.
// node scripts/gen-obs-pyeongchang-balwangsan.mjs && node scripts/regional-landmarks/gangwon/finish.mjs obs-pyeongchang-balwangsan
import { mulberry32 } from './lib/heritage-park-kit.mjs';
import { painted, frame, block, bar, lathe, tint, save, isMain, tris } from './gen-pyeongchang-woljeongsa-pagoda.mjs';

const { PI, cos, sin, min, max, abs, hypot, round } = Math;
const lerp = (a, b, t) => a + (b - a) * t, rnd = mulberry32(9);
const F = 2, DECK = F + 22.5; // plaza level, skywalk level
const RED = '#68332e', TRIM = '#5b2622', WHITE = '#e8e4d8', WOOD = '#7a4a32', GLASS = '#8fa9ae';
const STONE = ['#8d8371', '#a3977f', '#776f61', '#b3a78d', '#968a74'];

// Rubble wall between two bottom and two top corners (seen from outside, left to right)
function rubble(b, a, c, d, e, nx, ny) {
  const at = (u, v) => a.map((_, k) => lerp(lerp(a[k], c[k], u), lerp(e[k], d[k], u), v));
  b.pushQuad(0, at(0, 0), at(1, 0), at(1, 1), at(0, 1), '#5d5548');
  const n = [(c[2] - a[2]), 0, -(c[0] - a[0])], l = hypot(n[0], n[2]) || 1, o = p => [p[0] - n[0] / l * .05, p[1], p[2] - n[2] / l * .05];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const s = (j & 1) * .5, g = .08, u0 = max(0, (i - s + g + rnd() * .1) / nx), u1 = min(1, (i + 1 - s - rnd() * .1) / nx), v0 = (j + .07) / ny, v1 = (j + .95) / ny; if (u1 - u0 < .2 / nx) continue;
    b.pushQuad(0, o(at(u0, v0)), o(at(u1, v0 + .02)), o(at(u1 - .02, v1)), o(at(u0 + .02, v1)), STONE[(i * 3 + j * 7) % 5]); }
}

// Metal hip roof with standing seams: eave half sizes ex, ez, ridge half length along z (gz) at height top
function hipRoof(b, ex, ez, y, top, gz, { seams = 1.6, drop = .45, soffit = 1.6 } = {}) {
  for (const s of [-1, 1]) {
    const n = round(2 * ez / seams), side = (i, t) => { const z = -ez + 2 * ez * i / n, zt = max(-gz, min(gz, z)); return [s * ex * (1 - t), lerp(y, top, t), lerp(z, zt, t)]; };
    for (let i = 0; i < n; i++) { const q = [side(i, 0), side(i + 1, 0), side(i + 1, 1), side(i, 1)]; b.pushQuad(0, ...(s > 0 ? q.reverse() : q), tint(RED, i & 1 ? 1.18 : .92)); }
    const m = round(2 * ex / seams), end = (i, t) => [lerp(-ex + 2 * ex * i / m, 0, t), lerp(y, top, t), s * lerp(ez, gz, t)];
    for (let i = 0; i < m; i++) { const q = [end(i, 0), end(i + 1, 0), end(i, 1)]; b.pushTri(0, ...(s > 0 ? q : q.reverse()), tint(RED, i & 1 ? 1.1 : .86)); }
    for (const [p, q] of [[[s * ex, ez], [s * ex, -ez]], [[-s * ex, s * ez], [s * ex, s * ez]]]) { const A = [p[0], y, p[1]], B = [q[0], y, q[1]], d = v => [v[0], v[1] - drop, v[2]], i = v => [v[0] - Math.sign(v[0]) * soffit, y - drop + .1, v[2] - Math.sign(v[2]) * soffit];
      const S = p[0] === q[0] ? s > 0 : s > 0; b.pushQuad(0, ...(S ? [d(A), d(B), B, A] : [d(A), d(B), B, A]), TRIM); b.pushQuad(0, d(B), d(A), i(A), i(B), '#5a4030'); }
    for (const q of [-1, 1]) bar(b, [q * ex, y + .06, s * ez], [0, top + .06, s * gz], .16, tint(RED, 1.3));
  }
  if (gz > .1) bar(b, [0, top + .08, -gz], [0, top + .08, gz], .18, tint(RED, 1.3));
}

function tower(b) { // front faces +z
  const f = frame(b, -8.5, F, 29.5, -PI / 4), W0 = 6, W1 = 4.35, H = 21, S = 5.6, w = y => lerp(W0, W1, y / H), O = 2.7;
  for (let k = 0; k < 4; k++) { const g = frame(f, 0, 0, 0, k * PI / 2), P = (x, y, o = 0) => [x, y, w(y) + o], front = !(k & 1);
    const seg = front ? [[-1, -O], [O, 1]] : [[-1, 1]];
    for (const [a, c] of seg) { const X = (v, y) => abs(v) === 1 ? v * w(y) : v; rubble(g, P(X(a, -6), -6), P(X(c, -6), -6), P(X(c, S), S), P(X(a, S), S), front ? 4 : 11, 13);
      g.pushQuad(0, P(X(a, S), S, .12), P(X(c, S), S, .12), P(X(c, S + .3), S + .3, .12), P(X(a, S + .3), S + .3, .12), '#c9bea6');
      for (let j = 0; j < 3; j++) { const y0 = S + .3 + j * (H - S - .3) / 3, y1 = y0 + (H - S - .3) / 3; g.pushQuad(0, P(X(a, y0), y0), P(X(c, y0), y0), P(X(c, y1), y1), P(X(a, y1), y1), WHITE); } }
    if (front) { // tall recess: doors, red band, window, green louvres
      const R = -.55, q = (x0, x1, y0, y1, col, bk = 0, o = 0) => g.pushQuad(bk, P(x0, y0, R + o), P(x1, y0, R + o), P(x1, y1, R + o), P(x0, y1, R + o), col);
      for (const s of [-1, 1]) { const v = [P(s * O, -6), P(s * O, -6, R), P(s * O, 15.6, R), P(s * O, 15.6)]; g.pushQuad(0, ...(s < 0 ? v : v.reverse()), tint(WHITE, .8)); }
      g.pushQuad(0, P(-O - .3, 15.6, .15), P(O + .3, 15.6, .15), P(O + .3, 16.3, .15), P(-O - .3, 16.3, .15), tint(WHITE, 1.08)); for (const s of [0]) g.pushQuad(0, P(-O, 16.3), P(O, 16.3), P(O, H), P(-O, H), WHITE);
      q(-O, O, -6, 0, '#6b6458'); q(-O, O, 0, 3.4, '#3f4f50'); for (let i = 0; i < 4; i++) q(-O + .15 + i * 1.32, -O + 1.35 + i * 1.32, .15, 2.5, i === 1 || i === 2 ? '#7fa08c' : '#93a7a5', 2, .04); q(-O, O, 2.6, 2.8, WOOD, 0, .08);
      q(-O, O, 3.4, 5.6, '#8a3f33', 0, .3); q(-O, O, 5.6, 15.6, WOOD); for (let i = 0; i < 4; i++) for (const [y0, y1, c, bk] of [[5.9, 7, '#d9d3c4', 2], [7.2, 9.6, GLASS, 2], [9.8, 11.7, GLASS, 0], [12, 14.4, i % 2 ? '#7d8f4c' : '#74864a', 0], [14.6, 15.4, '#c8c2ae', 2]]) q(-O + .12 + i * 1.33, -O + 1.29 + i * 1.33, y0, y1, c, bk, .04);
      if (k === 0) block(g, 0, 3.3, w(3) + .6, 5.6, .25, 1.8, '#6d3a2e', 0, { bottom: true }); }
    // Belvedere storey: corner posts, dark red mullions, green panes and blue glass above
    const T = W1 - .25; g.pushQuad(0, [-T, H, T], [T, H, T], [T, H + 5.2, T], [-T, H + 5.2, T], '#5b2c28'); for (const s of [-1, 1]) g.pushQuad(0, [s * T - .45, H, T + .12], [s * T + .45, H, T + .12], [s * T + .45, H + 5.2, T + .12], [s * T - .45, H + 5.2, T + .12], WHITE);
    for (let i = 0; i < 4; i++) { const x = -3.2 + i * 1.65; g.pushQuad(0, [x, H + .4, T + .05], [x + 1.4, H + .4, T + .05], [x + 1.4, H + 3, T + .05], [x, H + 3, T + .05], i % 2 ? '#4f6e52' : '#5a7a5b'); g.pushQuad(2, [x, H + 3.3, T + .05], [x + 1.4, H + 3.3, T + .05], [x + 1.4, H + 4.9, T + .05], [x, H + 4.9, T + .05], '#7da0b4'); }
    g.pushQuad(0, [-W1, H - .1, W1 + .15], [W1, H - .1, W1 + .15], [W1, H + .3, W1 + .15], [-W1, H + .3, W1 + .15], TRIM); }
  hipRoof(frame(f, 0, 0, 0), 6, 6, H + 5.4, H + 8.9, .01, { seams: 1.5, soffit: 1.7 }); bar(f, [0, H + 8.8, 0], [0, H + 13.5, 0], .06, '#8b8f8f');
  // White service core and the free standing glass lift on the right hand side
  block(f, 8, -6, -2.5, 4.2, 34, 6, '#d5d9d8'); for (let i = 0; i < 4; i++) f.pushQuad(2, [10.13, 7 + i * 6, -1.2], [10.13, 7 + i * 6, -3.2], [10.13, 9 + i * 6, -3.2], [10.13, 9 + i * 6, -1.2], '#a9b7b8');
  const L = frame(f, 8.6, 0, 3.6), h = 30.5, r = 2.2; block(L, 0, -6, 0, 5.2, 6.3, 5.2, '#a9a69c');
  for (let k = 0; k < 4; k++) { const g = frame(L, 0, 0, 0, k * PI / 2); if (k === 2) continue; for (let i = 0; i < 12; i++) { const y0 = .3 + i * h / 12, y1 = y0 + h / 12; for (const s of [-1, 0]) g.pushQuad(i % 4 === 2 ? 2 : 0, [s * r + .08, y0 + .1, r], [s * r + r - .08, y0 + .1, r], [s * r + r - .08, y1 - .1, r], [s * r + .08, y1 - .1, r], tint(i % 2 ? '#a9cfcd' : '#9bc4c4', 1)); g.pushQuad(0, [-r, y0 - .1, r + .03], [r, y0 - .1, r + .03], [r, y0 + .1, r + .03], [-r, y0 + .1, r + .03], '#d9dedd'); } for (const s of [-1, 0, 1]) g.pushQuad(0, [s * r - .1, .3, r + .05], [s * r + .1, .3, r + .05], [s * r + .1, h + .5, r + .05], [s * r - .1, h + .5, r + .05], '#d9dedd'); }
  block(L, 0, .3, 0, 1.6, h - 1, 1.6, '#7e9799'); block(L, 0, h + .4, 0, 4.8, .3, 4.8, '#dfe3e2', 0, { bottom: true });
}

function hall(b) { // long summit hall, big red roof with a lower canopy and cross gables to the plaza (-x)
  const X0 = -15.5, X1 = 19, Z0 = -19.5, Z1 = 15, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, f = frame(b, cx, F, cz), hx = (X1 - X0) / 2, hz = (Z1 - Z0) / 2;
  const walls = (g, a, c, faces) => faces.forEach(k => { const half = k & 1 ? c : a, off = k & 1 ? a : c, q = frame(g, 0, 0, 0, k * PI / 2), n = round(2 * half / 3.4), Q = (x0, x1, y0, y1, o, col, bk = 0) => q.pushQuad(bk, [x0, y0, off + o], [x1, y0, off + o], [x1, y1, off + o], [x0, y1, off + o], col);
    Q(-half, half, -14, .2, .1, '#857b69'); Q(-half, half, .2, 9, 0, '#5d4636'); Q(-half, half, 4, 4.45, .9, '#d9cfb8'); q.pushQuad(0, [-half, 4.45, off + .9], [half, 4.45, off + .9], [half, 4.45, off], [-half, 4.45, off], '#a9a08c'); Q(-half, half, 5.35, 5.45, .85, '#caa06f');
    for (let i = 0; i <= n; i++) { const x = -half + 2 * half * i / n; block(q, x, -3, off + .35, .8, 6, .8, STONE[i % 5]); block(q, x, 3, off + .35, .55, 5.6, .55, '#c9ae7c'); if (i % 2) bar(q, [x, 6.8, off + .5], [x, 8.6, off + 2.6], .11, WOOD);
      if (i < n) { const w = 2 * half / n; Q(x + .55, x + w - .55, .5, 3.4, .05, GLASS, 2); Q(x + .5, x + w - .5, 4.6, 7.6, .05, i % 3 ? '#93a9ab' : '#b7ae96', i % 3 ? 2 : 0); Q(x + w / 2 - .06, x + w / 2 + .06, .5, 7.6, .09, WOOD); } } });
  walls(f, hx - 1.5, hz - 1.5, [0, 1, 2, 3]);
  hipRoof(frame(f, 0, 0, 0), hx + 1.4, hz + 1.4, 8.7, 16, hz - 7, { seams: 2, soffit: 2.6, drop: .6 });
  // Cross gables facing the plaza and the lower canopy strip
  for (const z of [-8, 6]) { const g = frame(f, -hx + 3, 9.2, z), n = 5; for (const s of [-1, 1]) { const A = [-5.6, 0, s * 4.6], B = [3.4, 3, 0], C = [-5.6, 3.2, 0], D = [5.2, 3.2, 0], E = [1.2, 0, s * 4.6]; const q = [A, E, D, C]; g.pushQuad(0, ...(s > 0 ? q : q.reverse()), tint(RED, s > 0 ? 1.15 : .95)); bar(g, A, C, .2, TRIM); }
    g.pushTri(0, [-4.9, 0, -4], [-4.9, 0, 4], [-4.9, 2.8, 0], WOOD); g.pushTri(0, [-5, .4, -1.6], [-5, .4, 1.6], [-5, 1.7, 0], '#c9b48c'); }
  // North wing and the low south wing behind the tower
  const N = frame(b, -7, F, -24.5); walls(N, 9.2, 5.4, [1, 2, 3]); hipRoof(frame(N, 0, 0, 0, PI / 2), 6.6, 10.8, 8.4, 12.4, 5, { seams: 2, soffit: 1.4 });
  const S = frame(b, 7.5, F, 19.5); walls(S, 5.8, 6, [0, 1, 3]); hipRoof(S, 7.2, 7.2, 7.6, 11.4, 2.4, { seams: 2, soffit: 1.4 });
}

function skywalk(b) {
  const A = [-12.5, 25.5], B = [-26.6, -35.7], ang = Math.atan2(B[0] - A[0], B[1] - A[1]), L = hypot(B[0] - A[0], B[1] - A[1]), d = frame(b, A[0], DECK, A[1], ang); // local +z runs out along the walkway
  const w = 2.2, C = 45, R = 6.4, steel = '#e4e0d3', rail = '#7a5a44', dark = '#4f5658', n = 20;
  const strip = (z0, z1, m) => { for (let i = 0; i < m; i++) { const a = lerp(z0, z1, i / m), c = lerp(z0, z1, (i + 1) / m) - .05; const q = (x0, x1, col) => d.pushQuad(0, [x0, 0, c], [x1, 0, c], [x1, 0, a], [x0, 0, a], col); q(-w, -.9, '#8f9594'); q(-.9, .9, z1 > L - 1 && i > m - 5 ? '#93b3b6' : '#6e4f40'); q(.9, w, '#8f9594'); }
    d.pushQuad(0, [-w, -.35, z0], [w, -.35, z0], [w, -.35, z1], [-w, -.35, z1], '#77736a');
    for (const s of [-1, 1]) { const X = s * w, Q = (y0, y1, o, col, bk = 0, za = z0, zb = z1) => { const v = [[X + s * o, y0, za], [X + s * o, y0, zb], [X + s * o, y1, zb], [X + s * o, y1, za]]; d.pushQuad(bk, ...(s < 0 ? v : v.reverse()), col); };
      Q(-.55, .12, .06, steel); Q(-.5, -.38, .08, '#cfe0dd', 2); bar(d, [s * 1.2, -.75, z0], [s * 1.2, -.75, z1], .26, '#d3cdbd');
      for (let i = 0; i < m; i++) { const a = lerp(z0, z1, i / m), c = lerp(z0, z1, (i + 1) / m); Q(.15, 1.1, 0, '#a5bdbd', 0, a + .06, c - .06); block(d, X, .1, a, .09, 1.15, .09, dark); } for (const y of [.62, 1.2]) d.pushQuad(0, ...[[X - .05, y, z0], [X - .05, y, z1], [X + .05, y, z1], [X + .05, y, z0]], rail); } };
  strip(0, C - R + .3, n); strip(C + R - .3, L, 8);
  block(d, 0, -.55, L, 2 * w + .2, 1.75, .12, '#a5bdbd');
  // Round deck with ribs below
  const c = frame(d, 0, 0, C); lathe(c, 0, 0, [[-.9, R - .6], [-.55, R], [.12, R], [.12, R - .12], [.01, R - .15], [.02, .6]], steel, 32, { smooth: false }); lathe(c, 0, 0, [[-.6, .8], [-.9, R - .6]], '#4d4a44', 32, { smooth: false });
  for (let i = 0; i < 32; i++) { const a = i / 32 * 2 * PI, e = (i + 1) / 32 * 2 * PI, m = (a + e) / 2; if (abs(cos(m)) < .34) continue; const P = (u, y, r = R) => [cos(u) * r, y, sin(u) * r]; c.pushQuad(0, P(e, .15), P(a, .15), P(a, 1.1), P(e, 1.1), '#a5bdbd'); bar(c, P(a, 1.2), P(e, 1.2), .05, rail); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; bar(c, [cos(a) * 1.2, -1.1, sin(a) * 1.2], [cos(a) * (R - .4), -.95, sin(a) * (R - .4)], .12, '#cfc9b9'); }
  // Mast with stays
  lathe(c, 0, 0, [[0, .62], [6, .5], [11, .22], [11.6, .03]], '#f0eee6', 12); for (const s of [-1, 1]) for (const k of [8, 11, 14, 17]) bar(c, [0, 10.2 - (17 - k) * .15, 0], [s * 1.7, .4, k > 12 ? -k : k], .025, '#c9cdcc');
  // Columns: shaft, ring platform, flared branches
  const pier = (z, foot, branches) => { const g = frame(d, 0, 0, z); lathe(g, 0, 0, [[foot, 1.15], [-13, 1.05], [-8.6, .95]], steel, 14); lathe(g, 0, 0, [[-13.6, 1.2], [-12.4, 2.3], [-12.2, 2.3], [-12.2, 1.1]], '#d8d2c3', 14, { smooth: false }); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, e = (i + 1) / 10 * 2 * PI; bar(g, [cos(a) * 2.25, -11.1, sin(a) * 2.25], [cos(e) * 2.25, -11.1, sin(e) * 2.25], .05, '#d8d2c3'); bar(g, [cos(a) * 2.25, -12.2, sin(a) * 2.25], [cos(a) * 2.25, -11.1, sin(a) * 2.25], .04, '#d8d2c3'); }
    for (const [x, zz] of branches) { const m = 6, dir = hypot(x, zz), nx = -zz / dir, nz = x / dir, at = t => { const k = t ** 1.9; return [x * k, lerp(-12, -.85, t), zz * k, .62 - .3 * t, .75 - .35 * t]; }; // curved, tapering box arms
      for (let i = 0; i < m; i++) { const p = at(i / m), q = at((i + 1) / m), S = (v, s, o) => [v[0] + nx * v[3] * s + x / dir * o * v[4], v[1] - o * .25, v[2] + nz * v[3] * s + zz / dir * o * v[4]]; const cs = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; for (let j = 0; j < 4; j++) { const [a, e] = [cs[j], cs[(j + 1) % 4]]; g.pushQuad(0, S(p, ...e), S(p, ...a), S(q, ...a), S(q, ...e), tint(steel, [.94, .82, 1.04, .88][j])); } } } };
  pier(9.5, -DECK - 6, [[1.6, 5], [-1.6, 5], [1.6, -5], [-1.6, -5]]);
  pier(C, -DECK - 14, [[4.8, -2.6], [-4.8, -2.6], [4.8, 2.6], [-4.8, 2.6], [0, -5.6], [0, 14]]);
  // Arched tunnel over the first metres
  for (let i = 0; i < 9; i++) { const z = 1 + i * 1.5; for (let k = 0; k < 14; k++) { const a = -.45 + k / 14 * (PI + .9), e = -.45 + (k + 1) / 14 * (PI + .9), P = (u, r, o) => [cos(u) * r, 1.3 + sin(u) * r, z + o]; d.pushQuad(0, P(a, 2.75, .14), P(a, 3, .14), P(e, 3, .14), P(e, 2.75, .14), '#efece3'); d.pushQuad(0, P(a, 3, .14), P(a, 3, -.14), P(e, 3, -.14), P(e, 3, .14), '#dedbd1'); if (i < 8 && k > 2 && k < 11 && k % 2) d.pushQuad(0, P(a, 2.85, 0), P(a, 2.85, 1.5), P(e, 2.85, 1.5), P(e, 2.85, 0), '#c5d3d3'); } }
}

function liftStation(b) { // open chair lift station with a white barrel cover, west of the plaza
  const f = frame(b, -40, F - 2, 31.8, .95), n = 10; block(f, 0, -8, 0, 15, 8.2, 8, '#8f7a5e');
  for (const x of [-4.5, 4.5]) block(f, x, 0, 0, 1, 4, 1.4, '#7f878a');
  block(f, 0, 3.8, 0, 15.5, 1.5, 5.6, '#30363b', 0, { bottom: true }); for (let i = 0; i < n; i++) { const a = PI * i / n, e = PI * (i + 1) / n, P = (u, x) => [x, 5.3 + sin(u) * 1.7, cos(u) * 2.8]; f.pushQuad(0, P(a, -7), P(a, 7), P(e, 7), P(e, -7), '#eceeec'); for (const s of [-1, 1]) f.pushTri(0, ...(s > 0 ? [[7, 5.3, 0], P(a, 7), P(e, 7)] : [[-7, 5.3, 0], P(e, -7), P(a, -7)]).map(p => p), '#d2d6d5'); }
}

if (isMain(import.meta.url)) {
  const root = painted(41, [.75, .62, .38]), b = frame(root, 0, 12, 0);
  for (const part of [tower, hall, skywalk, liftStation]) { const n = tris(root); part(b); console.log(part.name, tris(root) - n); }
  await save(root, 'obs-pyeongchang-balwangsan');
}
