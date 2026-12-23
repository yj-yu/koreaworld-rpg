// Timber hall, tiled roof and stair parts, copied from scripts/lib/r4-gyeongju-andong/hanok.mjs of this repository, plus painted hall().
// Local frames: x along the front, z toward the front (south), y up.
import { addBox, addStrut, addPolyFrustum, mulberry32, surface, edge, GLOW } from '../leveled-kit.mjs';

export const C = {
  tile: 0x484c51, tileDark: 0x373b40, rib: 0x5b6066, lime: 0xcfcac0,
  wood: 0x80684f, woodDark: 0x5f4b39, woodLight: 0x9a8162, plaster: 0xd3cbb9, paper: 0xd9cfb6,
  granite: 0xaaa499, graniteDark: 0x7f7a71, red: 0x7c3a2c, green: 0x4c6f5f, joint: 0x5f5b54,
};

/** Run fn, then turn and move everything it added. */
export function place(L, { x = 0, y = 0, z = 0, ry = 0 }, fn) {
  const all = [...L.b.buckets, ...L.d.buckets], from = all.map(k => k.pos.length), c = Math.cos(ry), s = Math.sin(ry);
  fn(L);
  all.forEach((k, n) => {
    for (let i = from[n]; i < k.pos.length; i += 3) {
      const [a, , b] = [k.pos[i], 0, k.pos[i + 2]], [p, , q] = [k.norm[i], 0, k.norm[i + 2]];
      k.pos[i] = x + a * c + b * s; k.pos[i + 1] += y; k.pos[i + 2] = z - a * s + b * c;
      k.norm[i] = p * c + q * s; k.norm[i + 2] = -p * s + q * c;
    }
  });
}
/** Point of a placed frame, for collision outlines. */
export const at = ({ x = 0, z = 0, ry = 0 }, [a, b]) => [x + a * Math.cos(ry) + b * Math.sin(ry), z - a * Math.sin(ry) + b * Math.cos(ry)].map(v => +v.toFixed(2));
export const boxPts = (f, x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => at(f, p));

/** Square capped bar along points; h upward, w across. */
export function strip(b, pts, w, h, hex, side = null) {
  const n = pts.length, ring = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)];
    let [sx, sz] = side ?? [-(c[2] - a[2]), c[0] - a[0]];
    const l = Math.hypot(sx, sz) || 1; sx *= w / 2 / l; sz *= w / 2 / l;
    return [[p[0] + sx, p[1], p[2] + sz], [p[0] + sx, p[1] + h, p[2] + sz], [p[0] - sx, p[1] + h, p[2] - sz], [p[0] - sx, p[1], p[2] - sz]];
  });
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < 3; k++) b.pushQuad(0, ring[i][k], ring[i + 1][k], ring[i + 1][k + 1], ring[i][k + 1], hex);
  for (const r of [ring[0], ring[n - 1]]) b.pushQuad(0, ...r, hex);
}

/**
 * Curved tile roof. X, Z are half eave sizes, y the eave height, h the rise.
 * kind: paljak (hip and gable), matbae (gable), hip. wx, wz: wall line below.
 */
export function giwaRoof(L, { X, Z, y, h, g = .5, kind = 'paljak', lift = .45, ridgeLift = .22, wx, wz, nu = 8, gap = .5, vo = .4,
  tile = C.tile, rib = C.rib, ridge = C.tileDark, lime = false, soffit = C.wood, rafter = C.woodDark, rafters = .6, gable = C.plaster, ridgeH = .42, ridgeW = .34, ornament = .5, ribs = true, ribW = .09, rafterR = .075, flat = false }) {
  const { b, d } = L, pal = kind === 'paljak', mat = kind === 'matbae';
  if (mat) g = 0; if (kind === 'hip') g = 1;
  const f = t => .6 * t + .4 * t * t, Lg = X - g * Z, half = t => mat ? X : t <= g ? X - t * Z : Lg + vo;
  const Y = (u, t) => y + h * f(t) + lift * Math.abs(u) ** 3 * (1 - t) ** 1.4 + ridgeLift * u * u * t;
  const turn = (p, k) => k === 0 ? p : k === 2 ? [-p[0], p[1], -p[2]] : k === 1 ? [p[2], p[1], -p[0]] : [-p[2], p[1], p[0]];
  const nt = g ? Math.max(1, Math.round(4 * g)) : 0;
  for (const k of [0, 2]) {
    if (g) surface(b, (u, v) => { const t = v * g, U = u * 2 - 1; return turn([U * (X - t * Z), Y(U, t), Z * (1 - t)], k); }, nu, nt, tile);
    if (g < 1) surface(b, (u, v) => { const t = g + v * (1 - g), U = u * 2 - 1; return turn([U * (mat ? X : Lg + vo), Y(U, t), Z * (1 - t)], k); }, nu, Math.max(2, 4 - nt), tile);
  }
  if (g) for (const k of [1, 3]) surface(b, (u, v) => { const t = v * g, U = u * 2 - 1; return turn([U * Z * (1 - t), Y(U, t), X - t * Z], k); }, Math.max(4, nu >> 1), nt, tile);
  // Eave edge: tile ends over a timber batten, then the soffit up to the wall.
  const ys = y + h * f(Math.min(Z - wz, mat ? Z : X - wx) / Z) - .34;
  const edgeRun = (hx, hz, k, inX, inZ, open) => {
    const m = k % 2 ? Math.max(4, nu >> 1) : nu;
    for (let i = 0; i < m; i++) {
      const p = [i, i + 1].map(j => { const U = j / m * 2 - 1, e = Y(U, 0); return { a: turn([U * hx, e + .03, hz], k), b: turn([U * hx, e - .12, hz], k), c: turn([U * hx, e - .12, hz - .06], k), d: turn([U * hx, e - .3, hz - .06], k), i: turn([U * inX, ys, inZ], k) }; });
      b.pushQuad(0, p[0].b, p[1].b, p[1].a, p[0].a, rib); b.pushQuad(0, p[0].d, p[1].d, p[1].c, p[0].c, rafter);
      b.pushQuad(0, p[0].i, p[1].i, p[1].d, p[0].d, soffit);
    }
    if (!rafters) return;
    const n = Math.round(2 * hx / rafters);
    for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * (hx - .12), U = x / hx, q = open ? x : Math.max(-inX, Math.min(inX, x));
      if (flat) { const c = turn([1, 0, 0], k), a = turn([x, Y(U, 0) - .4, hz - .12], k), e = turn([q, ys - .1, inZ], k), v = (p, o, u) => [p[0] + c[0] * o * rafterR, p[1] + u, p[2] + c[2] * o * rafterR]; d.pushQuad(0, v(a, -1, 0), v(a, 1, 0), v(e, 1, 0), v(e, -1, 0), rafter); }
      else addStrut(d, turn([x, Y(U, 0) - .36, hz - .12], k), turn([q, ys - .06, inZ], k), rafterR, rafter); }
  };
  for (const k of [0, 2]) edgeRun(X, Z, k, mat ? X : wx, wz, mat);
  if (g) for (const k of [1, 3]) edgeRun(Z, X, k, wz, wx, false);
  // Tile ribs, close range only.
  if (ribs) {
    const rail = (pts, k) => { for (let i = 0; i + 1 < pts.length; i++) { const [p, q] = [pts[i], pts[i + 1]], w = ribW;
      const s = (v, o, u) => turn([v[0] + o, v[1] + u, v[2]], k);
      if (flat) { d.pushQuad(0, s(p, -w, .13), s(q, -w, .13), s(q, w, .13), s(p, w, .13), rib); continue; }
      d.pushQuad(0, s(p, -w, .01), s(q, -w, .01), s(q, 0, ribW * 1.1), s(p, 0, ribW * 1.1), rib); d.pushQuad(0, s(p, 0, ribW * 1.1), s(q, 0, ribW * 1.1), s(q, w, .01), s(p, w, .01), rib); } };
    const run = (hx, k, dep, upper) => {
      const n = Math.round(2 * hx / gap);
      for (let i = 0; i < n; i++) {
        const x = -hx + (i + .5) * 2 * hx / n, pts = [], end = upper && Math.abs(x) <= (mat ? X : Lg + vo) - .2 ? 1 : g ? Math.min(g, (hx - Math.abs(x)) / Z) : 0;
        if (end < .06) continue;
        const m = end > .6 ? (flat ? 3 : 4) : end > .3 ? 2 : 1;
        for (let j = 0; j <= m; j++) { const t = end * j / m, H = k % 2 ? Z * (1 - t) : half(t); pts.push([x, Y(Math.max(-1, Math.min(1, x / H)), t), dep - t * Z]); }
        rail(pts, k);
      }
    };
    run(X, 0, Z, true); run(X, 2, Z, true); if (g) { run(Z, 1, X, false); run(Z, 3, X, false); }
  }
  // Gable walls and bargeboards.
  if (g < 1) for (const s of [-1, 1]) {
    const xe = mat ? s * wx : s * (Lg - .02), xb = mat ? s * X : s * (Lg + vo), N = 4, line = [];
    const g0 = mat ? (Z - wz) / Z : g;
    for (let j = 0; j <= N; j++) { const t = g0 + (1 - g0) * j / N; line.push([Y(mat ? wx / X : 1, t) - .14, Z * (1 - t)]); }
    if (mat) b.pushQuad(0, [xe, y - .1, wz], [xe, line[0][0], wz], [xe, line[0][0], -wz], [xe, y - .1, -wz], gable, [s, 0, 0]);
    for (let j = 0; j < N; j++) b.pushQuad(0, [xe, line[j][0], line[j][1]], [xe, line[j + 1][0], line[j + 1][1]], [xe, line[j + 1][0], -line[j + 1][1]], [xe, line[j][0], -line[j][1]], gable);
    for (const q of [-1, 1]) for (let j = 0; j < 3; j++) { const [t0, t1] = [j, j + 1].map(v => (mat ? .02 : g) + (1 - (mat ? .02 : g)) * v / 3), P = (t, o) => [xb, Y(1, t) - o, q * Z * (1 - t)];
      b.pushQuad(0, P(t0, .02), P(t1, .02), P(t1, .46), P(t0, .46), rafter);
      if (mat) b.pushQuad(0, P(t0, .3), P(t1, .3), [s * wx, ...P(t1, .3).slice(1)], [s * wx, ...P(t0, .3).slice(1)], soffit); }
  }
  // Ridges.
  const top = kind === 'hip' ? X - Z : half(1), hexR = lime ? C.lime : ridge, m = flat ? 4 : 6;
  strip(b, Array.from({ length: m + 1 }, (_, i) => { const U = i / m * 2 - 1; return [U * (top - .02), Y(U, 1) - .1, 0]; }), ridgeW, ridgeH + .1, hexR);
  if (lime) strip(b, Array.from({ length: m + 1 }, (_, i) => { const U = i / m * 2 - 1; return [U * top, Y(U, 1) + ridgeH, 0]; }), ridgeW + .1, .1, ridge);
  for (const s of [-1, 1]) {
    if (ornament) { const x = s * (top - .16), e = Y(1, 1) + ridgeH; b.pushQuad(0, [x - s * .5, e - .02, 0], [x + s * .1, e - .02, 0], [x + s * .18, e + ornament, 0], [x - s * .1, e + ornament * .7, 0], ridge); addBox(b, x - .2, x + .2, e - ridgeH, e + ornament * .5, -ridgeW * .62, ridgeW * .62, ridge); }
    for (const q of [-1, 1]) {
      if (g < 1) { const xs = s * ((mat ? X : Lg + vo) - .16), t0 = mat ? .1 : g - .04;
        strip(b, [0, 1, 2, 3].map(j => { const t = 1 - (1 - t0) * j / 3; return [xs, Y(xs / half(t), t) - .05, q * Z * (1 - t)]; }), .26, .34, hexR); }
      if (g) strip(b, [0, 1, 2].map(j => { const t = g * (1 - j / 2.08); return [s * (X - t * Z), Y(1, t) - .05, q * Z * (1 - t)]; }), .26, .32, hexR);
    }
  }
  return { ys, top: Y(1, 1) + ridgeH + (ornament || 0) };
}

/** Coursed stone face on an edge. Dark joint sheet with toned blocks on it. */
export function masonry(b, e, { s0 = 0, s1 = e.len, y0, y1, course = .4, len = .8, o = 0, hex = 0xa8a297, vary = .13, gap = .025, seed = 3, joint = C.joint }) {
  const rng = mulberry32(seed), rows = Math.max(1, Math.round((y1 - y0) / course)), h = (y1 - y0) / rows;
  e.quad(b, s0, s1, y0, y1, o, joint);
  for (let r = 0; r < rows; r++) for (let s = s0; s < s1 - .02;) {
    let n = Math.min(s1, s + len * (.65 + rng() * .8)); if (s1 - n < len * .35) n = s1;
    e.quad(b, s + gap, n - gap, y0 + r * h + gap, y0 + (r + 1) * h - gap, o + .015 + rng() * .02, tone(hex, 1 + (rng() - .5) * 2 * vary)); s = n;
  }
}
export const tone = (hex, k) => [16, 8, 0].reduce((v, s) => v | Math.max(0, Math.min(255, Math.round((hex >> s & 255) * k))) << s, 0);

/** Stone terrace: masonry on four sides, capstones and floor. */
export function terrace(b, x0, x1, z0, z1, y0, y1, opt = {}) {
  const r = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
  r.forEach((p, i) => { const e = edge(p, r[(i + 1) % 4], 1), q = sideOut(e, x0, x1, z0, z1); masonry(b, q, { y0, y1: y1 - .16, seed: 5 + i, ...opt }); q.bar(b, -.06, q.len + .06, y1 - .16, y1, -.4, .06, opt.cap ?? 0xb3ada2); });
  b.pushQuad(0, [x0 + .3, y1 - .005, z0 + .3], [x0 + .3, y1 - .005, z1 - .3], [x1 - .3, y1 - .005, z1 - .3], [x1 - .3, y1 - .005, z0 + .3], opt.floor ?? 0xb0a894);
}
/** Edge of a rectangle that faces away from its middle. */
function sideOut(e, x0, x1, z0, z1) {
  const m = e.p(e.len / 2, 0, .1), c = [(x0 + x1) / 2, (z0 + z1) / 2], n = e.p(e.len / 2, 0, 0);
  if ((m[0] - n[0]) * (n[0] - c[0]) + (m[2] - n[2]) * (n[2] - c[1]) > 0) return e;
  const a = e.p(0, 0), q = e.p(e.len, 0); return edge([a[0], a[2]], [q[0], q[2]], -1);
}
export const outEdges = (x0, x1, z0, z1) => { const r = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]; return r.map((p, i) => sideOut(edge(p, r[(i + 1) % 4], 1), x0, x1, z0, z1)); };

/** Stairs rising toward -z, from y0 at z1 to y1 at z0. */
export function steps(b, x0, x1, z0, z1, y0, y1, n, hex = 0xa8a297) {
  for (let i = 0; i < n; i++) addBox(b, x0, x1, y0 - (i ? 0 : .5), y0 + (y1 - y0) * (i + 1) / n, z0, z1 - (z1 - z0) * i / n, i % 2 ? hex : tone(hex, .94));
}

/** One wall bay: paper doors, plaster, planks or open. */
export function bay(L, e, s0, s1, y0, y1, type, { wood = C.wood, plaster = C.plaster, paper = C.paper, lit = false, leaves = 2, bars = 7, lite = false } = {}) {
  const { b, d } = L; if (type === 'open') return;
  // Distant or numerous bays: frames as flat faces instead of boxes.
  if (lite) { const f = e; e = { ...f, bar: (k, a, c, u, v, o0, o1, hex, q) => f.quad(k, a, c, u, v, o1, hex, q) }; }
  const o = -.05;
  if (type === 'plaster' || type === 'window') {
    e.quad(b, s0, s1, y0, y1, o, plaster);
    e.bar(b, s0, s1, y0, y0 + .2, o, .05, wood); e.bar(b, s0, s1, y0 + (y1 - y0) * .42, y0 + (y1 - y0) * .42 + .14, o, .04, wood);
    if (type === 'window') { const m = (s0 + s1) / 2, w = Math.min(.62, (s1 - s0) * .3), a = y0 + (y1 - y0) * .42 + .14, t = Math.min(y1 - .1, a + 1.1); panel(L, e, m - w, m + w, a, t, { wood, paper, lit, leaves: 2, bars: 5, o }); }
    else e.bar(b, (s0 + s1) / 2 - .07, (s0 + s1) / 2 + .07, y0 + .2, y1, o, .035, wood);
    return;
  }
  if (type === 'plank') {
    e.quad(b, s0, s1, y0, y1, o, wood); e.bar(b, s0, s1, y0, y0 + .18, o, .05, tone(wood, .8)); e.bar(b, s0, s1, y1 - .18, y1, o, .05, tone(wood, .8));
    const n = Math.max(2, Math.round((s1 - s0) / .4)); for (let i = 1; i < n; i++) { const s = s0 + (s1 - s0) * i / n; e.quad(d, s - .02, s + .02, y0 + .18, y1 - .18, o + .012, tone(wood, .6)); }
    e.bar(b, (s0 + s1) / 2 - .06, (s0 + s1) / 2 + .06, y0 + .18, y1 - .18, o, .02, tone(wood, .85)); return;
  }
  e.bar(b, s0, s1, y0, y0 + .22, o, .06, wood); panel(L, e, s0, s1, y0 + .22, y1 - .1, { wood, paper, lit, leaves, bars, o }); e.bar(b, s0, s1, y1 - .1, y1, o, .05, wood);
}
function panel({ b, d }, e, s0, s1, y0, y1, { wood, paper, lit, leaves, bars, o }) {
  e.quad(b, s0, s1, y0, y1, o, paper, lit ? GLOW : 0);
  for (let i = 0; i <= leaves; i++) { const s = s0 + (s1 - s0) * i / leaves; e.bar(b, Math.max(s0, s - .06), Math.min(s1, s + .06), y0, y1, o, o + .05, tone(wood, .85)); }
  const hip = y0 + (y1 - y0) * .2; if (y1 - y0 > 1.5) e.quad(b, s0, s1, y0, hip, o + .02, tone(wood, .92));
  const base = y1 - y0 > 1.5 ? hip : y0;
  for (let i = 0; i < leaves; i++) { const a = s0 + (s1 - s0) * i / leaves + .06, w = (s1 - s0) / leaves - .12;
    for (let k = 1; k < bars; k++) e.quad(d, a + w * k / bars - .013, a + w * k / bars + .013, base, y1, o + .015, tone(wood, .75)); }
  for (const k of [.12, .16, .48, .52, .84, .88]) { const v = base + (y1 - base) * k; e.quad(d, s0, s1, v - .013, v + .013, o + .018, tone(wood, .75)); }
}

/** Post and beam body. xs, zs are column lines; types per bay for each side. */
export function body(L, { xs, zs, y0, y1, r = .17, wood = C.wood, sides = {}, opt = {}, round = 8, inner = false, base = .22, head = .3, footing = C.granite, lite = false }) {
  const { b } = L, x0 = xs[0], x1 = xs.at(-1), z0 = zs[0], z1 = zs.at(-1);
  for (const x of xs) for (const z of zs) {
    if (!inner && x > x0 && x < x1 && z > z0 && z < z1) continue;
    addPolyFrustum(lite ? L.d : b, { cx: x, cz: z, y0: y0 - .05, y1: y0 + base, r0: r * 1.75, r1: r * 1.45, sides: 6, hex: footing });
    addPolyFrustum(b, { cx: x, cz: z, y0: lite ? y0 : y0 + base, y1, r0: r, r1: r * .9, sides: round, hex: wood, capTop: false });
  }
  for (const [e, k, cut] of outEdges(x0, x1, z0, z1).map((e, i) => [e, ['front', 'right', 'back', 'left'][i], i % 2 ? zs.slice().reverse() : i ? xs.slice().reverse() : xs])) {
    e.bar(b, -.1, e.len + .1, y1 - head, y1, -.1, .1, wood);
    const t = sides[k] ?? 'open';
    for (let i = 0; i + 1 < cut.length; i++) bay(L, e, Math.abs(cut[i] - cut[0]) + r * .8, Math.abs(cut[i + 1] - cut[0]) - r * .8, y0 + .1, y1 - head, Array.isArray(t) ? t[i] : t, { wood, lite, ...opt });
  }
}

/** Low timber balustrade with sill panels along points at one height. */
export function balustrade({ b, d }, pts, { h = .62, gap = 1.4, wood = C.wood, post = .05, solid = true } = {}) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], e = edge([p[0], p[2]], [q[0], q[2]]), n = Math.max(1, Math.round(e.len / gap)), y = p[1];
    e.bar(b, 0, e.len, y + h - .08, y + h, -.05, .05, wood); e.quad(b, 0, e.len, y + h - .08, y + h, -.05, wood);
    if (solid) { e.quad(b, 0, e.len, y, y + h * .45, 0, tone(wood, .9)); e.bar(d, 0, e.len, y + h * .45, y + h * .55, -.04, .04, wood); }
    for (let k = 0; k <= n; k++) e.bar(k % 2 ? d : b, e.len * k / n - post, e.len * k / n + post, y, y + h - .08, -.05, .05, wood);
  }
}

/** Make every triangle wind the way its normals point, so both sides shade right. */
export function rewind(L) {
  for (const { pos, norm, idx } of [...L.b.buckets, ...L.d.buckets]) for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], u = [0, 1, 2].map(k => pos[b + k] - pos[a + k]), v = [0, 1, 2].map(k => pos[c + k] - pos[a + k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * (norm[a] + norm[b] + norm[c]) + n[1] * (norm[a + 1] + norm[b + 1] + norm[c + 1]) + n[2] * (norm[a + 2] + norm[b + 2] + norm[c + 2]) < 0) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  }
  return L;
}

const PL = 0xd3ccbb;
/** Plain stone base: faces and cap in the standard version, block joints up close. */
export function stoneBase({ b, d }, x0, x1, z0, z1, y0, y1) {
  addBox(b, x0, x1, y0, y1 - .16, z0, z1, 0xa8a297, 0, { top: false }); addBox(b, x0 - .06, x1 + .06, y1 - .16, y1, z0 - .06, z1 + .06, 0xb3ada2);
  outEdges(x0, x1, z0, z1).forEach((e, k) => {
    for (let r = 0, y = y1 - .16; r < 2 && y > y0; r++, y -= .5) { const n = Math.max(2, Math.round(e.len / 3.4)), lo = Math.max(y0, y - .5); if (r) e.quad(d, 0, e.len, y - .015, y + .015, .012, C.joint); for (let i = 1; i < n; i++) { const t = e.len * (i + (r ? .5 : 0)) / n; e.quad(d, t - .015, t + .015, lo, y, .012, C.joint); } }
  });
}
/** Post and beam walls. Panels and posts always, lattice, studs and base stones up close. */
export function frame({ b, d }, { xs, zs, y0, y1, r, wood, round = 4, inner = false, head = .3, sides, opt }) {
  const x0 = xs[0], x1 = xs.at(-1), z0 = zs[0], z1 = zs.at(-1), dark = tone(wood, .75), v0 = y0 + .22, v1 = y1 - head;
  for (const x of xs) for (const z of zs) {
    if (!inner && x > x0 && x < x1 && z > z0 && z < z1) continue;
    addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: r, r1: r * .9, sides: round, hex: wood, capTop: false }); if (!inner || z === z1) addPolyFrustum(d, { cx: x, cz: z, y0: y0 - .05, y1: y0 + .16, r0: r * 1.9, r1: r * 1.6, sides: 4, hex: C.granite, capTop: false });
  }
  outEdges(x0, x1, z0, z1).forEach((e, i) => {
    const t = sides[['front', 'right', 'back', 'left'][i]], cut = i % 2 ? zs.slice().reverse() : i ? xs.slice().reverse() : xs;
    if (t !== 'none') e.bar(b, -.1, e.len + .1, v1, y1, -.1, .1, wood);
    for (let k = 0; k + 1 < cut.length; k++) {
      const s0 = Math.abs(cut[k] - cut[0]) + r * .7, s1 = Math.abs(cut[k + 1] - cut[0]) - r * .7, type = Array.isArray(t) ? t[k] : t, m = (s0 + s1) / 2, w = s1 - s0;
      if (type === 'open' || type === 'none') continue;
      e.quad(b, s0, s1, y0, v0, .05, wood);
      if (type === 'door') {
        const hip = v0 + (v1 - v0) * .22, n = opt.leaves ?? 2; e.quad(b, s0, s1, v0, hip, -.03, tone(wood, .9)); e.quad(b, s0, s1, hip, v1, -.05, opt.paper);
        for (let j = 0; j <= n; j++) { const a = s0 + w * j / n; e.quad(j === n / 2 ? b : d, Math.max(s0, a - .06), Math.min(s1, a + .06), v0, v1, 0, tone(wood, .85)); }
        for (let j = 0; j < n; j++) for (let q = 1; q < 4; q++) { const a = s0 + w * (j + q / 4) / n; e.quad(d, a - .015, a + .015, hip, v1, -.035, dark); }
        for (const q of [.3, .7]) { const v = hip + (v1 - hip) * q; e.quad(d, s0, s1, v - .03, v + .03, -.03, dark); }
      } else if (type === 'plank') {
        e.quad(b, s0, s1, v0, v1, -.05, wood); const n = Math.round(w / .5); for (let j = 1; j < n; j++) e.quad(d, s0 + w * j / n - .02, s0 + w * j / n + .02, v0, v1, -.035, tone(wood, .6));
      } else {
        e.quad(b, s0, s1, v0, v1, -.05, opt.plaster); const a = v0 + (v1 - v0) * .42; e.quad(b, s0, s1, a, a + .14, .02, wood);
        if (type === 'window') { const g = Math.min(1.3, w * .3), top = v1 - .15; e.quad(b, m - g - .1, m + g + .1, a + .14, top + .1, -.02, wood); e.quad(b, m - g, m + g, a + .2, top, -.005, opt.paper); for (const u of [-.5, 0, .5]) e.quad(d, m + u * g - .035, m + u * g + .035, a + .2, top, .01, wood); for (const u of [-.75, -.25, .25, .75]) e.quad(d, m + u * g - .014, m + u * g + .014, a + .2, top, .005, dark); } else e.quad(d, m - .07, m + .07, v0, v1, 0, wood);
      }
    }
  });
}
/** Light gable roof for the smaller buildings: curved slopes, soffit, boards, ridge. */
export function gable({ b, d }, { X, Z, y, h, wx, wz, nu = 2, gap = 1.5 }) {
  const N = 2, T = [0, .42, 1], f = t => .62 * t + .38 * t * t, Y = (x, t) => y + h * f(t) + .24 * Math.abs(x / X) ** 3 * (1 - t) + .12 * (x / X) ** 2 * t, xs = Array.from({ length: nu + 1 }, (_, i) => -X + 2 * X * i / nu);
  for (const s of [-1, 1]) {
    for (let i = 0; i < nu; i++) { const [a, c] = [xs[i], xs[i + 1]];
      for (let j = 0; j < N; j++) { const [p, q] = [T[j], T[j + 1]]; b.pushQuad(0, [a, Y(a, p), s * Z * (1 - p)], [c, Y(c, p), s * Z * (1 - p)], [c, Y(c, q), s * Z * (1 - q)], [a, Y(a, q), s * Z * (1 - q)], C.tile, [0, 1, s * h / Z]); }
      b.pushQuad(0, [a, Y(a, 0) - .24, s * Z], [c, Y(c, 0) - .24, s * Z], [c, Y(c, 0), s * Z], [a, Y(a, 0), s * Z], 0x5a554d, [0, 0, s]);
      b.pushQuad(0, [a, Y(a, 0) - .24, s * Z], [c, Y(c, 0) - .24, s * Z], [c, y + h * f(1 - wz / Z) - .1, s * wz], [a, y + h * f(1 - wz / Z) - .1, s * wz], 0x94816a, [0, -1, 0]); }
    const m = Math.round(2 * X / gap);
    for (let i = 0; i < m; i++) { const x = -X + (i + .5) * 2 * X / m; for (const [p, q] of [[0, .42], [.42, 1]]) { d.pushQuad(0, [x - .15, Y(x, p) + .1, s * Z * (1 - p)], [x + .13, Y(x, p) + .1, s * Z * (1 - p)], [x + .13, Y(x, q) + .1, s * Z * (1 - q)], [x - .13, Y(x, q) + .1, s * Z * (1 - q)], C.rib, [0, 1, s * h / Z]); } }
    for (let x = -X + .6; x < X; x += 2.2) d.pushQuad(0, [x - .09, Y(x, 0) - .3, s * (Z - .1)], [x + .09, Y(x, 0) - .3, s * (Z - .1)], [x + .09, y + h * f(1 - wz / Z) - .16, s * wz], [x - .09, y + h * f(1 - wz / Z) - .16, s * wz], 0x5f4c3a, [0, -1, 0]);
    // Gable wall, verge board and the short ridge down the verge.
    for (let j = 0; j < N; j++) { const [p, q] = [T[j], T[j + 1]], E = s * X; for (const k of [-1, 1]) { const P = (t, u) => [E, Y(X, t) + u, k * Z * (1 - t)], I = (t, u) => [E - s * .34, Y(X, t) + u, k * Z * (1 - t)]; b.pushQuad(0, P(p, -.36), P(q, -.36), P(q, .22), P(p, .22), 0x4a4a48, [s, 0, 0]); b.pushQuad(0, P(p, .22), P(q, .22), I(q, .22), I(p, .22), C.tileDark, [0, 1, 0]); if (j) b.pushQuad(0, I(p, 0), I(q, 0), I(q, .22), I(p, .22), C.tileDark, [-s, 0, 0]); } }
    const g = 1 - wz / Z; b.pushTri(0, [s * wx, y + h * f(g) - .2, -wz], [s * wx, y + h * f(g) - .2, wz], [s * wx, Y(0, 1) - .1, 0], PL, [s, 0, 0]); for (const k of [-1, 1]) b.pushQuad(0, [s * X, Y(X, g) - .34, k * wz], [s * X, Y(X, 1) - .34, 0], [s * wx, Y(X, 1) - .34, 0], [s * wx, Y(X, g) - .34, k * wz], 0x94816a, [0, -1, 0]);
  }
  addBox(b, -X, X, Y(0, 1) - .12, Y(X, 1) + .32, -.16, .16, C.tileDark);
  for (const s of [-1, 1]) addBox(b, s * X - .16, s * X + .16, Y(X, 1) + .3, Y(X, 1) + .55, -.2, .2, C.tileDark);
}


/** Painted palace or temple colours: red posts, green beams, bright bracket fronts. */
export const PAINT = { post: 0x8a4a38, beam: 0x4f7363, band: 0x8c4a38, tip: 0xc7a873, tip2: 0x6f94a0, leaf: 0x5d7f6c, plaster: 0xcdb58c, paper: 0xd8cfb8 };

/** Bracket band above the beams: sloped sets, gaps painted, two triangles deep. */
export function brackets({ b, d }, x0, x1, z0, z1, y, h, { gap = 1.3, out = .55, c = PAINT, ends = true } = {}) {
  outEdges(x0, x1, z0, z1).forEach((e, k) => {
    if (!ends && k % 2) return;
    e.quad(b, 0, e.len, y, y + h, .02, c.band);
    const n = Math.max(2, Math.round(e.len / gap));
    for (let i = 0; i <= n; i++) {
      const s = e.len * i / n, w = .13, v = .34, t = i % 2 ? c.leaf : c.beam;
      b.pushQuad(0, e.p(s - w, y, .08), e.p(s + w, y, .08), e.p(s + v, y + h, out), e.p(s - v, y + h, out), t);
      for (const q of [-1, 1]) b.pushTri(0, e.p(s + q * w, y, .08), e.p(s + q * v, y + h, out), e.p(s + q * v, y + h, .02), t);
      for (const [u, f] of [[.38, .5], [.78, .85]]) e.quad(d, s - .16 - f * .18, s + .16 + f * .18, y + h * u - .07, y + h * u + .07, out * u + .1, i % 2 ? c.tip : c.tip2);
    }
  });
}

/**
 * Whole hall round x = 0, z = 0. xs, zs column lines, y the floor, h column height,
 * over the eave overhang, rise the roof height. bracket 0 gives plain eaves.
 */
export function hall(L, { xs, zs, y = 0, h = 3.6, over = 1.9, sideOver = over, rise = 3.4, kind = 'paljak', g = .5, bracket = .8, sides, r = .22, c = PAINT, roof = {}, base = null, leaves = 4, gapB = 1.3, out = .55, round = 5, inner = null }) {
  const { b, d } = L, x0 = xs[0], x1 = xs.at(-1), z0 = zs[0], z1 = zs.at(-1), X = x1 + sideOver, Z = z1 + over, top = y + h + bracket;
  if (base) { stoneBase(L, x0 - base.out, x1 + base.out, z0 - base.out, z1 + base.out, base.y0 ?? y - 1, y); }
  frame(L, { xs, zs, y0: y, y1: y + h, r, wood: c.post, round, sides, opt: { paper: c.paper, plaster: c.plaster, leaves } });
  // Door wall set back behind an open front porch.
  if (inner) frame(L, { xs, zs: [inner.z - .02, inner.z], y0: y, y1: y + h, r: r * .8, wood: c.post, round: 4, sides: { front: inner.type ?? 'door', back: 'none', left: 'none', right: 'none' }, opt: { paper: c.paper, plaster: c.plaster, leaves } });
  outEdges(x0, x1, z0, z1).forEach((e, k) => {
    if (bracket) e.bar(b, -.35, e.len + .35, y + h - .38, y + h, -.12, .14, c.beam); else e.quad(b, -.1, e.len + .1, y + h - .34, y + h, .12, c.beam);
    const cut = k % 2 ? zs : xs;
    if (bracket) for (const q of cut) { const s = Math.abs(q - cut[0]); e.quad(d, s - .42, s - .2, y + h - .36, y + h - .03, .155, c.tip); e.quad(d, s + .2, s + .42, y + h - .36, y + h - .03, .155, c.tip); e.quad(d, s - .2, s + .2, y + h - .36, y + h - .03, .155, c.band); }
  });
  if (bracket) brackets(L, x0, x1, z0, z1, y + h, bracket, { gap: gapB, out, c });
  const f = t => .6 * t + .4 * t * t, ye = top + .34 - rise * f(Math.max(0, Math.min(over, kind === 'matbae' ? over : sideOver) - (bracket ? out : 0)) / Z);
  const res = giwaRoof(L, { X, Z, y: ye, h: rise, g, kind, wx: x1, wz: z1, flat: true, soffit: 0x8e6a55, rafter: 0x5b7a69, gable: c.gable ?? c.band, ...roof });
  return { ...res, X, Z, eave: ye };
}
export const spread = (n, w, mid = 1) => { const s = n - 1 + mid, u = w / s, o = [-w / 2]; for (let i = 0; i < n; i++) o.push(o.at(-1) + (n % 2 && i === (n - 1) / 2 ? u * mid : u)); if (!(n % 2)) return Array.from({ length: n + 1 }, (_, i) => -w / 2 + w * i / n); return o.map(v => +v.toFixed(3)); };

/** Stone rail with square posts between two points at one height. */
export function stoneRail({ b, d }, pts, { h = 1, gap = 2, hex = 0xb4aea3 } = {}) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], e = edge([p[0], p[2]], [q[0], q[2]]), n = Math.max(1, Math.round(e.len / gap)), Y = s => p[1] + (q[1] - p[1]) * s / e.len;
    for (const [u, w, k] of [[h * .72, .16, b], [h * .3, .12, d]]) for (const o of [-.07, .07]) k.pushQuad(0, e.p(0, Y(0) + u, o), e.p(0, Y(0) + u + w, o), e.p(e.len, Y(e.len) + u + w, o), e.p(e.len, Y(e.len) + u, o), hex, [e.dz * Math.sign(o), 0, -e.dx * Math.sign(o)]);
    b.pushQuad(0, e.p(0, Y(0) + h * .72 + .16, -.07), e.p(0, Y(0) + h * .72 + .16, .07), e.p(e.len, Y(e.len) + h * .72 + .16, .07), e.p(e.len, Y(e.len) + h * .72 + .16, -.07), hex, [0, 1, 0]);
    for (let k = i ? 1 : 0; k <= n; k++) { const s = e.len * k / n, a = e.p(s, 0), y = Y(s); addBox(b, a[0] - .12, a[0] + .12, y - .05, y + h + .12, a[2] - .12, a[2] + .12, hex); }
  }
}

/** Open flight of steps rising toward -z: treads and risers only, for use between side walls. */
export function flight(b, x0, x1, z0, z1, y0, y1, n, hex = 0xada699) {
  for (let i = 0; i < n; i++) {
    const za = z1 - (z1 - z0) * i / n, zb = z1 - (z1 - z0) * (i + 1) / n, a = y0 + (y1 - y0) * i / n, c = y0 + (y1 - y0) * (i + 1) / n;
    b.pushQuad(0, [x0, i ? a : a - .6, za], [x1, i ? a : a - .6, za], [x1, c, za], [x0, c, za], tone(hex, .86), [0, 0, 1]);
    b.pushQuad(0, [x0, c, za], [x1, c, za], [x1, c, zb], [x0, c, zb], hex, [0, 1, 0]);
  }
}
/** Slab beside a flight, sloping cap k m above the steps. */
export function cheek(b, x0, x1, z0, z1, y0, y1, foot, k = .4, hex = 0x9f988b) {
  const a = y1 + k, c = y0 + k; b.pushQuad(0, [x0, a, z0], [x0, c, z1], [x1, c, z1], [x1, a, z0], tone(hex, 1.12), [0, 1, 0]);
  for (const [x, s] of [[x0, -1], [x1, 1]]) b.pushQuad(0, [x, a, z0], [x, c, z1], [x, foot, z1], [x, foot, z0], hex, [s, 0, 0]);
  b.pushQuad(0, [x0, foot, z1], [x1, foot, z1], [x1, c, z1], [x0, c, z1], hex, [0, 0, 1]);
}

const disc = (b, e, s, y, r, o, hex, a0, a1, n = 5) => { for (let i = 0; i < n; i++) { const p = [i, i + 1].map(k => a0 + (a1 - a0) * k / n); b.pushTri(0, e.p(s, y, o), e.p(s + Math.cos(p[0]) * r, y + Math.sin(p[0]) * r, o), e.p(s + Math.cos(p[1]) * r, y + Math.sin(p[1]) * r, o), hex); } };
/** Three bay shrine gate: closed red side doors, open middle bay, taegeuk discs. */
export function shrineGate(L, { xs, d: D, y, h, y0, over = 1.5, sideOver = 1.2, rise = 2.3, c = PAINT, door = 0x8f4032, roof = {}, bracket = .35, base = .9 }) {
  const { b, d } = L, w = xs.at(-1);
  const res = hall(L, { xs, zs: [-D, D], y, h, over, sideOver, rise, kind: 'matbae', bracket, gapB: 2.2, out: .35, round: 4, r: .19, c, sides: { front: 'open', back: 'open', left: 'plain', right: 'plain' }, base: { out: base, y0 }, roof: { gap: 1.5, nu: 3, rafters: 2.2, ornament: .45, gable: c.plaster, ...roof } });
  for (const x of xs) addBox(b, x - .16, x + .16, y, y + h, -.16, .16, c.post, 0, { top: false });
  addBox(b, -w, w, y + h - .55, y + h - .2, -.13, .13, c.beam);
  for (let i = 0; i < xs.length - 1; i++) {
    const m = (xs[i] + xs[i + 1]) / 2, half = (xs[i + 1] - xs[i]) / 2 - .16;
    if (Math.abs(m) < .1) { for (const s of [-1, 1]) { const x = s * (half + .02), e = edge([x, 0], [x, -half], s); addBox(b, Math.min(x, x - s * .09), Math.max(x, x - s * .09), y + .12, y + h - .6, -half, 0, door); disc(d, edge([x - s * .1, 0], [x - s * .1, -half], s), half / 2, y + h * .52, .34, .012, 0xc9b48a, 0, 6.283, 10); } continue; }
    addBox(b, m - half, m + half, y + .12, y + h - .55, -.05, .05, door);
    for (const s of [-1, 1]) { const e = edge([m - half, .05 * s], [m + half, .05 * s], s); d.pushQuad(0, e.p(half - .02, y + .12, .01), e.p(half - .02, y + h - .55, .01), e.p(half + .02, y + h - .55, .01), e.p(half + .02, y + .12, .01), 0x5a2a22);
      for (const q of [.5, 1.5]) { disc(d, e, half * q, y + h * .52, .34, .02, 0xa8392f, 0, Math.PI); disc(d, e, half * q, y + h * .52, .34, .02, 0x35507c, Math.PI, 6.283); }
      for (const v of [.22, .82]) e.quad(d, .05, 2 * half - .05, y + (h - .5) * v, y + (h - .5) * v + .12, .015, tone(door, .78)); }
  }
  return res;
}

/** Plastered wall with a tiled cap. pts = [[x, z, foot, top], ...]; each stretch is level. */
export function tiledWall({ b, d }, pts, { hex = 0xcfc6b2, base = 0x9d968a, t = .28 } = {}) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0, f, y] = pts[i], [x1, z1] = pts[i + 1], e = edge([x0, z0], [x1, z1]);
    for (const s of [-1, 1]) { const q = (k, u, v, o, c) => k.pushQuad(0, e.p(0, u, o * s), e.p(0, v, o * s), e.p(e.len, v, o * s), e.p(e.len, u, o * s), c, [-e.dz * -s, 0, e.dx * -s]);
      q(b, f, y - .95, t + .05, base); q(b, y - .95, y, t, hex);
      b.pushQuad(0, e.p(-.1, y - .02, (t + .3) * s), e.p(e.len + .1, y - .02, (t + .3) * s), e.p(e.len + .1, y + .42, .08 * s), e.p(-.1, y + .42, .08 * s), C.tile, [e.dz * s * .6, .8, -e.dx * s * .6]);
      b.pushQuad(0, e.p(-.1, y - .02, (t + .3) * s), e.p(e.len + .1, y - .02, (t + .3) * s), e.p(e.len + .1, y - .02, t * s), e.p(-.1, y - .02, t * s), C.tileDark, [0, -1, 0]); }
    addBoxAlong(b, e, -.12, e.len + .12, y + .38, y + .56, .1, C.tileDark);
    for (const s of [0, e.len]) b.pushQuad(0, e.p(s, f, -t), e.p(s, f, t), e.p(s, y + .3, t), e.p(s, y + .3, -t), hex, [e.dx * (s ? 1 : -1), 0, e.dz * (s ? 1 : -1)]);
  }
}
function addBoxAlong(b, e, s0, s1, y0, y1, w, hex) { for (const o of [-w, w]) b.pushQuad(0, e.p(s0, y0, o), e.p(s0, y1, o), e.p(s1, y1, o), e.p(s1, y0, o), hex, [e.dz * Math.sign(o), 0, -e.dx * Math.sign(o)]); b.pushQuad(0, e.p(s0, y1, -w), e.p(s0, y1, w), e.p(s1, y1, w), e.p(s1, y1, -w), hex, [0, 1, 0]); }
