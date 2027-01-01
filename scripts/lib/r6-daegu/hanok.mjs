// Tiled timber halls: hip and gable roof with double eaves, posts, brackets,
// lattice doors. Curve of the roof follows this repository's other halls.
import { addBox, addPolyFrustum, surface, tube, GLOW } from '../leveled-kit.mjs';

export const C = { tile: 0x565c62, dark: 0x41464b, lime: 0xcfc8ba, post: 0x7d4335, green: 0x57796a, green2: 0x7d9c86, red: 0x9c5240, ochre: 0xc39a5c, wood: 0x755341, paper: 0xd2cab6, stone: 0xaaa498, stone2: 0x959084, under: 0x8a6048 };

/** Hip and gable roof, X by Z half eaves, ridge along x, gable at |x| = gx. */
export function tiledRoof({ b, d }, { X, Z, gx, y0, y1, lift = .5, tg = .52, wall, top, step = .42, rafters = true, slats = false, raf = .7, gable = C.lime, cx = 0, cz = 0 }) {
  const at = p => [p[0] + cx, p[1], p[2] + cz];
  const half = t => t < tg ? gx : gx + (t - tg) / (1 - tg) * (X - gx);
  const y = (t, k) => y0 + (y1 - y0) * Math.pow(1 - t, 1.3) + lift * Math.pow(Math.max(0, t - .35) / .65, 2) * Math.pow(Math.abs(k), 3);
  const front = (s, u, t) => { const k = u * 2 - 1; return at([k * half(t), y(t, k), s * t * Z]); };
  const side = (s, u, v) => { const t = tg + v * (1 - tg), k = u * 2 - 1; return at([s * half(t), y(t, k), k * t * Z]); };
  for (const s of [-1, 1]) {
    surface(b, (u, v) => front(s, s > 0 ? 1 - u : u, v), 10, 5, C.tile);
    surface(b, (u, v) => side(s, s > 0 ? u : 1 - u, v), 8, 2, C.tile);
    const g = s * (gx - .3), yt = y(tg, 0), N = [s, 0, 0];
    b.pushTri(0, at([g, yt - .1, -tg * Z]), at([g, yt - .1, tg * Z]), at([g, y1 - .1, 0]), gable, N);
    for (let i = 1; i < 6; i++) for (const k of slats ? [-1, 1] : []) { const z = k * i / 6 * tg * Z, h = y1 - .2 + (yt - y1) * i / 6; d.pushQuad(0, at([g + s * .02, yt, z - .03]), at([g + s * .02, yt, z + .03]), at([g + s * .02, h, z + .03]), at([g + s * .02, h, z - .03]), 0x9b9284, N); }
    for (const k of [-1, 1]) {
      const line = [0, .5, 1].map(i => { const t = tg * i; return at([s * gx, y(t, 1) + .12, k * t * Z]); });
      tube(b, line, .15, C.dark, { sides: 4 });
      tube(b, [0, .5, 1].map(i => { const t = tg + (1 - tg) * i; return at([s * half(t), y(t, 1) + .12, k * t * Z]); }), .15, C.dark, { sides: 4 });
      for (let i = 0; i < 2; i++) b.pushQuad(0, ...[[i, -.1], [i + 1, -.1], [i + 1, -.42], [i, -.42]].map(([n, o]) => [line[n][0] + s * .03, line[n][1] + o, line[n][2]]), C.wood, N);
      const e = at([s * half(1), y(1, 1), k * Z]); addBox(d, e[0] - .13, e[0] + .13, e[1] + .1, e[1] + .42, e[2] - .13, e[2] + .13, C.dark);
    }
  }
  addBox(b, cx - gx - .1, cx + gx + .1, y1 - .05, y1 + .42, cz - .17, cz + .17, C.dark); addBox(d, cx - gx - .12, cx + gx + .12, y1 + .1, y1 + .16, cz - .185, cz + .185, C.lime);
  addBox(d, cx - gx - .15, cx + gx + .15, y1 + .42, y1 + .5, cz - .22, cz + .22, C.tile);
  for (const s of [-1, 1]) addBox(b, cx + s * gx - .15, cx + s * gx + .15, y1 + .3, y1 + .85, cz - .2, cz + .2, C.dark);
  // eave edge with round tile ends, outer and inner rafters, boards behind
  const n = 10, E = [[u => front(1, u, 1), [0, 0, 1]], [u => front(-1, u, 1), [0, 0, -1]], [u => side(1, u, 1), [1, 0, 0]], [u => side(-1, u, 1), [-1, 0, 0]]];
  for (const [P, o] of E) for (let i = 0; i < n; i++) {
    const p = P(i / n), q = P((i + 1) / n), low = a => [a[0], a[1] - .22, a[2]];
    b.pushQuad(0, low(p), low(q), q, p, 0x827b70, o);
    const inn = a => [cx + Math.max(-wall[0], Math.min(wall[0], a[0] - cx)), top, cz + Math.max(-wall[1], Math.min(wall[1], a[2] - cz))];
    b.pushQuad(0, low(p), low(q), inn(q), inn(p), C.under, [0, -1, 0]);
    if (!rafters) continue;
    const m = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / raf));
    for (let j = 0; j < m; j++) {
      const a = low(P((i + (j + .5) / m) / n)), f = inn(a), mix = (t, h) => [a[0] + (f[0] - a[0]) * t, a[1] + (f[1] - a[1]) * t - h, a[2] + (f[2] - a[2]) * t], w = o[0] ? [0, 0, .05] : [.05, 0, 0];
      const Q = (t0, t1, h, c) => { const g = mix(t0, h), k = mix(t1, h); d.pushQuad(0, g.map((v, z) => v - w[z]), g.map((v, z) => v + w[z]), k.map((v, z) => v + w[z]), k.map((v, z) => v - w[z]), c, [0, -1, 0]); };
      Q(.02, .38, .04, C.green2); Q(.36, 1, .09, C.green);
    }
  }
  // tile rows
  const rib = (p, q, w) => { const r = .06, a = p.map((v, i) => v - w[i] * r), c = p.map((v, i) => v + w[i] * r), e = q.map((v, i) => v + w[i] * r), g = q.map((v, i) => v - w[i] * r), h = v => [v[0], v[1] + .075, v[2]]; d.pushQuad(0, a, h(p), h(q), g, 0x666c72, [-w[0], .7, -w[2]]); d.pushQuad(0, c, h(p), h(q), e, 0x666c72, [w[0], .7, w[2]]); };
  for (let x = -X + .3; x < X - .2; x += step) for (const s of [-1, 1]) {
    const t0 = Math.abs(x) <= gx ? 0 : tg + (Math.abs(x) - gx) / (X - gx) * (1 - tg), k = t0 ? 1 : 2, pts = [...Array(k + 1).keys()].map(i => { const t = t0 + (1 - t0) * i / k; return at([x, y(t, Math.min(1, Math.abs(x) / half(t))) + .012, s * t * Z]); });
    for (let i = 0; i < k; i++) rib(pts[i], pts[i + 1], [1, 0, 0]);
  }
  for (let z = -Z + .3; z < Z - .2; z += step) for (const s of [-1, 1]) {
    const t0 = Math.max(tg, Math.abs(z) / Z), P = t => at([s * half(t), y(t, Math.min(1, Math.abs(z) / (t * Z))) + .012, z]);
    if (t0 < .97) rib(P(t0), P(1), [0, 0, 1]);
  }
}

/** Posts on their bases, tie beams, painted band and bracket sets on the outer line. */
export function frame({ b, d }, xs, zs, { y0, h, r = .19, inner = false, paint = true, brackets = true, lite = false }) {
  const y1 = y0 + h, X0 = xs[0], X1 = xs.at(-1), Z0 = zs[0], Z1 = zs.at(-1), beam = paint ? C.green : C.wood;
  xs.forEach((x, i) => zs.forEach((z, j) => {
    const ex = i === 0 || i === xs.length - 1, ez = j === 0 || j === zs.length - 1;
    if (!inner && !ex && !ez) return;
    addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: r, r1: r * .9, sides: 8, hex: C.post, capTop: false });
    addPolyFrustum(d, { cx: x, cz: z, y0: y0 - .03, y1: y0 + .2, r0: r * 1.9, r1: r * 1.45, sides: lite ? 6 : 8, hex: C.stone });
    if (!brackets || !(ex || ez)) return;
    const arm = (dx, dz) => [[.0, .55, C.green], [.2, .8, paint ? C.red : C.wood], [.4, 1.0, C.green2]].slice(0, lite ? 2 : 3).forEach(([k, l, c], m) => addBox(m === 1 ? b : d, Math.min(x - .08 * Math.abs(dz), x + dx * l), Math.max(x + .08 * Math.abs(dz), x + dx * l), y1 + k - .1, y1 + k + .06, Math.min(z - .08 * Math.abs(dx), z + dz * l), Math.max(z + .08 * Math.abs(dx), z + dz * l), c, 0, { bottom: true }));
    if (ez) arm(0, j ? 1 : -1); if (ex) arm(i ? 1 : -1, 0);
    if (!lite) addBox(d, x - (ez ? .5 : .12), x + (ez ? .5 : .12), y1 + .12, y1 + .26, z - (ex ? .5 : .12), z + (ex ? .5 : .12), C.ochre);
  }));
  const bars = [[y1 - .48, .36, beam, .1], [y1 - .1, .16, paint ? C.red : C.wood, .14], [y1 + .46, .24, beam, .12]];
  for (const [y, t, c, w] of bars) {
    for (const z of [Z0, Z1]) addBox(b, X0 - .25, X1 + .25, y, y + t, z - w, z + w, c, 0, { bottom: true });
    for (const x of [X0, X1]) addBox(b, x - w, x + w, y, y + t, Z0 - .25, Z1 + .25, c, 0, { bottom: true });
  }
  // lime panels between the brackets
  for (const [z, s] of [[Z0, -1], [Z1, 1]]) b.pushQuad(0, [X0, y1, z], [X1, y1, z], [X1, y1 + .5, z], [X0, y1 + .5, z], paint ? 0xb7a98c : C.lime, [0, 0, s]);
  for (const [x, s] of [[X0, -1], [X1, 1]]) b.pushQuad(0, [x, y1, Z0], [x, y1, Z1], [x, y1 + .5, Z1], [x, y1 + .5, Z0], paint ? 0xb7a98c : C.lime, [s, 0, 0]);
  if (paint) for (const [z, s] of [[Z0, -1], [Z1, 1]]) for (let i = 0; i + 1 < xs.length; i++) for (const [a, c] of [[.28, C.ochre], [.42, C.lime], [.54, C.red]]) for (const x of [xs[i] + a, xs[i + 1] - a - .1]) d.pushQuad(0, [x, y1 - .47, z + s * .106], [x + .1, y1 - .47, z + s * .106], [x + .1, y1 - .13, z + s * .106], [x, y1 - .13, z + s * .106], c, [0, 0, s]);
  return y1 + .7;
}

/** Lattice doors, or a lime wall with a rail, on a plane. axis 0: along x at z = at. */
export function panel({ b, d }, axis, at, a0, a1, y0, y1, side, { kind = 'door', lit = false, leaves = 0, rows = 5 } = {}) {
  const P = (a, y, o) => axis ? [at + side * o, y, a] : [a, y, at + side * o], N = axis ? [side, 0, 0] : [0, 0, side];
  const q = (B, k, u, v, s, t, o, c) => B.pushQuad(k, P(u, s, o), P(v, s, o), P(v, t, o), P(u, t, o), c, N);
  if (kind === 'wall') { q(b, 0, a0, a1, y0, y1, 0, C.lime); for (const h of [.3, .62]) q(b, 0, a0, a1, y0 + (y1 - y0) * h, y0 + (y1 - y0) * h + .15, .03, C.wood); q(d, 0, (a0 + a1) / 2 - .06, (a0 + a1) / 2 + .06, y0, y0 + (y1 - y0) * .3, .035, C.wood); return; }
  const n = leaves || Math.max(2, Math.round((a1 - a0) / .9)), w = (a1 - a0) / n;
  q(b, 0, a0, a1, y0, y1, 0, C.wood);
  for (let i = 0; i < n; i++) {
    const u = a0 + i * w + .07, v = a0 + (i + 1) * w - .07, m = y0 + .55;
    q(b, lit ? GLOW : 0, u, v, m, y1 - .1, .015, lit ? 0xb4a88c : C.paper);
    for (let k = 1; k < 3; k++) q(d, 0, u + (v - u) * k / 3 - .013, u + (v - u) * k / 3 + .013, m, y1 - .1, .03, C.wood);
    for (let k = 1; k < rows; k++) q(d, 0, u, v, m + (y1 - .1 - m) * k / rows - .013, m + (y1 - .1 - m) * k / rows + .013, .034, C.wood);
    q(d, 0, u + .05, v - .05, y0 + .12, m - .1, .015, 0x8d5f45);
  }
}

/** Stone platform with coping and joints, front steps at the given x list. */
export function platform({ b, d }, x0, x1, z0, z1, y, { down = 3, stairs = [], backStairs = [], w = 2.2 } = {}) {
  addBox(b, x0, x1, -down, y - .16, z0, z1, C.stone2, 0, { top: false }); addBox(b, x0 - .1, x1 + .1, y - .16, y, z0 - .1, z1 + .1, C.stone);
  for (const [z, s] of [[z1, 1], [z0, -1]]) { let k = 0; for (let x = x0 + 1; x < x1; x += 2, k++) d.pushQuad(0, [x, 0, z + s * .006], [x + .025, 0, z + s * .006], [x + .025, y - .16, z + s * .006], [x, y - .16, z + s * .006], 0x6f6a60, [0, 0, s]); }
  for (const [x, s] of [[x1, 1], [x0, -1]]) for (let z = z0 + 1; z < z1; z += 2) d.pushQuad(0, [x + s * .006, 0, z], [x + s * .006, 0, z + .025], [x + s * .006, y - .16, z + .025], [x + s * .006, y - .16, z], 0x6f6a60, [s, 0, 0]);
  const n = Math.max(2, Math.round(y / .18));
  for (const [list, z, s] of [[stairs, z1, 1], [backStairs, z0, -1]]) for (const x of list) {
    for (let i = 1; i < n; i++) addBox(b, x - w / 2, x + w / 2, -down / 2, y - i * y / n, Math.min(z, z + s * i * .32), Math.max(z, z + s * i * .32), i % 2 ? C.stone : 0xa19b8f);
    for (const k of [-1, 1]) addBox(b, x + k * (w / 2 + .12) - .12, x + k * (w / 2 + .12) + .12, -down / 2, y * .45, Math.min(z, z + s * (n - 1) * .32), Math.max(z, z + s * (n - 1) * .32), C.stone2);
  }
}
