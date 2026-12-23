// Children's playgrounds (어린이공원) in the small parks of Seoul: a poured rubber floor in two colours with a kerb, a combination play structure
//   (five layouts, six colour sets), swings behind a guard rail, seesaw, spring riders, sand pit, monkey bars, a low fence, the park's name board and the playground notice.
//   Parks and names: public/data/seoul-small-parks.json (Overture land use). Every park named 어린이공원, 놀이터 or 놀이공원, a third of the 근린공원 up to 8,000 m2,
//   a fifth of the unnamed ones of 600 to 3,000 m2. In 41 parks the spot is the surveyed leisure=playground rectangle (OpenStreetMap, ODbL).
//   Everywhere else spot, layout, equipment and colours are ESTIMATES drawn from a hash of the place.
//   Parks that already hold the baked apt-playground model or a school yard get nothing (public/data/nature/play-parks.json, scripts/nature/play-parks.mjs).
//   Placement: only after props-ext/small-parks-seoul.js has planned the park (scene.userData.smallParkTaken): clear of its yard, pergola, benches and trees, of
//   baked models, ways, buildings, and 2.6 m inside the outline (planting belt). Ground at most 8 % steep. The floor follows the ground, posts reach down into it.
//   Sizes from the usual catalogue: decks 1.2 to 1.8 m, posts 114 mm, swing beam 2.3 m, guard rail 0.6 m, tyre buffers at the seesaw ends.
import { hash, tint, mix } from './kit.js';
export const id = 'play-parks', R = 110, FINE = 40;
const { PI, sin, cos, hypot, max, min, abs, floor, round, atan2 } = Math;

// ---- outlines
const pip = (x, z, P) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) if ((P[i * 2 + 1] > z) !== (P[j * 2 + 1] > z) && x < (P[j * 2] - P[i * 2]) * (z - P[i * 2 + 1]) / (P[j * 2 + 1] - P[i * 2 + 1]) + P[i * 2]) c = !c; return c; };
const edgeD = (x, z, P) => { let d = 1e9; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) { const ax = P[j * 2], az = P[j * 2 + 1], dx = P[i * 2] - ax, dz = P[i * 2 + 1] - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = min(d, hypot(ax + dx * t - x, az + dz * t - z)); } return d; };
const longAxis = P => { let b = 0, a = 0; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) { const dx = P[i * 2] - P[j * 2], dz = P[i * 2 + 1] - P[j * 2 + 1], L = dx * dx + dz * dz; if (L > b) { b = L; a = atan2(-dz, dx); } } return a; };
const CELL = 250, key = (x, z) => floor(x / CELL) + ',' + floor(z / CELL);
export async function load(env) {
  const [a, b] = await Promise.all([env.json('seoul-small-parks.json'), env.json('nature/play-parks.json')]), skip = new Set(b.skip), grid = new Map();
  a.p.forEach(([nm, A, P], i) => {
    if (skip.has(i)) return;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = 0; k < P.length; k += 2) { x0 = min(x0, P[k]); x1 = max(x1, P[k]); z0 = min(z0, P[k + 1]); z1 = max(z1, P[k + 1]); }
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, h = hash(round(x), round(z), 3), o = b.osm[i];
    if (!(o || /어린이|놀이/.test(nm) && A < 12000 || /근린공원|소공원/.test(nm) && A > 700 && A < 8000 && h < .34 || !nm && A > 600 && A < 3000 && h < .2)) return;
    const s = { k: 'p' + i, i, nm, A, P, x, z, r: hypot(x1 - x0, z1 - z0) / 2, x0, z0, x1, z1, osm: o, by: b.by[i] || [] }, k = key(x, z);
    grid.has(k) ? grid.get(k).push(s) : grid.set(k, [s]);
  });
  return grid;
}
// a park is offered once its yard, pergola, benches and trees are planned (outside the game: at once)
export function sites(grid, x, z, r) {
  const out = [], tk = globalThis.__game ? globalThis.__game.scene?.userData.smallParkTaken : 0, n = Math.ceil((r + 90) / CELL), a = floor(x / CELL), b = floor(z / CELL);
  if (tk === undefined) return out;
  for (let i = a - n; i <= a + n; i++) for (let j = b - n; j <= b + n; j++) for (const s of grid.get(i + ',' + j) || []) if (hypot(s.x - x, s.z - z) - min(s.r, 50) < r && (!tk || tk.has(s.i))) out.push({ ...s, taken: tk ? tk.get(s.i) : [] });
  return out;
}

// ---- modelling helpers on top of kit.js
// triangles of a simple outline [[x, y], ...] counter clockwise
const ears = L => { const I = L.map((_, i) => i), T = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let g = 200; while (I.length > 3 && g--) for (let i = 0; i < I.length; i++) { const a = I[(i + I.length - 1) % I.length], b = I[i], c = I[(i + 1) % I.length]; if (cr(L[a], L[b], L[c]) <= 1e-9 || I.some(k => k !== a && k !== b && k !== c && cr(L[a], L[b], L[k]) >= 0 && cr(L[b], L[c], L[k]) >= 0 && cr(L[c], L[a], L[k]) >= 0)) continue; T.push([a, b, c]); I.splice(i, 1); break; } T.push(I.slice(0, 3)); return T; };
// upright board cut from an outline (x to the right, y up, seen from +z), th thick round z
function plate(S, L, z, th, col, edge = tint(col, .86)) {
  const f = z + th / 2, b = z - th / 2;
  for (const [i, j, k] of ears(L)) { S.tri([...L[i], f], [...L[j], f], [...L[k], f], col); S.tri([...L[i], b], [...L[k], b], [...L[j], b], col); }
  L.forEach((p, i) => { const q = L[(i + 1) % L.length]; S.quad([...p, f], [...p, b], [...q, b], [...q, f], edge); });
}
const norm = v => { const l = hypot(...v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// outline [[u, v], ...] (counter clockwise, u sideways, v up) pulled along a path; round: smooth shading, flip: seen from the inside
function sweep(S, path, sec, col, { round: rd = 0, flip = 0, caps = 0 } = {}) {
  const rings = path.map((p, i) => { const a = path[max(0, i - 1)], b = path[min(path.length - 1, i + 1)], t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = norm(abs(t[1]) > .98 ? [1, 0, 0] : cross([0, 1, 0], t)), u = cross(t, s); return sec.map(([q, v]) => { const l = hypot(q, v) || 1, d = [0, 1, 2].map(k => s[k] * q + u[k] * v); return [d.map((e, k) => p[k] + e), d.map(e => (flip ? -e : e) / l)]; }); });
  for (let i = 0; i + 1 < rings.length; i++) sec.forEach((_, j) => { const k = (j + 1) % sec.length, a = rings[i], b = rings[i + 1], q = flip ? [b[k], a[k], a[j], b[j]] : [b[j], a[j], a[k], b[k]], c = Array.isArray(col[0]) ? col[j % col.length] : col; S.quad(...q.map(e => e[0]), c, rd ? q.map(e => e[1]) : null); });
  if (caps) { const c = Array.isArray(col[0]) ? col[0] : col, a = rings[0], b = rings[rings.length - 1]; for (const [i, j, k] of ears(sec)) { S.tri(b[i][0], b[j][0], b[k][0], c); S.tri(a[i][0], a[k][0], a[j][0], c); } }
}
const RND = n => Array.from({ length: n }, (_, i) => [cos(i / n * 2 * PI), sin(i / n * 2 * PI)]), ring = (n, r) => RND(n).map(([a, b]) => [a * r, b * r]);
const arcTop = (w, h, k) => [[-w, 0], [w, 0], [w, h - k], [w * .8, h - k * .35], [w * .4, h], [-w * .4, h], [-w * .8, h - k * .35], [-w, h - k]];

// ---- colours, sRGB as seen after years of sun: post, roof, panel, panel 2, slide, deck, net, floor, floor 2
const OLD = { post: [.20, .33, .56], roof: [.70, .27, .21], a: [.83, .67, .24], b: [.27, .50, .36], sl: [.80, .61, .20], deck: [.30, .32, .34], net: [.55, .20, .17], fl: [.45, .30, .26], f2: [.30, .39, .32] };
const SETS = [OLD,
  { post: [.40, .29, .20], roof: [.33, .37, .30], a: [.60, .47, .33], b: [.72, .69, .61], sl: [.60, .61, .61], deck: [.36, .30, .25], net: [.24, .24, .24], fl: [.58, .47, .36], f2: [.42, .46, .33] },
  { post: [.55, .55, .54], roof: [.30, .46, .49], a: [.78, .62, .30], b: [.50, .52, .53], sl: [.74, .43, .23], deck: [.31, .32, .33], net: [.21, .31, .42], fl: [.46, .47, .47], f2: [.36, .49, .56] },
  { post: [.80, .79, .74], roof: [.54, .71, .66], a: [.85, .68, .58], b: [.60, .72, .81], sl: [.55, .71, .78], deck: [.46, .46, .45], net: [.50, .57, .60], fl: [.70, .62, .52], f2: [.52, .64, .62] },
  { post: [.25, .36, .27], roof: [.45, .56, .28], a: [.54, .40, .27], b: [.62, .67, .42], sl: [.58, .64, .29], deck: [.32, .32, .29], net: [.28, .24, .19], fl: [.38, .46, .33], f2: [.60, .50, .37] },
  { post: [.62, .62, .60], roof: [.62, .33, .26], a: [.72, .72, .69], b: [.44, .55, .66], sl: [.63, .64, .65], deck: [.30, .31, .33], net: [.52, .24, .20], fl: [.51, .30, .25], f2: [.62, .55, .44] }];
const STEEL = [.60, .61, .61], GALV = [.50, .52, .52], KERB = [.60, .59, .56], RUB = [.12, .12, .13], SAND = [.70, .62, .47], WHITE = [.84, .84, .81];

// ---- frames: a piece at (x, z, yaw) of its parent, its zero on the ground there
function frame(W, x, z, yaw) {
  const c = cos(W.yaw), s = sin(W.yaw), wx = W.x + c * x + s * z, wz = W.z - s * x + c * z, wy = W.ground(wx, wz), y = W.yaw + yaw;
  const K = { ...W, x: wx, z: wz, y: wy, yaw: y, use(yy = 0) { W.f.at(wx, wy + yy, wz, y); W.n.at(wx, wy + yy, wz, y); return K; }, w: (a, b) => [wx + cos(y) * a + sin(y) * b, wz - sin(y) * a + cos(y) * b], g(a, b) { const [p, q] = K.w(a, b); return W.ground(p, q) - wy; }, block(a, b, r, top) { const [p, q] = K.w(a, b); W.solid(p, q, r, wy + top); } };
  return K.use();
}
const post = (K, x, z, r, top, col, sides = 6) => K.f.bar([x, K.g(x, z) - .08, z], [x, top, z], r, r, sides, col, 1);
// barrier of upright bars along x at z, foot y
function bars(K, w, y, h, z, col) { const { f, n } = K; f.bar([-w, y + h, z], [w, y + h, z], .022, .022, 4, col); n.bar([-w, y + .1, z], [w, y + .1, z], .018, .018, 3, col); for (let i = 1; i < 8; i++) { const x = -w + 2 * w * i / 8; n.bar([x, y + .1, z], [x, y + h, z], .011, .011, 3, col); } }
// curved or scalloped plastic panel between two posts, with a bubble window or a hole
function panel(K, w, y, z, col, other, v) {
  const { f, n } = K;
  plate(f, arcTop(w, .86, v < .5 ? .22 : .04).map(([a, b]) => [a, b + y + .06]), z, .03, tint(col, .95 + v * .1));
  for (const s of [1, -1]) {
    const c = ring(10, .2).map(([a, b]) => [a, b + y + .5]), d = z + s * .019;
    for (const [i, j, k] of ears(c)) s > 0 ? n.tri([...c[i], d], [...c[j], d], [...c[k], d], other) : n.tri([...c[i], d], [...c[k], d], [...c[j], d], other);
  }
}
// ---- attachments at a deck side: origin under the edge, +z away from the deck, deck at height h
const chute = (w, h) => [[-w, h], [-w - .035, h], [-w - .035, -.04], [w + .035, -.04], [w + .035, h], [w, h], [w, 0], [-w, 0]];
const PARTS = {
  slide(K, h, C, v, dbl) {
    const { f, n } = K, run = h * 1.5, P = [[0, h, -.05], [0, h - .01, .22]], w = dbl ? .5 : .25; for (let i = 1; i < 7; i++) { const t = i / 6, e = t < .8 ? t * 1.13 : .904 + (t - .8) * .48; P.push([0, h - (h - .2) * e + (v > .6 ? .07 * sin(t * 3 * PI) * (1 - t) : 0), .22 + run * t]); } P.push([0, .19, .22 + run + .38]);
    const bed = tint(C.sl, 1.08), out = tint(C.sl, .86); sweep(f, P, chute(w, .17), [C.sl, out, out, out, C.sl, C.sl, bed, C.sl], { caps: 1 });
    if (dbl) { const Q = P.map(([, y, z]) => [0, y + .08, z]); sweep(f, Q, [[-.03, -.08], [.03, -.08], [.03, .08], [-.03, .08]], out); }
    const m = P[4]; n.bar([0, K.g(0, m[2]) - .05, m[2]], [0, m[1] - .03, m[2]], .03, .03, 5, C.post);
    const e = P[7]; n.bar([0, K.g(0, e[2]) - .05, e[2]], [0, e[1] - .03, e[2]], .03, .03, 5, C.post);
    for (const s of [-1, 1]) n.box(s * (w + .06), h, .16, .03, .62, .4, C.b, { taper: .8 }); n.bar([-w - .1, h + .72, 0], [w + .1, h + .72, 0], .02, .02, 4, C.post);
    K.block(0, .22 + run * .3, .3, h); K.block(0, .22 + run * .75, .3, .6);
  },
  spiral(K, h, C) {
    const { f } = K, r = .72, P = [[0, h, -.05]], N = 13; for (let i = 0; i <= N; i++) { const a = i / N * 2 * PI; P.push([r - r * cos(a), h - .04 - (h - .26) * i / N, .32 + r * sin(a)]); } P.push([0, .2, .85]);
    const bed = tint(C.sl, 1.08), out = tint(C.sl, .84); sweep(f, P, chute(.23, .19), [C.sl, out, out, out, C.sl, C.sl, bed, C.sl], { caps: 1 });
    post(K, r, .32, .057, h + .55, C.post); f.bar([r, h + .5, .32], [r, h + .62, .32], .09, .02, 6, C.post, 1); K.block(r, .32, .75, h);
    for (const s of [-1, 1]) K.n.box(s * .3, h, .1, .03, .6, .3, C.a, { taper: .8 });
  },
  tube(K, h, C, v) {
    const { f, n } = K, run = h * 1.45, sd = v < .5 ? -1 : 1, P = []; for (let i = 0; i < 8; i++) { const t = i / 7, q = min(1, max(0, (t - .08) / .8)); P.push([sd * .55 * t * t, h + .36 - (h - .16) * (q * q * (3 - 2 * q) * .35 + q * .65), run * t]); } P.push([sd * .72, .53, run + .35]);
    const S8 = ring(9, .37), A = C.sl, B = tint(C.sl, .55); sweep(f, P, S8, A, { round: 1 }); sweep(n, P.slice(-3), ring(9, .35), B, { round: 1, flip: 1 }); sweep(n, P.slice(0, 2), ring(9, .35), B, { round: 1, flip: 1 });
    for (const i of [2, 4, 6]) { const p = P[i], q = P[i + 1], m = [0, 1, 2].map(k => p[k] + (q[k] - p[k]) * .12); sweep(n, [p, m], ring(9, .4), tint(C.sl, .8), { round: 1 }); }
    const e = P[7]; n.bar([e[0], K.g(e[0], e[2]) - .05, e[2]], [e[0], e[1] - .3, e[2]], .035, .035, 5, C.post); K.block(P[3][0], P[3][2], .4, h); K.block(P[6][0], P[6][2], .4, 1.1);
  },
  stairs(K, h, C) {
    const { f, n } = K, N = round(h / .21), d = .23, run = N * d;
    for (let i = 1; i < N; i++) f.box(0, h * i / N - .04, run - i * d + d * .1, .78, .04, .24, C.deck, { bottom: true });
    for (const s of [-1, 1]) {
      const x = s * .42, g = K.g(x, run), q = [[x, h - .16, -.02], [x, g - .05, run - .05], [x, g - .05, run + .2], [x, h + .02, .04]];
      if (s > 0) f.quad(q[1], q[2], q[3], q[0], C.post), n.quad(q[0], q[3], q[2], q[1], C.post); else f.quad(q[0], q[3], q[2], q[1], C.post), n.quad(q[1], q[2], q[3], q[0], C.post);
      f.bar([x, h + .8, 0], [x, .82, run + .05], .02, .02, 4, C.post); f.bar([x, g - .05, run + .05], [x, .82, run + .05], .02, .02, 4, C.post); n.bar([x, h + .4, 0], [x, .42, run + .05], .014, .014, 3, C.post); n.bar([x, h * .5, run * .5], [x, h * .5 + .82, run * .5], .016, .016, 3, C.post);
    }
    K.block(0, run * .3, .35, h * .7); K.block(0, run * .8, .3, .5);
  },
  net(K, h, C) {
    const { f, n } = K, run = h * .62, at = (u, t) => [u, h + .05 - (h + .05 - K.g(u, run)) * t - .12 * sin(t * PI) * (1 - abs(u) * 1.6), run * t];
    for (const s of [-1, 1]) { f.bar([s * .54, h + .75, -.02], [s * .54, h, .02], .024, .024, 5, C.post); f.bar([s * .54, h, .02], [s * .54, K.g(s * .54, run) - .06, run], .024, .024, 5, C.post); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const u = -.33 + i * .22; n.bar(at(u, j / 3), at(u, (j + 1) / 3), .012, .012, 3, C.net); }
    for (let j = 1; j < 7; j++) { const t = j / 7; n.bar(at(-.54, t), at(0, t), .012, .012, 3, C.net); n.bar(at(0, t), at(.54, t), .012, .012, 3, C.net); }
    K.block(0, run * .5, .4, h * .6);
  },
  wall(K, h, C, v) {
    const { f, n } = K, run = h * .3, g = K.g(0, run) - .05, w = .54; // sloped climbing board with holds
    const A = [-w, g, run], B = [w, g, run], D = [w, h + .02, 0], E = [-w, h + .02, 0], bk = p => [p[0], p[1], p[2] - .05];
    f.quad(A, B, D, E, C.a); f.quad(bk(B), bk(A), bk(E), bk(D), tint(C.a, .7)); f.quad(B, bk(B), bk(D), D, C.b); f.quad(bk(A), A, E, bk(E), C.b);
    for (let i = 0; i < 9; i++) { const t = (floor(i / 2) + .6) / 5, y = g + (h - g) * t, z = run * (1 - t), x = (i % 2 ? .24 : -.26) + (hash(i, round(v * 99)) - .5) * .22; n.box(x, y, z + .02, .1, .07, .07, [C.sl, C.b, C.roof][i % 3], { taper: .6, yaw: i }); }
    for (const s of [-1, 1]) f.bar([s * .5, h, 0], [s * .5, h + .75, -.02], .022, .022, 4, C.post); K.block(0, run * .5, .35, h * .8);
  },
  arch(K, h, C) {
    const { f, n } = K, run = h * .75, P = Array.from({ length: 7 }, (_, i) => { const a = i / 6 * PI / 2; return [run * sin(a), (h + .35) * cos(a)]; }); // curved ladder
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) f.bar([s * .27, P[i][1], P[i][0]], [s * .27, i === 5 ? K.g(0, run) - .06 : P[i + 1][1], P[i + 1][0]], .022, .022, 5, C.a);
    for (let i = 1; i < 6; i++) for (const e of [0, .5]) { const a = P[i], b = P[i + 1], y = a[1] + (b[1] - a[1]) * e, z = a[0] + (b[0] - a[0]) * e; if (y > .12) n.bar([-.27, y, z], [.27, y, z], .016, .016, 4, C.a); }
    K.block(0, run * .7, .3, h * .6);
  },
};
// roofs over a deck of half size .6, y: post top
const ROOFS = {
  pyr({ f }, x, z, y, c) { const a = .8, t = [x, y + .62, z], L = [[-a, a], [a, a], [a, -a], [-a, -a]]; L.forEach(([p, q], i) => { const [r, s] = L[(i + 1) % 4], k = [1, .93, .86, .95][i]; f.tri([x + p, y, z + q], [x + r, y, z + s], t, tint(c, k)); f.quad([x + p, y - .07, z + q], [x + r, y - .07, z + s], [x + r, y, z + s], [x + p, y, z + q], tint(c, .8)); }); f.quad([x - a, y - .07, z - a], [x + a, y - .07, z - a], [x + a, y - .07, z + a], [x - a, y - .07, z + a], tint(c, .72)); f.bar([x, y + .55, z], [x, y + .68, z], .05, .035, 5, tint(c, .8), 1); },
  gable({ f }, x, z, y, c) { const L = [[-.92, -.04], [-.86, -.09], [0, .5], [.86, -.09], [.92, -.04], [0, .58]]; plate(f, L.map(([a, b]) => [x + a, y + b]), z, 1.66, c, c); },
  barrel({ f }, x, z, y, c) { const o = [], i = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * PI, q = cos(a), s = sin(a); o.push([x + q * .82, y - .05 + s * .55]); i.unshift([x + q * .78, y - .05 + s * .51]); } plate(f, [...o, ...i], z, 1.5, c, c); },
  wing({ f }, x, z, y, c) { const L = [[-.95, .02], [-.5, .0], [.2, .12], [1, .42], [.98, .47], [.2, .18], [-.5, .06], [-.95, .07]]; plate(f, L.map(([a, b]) => [x + a, y + b]), z, 1.5, c, c); for (const e of [-.6, .6]) f.bar([x + .6, y - .03, z + e], [x + .6, y + .27, z + e], .045, .045, 6, tint(c, .7)); },
  none() {},
};
// layouts: decks [x, z, height, roofed], links [deck, deck], parts [deck, side (0 +z, 1 +x, 2 -z, 3 -x), part]
const LAY = [
  { d: [[-1.5, 0, 1.5, 1], [1.5, 0, 1.8, 1]], l: [[0, 1]], p: [[0, 0, 'slide'], [0, 3, 'stairs'], [1, 1, 'spiral'], [1, 2, 'net']] },
  { d: [[-1.2, 0, 1.2, 0], [0, 0, 1.5, 1], [0, -1.2, 1.5, 0]], l: [], p: [[0, 3, 'stairs'], [1, 0, 'dbl'], [2, 1, 'tube'], [0, 0, 'arch'], [2, 2, 'wall']] },
  { d: [[-1.4, .3, 1.5, 1], [1.4, .3, 1.5, 1]], l: [[0, 1]], p: [[0, 3, 'net'], [0, 2, 'stairs'], [1, 0, 'slide'], [1, 1, 'arch'], [1, 2, 'wall']] },
  { d: [[-1.5, 0, 1.8, 1], [1.4, 0, 1.2, 0], [1.4, -1.2, 1.2, 1]], l: [[0, 1]], p: [[0, 0, 'tube'], [0, 3, 'net'], [1, 0, 'slide'], [2, 1, 'stairs'], [2, 2, 'arch']] },
  { d: [[0, 0, 1.2, 1]], l: [], p: [[0, 1, 'slide'], [0, 3, 'stairs'], [0, 0, 'net']] },
];
function* structure(W, x, z, yaw, lay, C, seed) {
  const K = frame(W, x, z, yaw), { f, n } = K, L = LAY[lay], v = i => hash(seed, i, 41), used = L.d.map(() => ({})), top = new Map(), roof = ['pyr', 'gable', 'barrel', 'wing', 'pyr'][C.old ? floor(v(1) * 3) % 3 : floor(v(1) * 5)];
  const SD = [[0, 1], [1, 0], [0, -1], [-1, 0]], place = (d, s) => { const [a, b] = SD[s], c = frame(K, d[0] + a * .6, d[1] + b * .6, s * PI / 2); return c; };
  L.d.forEach(([a, b, h, r], i) => { for (const [p, q] of [[-.6, -.6], [.6, -.6], [.6, .6], [-.6, .6]]) { const k = round((a + p) * 10) + ',' + round((b + q) * 10), t = h + (r ? 2.05 : .98), o = top.get(k); if (!o || o[2] < t) top.set(k, [a + p, b + q, t]); } L.d.forEach((e, j) => SD.forEach(([p, q], s) => { if (j !== i && abs(a + p * 1.2 - e[0]) < .1 && abs(b + q * 1.2 - e[1]) < .1) used[i][s] = 'deck'; })); });
  for (const [a, b, t] of top.values()) { post(K, a, b, .057, t, C.post); if (t % 1 !== 0) n.bar([a, t, b], [a, t + .05, b], .066, .035, 6, C.b, 1); n.bar([a, K.g(a, b), b], [a, K.g(a, b) + .05, b], .1, .085, 6, tint(C.post, .75), 1); K.block(a, b, .1, t); }
  yield;
  for (const [a, b, h, r] of L.d) { f.box(a, h - .09, b, 1.18, .09, 1.18, tint(C.post, .82), { bottom: true, top: C.deck }); if (r) { K.use(); ROOFS[roof](K, a, b, h + 2.05, C.roof); } }
  for (const [i, j] of L.l) { // bridge along x
    const p = L.d[i], q = L.d[j], x0 = p[0] + .6, x1 = q[0] - .6, N = 7, at = t => p[2] + (q[2] - p[2]) * t + (v(3) < .5 ? .14 : -.1) * sin(t * PI); used[i][1] = used[j][3] = 'link';
    for (let k = 0; k < N; k++) { const t = (k + .5) / N; f.box(x0 + (x1 - x0) * t, at(t) - .07, p[1], (x1 - x0) / N - .02, .05, .9, k & 1 ? C.deck : tint(C.deck, 1.12), { bottom: true }); }
    for (const s of [-1, 1]) { const zz = p[1] + s * .5; for (let k = 0; k < 4; k++) { const t = k / 4, u = t + .25, X = e => x0 + (x1 - x0) * e; f.bar([X(t), at(t) + .78, zz], [X(u), at(u) + .78, zz], .022, .022, 4, C.post); n.bar([X(t), at(t) - .05, zz], [X(u), at(u) - .05, zz], .025, .025, 4, C.post); for (const e of [0, .5]) { const w = t + .25 * e; if (w) n.bar([X(w), at(w) - .05, zz], [X(w), at(w) + .78, zz], .011, .011, 3, C.post); } } }
  }
  yield;
  for (const [i, s, kind] of L.p) { used[i][s] = kind; const d = L.d[i], c = place(d, s); PARTS[kind === 'dbl' ? 'slide' : kind](c, d[2] + (K.y - c.y), C, v(5 + i * 4 + s), kind === 'dbl'); yield; }
  L.d.forEach((d, i) => { for (let s = 0; s < 4; s++) if (!used[i][s]) { const c = place(d, s), e = v(30 + i * 4 + s), y = d[2] + (K.y - c.y); e < .62 ? panel(c, .53, y, 0, e < .32 ? C.a : C.b, e < .32 ? C.b : C.sl, (e * 7) % 1) : bars(c, .54, y, .9, 0, C.post); } });
  // a play panel at hand height under the first deck (tic tac toe drums)
  const u = frame(K, L.d[0][0], L.d[0][1] - .6, PI); if (!/stairs|net|wall|arch/.test(used[0][2] || '')) { u.n.bar([-.54, .95, 0], [.54, .95, 0], .02, .02, 4, C.post); for (let i = 0; i < 9; i++) u.n.box((i % 3 - 1) * .3, .3 + floor(i / 3) * .21, 0, .24, .18, .14, [C.a, C.sl, C.b][(i * 2 + floor(i / 3)) % 3], { bottom: true }); u.n.bar([-.54, .24, 0], [.54, .24, 0], .02, .02, 4, C.post); }
}
// two seat swing, beam along x, guard rails before and behind
function swings(W, x, z, yaw, C, seed) {
  const K = frame(W, x, z, yaw), { f, n } = K, H = 2.3, c = C.old ? C.post : mix(C.post, STEEL, .3);
  for (const s of [-1, 1]) { for (const q of [-1, 1]) { f.bar([s * 1.62, H, 0], [s * 1.78, K.g(s * 1.78, q * .85) - .08, q * .85], .038, .042, 6, c); K.block(s * 1.76, q * .75, .12, 1.4); } n.bar([s * 1.72, .85, -.5], [s * 1.72, .85, .5], .024, .024, 4, c); }
  f.bar([-1.72, H, 0], [1.72, H, 0], .045, .045, 6, c, 2);
  for (const s of [-1, 1]) {
    const a = (hash(seed, s, 7) - .5) * .16, len = 1.82, y = H - .06 - len * cos(a), zz = len * sin(a), baby = s > 0 && hash(seed, 8) < .4, w = baby ? .17 : .23;
    for (const e of [-1, 1]) { n.bar([s * .82 + e * w, y + (baby ? .28 : .02), zz], [s * .82 + e * w, H - .03, 0], .009, .009, 3, STEEL); n.bar([s * .82 + e * w, H - .09, 0], [s * .82 + e * w, H - .02, 0], .022, .022, 4, GALV); }
    if (baby) { n.box(s * .82, y, zz, .34, .05, .26, RUB, { bottom: true }); for (const e of [-1, 1]) { n.box(s * .82, y + .05, zz + e * .13, .34, .13, .03, RUB); n.box(s * .82 + e * .16, y + .05, zz, .03, .13, .26, RUB); } } else n.box(s * .82, y, zz, .48, .035, .17, RUB, { bottom: true, top: [.17, .17, .18] });
  }
  for (const q of [-1, 1]) { const zz = q * 1.75, P = [[-1.45, K.g(-1.45, zz) - .05], [-1.45, .5], [-1.35, .6], [1.35, .6], [1.45, .5], [1.45, K.g(1.45, zz) - .05]]; for (let i = 0; i < 5; i++) f.bar([...P[i], zz], [...P[i + 1], zz], .024, .024, 5, C.a); n.bar([-1.45, .32, zz], [1.45, .32, zz], .018, .018, 4, C.a); K.block(-.9, zz, .12, .65); K.block(0, zz, .12, .65); K.block(.9, zz, .12, .65); }
}
function seesaw(W, x, z, yaw, C, seed) {
  const K = frame(W, x, z, yaw), { f, n } = K, two = hash(seed, 51) < .5 ? [0] : [-.42, .42];
  for (const o of two) {
    const a = (hash(seed, round(o * 9), 52) < .5 ? -1 : 1) * .2, p = (d, u = 0) => [d * cos(a) - u * sin(a), .52 + d * sin(a) + u * cos(a), o], c = o > 0 ? C.b : C.a;
    sweep(f, [p(-1.35), p(1.35)], [[-.05, -.04], [.05, -.04], [.05, .04], [-.05, .04]], c, { caps: 1 });
    for (const s of [-1, 1]) { const q = p(s * 1.2, .05), h = p(s * .86, .05), t = p(s * .86, .34); n.box(q[0], q[1], o, .3, .045, .24, RUB, { bottom: true }); n.bar(h, t, .014, .014, 4, STEEL); n.bar([t[0], t[1], o - .14], [t[0], t[1], o + .14], .016, .016, 4, RUB, 2); const T = []; for (let i = 0; i < 6; i++) { const e = i / 5 * PI; T.push([s * 1.22 + .2 * cos(e), .2 * sin(e) - .02, o]); } sweep(n, T, ring(5, .065), RUB, { round: 1 }); }
    f.bar([0, K.g(0, o) - .05, o - .13], [0, .53, o - .07], .032, .032, 5, C.post); f.bar([0, K.g(0, o) - .05, o + .13], [0, .53, o + .07], .032, .032, 5, C.post);
  }
  n.bar([0, .52, two[0] - .12], [0, .52, two[two.length - 1] + .12], .03, .03, 5, GALV, 2); K.block(0, 0, .3, .6); K.block(.7, 0, .2, .5); K.block(-.7, 0, .2, .5);
}
const PET = [ // side view of the spring riders, nose to the right
  [[-.34, .02], [-.12, -.1], [.2, -.1], [.32, .04], [.36, .2], [.5, .24], [.52, .36], [.42, .5], [.26, .5], [.16, .3], [.04, .18], [-.14, .17], [-.26, .26], [-.42, .34], [-.4, .16]], // pony
  [[-.52, .3], [-.44, .1], [-.18, -.06], [.16, -.08], [.4, .06], [.56, .2], [.44, .26], [.3, .36], [.14, .34], [.1, .5], [-.02, .34], [-.2, .2], [-.36, .2], [-.42, .36]], // dolphin
  [[-.46, -.06], [.46, -.06], [.52, .06], [.48, .16], [.26, .2], [.2, .38], [-.1, .4], [-.12, .2], [-.4, .22], [-.48, .1]], // car
  [[-.44, .22], [-.34, .0], [-.1, -.1], [.18, -.08], [.32, .08], [.34, .24], [.48, .3], [.34, .38], [.26, .5], [.12, .5], [.04, .38], [.0, .22], [-.2, .18], [-.34, .3]], // chick
];
function rider(W, x, z, yaw, C, v) {
  const K = frame(W, x, z, yaw), { n } = K, L = PET[floor(v * 4) % 4], c = [C.a, C.b, C.sl, C.roof][floor(v * 97) % 4], y0 = .46, P = [];
  n.box(0, -.04, 0, .3, .06, .3, GALV); for (let i = 0; i <= 21; i++) { const a = i / 7 * 2 * PI; P.push([.085 * cos(a), .02 + i / 21 * .32, .085 * sin(a)]); } sweep(n, P, ring(3, .017), [.24, .25, .26]);
  n.box(0, .33, 0, .22, .04, .2, GALV, { bottom: true });
  for (const s of [-1, 1]) plate(n, L.map(([a, b]) => [a, b + y0]), s * .13, .035, tint(c, 1 + s * .02));
  n.box(-.08, y0 + .14, 0, .3, .04, .24, C.b, { bottom: true }); n.bar([.16, y0 + .32, -.27], [.16, y0 + .32, .27], .016, .016, 5, RUB, 2); n.bar([.05, y0 - .05, -.28], [.05, y0 - .05, .28], .016, .016, 5, STEEL, 2);
  for (const s of [-1, 1]) n.box(.37 - (L === PET[2] ? .16 : L === PET[3] ? .16 : 0), y0 + (L === PET[1] ? .2 : L === PET[2] ? .26 : .37), s * .15, .045, .045, .008, s ? [.1, .1, .1] : c, { bottom: true });
  K.block(0, 0, .22, .9);
}
function monkey(W, x, z, yaw, C) { // arched overhead ladder, 3.2 m
  const K = frame(W, x, z, yaw), { f, n } = K, P = Array.from({ length: 9 }, (_, i) => { const t = i / 8 * 2 - 1; return [t * 1.6, 1.75 + .4 * (1 - t * t)]; });
  for (const s of [-1, 1]) { const zz = s * .33; for (let i = 0; i < 8; i++) f.bar([...P[i], zz], [...P[i + 1], zz], .024, .024, 5, C.a); for (const e of [-1, 1]) { f.bar([e * 1.6, 1.75, zz], [e * 1.68, K.g(e * 1.68, zz) - .06, zz], .026, .026, 6, C.a); K.block(e * 1.66, zz, .1, 1.75); } }
  for (let i = 1; i < 8; i++) for (const e of [0, .5]) { const a = P[i], b = P[i + 1] || a; n.bar([a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, -.33], [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, .33], .016, .016, 4, STEEL); }
  for (const e of [-1, 1]) for (const y of [.35, .75, 1.15]) n.bar([e * 1.64, y, -.33], [e * 1.64, y, .33], .018, .018, 4, C.a);
}
function sandpit(W, x, z, yaw, C, seed) {
  const K = frame(W, x, z, yaw), { f, n } = K, a = 1.8, b = 1.4, tm = C.old ? KERB : [.44, .34, .25], N = 14, g = (p, q) => K.g(p, q);
  for (const s of [-1, 1]) { f.box(0, min(g(-a, s * b), g(a, s * b)) - .1, s * b, 2 * a + .16, .3 + abs(g(-a, s * b) - g(a, s * b)), .16, tm); f.box(s * a, min(g(s * a, -b), g(s * a, b)) - .1, 0, .16, .3 + abs(g(s * a, -b) - g(s * a, b)), 2 * b - .16, tint(tm, .94)); }
  f.mark(1); const R1 = RND(N).map(([p, q], i) => { const k = 1 / max(abs(p) / a, abs(q) / b), h = .5 + .14 * hash(seed, i, 61); return [[p * k, q * k], [p * k * h, q * k * h]]; }), Y = (p, u) => [p[0], g(...p) + u, p[1]];
  R1.forEach(([o, i], k) => { const [o2, i2] = R1[(k + 1) % N], h = q => .05 + .09 * hash(seed, q % N, 62), t = tint(SAND, .94 + .1 * hash(seed, k, 63)); f.quad(Y(o2, .06), Y(o, .06), Y(i, h(k)), Y(i2, h(k + 1)), t); f.tri(Y(i, h(k)), [0, .04, 0], Y(i2, h(k + 1)), tint(SAND, .92)); }); f.mark();
  n.box(.5, .08, .3, .16, .13, .16, C.sl, { taper: 1.2, yaw: .5 }); n.bar([.2, .1, -.4], [.5, .13, -.5], .012, .03, 4, C.roof); // a bucket and a spade left behind
}

// ---- the rubber floor: half sizes a, b; r(t, k): point of the outline at angle t, k: share of the way out
function pad(W, a, b, C, seed) {
  const { f, n } = W, N = 36, wob = t => 1 - .04 * (1 + sin(t * 2 + seed % 7)) - .015 * sin(t * 5 + seed % 5), rim = t => { const c = cos(t), s = sin(t), k = wob(t); return [Math.sign(c) * abs(c) ** .55 * a * k, Math.sign(s) * abs(s) ** .55 * b * k]; }; // rounded rectangle, a little uneven
  const cx = (hash(seed, 71) - .5) * a * .5, cz = (hash(seed, 72) - .5) * b * .3, inn = t => { const o = rim(t), k = .52 + .15 * sin(t * 3 + seed % 6) + .06 * sin(t * 2); return [cx * (1 - k) + o[0] * k, cz * (1 - k) + o[1] * k]; };
  const gd = (p, q, u) => { const [x, z] = W.w(p, q); return [x, W.ground(x, z) + u, z]; }, U = .045, shade = (c, i, k) => tint(c, .985 + .03 * hash(seed, i, k)); f.at(0, 0, 0); n.at(0, 0, 0); f.mark(1);
  const A = Array.from({ length: N }, (_, i) => { const t = (i + .5) / N * 2 * PI, o = rim(t), q = inn(t), m = [(o[0] + q[0]) / 2, (o[1] + q[1]) / 2], h = [cx + (q[0] - cx) / 2, cz + (q[1] - cz) / 2], e = hypot(...o), k = 1 + .11 / e; return { o: gd(...o, U), q: gd(...q, U), m: gd(...m, U), h: gd(...h, U), t0: gd(...o, .09), t1: gd(o[0] * k, o[1] * k, .09), t2: gd(o[0] * k, o[1] * k, -.12), xy: o }; }), c = gd(cx, cz, U);
  A.forEach((p, i) => {
    const q = A[(i + 1) % N], up = [0, 1, 0], F = (x, y, z, w, col) => f.quad(x, y, z, w, col, [up, up, up, up]); // counter clockwise from above
    f.tri(c, q.h, p.h, shade(C.f2, i, 1), [up, up, up]); F(p.h, q.h, q.q, p.q, shade(C.f2, i, 2)); F(p.q, q.q, q.m, p.m, shade(C.fl, i, 3)); F(p.m, q.m, q.o, p.o, shade(C.fl, i, 4)); const kb = shade(KERB, i, 5); F(p.t0, q.t0, q.t1, p.t1, kb); F(q.t2, p.t2, p.t1, q.t1, tint(kb, .85)); f.quad(p.o, q.o, q.t0, p.t0, tint(kb, .8));
  });
  f.mark(); return A;
}
// round patch in the rubber (under spring riders, worn under the swings)
function spot(W, x, z, rx, rz, yaw, col) { const { n } = W, c = cos(yaw), s = sin(yaw), P = RND(12).map(([a, b]) => { const p = a * rx, q = b * rz, [X, Z] = W.w(x + c * p + s * q, z - s * p + c * q); return [X, W.ground(X, Z) + .062, Z]; }); n.at(0, 0, 0); n.mark(1); for (let i = 1; i < 11; i++) n.tri(P[0], P[i + 1], P[i], col, [[0, 1, 0], [0, 1, 0], [0, 1, 0]]); n.mark(); }

// ---- signs
function nameBoard(K, out, nm, C, v) {
  const { f, n } = K, w = min(1.5, .42 + nm.length * .13);
  if (v < .4) { // engraved natural stone on a low base
    f.box(0, -.15, 0, w * 1.5, .3, .62, [.50, .49, .46]); const L = [[-w * .62, .15], [w * .6, .15], [w * .66, .5], [w * .5, .86], [w * .1, .98], [-w * .4, .92], [-w * .64, .55]]; plate(f, L, 0, .3, [.62, .61, .58], [.52, .51, .49]);
    if (nm) { const [x, z] = K.w(0, .165); out.text(nm, x, z, sin(K.yaw), cos(K.yaw), w * .52, K.y + .46, .19, [.13, .13, .13]); } K.block(-w * .4, 0, .3, .95); K.block(w * .4, 0, .3, .95); return;
  }
  const wood = v < .7, c = wood ? [.38, .28, .20] : [.24, .36, .30];
  for (const s of [-1, 1]) { f.box(s * (w * .62), K.g(s * w * .62, 0) - .1, 0, .1, 1.75 - K.g(s * w * .62, 0), .1, wood ? tint(c, .8) : GALV); K.block(s * w * .62, 0, .1, 1.6); }
  f.box(0, 1.0, 0, w * 1.24 - .1, .5, .06, c, { bottom: true }); if (wood) { f.box(0, 1.64, 0, w * 1.24 + .3, .05, .28, tint(c, .7), { bottom: true, taper: .92 }); } n.box(0, 1.04, .034, w * 1.24 - .2, .02, .01, WHITE); n.box(0, 1.44, .034, w * 1.24 - .2, .02, .01, WHITE);
  if (nm) for (const s of [1, -1]) { const [x, z] = K.w(0, s * .045); out.text(nm, x, z, s * sin(K.yaw), s * cos(K.yaw), w * .52, K.y + 1.14, .22, [.88, .87, .82]); }
}
function notice(K, out, C) {
  const { f, n } = K; for (const s of [-1, 1]) f.bar([s * .42, K.g(s * .42, 0) - .1, 0], [s * .42, 1.95, 0], .028, .028, 6, GALV, 1);
  f.box(0, .82, 0, .8, 1.06, .035, WHITE, { bottom: true }); n.box(0, 1.66, .019, .8, .22, .006, C.b === SETS[1].b ? [.30, .42, .33] : tint(C.b, .7)); K.block(0, 0, .42, 1.9);
  for (let i = 0; i < 6; i++) n.box(-.06 - .03 * (i % 3), 1.42 - i * .075, .019, .58 - .06 * (i % 3), .018, .004, [.45, .46, .47]);
  const t = (s, y, h, hw, c) => { const [x, z] = K.w(0, .03); out.text(s, x, z, sin(K.yaw), cos(K.yaw), hw, K.y + y, h, c); };
  t('어린이 놀이시설 안내', 1.705, .1, .36, [.94, .94, .92]); t('안전수칙을 지켜 주세요', 1.51, .065, .3, [.2, .2, .2]); t('공원 안에서는 금연', .88, .07, .28, [.66, .18, .16]);
}

// ---- finding the place: centre, yaw and half sizes
const SIZE = [[7.4, 5.2], [5.6, 4.6], [4.4, 3.5]], REACH = { 8: 1.7, 6: 4.7, 5: 3.6, 3: 1.7 }; // small-parks-seoul.js: bench, yard, pergola, tree
function* findPad(s, env, busy) {
  const { P } = s, ax = longAxis(P), C = [], o = s.osm, mx = o ? o[0] : s.x, mz = o ? o[1] : s.z, st = s.A > 5000 ? 3 : 2;
  if (o) C.push([o[0], o[1], -1, -o[2]]);
  for (let x = s.x0 + st; x < s.x1; x += st) for (let z = s.z0 + st; z < s.z1; z += st) C.push([x, z, (x - mx) ** 2 + (z - mz) ** 2]);
  C.sort((p, q) => p[2] - q[2]); let n = 0;
  for (let k = s.A < 700 ? 1 : 0; k < 3; k++) {
    const [a, b] = SIZE[k], bad = []; let tries = 0;
    if (o && (o[3] < a * 1.3 || o[4] < b * 1.1) && k < 2) continue;
    for (const c of C) {
      if (tries > 15) break; if (!(++n % 12)) yield;
      if (!pip(c[0], c[1], P) || edgeD(c[0], c[1], P) < b + 1 || bad.some(q => hypot(q[0] - c[0], q[1] - c[1]) < 2.5)) continue;
      for (const yaw of c[3] !== undefined ? [c[3]] : [ax, ax + PI / 2]) {
        const u = cos(yaw), v = sin(yaw), at = (p, q) => [c[0] + u * p + v * q, c[1] - v * p + u * q];
        if (busy.some(([x, z, r]) => { const dx = x - c[0], dz = z - c[1], p = max(0, abs(u * dx - v * dz) - a), q = max(0, abs(v * dx + u * dz) - b); return hypot(p, q) < r; })) continue;
        const E = [[1, .55], [1, -.55], [-1, .55], [-1, -.55], [.6, 1], [-.6, 1], [.6, -1], [-.6, -1], [0, 1], [0, -1], [.9, .9], [-.9, .9], [.9, -.9], [-.9, -.9]].map(([p, q]) => at(p * a, q * b));
        if (!E.every(([x, z]) => pip(x, z, P) && edgeD(x, z, P) > 1.4)) continue;
        yield;
        const h0 = env.H(...c), hs = E.map(e => env.H(...e)); if (hs.some((h, i) => abs(h - h0) > .08 * hypot(E[i][0] - c[0], E[i][1] - c[1]) + .04)) continue;
        let ok = true; for (const [p, q] of [[0, 0], [.85, .8], [-.85, .8], [.85, -.8], [-.85, -.8], [0, .9], [0, -.9], [.95, 0], [-.95, 0], [.5, 0], [-.5, 0]]) { if (!env.free(...at(p * a, q * b), .8)) { ok = false; break; } yield; }
        tries++; if (!ok) { bad.push(c); continue; }
        return { x: c[0], z: c[1], yaw, a, b, k };
      }
    }
  }
  return null;
}
export function* build(s, env, out) {
  const { far: f, near: n } = out, seed = round(s.x * 3) ^ round(s.z * 7), v = i => hash(seed, i, 9), tr = globalThis.__game?.streamer?.boulevardTrees || [];
  const busy = s.taken.map(([x, z, r]) => [x, z, REACH[r] || r]); for (let i = 0; i < s.by.length; i += 3) busy.push([s.by[i], s.by[i + 1], s.by[i + 2] + .3]);
  for (const t of tr) if (t.x > s.x0 && t.x < s.x1 && t.z > s.z0 && t.z < s.z1) busy.push([t.x, t.z, 1.7]);
  const p = yield* findPad(s, env, busy); if (!p) return;
  const old = v(1) < .24, base = old ? OLD : SETS[1 + floor(v(2) * 5)], fade = .16 + .2 * v(3), C = {}; for (const k in base) C[k] = mix(tint(base[k], .97 + .08 * hash(seed, k.length * 7 + k.charCodeAt(0), 4)), [.62, .61, .58], k === 'net' || k === 'deck' ? .1 : fade); C.old = old;
  const W = { x: 0, z: 0, yaw: 0, y: 0, f, n, w: (x, z) => [x, z], ground: env.H, solid: out.solid }, K = frame(W, p.x, p.z, p.yaw), fl = K.ground, up = { ...K, ground: (x, z) => fl(x, z) + .045 }; up.y = K.y + .045; const { a, b, k } = p;
  const rim = pad(K, a, b, C, seed); yield;
  // equipment
  const lay = k === 2 ? 4 : floor(v(5) * 4), flip = v(6) < .5 ? 0 : PI, sg = flip ? -1 : 1, at = (x, z, y = 0) => [sg * x, sg * z, y + flip];
  const worn = tint(mix(C.fl, [.5, .47, .42], .4), .9);
  if (k === 0) {
    yield* structure(up, ...at(-2.7, 0), lay, C, seed);
    if (v(7) < .72) { const q = at(5, 0, PI / 2); swings(up, ...q, C, seed); for (const e of [-1, 1]) spot(K, ...at(5, e * .82).slice(0, 2), .62, .26, flip, worn); }
    else { seesaw(up, ...at(4.6, -1.6), C, seed); rider(up, ...at(4.4, 1.2, .4), C, v(11)); rider(up, ...at(5.6, 2.2, .9), C, v(12)); }
  } else if (k === 1) {
    yield* structure(up, ...at(-1.3, 0), lay, C, seed);
    for (const [i, x, z, y] of [[0, 4.1, 1.6, -.5], [1, 4.3, -1.3, .6]]) { spot(K, ...at(x, z).slice(0, 2), .75, .75, 0, tint(C.f2, 1.08)); rider(up, ...at(x, z, y), C, v(12 + i)); }
  } else { yield* structure(up, ...at(-.9, -.3), lay, C, seed); rider(up, ...at(2.7, 1.7, .5), C, v(12)); }
  yield;
  // low fence round part of the floor, open on the side away from the structure
  if (v(14) < .5) {
    const L = 36, from = floor(v(15) * L), len = 15 + floor(v(16) * 6), c = v(17) < .5 ? tint(C.post, .95) : [.72, .72, .69]; let last = null; f.at(0, 0, 0); n.at(0, 0, 0);
    for (let i = 0; i <= len; i++) { const { xy } = rim[(from + i) % L], e = hypot(...xy), m = 1 + .42 / e, [x, z] = K.w(xy[0] * m, xy[1] * m), y = env.H(x, z); if (!env.free(x, z, .25)) { last = null; continue; } n.box(x, y - .1, z, .06, .82, .06, c, { yaw: p.yaw }); if (last) { for (const h of [.24, .64]) n.bar([last[0], last[1] + h, last[2]], [x, y + h, z], .02, .02, 4, c); out.solid((x + last[0]) / 2, (z + last[2]) / 2, .2, y + .7); } last = [x, y, z]; if (i % 3 === 2) yield; }
  }
  // beside the floor: sand pit or monkey bars, notice, name board
  busy.push(...[-.6, 0, .6].map(e => [...K.w(e * a, 0), b + .7]), [...K.w(a * .75, 0), b + .4], [...K.w(-a * .75, 0), b + .4]);
  const beside = function* (r, edge, list) { for (const [x, z, y] of list) { if (!pip(x, z, s.P) || edgeD(x, z, s.P) < edge || busy.some(q => hypot(q[0] - x, q[1] - z) < q[2] + r)) continue; yield; const h = env.H(x, z); if ([[r, 0], [-r, 0], [0, r], [0, -r]].some(([p, q]) => abs(env.H(x + p, z + q) - h) > .09 * r + .03) || !env.free(x, z, r)) continue; busy.push([x, z, r]); return [x, z, y]; } return null; };
  const round2 = d => Array.from({ length: 16 }, (_, i) => { const t = (i + floor(v(20) * 16)) / 16 * 2 * PI, u = cos(t), w = sin(t), e = 1 / max(abs(u) / (a + d), abs(w) / (b + d)); return [...K.w(u * e, w * e), atan2(sin(p.yaw) * w + cos(p.yaw) * u, cos(p.yaw) * w - sin(p.yaw) * u)]; });
  if (s.A > 1100) {
    if (v(21) < .5) { const q = yield* beside(2.1, 2.2, round2(3)); if (q) sandpit(W, q[0], q[1], p.yaw, C, seed); }
    if (v(22) < .55) { const q = yield* beside(1.8, 2, round2(2.7)); if (q) { spot(W, q[0], q[1], 2.2, 1, q[2], tint(C.fl, .92)); monkey(W, q[0], q[1], q[2] + PI / 2, C); } }
  }
  yield;
  { const q = yield* beside(.6, 1, round2(1.1)); if (q) notice(frame(W, q[0], q[1], q[2]), out, C); }
  if (/어린이|놀이|공원/.test(s.nm)) { // the name faces the nearest street, 1.2 m inside the outline
    const P = s.P, L = []; for (let i = 0, m = P.length / 2, j = m - 1; i < m; j = i++) { const dx = P[i * 2] - P[j * 2], dz = P[i * 2 + 1] - P[j * 2 + 1], l = hypot(dx, dz); if (l < 4) continue; for (const t of l > 14 ? [.25, .75] : [.5]) for (const e of [1, -1]) { const nx = -dz / l * e, nz = dx / l * e, x = P[j * 2] + dx * t, z = P[j * 2 + 1] + dz * t; if (pip(x - nx, z - nz, P)) { L.push([x - nx * 1.3, z - nz * 1.3, atan2(nx, nz), x, z]); break; } } }
    for (const q of L.slice(0, 14)) { q.d = env.road(q[3], q[4], 9)?.d ?? 20; yield; } const q = yield* beside(.75, .9, L.slice(0, 14).sort((a, b) => a.d - b.d)); if (q) nameBoard(frame(W, q[0], q[1], q[2]), out, s.nm.replace(/\s+/g, ' ').trim(), C, v(24));
  }
  s.x = p.x; s.z = p.z; s.r = a; // the drawing distance counts from the floor
}
