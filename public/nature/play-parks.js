// The small parks of Seoul (public/data/seoul-small-parks.json, Overture land use): a playground in the children's parks, a place of its own in the others.
//   PLAYGROUNDS (어린이공원): a poured rubber floor in two colours with a kerb, a combination play structure (five layouts, six colour sets), swings behind a
//   guard rail, seesaw, spring riders, sand pit, monkey bars, a low fence, the park's name board and the playground notice, and where room is left a grown-ups'
//   corner. Every park named 어린이공원, 놀이터 or 놀이공원, a third of the 근린공원 up to 8,000 m2, a fifth of the unnamed ones of 600 to 3,000 m2. In 41 parks the spot is
//   the surveyed leisure=playground rectangle (OpenStreetMap, ODbL). Sizes from the usual catalogue: decks 1.2 to 1.8 m, posts 114 mm, swing beam 2.3 m.
//   THE OTHERS (근린공원, 소공원, 쌈지공원, 마을마당, 쉼터), 300 m2 and more, were lawn with a few benches: one to four places by size, drawn from timber pavilion (정자, 4, 6 or
//   8 sides), exercise machines, janggi tables, barefoot pebble path, stone bed with seats, badminton court (from 2,400 m2), half court (from 3,000 m2), toilet
//   block (from 5,000 m2). Both kinds get a paved path from the street, a camera pole with emergency bell, lamps, drinking water; the others a park board and seats
//   round trees. Open squares, courts, roofs, nature reserves and historic places are left alone (NOT).
//   No survey of the furniture of these parks exists here: which park holds what, spots, layouts and colours are ESTIMATES drawn from its size, its name and a
//   hash of its place. Sizes with a source: exercise machines 1.3 to 2.9 m wide and 1.86 m high (maker's catalogue, cwfuns.com/fitness-equipment), badminton court 13.4
//   by 6.1 m with posts of 1.55 m, basketball ring at 3.05 m and board of 1.8 by 1.05 m (rules of play). All other sizes are estimates.
//   Parks that already hold the baked apt-playground model or a school yard get nothing (public/data/nature/play-parks.json, scripts/nature/play-parks.mjs).
//   Placement: only after props-ext/small-parks-seoul.js has planned the park (scene.userData.smallParkTaken): clear of its yard, pergola, benches and trees, of
//   baked models, ways, buildings, and 1.4 m or more inside the outline. Ground at most 8 % steep. Floors follow the ground, posts reach down into it. Paths come in
//   through the openings that props-ext/park-planting.js leaves in the planted edge. Triangles: a playground at most 5,600, another park about 3,000.
import { hash, tint, mix } from './kit.js';
import { edgeWalk } from '../props-ext/small-parks-seoul.js';
import { stretches } from '../props-ext/park-planting.js';
export const id = 'play-parks', R = 110, FINE = 40;
const { PI, sin, cos, hypot, max, min, abs, floor, round, atan2 } = Math;

// ---- outlines
const pip = (x, z, P) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) if ((P[i * 2 + 1] > z) !== (P[j * 2 + 1] > z) && x < (P[j * 2] - P[i * 2]) * (z - P[i * 2 + 1]) / (P[j * 2 + 1] - P[i * 2 + 1]) + P[i * 2]) c = !c; return c; };
const edgeD = (x, z, P) => { let d = 1e9; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) { const ax = P[j * 2], az = P[j * 2 + 1], dx = P[i * 2] - ax, dz = P[i * 2 + 1] - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = min(d, hypot(ax + dx * t - x, az + dz * t - z)); } return d; };
const longAxis = P => { let b = 0, a = 0; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) { const dx = P[i * 2] - P[j * 2], dz = P[i * 2 + 1] - P[j * 2 + 1], L = dx * dx + dz * dz; if (L > b) { b = L; a = atan2(-dz, dx); } } return a; };
// open squares, courts, roofs, nature reserves and historic places: their own look is not known here, so nothing is made up for them
const NOT = /옥상|층|테니스|배드민턴|게이트볼|야구|축구|족구|운동장|경기장|레포츠|스포츠|인라인|자전거|암벽|아래|한강|광장|궁|왕묘|릉|고분|고인돌|유적|요지|환구단|중명전|총국|종로공원|탑골|마로니에|흥인지문|독립문|독립공원|숲길|숲체험|숲속|유아|자연학습|생태|저수지|유수지|저류지|배수지|계곡|수목원|보루|팔각정|정상|폭포|주차|정비|관리|녹지|초록길|골프|필드|비오톱|대학|기념|서울함|가든|정원|초화원|묘|무대|성무정|피크닉|각심재|도산공원|훈련원|몽마르뜨|안중근|손기정|송현|세종|잔디|주시경|예장|화단|다산원|하늘공원|서울대|과학관|문학|파크밴드|사이|바람길|임시|Rose|Hana|Forest/;
const CELL = 250, key = (x, z) => floor(x / CELL) + ',' + floor(z / CELL);
export async function load(env) {
  const [a, b] = await Promise.all([env.json('seoul-small-parks.json'), env.json('nature/play-parks.json')]), skip = new Set(b.skip), grid = new Map();
  a.p.forEach(([nm, A, P], i) => {
    if (skip.has(i)) return;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = 0; k < P.length; k += 2) { x0 = min(x0, P[k]); x1 = max(x1, P[k]); z0 = min(z0, P[k + 1]); z1 = max(z1, P[k + 1]); }
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, h = hash(round(x), round(z), 3), o = b.osm[i];
    const play = o || /어린이|놀이/.test(nm) && A < 12000 || /근린공원|소공원/.test(nm) && A > 700 && A < 8000 && h < .34 || !nm && A > 600 && A < 3000 && h < .2;
    if (!play && (NOT.test(nm) || A < 300 || !nm && A > 12000)) return;
    const s = { k: 'p' + i, rest: !play, i, nm, A, P, x, z, r: hypot(x1 - x0, z1 - z0) / 2, x0, z0, x1, z1, osm: o, by: b.by[i] || [] }, k = key(x, z);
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
/** The bed of a slide from a deck h metres high: points [x, y, z], z away from the deck. waved: with humps */
export function slidePath(h, waved) {
  const run = h * 1.5, P = [[0, h, -.05], [0, h - .01, .22]];
  for (let i = 1; i < 7; i++) { const t = i / 6, e = t < .8 ? t * 1.13 : .904 + (t - .8) * .48; P.push([0, h - (h - .2) * e + (waved ? .07 * sin(t * 3 * PI) * (1 - t) : 0), .22 + run * t]); }
  P.push([0, .19, .22 + run + .38]);
  return P;
}
const PARTS = {
  slide(K, h, C, v, dbl) {
    const { f, n } = K, run = h * 1.5, P = slidePath(h, v > .6), w = dbl ? .5 : .25;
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
  const K = frame(W, x, z, yaw), { f, n } = K, L = LAY[lay] || lay, v = i => hash(seed, i, 41), used = L.d.map((_, i) => ({ ...L.open?.[i] })), top = new Map(), roof = ['pyr', 'gable', 'barrel', 'wing', 'pyr'][C.old ? floor(v(1) * 3) % 3 : floor(v(1) * 5)];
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
function swings(W, x, z, yaw, C, seed, rails = true, taken = 0) { // taken: seats that move with a child, 1 the left, 2 the right one
  const K = frame(W, x, z, yaw), { f, n } = K, H = 2.3, c = C.old ? C.post : mix(C.post, STEEL, .3);
  for (const s of [-1, 1]) { for (const q of [-1, 1]) { f.bar([s * 1.62, H, 0], [s * 1.78, K.g(s * 1.78, q * .85) - .08, q * .85], .038, .042, 6, c); K.block(s * 1.76, q * .75, .12, 1.4); } n.bar([s * 1.72, .85, -.5], [s * 1.72, .85, .5], .024, .024, 4, c); }
  f.bar([-1.72, H, 0], [1.72, H, 0], .045, .045, 6, c, 2);
  for (const s of [-1, 1]) {
    if (taken & (s < 0 ? 1 : 2)) continue;
    const a = (hash(seed, s, 7) - .5) * .16, len = 1.82, y = H - .06 - len * cos(a), zz = len * sin(a), baby = s > 0 && hash(seed, 8) < .4, w = baby ? .17 : .23;
    for (const e of [-1, 1]) { n.bar([s * .82 + e * w, y + (baby ? .28 : .02), zz], [s * .82 + e * w, H - .03, 0], .009, .009, 3, STEEL); n.bar([s * .82 + e * w, H - .09, 0], [s * .82 + e * w, H - .02, 0], .022, .022, 4, GALV); }
    if (baby) { n.box(s * .82, y, zz, .34, .05, .26, RUB, { bottom: true }); for (const e of [-1, 1]) { n.box(s * .82, y + .05, zz + e * .13, .34, .13, .03, RUB); n.box(s * .82 + e * .16, y + .05, zz, .03, .13, .26, RUB); } } else n.box(s * .82, y, zz, .48, .035, .17, RUB, { bottom: true, top: [.17, .17, .18] });
  }
  if (rails) for (const q of [-1, 1]) { const zz = q * 1.75, P = [[-1.45, K.g(-1.45, zz) - .05], [-1.45, .5], [-1.35, .6], [1.35, .6], [1.45, .5], [1.45, K.g(1.45, zz) - .05]]; for (let i = 0; i < 5; i++) f.bar([...P[i], zz], [...P[i + 1], zz], .024, .024, 5, C.a); n.bar([-1.45, .32, zz], [1.45, .32, zz], .018, .018, 4, C.a); K.block(-.9, zz, .12, .65); K.block(0, zz, .12, .65); K.block(.9, zz, .12, .65); }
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
        const r = yield* roomy(s, env, busy, c, yaw, a, b); if (!r) continue;
        tries++; if (r < 2) { bad.push(c); continue; }
        return { x: c[0], z: c[1], yaw, a, b, k };
      }
    }
  }
  return null;
}
// is a rectangle (half sizes a, b) at c inside the park, clear, even and free? 0 no, 1 something stands in it, 2 yes
function* roomy({ P }, env, busy, c, yaw, a, b) {
  const u = cos(yaw), v = sin(yaw), at = (p, q) => [c[0] + u * p + v * q, c[1] - v * p + u * q];
  if (busy.some(([x, z, r]) => { const dx = x - c[0], dz = z - c[1], p = max(0, abs(u * dx - v * dz) - a), q = max(0, abs(v * dx + u * dz) - b); return hypot(p, q) < r; })) return 0;
  const E = [[1, .55], [1, -.55], [-1, .55], [-1, -.55], [.6, 1], [-.6, 1], [.6, -1], [-.6, -1], [0, 1], [0, -1], [.9, .9], [-.9, .9], [.9, -.9], [-.9, -.9]].map(([p, q]) => at(p * a, q * b));
  if (!E.every(([x, z]) => pip(x, z, P) && edgeD(x, z, P) > 1.4)) return 0;
  yield;
  const h0 = env.H(...c), hs = E.map(e => env.H(...e)); if (hs.some((h, i) => abs(h - h0) > .08 * hypot(E[i][0] - c[0], E[i][1] - c[1]) + .04)) return 0;
  for (const [p, q] of [[0, 0], [.85, .8], [-.85, .8], [.85, -.8], [-.85, -.8], [0, .9], [0, -.9], [.95, 0], [-.95, 0], [.5, 0], [-.5, 0]]) { if (!env.free(...at(p * a, q * b), .8)) return 1; yield; }
  return 2;
}
// ==== the other small parks and what stands round a playground: paved ground, paths, pavilions, exercise machines, tables, pebble path, courts, small fittings ====
// paving: [block, second block, border]; roofs and timber of pavilions; colours of the exercise machines [post, moving parts, seat]
const PAVE = [[[.53, .39, .34], [.50, .48, .46], [.42, .41, .40]], [[.60, .59, .57], [.55, .54, .52], [.40, .40, .40]], [[.63, .55, .43], [.55, .46, .36], [.47, .44, .40]], [[.50, .50, .49], [.56, .47, .41], [.62, .61, .58]], [[.58, .47, .35], [.60, .49, .37], [.57, .56, .53]]];
const TILES = [[.26, .27, .28], [.42, .27, .22], [.27, .35, .30], [.36, .29, .23]], TIMB = [[.50, .35, .23], [.41, .29, .20], [.55, .42, .29], [.44, .21, .17]];
const GYM = [[[.17, .31, .24], [.72, .60, .24], [.20, .20, .21]], [[.22, .29, .42], [.62, .63, .63], [.55, .24, .19]], [[.44, .44, .44], [.72, .42, .20], [.19, .20, .22]], [[.33, .25, .19], [.60, .53, .42], [.24, .23, .22]], [[.56, .57, .56], [.25, .43, .55], [.20, .21, .22]]];
const STONE = [.61, .60, .57], LINE = [.86, .86, .83], DARK = [.13, .13, .14];
const words = (K, out, t, x, y, z, h, hw, c) => { const [p, q] = K.w(x, z); out.text(t, p, q, sin(K.yaw), cos(K.yaw), hw, K.y + y, h, c); };
const flat = (S, a, b, c, d, col) => S.quad(a, b, c, d, col, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]); // counter clockwise from above
// ground of blocks with a kerb: tones differ block by block, some places are worn or were laid anew
function* paved(K, a, b, c, seed, cell = .83) {
  const { f, n } = K.use(), nx = round(2 * a / cell), nz = round(2 * b / cell), Y = (p, q, u = .045) => [p, K.g(p, q) + u, q], way = floor(hash(seed, 1, 81) * 3), G = []; c = [c[0], mix(c[0], c[1], .7), mix(c[0], c[2], .75)];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) G.push(Y((i / nx * 2 - 1) * a, (j / nz * 2 - 1) * b));
  f.mark(1); n.mark(1); const at = (i, j) => G[i * (nz + 1) + j];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const e = !i || !j || i === nx - 1 || j === nz - 1, h = hash(seed + i, j, 82), w = hash(seed + (i >> 1), j >> 1, 83);
    let k = e ? c[2] : way === 0 ? (h < .3 ? c[1] : c[0]) : way === 1 ? (j % 4 === 2 ? c[1] : c[0]) : (i + j) % 4 === 0 || (i - j + 40) % 4 === 0 ? c[1] : c[0];
    k = w < .07 ? mix(k, [.36, .33, .29], .4) : w > .95 ? mix(k, [.70, .69, .66], .35) : k; flat(f, at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), tint(k, .93 + .14 * h));
  }
  yield; const J = .008, line = (p, q, r, t) => { const m = max(1, round(hypot(r - p, t - q) / 2)), dx = (r - p) / m, dz = (t - q) / m, l = hypot(dx, dz), ux = dz / l * J, uz = -dx / l * J; for (let i = 0; i < m; i++) { const x = p + dx * i, z = q + dz * i; flat(n, Y(x + ux, z + uz, .05), Y(x - ux, z - uz, .05), Y(x + dx - ux, z + dz - uz, .05), Y(x + dx + ux, z + dz + uz, .05), tint(c[2], .74)); } };
  for (let i = 1; i < nx; i++) line((i / nx * 2 - 1) * a, -b, (i / nx * 2 - 1) * a, b); for (let j = 1; j < nz; j++) line(-a, (j / nz * 2 - 1) * b, a, (j / nz * 2 - 1) * b); // joints
  yield;
  for (const [p, q, r, t] of [[-a, b, a, b], [a, b, a, -b], [a, -b, -a, -b], [-a, -b, -a, b]]) { const l = hypot(r - p, t - q), ox = -(q - t) / l * .12, oz = (p - r) / l * .12, m = round(l / 1.45), X = (i, o) => [p + (r - p) * i / m + ox * o * (o > 0 ? -1 : 0), q + (t - q) * i / m + oz * o * (o > 0 ? -1 : 0)]; for (let i = 0; i < m; i++) { const A = X(i, 0), B = X(i + 1, 0), C = X(i + 1, 1), D = X(i, 1), k = tint(KERB, .95 + .1 * hash(seed + i, round(p + t), 84)); f.quad(Y(...A, .065), Y(...D, .065), Y(...C, .065), Y(...B, .065), k); f.quad(Y(...D, .065), Y(...D, -.1), Y(...C, -.1), Y(...C, .065), tint(k, .85)); } }
  f.mark(); n.mark();
}
// garden path along points [[x, z], ...] of the world, 0.7 m apart
function paveWay(W, L, hw, c, seed) {
  const { f } = W; f.at(0, 0, 0); f.mark(1); const N = L.map((p, i) => { const a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; }), P = (i, o, u = .04) => { const x = L[i][0] + N[i][0] * o, z = L[i][1] + N[i][1] * o; return [x, W.ground(x, z) + u, z]; };
  for (let i = 0; i + 1 < L.length; i++) {
    const A = [-hw, -hw / 3, hw / 3, hw], p = A.map(o => P(i, o)), q = A.map(o => P(i + 1, o));
    for (let j = 0; j < 3; j++) { const h = hash(seed + i, j, 85); flat(f, p[j], p[j + 1], q[j + 1], q[j], tint(h < .3 ? c[1] : h > .96 ? mix(c[0], DARK, .25) : c[0], .93 + .14 * h)); }
    if (!(i % 2) && i + 2 < L.length) for (const s of [-1, 1]) { const o = [P(i, s * hw, .06), P(i, s * (hw + .1), .06), P(i + 2, s * (hw + .1), .06), P(i + 2, s * hw, .06)], g = [P(i, s * (hw + .1), -.08), P(i + 2, s * (hw + .1), -.08)]; if (s > 0) f.quad(o[0], o[1], o[2], o[3], KERB), f.quad(g[0], g[1], o[2], o[1], tint(KERB, .85)); else f.quad(o[3], o[2], o[1], o[0], KERB), f.quad(g[1], g[0], o[1], o[2], tint(KERB, .85)); }
  }
  f.mark();
}
// timber pavilion (정자): m sides, corner radius R, raised floor with a seat and rail all round but the way in (+z), or a low platform to sit on; tiled or shingled roof
function* pavilion(K, out, m, R, v, roof, wood) {
  const { f, n } = K.use(), ap = cos(PI / m), hex = r => Array.from({ length: m }, (_, i) => { const a = (i + .5) / m * 2 * PI; return [sin(a) * r, cos(a) * r]; }), low = m === 4 || v < .3, fy = low ? .46 : .44, top = 2.5, side = 2 * R * sin(PI / m), dk = tint(wood, .78);
  let g = 0; for (const [x, z] of hex(R + .3)) g = min(g, K.g(x, z));
  f.slab(hex(R + .42), g - .1, .17, STONE, { top: tint(STONE, 1.06) }); f.slab(hex(R + .12), fy - .12, fy, dk, { top: tint(wood, 1.08) });
  for (let k = 1; k < 9; k++) { const z = (k / 9 * 2 - 1) * R * ap, h = m === 4 ? R * ap : min(R * ap, (R - abs(z)) * 1.35); flat(n, [-h, fy + .006, z + .008], [h, fy + .006, z + .008], [h, fy + .006, z - .008], [-h, fy + .006, z - .008], tint(wood, .5)); } // gaps between the floor boards
  const C = hex(R); for (const [x, z] of C) { f.bar([x, .17, z], [x, top, z], .085, .08, m === 4 ? 8 : 6, wood); n.box(x, .12, z, .3, .12, .3, tint(STONE, .9), { taper: .85 }); K.block(x, z, .1, 2.4); }
  yield;
  for (let i = 0; i < m; i++) {
    if (i % 2) yield; K.use(); const a = i / m * 2 * PI, q = (u, y, o) => [sin(a) * (R * ap + o) + cos(a) * u, y, cos(a) * (R * ap + o) - sin(a) * u], bx = (u, y, o, sx, sy, sz, c, S = f) => { const [x, , z] = q(u, y, o); S.box(x, y, z, sx, sy, sz, c, { yaw: a, bottom: true }); };
    bx(0, top - .3, 0, side, .15, .1, dk); bx(0, top - .04, 0, side + .1, .13, .14, wood);
    if (!low && i) { bx(0, fy + .34, -.17, side - .1, .05, .34, tint(wood, 1.06)); bx(0, fy, -.03, side - .12, .34, .03, dk); bx(0, fy + .78, .06, side - .14, .06, .06, wood); for (let k = 1; k < 4; k++) bx((k / 4 - .5) * side, fy + .34, .05, .04, .45, .03, dk, n); K.block(...q(0, 0, -.1).filter((_, j) => j !== 1), .3, 1.1); }
    for (const u of m === 4 ? [-.33 * side, 0, .33 * side] : [-.2 * side, .2 * side]) { n.bar(q(u * .3, top + .52, -R * ap * .55), q(u * 1.25, top + .13, .52), .03, .03, 4, dk); } // rafters
  }
  // roof: eaves lifted at the corners, a hollow slope, ridges and a finial
  const e = hex(R + .72).map(([x, z]) => [x, top + .24, z]), mid = hex((R + .72) * .52).map(([x, z]) => [x, top + .68, z]), y1 = top + (m === 4 ? 1.35 : 1.62), tip = hex(.1).map(([x, z]) => [x, y1, z]), u = [0, top + .42, 0], rt = tint(roof, .8);
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % m, A = e[i], B = e[j], E = [(A[0] + B[0]) / 2, top + .12, (A[2] + B[2]) / 2], k = [1, .95, 1.03, .92][i % 4], c = tint(roof, k), dn = p => [p[0], p[1] - .08, p[2]];
    if (i % 2) yield; f.tri(A, E, mid[i], c); f.tri(E, mid[j], mid[i], tint(c, 1.04)); f.tri(E, B, mid[j], c); f.quad(mid[i], mid[j], tip[j], tip[i], tint(c, 1.02));
    f.quad(dn(A), dn(E), E, A, rt); f.quad(dn(E), dn(B), B, E, rt); f.tri(u, dn(E), dn(A), dk); f.tri(u, dn(B), dn(E), dk);
    const rg = p => [p[0] * .985, p[1] + .03, p[2] * .985]; f.bar(rg(A), rg(mid[i]), .06, .055, 4, rt, 2); f.bar(rg(mid[i]), rg(tip[i]), .055, .05, 3, rt);
    for (let r = 1; r <= (m === 4 ? 6 : 3); r++) { const t = r / (m === 4 ? 7 : 4), L = (p, q) => p.map((x, o) => x + (q[o] - x) * t), a0 = L(A, B), b0 = L(mid[i], mid[j]); a0[1] = t < .5 ? A[1] + (E[1] - A[1]) * t * 2 : E[1] + (B[1] - E[1]) * (t * 2 - 1); n.bar([a0[0], a0[1] + .015, a0[2]], [b0[0], b0[1] + .015, b0[2]], .022, .022, 3, tint(roof, 1.12)); } // rows of tiles
  }
  f.bar([0, y1 - .05, 0], [0, y1 + .12, 0], .15, .1, 6, rt, 1); f.rock(0, y1 + .12, 0, .1, .15, .1, rt, { rough: 0, sunk: 0, sides: 6, rows: 2, smooth: true });
  // the way in: one stone step, then the floor
  const h = R * ap, y = K.yaw - PI / 2, hw = min(1.1, side * .36); f.box(0, g - .1, h + .72, hw * 2, .27 - g, .5, tint(STONE, .94)); out.path(K.x, K.z, K.y, y, [[-h + .4, fy], [h - .02, fy]], R * .62); out.path(K.x, K.z, K.y, y, [[h, .17], [h + .95, .17]], hw);
}
// ---- outdoor exercise machines (공원 운동기구): twin machines round a post 1.86 m high, 1.3 to 2.9 m wide (sizes of the usual catalogue)
const mast = (K, c, x = 0, z = 0) => { const { f, n } = K; f.bar([x, K.g(x, z) - .05, z], [x, 1.8, z], .06, .06, 7, c); n.bar([x, 1.8, z], [x, 1.86, z], .066, .03, 7, tint(c, .8), 1); n.box(x, K.g(x, z) - .02, z, .24, .045, .24, GALV); n.box(x, 1.36, z + .066, .19, .27, .012, WHITE, { bottom: true }); n.box(x, 1.54, z + .0735, .19, .09, .003, tint(c, .9)); K.block(x, z, .12, 1.86); };
const GYMS = [
  function twist(K, [p, s]) { const { f, n } = K; mast(K, p); for (const a of [.4, 2.5, 4.6]) { const x = .5 * sin(a), z = .5 * cos(a); f.bar([x, -.05, z], [x, .17, z], .05, .05, 4, p); f.bar([x, .17, z], [x, .215, z], .17, .17, 8, s, 1); K.block(x, z, .15, .3); } const R = RND(8).map(([a, b]) => [a * .3, 1.12, b * .3]); n.bar([0, 1.12, 0], [.3, 1.12, 0], .016, .016, 4, STEEL); n.bar([0, 1.12, 0], [-.3, 1.12, 0], .016, .016, 4, STEEL); for (let i = 0; i < 8; i++) n.bar(R[i], R[(i + 1) % 8], .018, .018, 3, STEEL); },
  function surf(K, [p, s]) { const { f, n } = K; mast(K, p); f.bar([-.85, 1.62, 0], [.85, 1.62, 0], .035, .035, 4, p, 2); for (const e of [-1, 1]) { const w = e * .1; f.bar([e * .72, 1.6, 0], [e * .72 + w, .3, 0], .028, .028, 4, s); f.box(e * .72 + w * 1.05, .24, 0, .42, .05, .32, s, { bottom: true }); n.bar([e * .4, 1.12, .22], [e * 1.04, 1.12, .22], .017, .017, 4, STEEL, 2); for (const q of [.44, 1.0]) n.bar([e * q, 1.12, .22], [e * q, 1.6, .02], .015, .015, 4, STEEL); K.block(e * .75, 0, .22, 1.6); } },
  function walker(K, [p, s]) { const { f, n } = K; mast(K, p); for (const e of [-1, 1]) { f.bar([0, 1.02, 0], [e * 1.0, 1.02, 0], .035, .035, 4, p, 1); n.bar([e * .3, 1.32, .16], [e * .95, 1.32, .16], .017, .017, 4, STEEL, 2); n.bar([e * .62, 1.02, .02], [e * .62, 1.32, .16], .02, .02, 4, STEEL); for (const q of [-1, 1]) { const x = e * .62 + q * .24, z = q * e * .27; f.bar([x, 1.02, 0], [x, .3, z], .026, .026, 4, s); f.box(x, .24, z, .15, .05, .33, s, { bottom: true }); } K.block(e * .62, 0, .3, 1.2); } },
  function pull(K, [p, s, t]) { const { f, n } = K; mast(K, p); for (const e of [-1, 1]) { f.bar([0, 1.72, 0], [e * .95, 1.84, 0], .03, .025, 4, p, 1); n.bar([e * .9, 1.83, 0], [e * .9, 1.5, 0], .012, .012, 4, STEEL); for (const q of [-.25, .25]) n.bar([e * .9, 1.5, 0], [e * .9, 1.36, q], .014, .014, 4, STEEL); n.bar([e * .9, 1.36, -.3], [e * .9, 1.36, .3], .016, .016, 4, RUB, 2); f.bar([e * .78, -.05, 0], [e * .78, .42, 0], .045, .045, 4, p); f.box(e * .78, .42, 0, .36, .05, .38, t, { bottom: true }); f.bar([e * .45, .5, 0], [e * .45, .98, 0], .02, .02, 4, p); f.box(e * .55, .56, 0, .05, .42, .36, t, { bottom: true }); f.bar([0, .46, 0], [e * .78, .4, 0], .03, .03, 4, p); K.block(e * .75, 0, .25, .9); } },
  function press(K, [p, s, t]) { const { f, n } = K; mast(K, p); for (const e of [-1, 1]) { f.bar([0, .3, 0], [e * .95, .3, 0], .035, .035, 4, p, 1); f.bar([e * .92, -.05, 0], [e * .92, .42, 0], .04, .04, 4, p); f.box(e * .92, .42, 0, .38, .05, .36, t, { bottom: true }); f.box(e * 1.12, .5, 0, .05, .4, .36, t, { bottom: true }); f.bar([e * 1.1, .3, 0], [e * 1.14, .8, 0], .022, .022, 4, p); for (const q of [-.2, .2]) { f.bar([e * .12, .95, q * .4], [e * .42, .55, q], .02, .02, 4, s); f.bar([e * .42, .55, q], [e * .5, 1.05, q], .02, .02, 4, s); n.bar([e * .5, 1.05, q - .08], [e * .5, 1.05, q + .08], .02, .02, 4, RUB, 2); } K.block(e * .95, 0, .25, .9); } },
  function back(K, [p, s, t]) { const { f, n } = K; mast(K, p); for (const e of [-1, 1]) { for (const q of [-.2, .2]) f.bar([e * .5 + q, -.05, 0], [e * .5 + q, 1.62, 0], .024, .024, 4, p, 1); n.bar([0, 1.6, 0], [e * .72, 1.6, 0], .024, .024, 4, p); for (let i = 0; i < 5; i++) { const y = e > 0 ? .6 + i * .2 : .85 + i * .13; f.bar([e * .5 - .17, y, .02], [e * .5 + .17, y, .02], .055, .055, 6, i % 2 ? t : s); } K.block(e * .5, 0, .25, 1.6); } },
  function legs(K, [p, s, t]) { const { f, n } = K; mast(K, p); for (const e of [-1, 1]) { f.bar([0, 1.0, 0], [e * .78, 1.0, 0], .03, .03, 4, p); f.bar([e * .78, 1.0, 0], [e * 1.0, .42, 0], .03, .03, 4, p); f.box(e * 1.0, .4, 0, .36, .05, .36, t, { bottom: true }); f.box(e * 1.2, .47, 0, .05, .42, .34, t, { bottom: true, yaw: 0 }); f.bar([e * .1, .34, 0], [e * .42, .34, 0], .022, .022, 4, p); for (const q of [-.13, .13]) n.box(e * .42, .22, q, .04, .28, .13, s, { bottom: true }); for (const q of [-.22, .22]) n.bar([e * 1.18, .62, q], [e * .85, .62, q], .016, .016, 4, STEEL, 1); K.block(e * 1.0, 0, .25, .9); } },
  function wheels(K, [p, s]) { const { f, n } = K; mast(K, p); for (const e of [-1, 1]) { const x = e * .12, c = [x, 1.2, 0]; f.bar([0, 1.2, 0], [x + e * .05, 1.2, 0], .03, .03, 6, STEEL, 1); const R = RND(10).map(([a, b]) => [x, 1.2 + a * .38, b * .38]); for (let i = 0; i < 10; i++) f.bar(R[i], R[(i + 1) % 10], .022, .022, 3, s); for (const i of [0, 3, 7]) { n.bar(c, R[i], .014, .014, 4, s); } n.bar(R[2], [x + e * .16, R[2][1], R[2][2]], .017, .017, 4, RUB, 1); n.bar(R[7], [x + e * .16, R[7][1], R[7][2]], .017, .017, 4, RUB, 1); } },
  function situp(K, [p, s, t]) { const { f, n } = K; for (const e of [-1, 1]) { const x = e * .42, P = [[x, .36, -.72], [x, .5, -.3], [x, .52, .1], [x, .4, .52]]; sweep(f, P, [[-.17, -.025], [.17, -.025], [.17, .025], [-.17, .025]], t, { caps: 1 }); for (const z of [-.5, .4]) { f.bar([x, K.g(x, z) - .05, z], [x, .45, z], .035, .035, 4, p); } n.bar([x - .2, .62, .62], [x + .2, .62, .62], .04, .04, 6, s, 2); f.bar([x, .3, .46], [x, .62, .62], .02, .02, 4, p); K.block(x, -.3, .24, .5); K.block(x, .3, .24, .5); } },
  function bars3(K, [p]) { const { f } = K, X = [-1.15, -.05, 1.15]; X.forEach((x, i) => { const h = [2.05, 2.05, 1.7][i]; f.bar([x, K.g(x, 0) - .05, 0], [x, h + .05, 0], .045, .045, 6, p, 1); K.block(x, 0, .1, h); }); f.bar([X[0], 2.0, 0], [X[1], 2.0, 0], .017, .017, 5, STEEL); f.bar([X[1], 1.62, 0], [X[2], 1.62, 0], .017, .017, 5, STEEL); },
];
function* machines(K, nx, nz, seed, dx = 2.7, dz = 2.3) {
  const c = GYM[floor(hash(seed, 2, 91) * 5)], from = floor(hash(seed, 3, 91) * GYMS.length), by = [1, 3, 7][floor(hash(seed, 4, 91) * 3)];
  for (let i = 0; i < nx * nz; i++) { const x = (i % nx - (nx - 1) / 2) * dx, z = (floor(i / nx) - (nz - 1) / 2) * dz; GYMS[(from + i * by) % GYMS.length](frame(K, x, z, (hash(seed, i, 92) - .5) * .12), c); yield; }
}
// stone table with a janggi board (9 by 10 lines) and four seats; men left on it
function board(K, x, z, yaw, v) {
  const T = frame(K, x, z, yaw), { f, n } = T, y = .72, c = v < .5 ? STONE : [.52, .49, .46], w = tint([.74, .60, .39], .9 + .15 * v);
  f.box(0, T.g(0, 0) - .05, 0, .34, .7, .34, tint(c, .86), { taper: .8 }); f.box(0, .64, 0, .86, .08, .86, c, { bottom: true }); f.box(0, y, 0, .5, .012, .54, w); T.block(0, 0, .4, .75);
  for (let i = 0; i < 9; i++) { const p = -.216 + i * .054; flat(n, [p - .002, y + .015, .243], [p + .002, y + .015, .243], [p + .002, y + .015, -.243], [p - .002, y + .015, -.243], DARK); } for (let i = 0; i < 10; i++) { const q = -.243 + i * .054; flat(n, [-.216, y + .015, q + .002], [.216, y + .015, q + .002], [.216, y + .015, q - .002], [-.216, y + .015, q - .002], DARK); }
  if (v > .35) for (let i = 0; i < 13; i++) { const p = -.216 + .054 * floor(hash(i, round(v * 999), 5) * 9), q = -.243 + .054 * floor(hash(i, round(v * 999), 6) * 10); n.bar([p, y + .012, q], [p, y + .034, q], .02, .02, 6, i % 2 ? [.58, .22, .16] : [.24, .36, .28], 1); }
  for (const [a, b] of [[.72, 0], [-.72, 0], [0, .74], [0, -.74]]) { f.bar([a, T.g(a, b) - .05, b], [a, .42, b], .15, .17, 8, tint(c, .95), 1); T.block(a, b, .16, .45); }
}
// seat without a back: timber slats on two stone feet
function seat(K, x, z, yaw, wood) { const T = frame(K, x, z, yaw), { f, n } = T; for (const s of [-.6, .6]) f.box(s, T.g(s, 0) - .05, 0, .12, .43, .38, tint(STONE, .9)); f.box(0, .38, 0, 1.7, .05, .42, wood, { bottom: true }); for (const q of [-.07, .07]) n.box(0, .431, q, 1.7, .002, .012, tint(wood, .45)); for (const s of [-.5, .5]) T.block(s, 0, .28, .45); }
// barefoot path (지압로): an oval of set pebbles in changing patterns, with a steel hand rail
function* pebbles(K, out, a, b, seed) {
  const { f, n } = K.use(), N = 30, A = RND(N), p = (i, k, u) => { const [c, s] = A[(i + N) % N], x = c * (a - k), z = s * (b - k); return [x, K.g(x, z) + u, z]; }, TON = [[.56, .53, .48], [.40, .39, .37], [.60, .48, .36], [.66, .65, .62], [.47, .42, .36]]; f.mark(1); n.mark(1);
  for (let i = 0; i < N; i++) {
    if (i % 6 === 5) yield; const t = floor(i / 5) % 5, c = tint(mix(TON[(t + seed % 5 + 5) % 5], [.5, .48, .45], .3), .9 + .12 * hash(seed, i, 71)); f.quad(p(i + 1, .12, .05), p(i, .12, .05), p(i, 1.02, .05), p(i + 1, 1.02, .05), c, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]);
    for (const [k0, k1] of [[0, .12], [1.02, 1.14]]) { f.quad(p(i + 1, k0, .1), p(i, k0, .1), p(i, k1, .1), p(i + 1, k1, .1), KERB); if (!k0) f.quad(p(i, k0, -.08), p(i, k0, .1), p(i + 1, k0, .1), p(i + 1, k0, -.08), tint(KERB, .85)); else f.quad(p(i, k1, .1), p(i, k1, .04), p(i + 1, k1, -.04), p(i + 1, k1, .1), tint(KERB, .85)); }
    for (let j = 0; j < 5; j++) { const h = hash(seed + i, j, 72), o = p(i + (j % 2) * .5 | 0, .25 + j * .155, .05), q = p(i + 1, .25 + j * .155, .05), e = .15 + (j % 2) * .4 + h * .2, x = o[0] + (q[0] - o[0]) * e, z = o[2] + (q[2] - o[2]) * e, r = .065 + .05 * h, y = o[1] + (q[1] - o[1]) * e, L = RND(4).map(([c2, s2]) => [x + c2 * r, y, z + s2 * r * .8]), top = [x, y + .028, z], cc = tint(TON[(t + j) % 5], .8 + .4 * h); for (let k = 0; k < 4; k++) { const g = L[k], w = L[(k + 1) % 4], up = [0, 1, 0], nn = ([X, , Z]) => norm([X - x, .05, Z - z]); n.tri(w, g, top, cc, [nn(w), nn(g), up]); } }
  }
  f.mark(); n.mark(); yield;
  for (let i = 0; i < 12; i++) { const q = p(i, 1.3, .84), w = p(i + 1, 1.3, .84); f.bar(q, w, .022, .022, 3, STEEL); if (i % 2) { n.bar([q[0], q[1] - .95, q[2]], q, .018, .018, 5, STEEL); K.block(q[0], q[2], .1, .9); } }
  f.box(0, K.g(0, 0) - .05, 0, .5, .45, .4, tint(STONE, .85), { taper: .7, yaw: .5 }); f.rock(.5, K.g(.5, .2), .15, .38, .3, .32, [.52, .51, .48], { seed, rough: .3 }); K.block(.2, 0, .4, .4);
  const T = frame(K, -1.05, .15, 0); for (const s of [-.28, .28]) T.f.bar([s, T.g(s, 0) - .05, 0], [s, 1.25, 0], .025, .025, 5, tint([.38, .28, .20], .9), 1); T.f.box(0, .82, 0, .7, .4, .04, [.38, .28, .20], { bottom: true }); words(T, out, '맨발 지압길', 0, .98, .03, .13, .3, [.90, .88, .82]); T.block(0, 0, .3, 1.2);
}
// painted floor of a court with lines at t: [x0, z0, x1, z1]
function* court(K, a, b, inn, outc, inside, lines, seed) {
  const { f, n } = K.use(), nx = round(2 * a / 1.5), nz = round(2 * b / 1.5), Y = (p, q, u = .045) => [p, K.g(p, q) + u, q]; f.mark(1);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const X = k => (k / nx * 2 - 1) * a, Z = k => (k / nz * 2 - 1) * b, h = hash(seed + i, j, 73); flat(f, Y(X(i), Z(j)), Y(X(i), Z(j + 1)), Y(X(i + 1), Z(j + 1)), Y(X(i + 1), Z(j)), tint(mix(inside(X(i + .5), Z(j + .5)) ? inn : outc, [.5, .5, .48], h > .9 ? .19 : .12), .98 + .04 * h)); }
  yield; for (const [p, q, r, t] of lines) { const l = hypot(r - p, t - q), m = max(1, round(l / 1.6)), dx = (r - p) / m, dz = (t - q) / m, ux = dz / l * m * .028, uz = -dx / l * m * .028; for (let i = 0; i < m; i++) { const x = p + dx * i, z = q + dz * i; flat(f, Y(x + ux, z + uz, .058), Y(x - ux, z - uz, .058), Y(x + dx - ux, z + dz - uz, .058), Y(x + dx + ux, z + dz + uz, .058), LINE); } }
  for (const [p, q, r, t] of [[-a, b, a, b], [a, b, a, -b], [a, -b, -a, -b], [-a, -b, -a, b]]) { const l = hypot(r - p, t - q), m = round(l / 2), ox = (t - q) / l * -.1, oz = (r - p) / l * .1; for (let i = 0; i < m; i++) { const x = p + (r - p) * i / m, z = q + (t - q) * i / m, X = p + (r - p) * (i + 1) / m, Z = q + (t - q) * (i + 1) / m; f.quad(Y(x, z, .06), Y(x + ox, z + oz, .06), Y(X + ox, Z + oz, .06), Y(X, Z, .06), KERB); f.quad(Y(x + ox, z + oz, .06), Y(x + ox, z + oz, -.1), Y(X + ox, Z + oz, -.1), Y(X + ox, Z + oz, .06), tint(KERB, .85)); } }
  f.mark();
}
function* badminton(K, seed) { // 13.4 by 6.1 m, posts 1.55 m
  const c = hash(seed, 5, 74) < .5 ? [[.26, .42, .34], [.47, .29, .25]] : [[.25, .37, .47], [.30, .42, .34]], X = [6.7, 5.94, 1.98], L = [[0, 0, 0, 0]]; L.pop();
  for (const s of [-1, 1]) { for (const x of X) L.push([s * x, -3.05, s * x, 3.05]); L.push([-6.7, s * 3.05, 6.7, s * 3.05], [-6.7, s * 2.59, 6.7, s * 2.59], [s * 1.98, 0, s * 6.7, 0]); } yield* court(K, 7.6, 3.8, ...c, (x, z) => abs(x) < 6.7 && abs(z) < 3.05, L, seed);
  const { f, n } = K; for (const s of [-1, 1]) { f.bar([0, K.g(0, s * 3.2) - .05, s * 3.2], [0, 1.55, s * 3.2], .04, .035, 7, [.24, .36, .44], 1); f.box(0, K.g(0, s * 3.2), s * 3.2, .5, .06, .3, [.3, .3, .31]); K.block(0, s * 3.2, .15, 1.55); }
  f.box(0, 1.47, 0, .02, .06, 6.36, WHITE, { bottom: true }); for (const y of [.8, .97, 1.14, 1.31]) f.box(0, y, 0, .008, .01, 6.36, [.2, .22, .2]); for (let i = 1; i < 16; i++) n.box(0, .8, (i / 8 - 1) * 3.18, .007, .67, .009, [.2, .22, .2]); for (let i = -4; i <= 4; i++) K.block(0, i * .7, .1, 1.5);
}
function* hoop(K, a, b, seed) { // half court: ring at 3.05 m, board 1.8 by 1.05 m, a smaller key than in a hall
  const z0 = -b + 1.4, c = hash(seed, 6, 74) < .5 ? [[.29, .42, .52], [.36, .47, .38]] : [[.52, .30, .24], [.30, .42, .35]], L = [[-a + .3, z0, a - .3, z0], [-a + .3, z0, -a + .3, b - .2], [a - .3, z0, a - .3, b - .2], [-1.8, z0, -1.8, z0 + 4.6], [1.8, z0, 1.8, z0 + 4.6], [-1.8, z0 + 4.6, 1.8, z0 + 4.6]], arc = (r, zc, m, from, to) => { for (let i = 0; i < m; i++) { const p = from + (to - from) * i / m, q = from + (to - from) * (i + 1) / m; L.push([r * cos(p), zc + r * sin(p), r * cos(q), zc + r * sin(q)]); } };
  arc(1.5, z0 + 4.6, 9, 0, PI); arc(a - .8, z0 + 1.57, 14, .02, PI - .02); yield* court(K, a, b, ...c, (x, z) => abs(x) < 1.8 && z > z0 && z < z0 + 4.6, L.map(l => l.map((q, i) => i % 2 ? min(q, b - .1) : q)).filter(l => hypot(l[2] - l[0], l[3] - l[1]) > .1), seed);
  const { f, n } = K, zp = -b + .45, zb = z0 + 1.2, p = [.27, .33, .40]; f.box(0, K.g(0, zp) - .1, zp, .5, .3, .5, KERB); f.bar([0, .1, zp], [0, 3.1, zp], .1, .085, 8, p, 1); f.bar([0, 3.0, zp], [0, 3.35, zb - .05], .06, .06, 6, p); f.bar([0, 2.4, zp], [0, 3.0, zb - .05], .04, .04, 6, p); n.box(0, .3, zp, .3, 1.5, .3, c[0], { bottom: true }); K.block(0, zp, .25, 3);
  f.box(0, 2.9, zb, 1.8, 1.05, .05, [.84, .84, .82], { bottom: true }); const r = (x, y, w, h, k) => n.box(x, y, zb + .026, w, h, .004, k, { bottom: true }), red = [.66, .25, .19]; for (const s of [-1, 1]) { r(s * .295, 3.05, .04, .45, red); r(s * .875, 2.92, .04, 1.0, red); } r(0, 3.47, .63, .04, red); r(0, 3.05, .63, .04, red); r(0, 2.9, 1.8, .04, red); r(0, 3.91, 1.8, .04, red);
  const R = RND(12).map(([x, z]) => [x * .225, 3.05, zb + .4 + z * .225]), D = R.map(([x, , z]) => [x * .6, 2.65, zb + .4 + (z - zb - .4) * .6]); for (let i = 0; i < 12; i++) { f.bar(R[i], R[(i + 1) % 12], .012, .012, 4, [.72, .32, .16]); n.bar(R[i], D[(i + 1) % 12], .006, .006, 3, WHITE); n.bar(R[(i + 1) % 12], D[i], .006, .006, 3, WHITE); } n.box(0, 3.0, zb + .1, .16, .06, .2, [.72, .32, .16], { bottom: true });
}
// eight sided bench round a tree
function ringSeat(W, x, z, wood) {
  const K = frame(W, x, z, .3), { f, n } = K, P = r => Array.from({ length: 8 }, (_, i) => [sin(i / 8 * 2 * PI) * r, cos(i / 8 * 2 * PI) * r]), a = P(.62), b = P(.8), c = P(.83), d = P(1.02), y = .43, dk = tint(wood, .8); let g = 0; for (const p of d) g = max(g, K.g(...p)); const t = y + max(0, g - .05);
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, V = ([p, q], h) => [p, h, q], w = tint(wood, .94 + .12 * hash(i, round(x), 75)); f.quad(V(a[i], t), V(b[i], t), V(b[j], t), V(a[j], t), w); f.quad(V(c[i], t), V(d[i], t), V(d[j], t), V(c[j], t), w); f.quad(V(d[i], t - .1), V(d[j], t - .1), V(d[j], t), V(d[i], t), dk); f.quad(V(a[j], t - .1), V(a[i], t - .1), V(a[i], t), V(a[j], t), dk); const m = .82 / .8, l = b[i].map(q => q * m); f.box(l[0], K.g(...l) - .06, l[1], .07, t - .05 - K.g(...l), .34, tint(GALV, .7), { yaw: i / 8 * 2 * PI }); }
  for (const [p, q] of P(.82)) K.block(p, q, .2, .5);
}
// raised stone bed with a seat edge: grass like evergreen (맥문동) and a stone or two
function* bed(K, x, z, a, b, yaw, wood, seed, env) {
  const T = frame(K, x, z, yaw), { f, n } = T, g = min(T.g(-a, -b), T.g(a, -b), T.g(-a, b), T.g(a, b)) - .1, c = hash(seed, 1, 76) < .5 ? STONE : [.51, .37, .31]; for (const s of [-1, 1]) { f.box(0, g, s * (b - .1), 2 * a, .42 - g, .2, c); f.box(s * (a - .1), g, 0, .2, .42 - g, 2 * b - .4, tint(c, .95)); f.box(0, .42, s * (b - .2), 2 * a, .05, .4, wood, { bottom: true }); n.box(0, .471, s * (b - .2), 2 * a, .002, .012, tint(wood, .45)); }
  flat(f, [-a + .2, .36, b - .2], [a - .2, .36, b - .2], [a - .2, .36, -b + .2], [-a + .2, .36, -b + .2], [.27, .23, .19]); f.rock(a * .35, .36, 0, .32, .26, .24, [.55, .54, .51], { seed, rough: .3 });
  for (let i = 0; i < 90; i++) { const p = (hash(seed, i, 77) * 2 - 1) * (a - .35), q = (hash(seed, i, 78) * 2 - 1) * (b - .45), h = hash(seed, i, 79); if (hypot(p - a * .35, q) > .3) (i % 3 ? n : f).blade(p, .35, q, .2 + .16 * h, i % 3 ? .06 : .12, h * 7, .1 + .1 * h, tint(env.winter ? [.30, .35, .19] : [.25, .39, .17], .75 + .5 * h)); }
  for (const s of [-.6, .6]) T.block(s * a, 0, b, .5);
}
// ---- small fittings
function lamp(W, x, z, yaw, v, c) {
  const K = frame(W, x, z, yaw), { f, n } = K, p = v < .5 ? [.20, .22, .22] : c, g = K.g(0, 0); f.bar([0, g - .1, 0], [0, 3.6, 0], .06, .045, 7, p); n.bar([0, g, 0], [0, g + .3, 0], .1, .08, 7, tint(p, .85), 1); K.block(0, 0, .12, 3.6);
  if (v < .35) { f.bar([0, 3.6, 0], [0, 3.66, 0], .1, .1, 8, p, 1); f.mark(0, .9); f.rock(0, 3.66, 0, .19, .19, .19, [.88, .87, .82], { rough: 0, sunk: 0, sides: 9, rows: 4, smooth: true }); f.mark(); }
  else if (v < .7) { for (const a of [0, 2.1, 4.2]) f.bar([.05 * sin(a), 3.55, .05 * cos(a)], [.2 * sin(a), 3.95, .2 * cos(a)], .012, .012, 4, p); f.bar([0, 3.95, 0], [0, 4.0, 0], .34, .3, 10, p, 2); f.mark(0, .9); f.bar([0, 3.62, 0], [0, 3.86, 0], .09, .11, 8, [.88, .87, .82], 1); f.mark(); }
  else { f.box(0, 3.58, .24, .22, .06, .62, p); f.mark(0, .9); flat(f, [-.08, 3.575, .05], [-.08, 3.575, .5], [.08, 3.575, .5], [.08, 3.575, .05], [.9, .89, .84]); f.quad([-.08, 3.572, .5], [-.08, 3.572, .05], [.08, 3.572, .05], [.08, 3.572, .5], [.9, .89, .84]); f.mark(); }
}
// camera pole with the emergency bell
function watch(W, out, x, z, yaw, v) {
  const K = frame(W, x, z, yaw), { f, n } = K, g = K.g(0, 0), Y = [.83, .66, .16]; f.bar([0, g - .1, 0], [0, 4.6, 0], .07, .055, 8, [.60, .62, .62], 1); f.bar([0, 4.35, 0], [.75, 4.5, .1], .03, .025, 5, [.60, .62, .62], 1); n.box(0, g, 0, .28, .08, .28, GALV); K.block(0, 0, .14, 4.5);
  f.box(.62, 4.22, .16, .12, .13, .3, WHITE, { bottom: true, yaw: .5 }); n.box(.69, 4.25, .3, .09, .08, .03, DARK, { yaw: .5, bottom: true }); n.bar([.62, 4.35, .14], [.62, 4.48, .1], .02, .02, 4, GALV); f.rock(-.02, 4.7, 0, .1, .12, .1, WHITE, { rough: 0, sunk: .2, sides: 7, rows: 3, smooth: true });
  f.box(-.02, 2.5, .08, .52, .5, .03, [.20, .33, .56], { bottom: true }); words(K, out, 'CCTV 작동 중', -.02, 2.76, .1, .1, .22, [.92, .92, .90]); words(K, out, '방범용', -.02, 2.6, .1, .08, .12, [.92, .86, .55]);
  f.box(0, 1.0, .11, .24, .52, .14, Y, { bottom: true }); n.bar([0, 1.18, .18], [0, 1.18, .2], .055, .05, 9, [.70, .14, .11], 1); n.box(0, 1.31, .182, .16, .06, .004, [.30, .31, .32]); words(K, out, '비상벨', 0, 1.41, .19, .07, .1, [.1, .1, .1]); f.mark(0, .7); f.bar([0, 1.56, .1], [0, 1.68, .1], .045, .04, 7, v < .5 ? [.72, .20, .14] : [.24, .42, .74], 1); f.mark();
}
// drinking water (음수대)
function tap(W, x, z, yaw, v) {
  const K = frame(W, x, z, yaw), { f, n } = K, c = v < .5 ? STONE : [.50, .47, .44], g = K.g(0, 0); f.box(0, g - .08, .05, 1.1, .1, 1.1, tint(STONE, .88)); n.box(0, g + .02, .42, .5, .012, .22, [.28, .29, .29]); for (let i = 0; i < 5; i++) n.box(-.2 + i * .1, g + .033, .42, .03, .004, .2, GALV);
  f.box(0, g, 0, .42, .84 - g, .42, c, { taper: .88 }); f.box(0, .84, 0, .52, .07, .52, tint(c, 1.08), { bottom: true }); f.box(.36, g, .02, .28, .55 - g, .32, tint(c, .96)); n.bar([0, .905, 0], [0, .915, 0], .17, .17, 9, [.45, .47, .48], 1); n.bar([.36, .555, .02], [.36, .562, .02], .1, .1, 8, [.45, .47, .48], 1);
  n.bar([0, .9, -.16], [0, 1.03, -.13], .014, .014, 5, STEEL); n.bar([0, 1.03, -.13], [0, 1.0, -.02], .013, .011, 5, STEEL, 1); n.bar([.36, .55, -.09], [.36, .66, -.02], .012, .012, 4, STEEL, 1); n.bar([-.07, .92, -.17], [.07, .92, -.17], .015, .015, 4, STEEL, 2); K.block(0, 0, .28, .95); K.block(.36, 0, .18, .6);
}
// park board under a small roof: a plan of the park and the rules
function guide(W, out, x, z, yaw, wood, seed) {
  const K = frame(W, x, z, yaw), { f, n } = K; for (const s of [-.72, .72]) f.box(s, K.g(s, 0) - .1, 0, .1, 2.05 - K.g(s, 0), .1, tint(wood, .8)); f.box(0, .75, 0, 1.36, 1.0, .06, wood, { bottom: true }); for (const [s, c] of [[1, 1], [-1, .85]]) f.quad(...(s > 0 ? [[-.95, 1.95, .3], [.95, 1.95, .3], [.95, 2.14, 0], [-.95, 2.14, 0]] : [[.95, 1.95, -.3], [-.95, 1.95, -.3], [-.95, 2.14, 0], [.95, 2.14, 0]]), tint(wood, .62 * c)); f.quad([-.95, 1.94, -.3], [.95, 1.94, -.3], [.95, 1.94, .3], [-.95, 1.94, .3], tint(wood, .55)); K.block(-.45, 0, .32, 1.9); K.block(.45, 0, .32, 1.9);
  n.box(0, .8, .032, 1.26, .9, .008, [.84, .84, .80], { bottom: true }); n.box(-.27, .86, .041, .6, .6, .004, [.62, .70, .52], { bottom: true }); for (let i = 0; i < 6; i++) n.box(-.47 + .2 * (i % 3), .92 + .27 * (i >> 1) * .7, .046, .08 + .1 * hash(seed, i, 86), .07 + .06 * hash(seed, i, 87), .003, [[.70, .45, .34], [.48, .58, .68], [.74, .70, .60]][i % 3], { bottom: true }); n.box(-.27, 1.1, .046, .56, .035, .003, [.80, .76, .66]);
  for (let i = 0; i < 7; i++) n.box(.3 - .02 * (i % 3), 1.34 - i * .055, .041, .42 - .04 * (i % 3), .014, .003, [.45, .46, .47]); words(K, out, '공원 이용 안내', 0, 1.53, .046, .11, .4, [.16, .25, .20]); words(K, out, '반려견은 목줄을 해 주세요', .3, .86, .046, .045, .26, [.2, .2, .2]);
}
// public toilet: small block with a jutting flat roof, two doorways behind screens
function toilet(K, out, seed) {
  const { f, n } = K.use(), v = hash(seed, 1, 88), c = v < .4 ? [.51, .34, .28] : v < .7 ? [.66, .63, .57] : [.50, .39, .28], d = tint(c, .7), a = 2.7, b = 1.7; let g = 0; for (const p of [[-a, -b], [a, -b], [a, b], [-a, b]]) g = min(g, K.g(...p));
  f.box(0, g - .1, .5, 2 * a + .5, .16 - g, 2 * b + 1.3, KERB); f.box(0, .06, -.15, 2 * a, 2.6, 2 * b - .3, c); f.box(0, 2.62, .1, 2 * a + .6, .16, 2 * b + .9, [.34, .35, .35], { bottom: true }); f.box(0, .06, -.15, 2 * a + .04, .35, 2 * b - .26, d);
  const z = b - .3; for (const s of [-1, 1]) { f.box(s * 1.5, .06, z + .012, .95, 2.1, .02, [.16, .17, .18]); f.box(s * 1.5, .3, z + .62, 1.3, 1.7, .07, tint(c, 1.12), { bottom: true }); for (const e of [-.6, .6]) f.bar([s * 1.5 + e, .05, z + .62], [s * 1.5 + e, 2.62, z + .62], .035, .035, 6, GALV); const q = s < 0 ? [.24, .38, .60] : [.68, .28, .26]; n.box(s * 1.5, 1.35, z + .66, .4, .5, .01, q, { bottom: true }); n.rock(s * 1.5, 1.72, z + .672, .045, .045, .01, WHITE, { rough: 0, sunk: 0, sides: 7, rows: 2 }); n.box(s * 1.5, 1.42, z + .67, s < 0 ? .1 : .18, .22, .008, WHITE, { taper: s < 0 ? 1 : .4, bottom: true }); K.block(s * 1.5, z + .62, .6, 2); }
  f.box(0, .8, z + .012, .85, 1.5, .02, [.72, .72, .70], { bottom: true }); words(K, out, '화장실', 0, 2.2, z + .04, .26, .5, [.9, .9, .88]); for (const s of [-1, 1]) for (const e of [-.7, .7]) { const x = s * (a + .008); n.quad(...(s > 0 ? [[x, 1.9, e - .15 + .4], [x, 1.9, e - .15 - .4], [x, 2.3, e - .15 - .4], [x, 2.3, e - .15 + .4]] : [[x, 1.9, e - .15 - .4], [x, 1.9, e - .15 + .4], [x, 2.3, e - .15 + .4], [x, 2.3, e - .15 - .4]]), [.42, .50, .54]); }
  for (let i = 0; i < 5; i++) K.block(-2.1 + i * 1.05, -.45, 1.0, 2.7);
}

// ---- laying a park out
// ways in: the openings that park-planting.js leaves in the planted edge, [x, z, inward x, inward z], nearest to a street first
function* gates(s, env) {
  const { P } = s, L = [], seed = round(P[0]) * 31 ^ round(P[1]), W = edgeWalk(P, 1, .1), parts = []; let g = [], i = 0;
  for (const q of W) { const l = g.at(-1); if (l && (abs(q[2] - l[2]) > 1e-6 || hypot(q[0] - l[0], q[1] - l[1]) > 1.3)) { parts.push(g); g = []; } g.push(q); } if (g.length) parts.push(g);
  for (const E of parts) if (E.length >= 5) { const l = E.length - 1, R = stretches(l + 3, seed + ++i * 71); for (let k = 1; k < R.length; k++) { const t = (R[k - 1][1] + R[k][0]) / 2 - 1.5, a = E[max(0, min(l, floor(t)))], b = E[l], e = t - max(0, min(l, floor(t))), d = E.length - 1; if (t > 1 && t < l - 1) L.push([a[0] + (b[0] - E[0][0]) / d * e, a[1] + (b[1] - E[0][1]) / d * e, sin(a[2]), cos(a[2])]); } }
  if (!L.length) for (const E of parts) if (E.length >= 3) { const a = E[E.length >> 1]; L.push([a[0], a[1], sin(a[2]), cos(a[2])]); }
  for (const q of L.slice(0, 24)) { q.d = env.road(q[0], q[1], 9)?.d ?? 20; yield; } return L.slice(0, 24).sort((a, b) => a.d - b.d);
}
// a gently bent path from a way in to the rim of a room, clear of what stands there; null when nothing fits
function* wayTo(s, env, busy, G, r) {
  const cs = cos(r.yaw), sn = sin(r.yaw);
  for (const g of G.slice(0, 9)) {
    const dx = g[0] - r.x, dz = g[1] - r.z, u = cs * dx - sn * dz, w = sn * dx + cs * dz, e = min(1, max(0, 1 / max(abs(u) / r.a, abs(w) / r.b, 1e-6))), ex = r.x + dx * e, ez = r.z + dz * e, l = hypot(g[0] - ex, g[1] - ez); if (l < 2.5 || l > 45) continue;
    for (const bow of [.09, -.09, 0, .2, -.2]) {
      const N = round(l / .7), L = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, o = bow * l * sin(t * PI); return [g[0] + (ex - g[0]) * t - (ez - g[1]) / l * o, g[1] + (ez - g[1]) * t + (ex - g[0]) / l * o]; }); let ok = true, from = 0;
      for (let i = 0; i < N * .5 && i < from + 3; i++) { if (env.road(...L[i], .3)) from = i + 1; if (i % 2) yield; } // the outline often reaches into the street: the path begins at its edge
      if (N - from < 3) continue;
      for (let i = from; i <= N && ok; i++) { const [x, z] = L[i]; ok = pip(x + (i ? 0 : g[2] * .3), z + (i ? 0 : g[3] * .3), s.P) && !busy.some(q => q[3] !== r && hypot(q[0] - x, q[1] - z) < (q[2] === 1.7 ? .45 : q[2]) + .8); if (ok && i > from + 1 && (i - from) % 2) { ok = env.free(x, z, .55) && abs(env.H(x, z) - env.H(...L[i - 2])) < .16; yield; } }
      if (ok) return L.slice(from);
    }
  }
  return null;
}
// a level place of half sizes a, b, nearest to (mx, mz), not further than lim
function* place(s, env, busy, a, b, mx, mz, lim) {
  const C = [], st = s.A > 5000 ? 3 : 2, ax = longAxis(s.P), bad = []; let tries = 0, n = 0;
  for (let x = s.x0 + st; x < s.x1; x += st) for (let z = s.z0 + st; z < s.z1; z += st) { const d = hypot(x - mx, z - mz); if (d < lim) C.push([x, z, d]); } C.sort((p, q) => p[2] - q[2]);
  for (const c of C) {
    if (tries > 9) return null; if (!(++n % 6)) yield; if (!pip(c[0], c[1], s.P) || edgeD(c[0], c[1], s.P) < b + 1 || bad.some(q => hypot(q[0] - c[0], q[1] - c[1]) < 2.5)) continue;
    for (const yaw of [ax, ax + PI / 2]) { const r = yield* roomy(s, env, busy, c, yaw, a, b); if (!r) continue; tries++; if (r < 2) { bad.push(c); continue; } return { x: c[0], z: c[1], yaw, a, b }; }
  }
  return null;
}
const claim = (busy, r, more = .9) => { const n = max(1, Math.ceil(r.a / r.b)), k = r.a - r.b; for (let i = 0; i < n; i++) { const e = n > 1 ? (i / (n - 1) * 2 - 1) * k : 0, h = hypot(r.b, n > 1 ? k / (n - 1) : 0); busy.push([r.x + cos(r.yaw) * e, r.z - sin(r.yaw) * e, min(h, r.b * 1.2) + more, r]); } };
// lamp, camera and bell, water, board: beside the rim of room r or along the path
function* fittings(s, env, out, busy, W, r, L, seed, wood, c) {
  const v = i => hash(seed, i, 95), put = function* (list, rad) { for (const [x, z, y] of list) { if (!pip(x, z, s.P) || edgeD(x, z, s.P) < .8 || busy.some(q => q[3] !== r && hypot(q[0] - x, q[1] - z) < q[2] + rad - .3)) continue; yield; if (abs(env.H(x + .4, z) - env.H(x, z)) > .1 || !env.free(x, z, rad)) continue; busy.push([x, z, rad]); return [x, z, y]; } return null; };
  const rim = (d, k) => Array.from({ length: 12 }, (_, i) => { const t = (i * 5 + floor(v(k) * 12)) % 12 / 12 * 2 * PI + .2, u = cos(t), w = sin(t), e = 1 / max(abs(u) / (r.a + d), abs(w) / (r.b + d)), cs = cos(r.yaw), sn = sin(r.yaw), x = r.x + cs * u * e + sn * w * e, z = r.z - sn * u * e + cs * w * e; return [x, z, atan2(r.x - x, r.z - z)]; });
  const side = (t, d) => { if (!L) return []; const i = min(L.length - 2, max(1, round(t * (L.length - 1)))), a = L[i - 1], b = L[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]); return [1, -1].map(e => [L[i][0] - (b[1] - a[1]) / l * d * e, L[i][1] + (b[0] - a[0]) / l * d * e, atan2((b[1] - a[1]) * e, -(b[0] - a[0]) * e)]); };
  let q = yield* put([...side(.25, 1.15), ...rim(.55, 1)], .3); if (q) watch(W, out, ...q, v(2)); yield;
  q = yield* put([...side(.75, 1.05), ...rim(.5, 3)], .2); if (q) lamp(W, ...q, v(4), c); const l1 = q; q = yield* put(rim(.5, 5).filter(e => !l1 || hypot(e[0] - l1[0], e[1] - l1[1]) > 5), .2); if (q) lamp(W, ...q, v(4), c); yield;
  if (v(6) < .6) { q = yield* put(rim(.8, 7), .6); if (q) tap(W, ...q, v(8)); }
  if (s.rest && v(9) < .75) { q = yield* put([...side(.1, 1.5), ...side(.4, 1.5), ...rim(.6, 10)], .8); if (q) guide(W, out, ...q, wood, seed); } yield;
}
const COST = { hall: 1200, gym: 1300, tables: 900, pebble: 1100, beds: 600, net: 650, hoop: 750, block: 260 }; // triangles, about
// a park without a playground: one main place, one or two more beside it, a path in from the street, seats round a tree
function* rest(s, env, out, busy) {
  const { far: f, near: n } = out, seed = round(s.x * 3) ^ round(s.z * 7), v = i => hash(seed, i, 19), W = { x: 0, z: 0, yaw: 0, y: 0, f, n, w: (x, z) => [x, z], ground: env.H, solid: out.solid };
  const pv = PAVE[floor(v(1) * 5)], wood = TIMB[floor(v(2) * 4)], roof = TILES[floor(v(3) * 4)], yard = s.taken.some(t => t[2] === 6), perg = s.taken.some(t => t[2] === 5), A = s.A, up = K => ({ ...K, ground: (x, z) => K.ground(x, z) + .05, y: K.y + .05 }), hasCourt = s.by.some((_, i) => i % 3 === 2 && s.by[i] >= 8), pole = mix(GYM[floor(v(4) * 5)][0], [.27, .28, .28], .6);
  // [weight, half sizes, draw]
  const wide = A > 1100, KIND = {
    hall: [perg ? .8 : 1.5, 2.9, 2.9, function* (K) { yield* paved(K, 2.9, 2.9, pv, seed); const m = v(20) < .45 ? 6 : v(20) < .75 ? 4 : 8; yield* pavilion(up(K), out, m, m === 8 ? 1.95 : m === 4 ? 2.0 : 1.8, v(21), roof, wood); }, 1],
    gym: [yard ? .35 : 1.5, wide ? 4.3 : 2.9, wide ? 2.7 : 2.1, function* (K) { if (v(22) < .5) pad(K, K.a, K.b, { fl: [.46, .33, .29], f2: [.38, .42, .38] }, seed); else yield* paved(K, K.a, K.b, pv, seed + 1, .9); yield; yield* machines(up(K), wide ? 3 : 2, wide ? 2 : 1, seed); }],
    tables: [.9, wide ? 3.2 : 2.2, 1.8, function* (K) { yield* paved(K, K.a, K.b, pv, seed + 2); const U = up(K); if (wide) for (const e of [-1.45, 1.45]) board(U, e, 0, (v(23) - .5) * .4, v(24 + round(e))); else { board(U, -.7, 0, .1, v(24)); seat(U, 1.5, 0, PI / 2, wood); } }],
    pebble: [wide ? .75 : .2, 3.4, 2.5, function* (K) { yield* pebbles(K, out, 3.3, 2.1, seed); }],
    beds: [.8, 3.0, 2.2, function* (K) { yield* paved(K, 3.0, 2.2, pv, seed + 3); const U = up(K); yield* bed(U, 0, 0, 1.5, .85, 0, wood, seed, env); for (const e of v(26) < .5 ? [-1] : [-1, 1]) seat(U, e * 2.45, 0, PI / 2, wood); }],
    net: [A > 2400 && !hasCourt ? .8 : 0, 7.8, 4.0, function* (K) { yield* badminton(K, seed); }],
    hoop: [A > 3000 && !hasCourt ? .7 : 0, 5.8, 5.0, function* (K) { yield* hoop(K, 5.6, 5.0, seed); }],
    block: [A > 5000 && !s.by.some((q, i) => i % 3 === 2 && q === 5) ? .5 : 0, 3.3, 2.7, K => toilet(K, out, seed)],
  };
  const names = Object.keys(KIND).filter(k => KIND[k][0]).map(k => [k, (hash(seed, k.length * 31 + k.charCodeAt(1), 29) + 1e-6) ** (1 / KIND[k][0])]).sort((a, b) => b[1] - a[1]).map(q => q[0]), want = A < 600 ? 1 : A < 1500 ? 2 : A < 5000 ? 3 : 4, rooms = [];
  if (names[0] === 'block') names.push(names.shift()); const G = yield* gates(s, env); let big = 0, sum = 0;
  for (const k of names) {
    if (rooms.length >= want) break; if (sum && sum + COST[k] > 2400) continue; const [, a, b, , round1] = KIND[k]; if ((k === 'net' || k === 'hoop') && big++) continue;
    const m = rooms[0], r = yield* place(s, env, busy, a, b, m ? m.x : s.x, m ? m.z : s.z, m ? 34 : 1e9); if (!r) continue;
    const g = G[0]; if (g) { const h = q => sin(r.yaw + q) * (g[0] - r.x) + cos(r.yaw + q) * (g[1] - r.z); if (round1) r.yaw += [0, 1, 2, 3].map(q => q * PI / 2).sort((p, q) => h(q) - h(p))[0]; else if (h(PI) > h(0)) r.yaw += PI; } // front to the way in
    r.k = k; sum += COST[k]; rooms.push(r); claim(busy, r);
  }
  if (!rooms.length) return false;
  const M = rooms[0]; let L = null, first = null;
  for (const r of rooms.slice(0, 3)) { const l = yield* wayTo(s, env, busy, G, r); if (!l) continue; paveWay(W, l, .75, pv, seed); for (const q of l) busy.push([...q, 1.1]); if (!L) { L = l; first = r; } if (rooms.length < 3 || A < 2500) break; yield; }
  for (const r of rooms) { const K = Object.assign(frame(W, r.x, r.z, r.yaw), { a: r.a, b: r.b }), g = KIND[r.k][3](K); if (g?.next) yield* g; yield; }
  yield* fittings(s, env, out, busy, W, first || M, L, seed, wood, pole);
  // seats round up to two trees that stand well inside
  let nt = 0; for (const [x, z, r] of [...s.taken, ...(globalThis.__game?.streamer?.boulevardTrees || []).filter(t => t.x > s.x0 && t.x < s.x1 && t.z > s.z0 && t.z < s.z1).map(t => [t.x, t.z, 3])]) { if (r !== 3 || nt > 1 || hypot(x - M.x, z - M.z) > 28 || !pip(x, z, s.P) || edgeD(x, z, s.P) < 3.4 || busy.some(q => { const d = hypot(q[0] - x, q[1] - z); return d > .6 && d < q[2] + 1.1; })) continue; yield; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => abs(env.H(x + p, z + q) - env.H(x, z)) > .12 || !env.free(x + p, z + q, .3))) continue; ringSeat(W, x, z, wood); busy.push([x, z, 1.1]); nt++; }
  if (/공원|쉼터|마당/.test(s.nm)) board: for (const g of G.slice(0, 5)) for (const e of [1.7, -1.7]) { const x = g[0] + g[2] * 1.2 - g[3] * e, z = g[1] + g[3] * 1.2 + g[2] * e; if (!pip(x, z, s.P) || busy.some(q => hypot(q[0] - x, q[1] - z) < q[2] + .7)) continue; yield; if (!env.free(x, z, .7)) continue; nameBoard(frame(W, x, z, atan2(-g[2], -g[3])), out, s.nm.replace(/\s+/g, ' ').trim(), null, v(30)); break board; }
  s.way = L; s.kinds = rooms.map(r => r.k); s.x = M.x; s.z = M.z; s.r = max(...rooms.map(r => hypot(r.x - M.x, r.z - M.z) + r.b)); return true;
}
export function* build(s, env, out) {
  const { far: f, near: n } = out, seed = round(s.x * 3) ^ round(s.z * 7), v = i => hash(seed, i, 9), tr = globalThis.__game?.streamer?.boulevardTrees || [];
  const busy = s.taken.map(([x, z, r]) => [x, z, REACH[r] || r]); for (let i = 0; i < s.by.length; i += 3) busy.push([s.by[i], s.by[i + 1], s.by[i + 2] + .3]);
  for (const t of tr) if (t.x > s.x0 && t.x < s.x1 && t.z > s.z0 && t.z < s.z1) busy.push([t.x, t.z, 1.7]);
  const p = s.rest ? null : yield* findPad(s, env, busy); if (!p) return void (yield* rest(s, env, out, busy));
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
  // the path in from the street, then the lamp, the camera with its bell and the water beside it
  const room = { x: p.x, z: p.z, yaw: p.yaw, a: a + .1, b: b + .1 }, pv = PAVE[floor(v(40) * 5)], wood = TIMB[floor(v(41) * 4)], G = yield* gates(s, env), way = yield* wayTo(s, env, busy, G, room), end = way?.at(-1); s.way = way; s.kinds = ['play']; if (way) paveWay(W, way, .75, pv, seed);
  // low fence round part of the floor, open on the side away from the structure
  if (v(14) < .5) {
    const L = 36, from = floor(v(15) * L), len = 15 + floor(v(16) * 6), c = v(17) < .5 ? tint(C.post, .95) : [.72, .72, .69]; let last = null; f.at(0, 0, 0); n.at(0, 0, 0);
    for (let i = 0; i <= len; i++) { const { xy } = rim[(from + i) % L], e = hypot(...xy), m = 1 + .42 / e, [x, z] = K.w(xy[0] * m, xy[1] * m), y = env.H(x, z); if (!env.free(x, z, .25) || end && hypot(end[0] - x, end[1] - z) < 1.5) { last = null; continue; } n.box(x, y - .1, z, .06, .82, .06, c, { yaw: p.yaw }); if (last) { for (const h of [.24, .64]) n.bar([last[0], last[1] + h, last[2]], [x, y + h, z], .02, .02, 4, c); out.solid((x + last[0]) / 2, (z + last[2]) / 2, .2, y + .7); } last = [x, y, z]; if (i % 3 === 2) yield; }
  }
  // beside the floor: sand pit or monkey bars, notice, name board
  busy.push(...[-.6, 0, .6].map(e => [...K.w(e * a, 0), b + .7]), [...K.w(a * .75, 0), b + .4], [...K.w(-a * .75, 0), b + .4]);
  for (const q of busy.slice(-5)) q[3] = room; for (const q of way || []) busy.push([...q, 1.1]);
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
  yield* fittings(s, env, out, busy, W, room, way, seed, wood, C.post);
  // the grown-ups' corner beside the playground: machines, a pavilion or a janggi table, where triangles are left for it
  if (s.A > 1300 && f.tris + n.tris < 4300) {
    const t = v(42), gym = !s.taken.some(q => q[2] === 6), k = t < .45 && gym ? 0 : t < .8 && f.tris + n.tris < 3900 ? 1 : 2, r = yield* place(s, env, busy, [4.3, 2.6, 2.2][k], [1.5, 2.6, 1.8][k], p.x, p.z, 34);
    if (r) { const Q = frame(W, r.x, r.z, r.yaw), U = { ...Q, ground: (x, z) => Q.ground(x, z) + .05, y: Q.y + .05 }; yield* paved(Q, r.a, r.b, pv, seed, .9); yield; if (k === 0) yield* machines(U, 3, 1, seed); else if (k === 1) yield* pavilion(U, out, v(43) < .6 ? 4 : 6, 1.75, v(44), TILES[floor(v(45) * 4)], wood); else { board(U, -.7, 0, .1, v(46)); seat(U, 1.5, 0, PI / 2, wood); } }
  }
  s.x = p.x; s.z = p.z; s.r = a; // the drawing distance counts from the floor
}

// The same pieces stand in the mapped playgrounds outside Seoul (public/grounds/playgrounds). structure() also takes a layout of its own,
// with open: [{ side: 1 }] for a deck whose neighbour is built by another site.
export { GYM, GYMS, SETS, TIMB, ears, frame, monkey, notice, rider, sandpit, seat, seesaw, structure, swings };
