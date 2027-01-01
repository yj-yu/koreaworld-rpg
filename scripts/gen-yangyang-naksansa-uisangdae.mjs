// Yangyang Naksansa Uisangdae: hexagonal pavilion on its sea cliff, with the leaning pines.
// Also exports the timber hall, tile roof, stone and pine builders used by the other Seorak coast sites.
// Metres, +Y up, front +Z. Dimensions other than the mapped footprint are estimates.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHeritageBuilder, exportHeritageGlb, mulberry32 } from './lib/heritage-park-kit.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const C = {
  tile: [.075, .08, .088], ridge: [.095, .097, .1], lime: [.62, .59, .52], red: [.23, .058, .038], redDark: [.12, .032, .022],
  jade: [.028, .17, .125], jadeLight: [.12, .33, .25], ochre: [.6, .27, .06], cream: [.72, .62, .42], blue: [.035, .1, .26],
  stone: [.42, .4, .365], stoneDark: [.24, .23, .21], rock: [.33, .3, .26], plaster: [.66, .6, .48], wood: [.2, .105, .05],
  woodOld: [.17, .115, .075], soil: [.34, .27, .18], grass: [.1, .15, .045], pine: [.03, .085, .03], bark: [.2, .095, .055],
  gravel: [.46, .43, .38], brick: [.36, .15, .085], paper: [.75, .62, .4], black: [.02, .02, .022], white: [.8, .8, .78],
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const lerp = (a, b, t) => a + (b - a) * t;
export const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const mul = (c, k) => c.map(v => Math.min(1, v * k));
export const hash = (x, z, s = 0) => { const v = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
export const noise = (x, z, s = 0) => {
  const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v) * 2 - 1;
};

export class Kit {
  constructor(seed = 1) {
    this.b = createHeritageBuilder({ matteOpts: { rough: .88, metal: 0 }, emissive: [1, .66, .3], seed });
    this.r = mulberry32(seed); this.t = { c: 1, s: 0, x: 0, y: 0, z: 0 }; this.eco = false; // eco: lighter parts for the outer halls of a large compound
  }
  at(x, y, z, ry, fn) {
    const o = this.t, c = Math.cos(ry), s = Math.sin(ry), [X, Y, Z] = this.p([x, y, z]);
    this.t = { c: o.c * c - o.s * s, s: o.s * c + o.c * s, x: X, y: Y, z: Z };
    fn(this); this.t = o;
  }
  p([x, y, z]) { const t = this.t; return [t.x + x * t.c + z * t.s, t.y + y, t.z - x * t.s + z * t.c]; }
  n([x, y, z]) { const t = this.t; return [x * t.c + z * t.s, y, -x * t.s + z * t.c]; }
  v(col, k = .12) { return mul(col, 1 + (this.r() - .5) * 2 * k); }
  raw(pts, nrm, cols, idx, glow) {
    const k = this.b.buckets[glow ? 2 : 0], o = k.pos.length / 3;
    pts.forEach((p, i) => { k.pos.push(...this.p(p)); k.norm.push(...unit(this.n(nrm[i]))); k.color.push(...cols[i].map(v => Math.max(0, Math.min(1, v)))); });
    for (const i of idx) k.idx.push(o + i);
  }
  // Convex polygon, counter-clockwise from outside. col: one colour or one per corner.
  face(pts, col, { glow = false, n = null } = {}) {
    let q = n;
    if (!q) { q = [0, 0, 0]; for (let i = 1; i < pts.length - 1; i++) { const m = cross(sub(pts[i], pts[0]), sub(pts[i + 1], pts[0])); q = q.map((v, j) => v + m[j]); } }
    if (Math.hypot(...q) < 1e-9) return;
    const idx = []; for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1);
    this.raw(pts, pts.map(() => q), Array.isArray(col[0]) ? col : pts.map(() => col), idx, glow);
  }
  // lo and hi darken the lower and upper corners. skip: letters of faces left out (t b n s e w).
  box(x0, x1, y0, y1, z0, z1, col, { lo = 1, hi = 1, skip = 'b', glow = false } = {}) {
    const a = mul(col, lo), h = mul(col, hi), o = { glow };
    const F = (k, p, c) => skip.includes(k) || this.face(p, c, o), S = [a, a, h, h];
    F('s', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], S); F('n', [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], S);
    F('e', [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], S); F('w', [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], S);
    F('t', [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], h); F('b', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], a);
  }
  // Round post. levels: [y, radius, shade?]
  post(x, z, levels, n, col, { cap = false, wob = 0 } = {}) {
    const pts = [], nr = [], cl = [], idx = [], base = this.v(col, .08);
    levels.forEach(([y, r, k = 1, dx = 0, dz = 0], j) => { for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, w = 1 + wob * (hash(i % n, j, x) - .5); pts.push([x + dx + Math.cos(a) * r * w, y, z + dz + Math.sin(a) * r * w]); nr.push([Math.cos(a), 0, Math.sin(a)]); cl.push(mul(base, k)); } });
    const w = n + 1; for (let j = 0; j < levels.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * w + i; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    this.raw(pts, nr, cl, idx);
    if (cap) { const [y, r, k = 1] = levels.at(-1); this.face(Array.from({ length: n }, (_, i) => { const a = -i / n * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }), mul(base, k), { n: [0, 1, 0] }); }
  }
  tube(path, radius, n, col, { cap = true, shade = null } = {}) {
    const pts = [], nr = [], cl = [], idx = [], L = path.length;
    let up = [0, 1, 0];
    path.forEach((p, j) => {
      const d = unit(sub(path[Math.min(L - 1, j + 1)], path[Math.max(0, j - 1)]));
      if (Math.abs(d[1]) > .95) up = [1, 0, 0];
      const u = unit(cross(d, up)), v = cross(u, d), r = typeof radius === 'function' ? radius(j / (L - 1)) : radius;
      for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, q = u.map((k, m) => k * Math.cos(a) + v[m] * Math.sin(a)); pts.push(p.map((k, m) => k + q[m] * r)); nr.push(q); cl.push(shade ? shade(j / (L - 1), q, col) : col); }
    });
    const w = n + 1; for (let j = 0; j < L - 1; j++) for (let i = 0; i < n; i++) { const a = j * w + i; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    this.raw(pts, nr, cl, idx);
    if (cap) for (const [j, s] of [[0, 1], [L - 1, -1]]) { const q = pts.slice(j * w, j * w + n); this.face(s > 0 ? q.reverse() : q, cl[j * w]); }
  }
  // Straight timber of rectangular section from a to b, optional coloured end at a.
  beam(a, b, w, h, col, { end = null, top = false, far = false, lo = 1, flat = false } = {}) {
    const d = unit(sub(b, a)), s = unit(cross(d, Math.abs(d[1]) > .97 ? [1, 0, 0] : [0, 1, 0])), u = cross(s, d);
    const q = (p, i, j) => p.map((k, m) => k + s[m] * i * w / 2 + u[m] * j * h / 2), D = mul(col, lo);
    if (!flat) this.face([q(a, 1, -1), q(b, 1, -1), q(b, 1, 1), q(a, 1, 1)], col); if (!flat) this.face([q(b, -1, -1), q(a, -1, -1), q(a, -1, 1), q(b, -1, 1)], col);
    this.face([q(a, -1, -1), q(b, -1, -1), q(b, 1, -1), q(a, 1, -1)], D); if (top) this.face([q(a, 1, 1), q(b, 1, 1), q(b, -1, 1), q(a, -1, 1)], col);
    if (end !== false) this.face([q(a, -1, -1), q(a, 1, -1), q(a, 1, 1), q(a, -1, 1)], end || col); if (far) this.face([q(b, 1, -1), q(b, -1, -1), q(b, -1, 1), q(b, 1, 1)], col);
  }
  // Tile ridge with a rounded top and a pale mortar foot, following a path of [x,y,z].
  ridge(path, w, h, col = C.ridge) {
    const e = this.eco; if (e && path.length > 4) path = path.filter((_, i) => i % 2 === 0 || i === path.length - 1);
    const prof = e ? [[-1, 0], [-.8, .7], [0, 1], [.8, .7], [1, 0]] : [[-1, 0], [-1, .3], [-.86, .32], [-.8, .78], [0, 1], [.8, .78], [.86, .32], [1, .3], [1, 0]], cl = e ? [1.5, .9, 1.25, .9, 1.5] : [1.9, 1.9, .8, .9, 1.25, .9, .8, 1.9, 1.9];
    const L = path.length, R = path.map((p, j) => { const d = unit(sub(path[Math.min(L - 1, j + 1)], path[Math.max(0, j - 1)])), s = unit(cross(d, [0, 1, 0])); return prof.map(([a, b]) => [p[0] + s[0] * a * w / 2, p[1] + b * h, p[2] + s[2] * a * w / 2]); });
    for (let j = 0; j < L - 1; j++) for (const i of e ? [0, 1, 2, 3] : [0, 2, 3, 4, 5, 7]) this.face([R[j][i], R[j + 1][i], R[j + 1][i + 1], R[j][i + 1]].reverse(), [cl[i], cl[i], cl[i + 1], cl[i + 1]].reverse().map(k => mul(col, k)));
    this.face(R[0], mul(col, .8)); this.face([...R[L - 1]].reverse(), mul(col, .8));
  }
  // Parallel tile courses. S(x,t) gives the surface, top(x) the t where that course meets a hip or the ridge.
  tiles(S, half, top, { pitch = .36, rows = 5, bump = .075, col = C.tile, th = .17 } = {}) {
    const n = Math.max(3, Math.round(2 * half / pitch)), p = 2 * half / n;
    const line = (x, up) => { const m = Math.max(0, top(x)); return Array.from({ length: rows + 1 }, (_, j) => { const t = m * j / rows, q = S(x, t); return [q[0], q[1] + up, q[2]]; }); };
    for (let i = 0; i < n; i++) {
      const x = -half + i * p, k = this.v(col, .2), L = [line(x, 0), line(x + p / 2, bump), line(x + p, 0)];
      const flip = (() => { const j = top(x) > .02 ? 0 : 2, a = L[0][0], b = L[2][0], c = L[j][rows]; return cross(sub(b, a), sub(c, a))[1] < 0; })();
      for (const h of [0, 1]) {
        const A = L[h], B = L[h + 1], pts = [], nr = [], cl = [], idx = [];
        for (let j = 0; j <= rows; j++) {
          const j0 = Math.max(0, j - 1), j1 = Math.min(rows, j + 1), long = A[rows][1] - A[0][1] > B[rows][1] - B[0][1] ? A : B;
          let q = cross(sub(B[0], A[0]), sub(long[j1], long[j0])); if (q[1] < 0) q = q.map(v => -v);
          pts.push(A[j], B[j]); nr.push(q, q); const f = .92 + .12 * hash(i, j, 3);
          cl.push(mul(k, (h ? 1.3 : .55) * f), mul(k, (h ? .55 : 1.3) * f));
          if (j < rows) { const o = j * 2; idx.push(...(flip ? [o, o + 2, o + 1, o + 1, o + 2, o + 3] : [o, o + 1, o + 2, o + 1, o + 3, o + 2])); }
        }
        this.raw(pts, nr, cl, idx);
        const a = A[0], b = B[0], dn = q => [q[0], q[1] - th - (q === (h ? a : b) ? bump * .6 : 0), q[2]], E = [dn(a), dn(b), b, a];
        this.face(flip ? E.reverse() : E, mul(k, h ? 1.7 : 1.5));
      }
    }
  }
  // Soffit, edge board and rafters under one eave. E(u) outer edge, I(u) inner plate, u from -1 to 1.
  eave(E, I, half, { step = .5, dbl = true, th = .17, seg = 12, col = C.jade, tip = C.ochre, side = 1 } = {}) {
    const lo = (p, d) => [p[0], p[1] - d, p[2]], L = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
    const us = Array.from({ length: seg + 1 }, (_, i) => { const u = -1 + 2 * i / seg; return Math.sign(u) * Math.abs(u) ** .8; });
    for (let i = 0; i < seg; i++) {
      const a = lo(E(us[i]), th), b = lo(E(us[i + 1]), th), c = I(us[i + 1]), d = I(us[i]), q = [a, b, c, d], k = [mul(C.red, .8), mul(C.red, .8), mul(C.redDark, .7), mul(C.redDark, .7)];
      side > 0 ? this.face(q.reverse(), k.reverse()) : this.face(q, k);
      const a1 = L(a, d, .06), b1 = L(b, c, .06); if (this.eco) { const q = [lo(a1, .1), lo(b1, .1), b1, a1]; this.face(side > 0 ? q : q.reverse(), C.red); } else this.beam(lo(a1, .02), lo(b1, .02), .09, .1, C.red, { end: false });
    }
    const n = Math.max(3, Math.round(2 * half / step));
    for (let i = 0; i < n; i++) {
      const u = -1 + (2 * i + 1) / n, a = lo(E(u), th), b = I(u), k = this.v(col, .12);
      if (dbl) { this.beam(lo(L(a, b, .035), .06), lo(L(a, b, .5), .05), .1, .1, k, { end: C.cream, lo: .6 }); this.beam(lo(L(a, b, .4), .17), lo(L(a, b, 1), .1), .13, .13, k, { end: tip, lo: .55 }); }
      else this.beam(lo(L(a, b, .05), .08), lo(b, .08), .13, .13, k, { end: tip, lo: .55, flat: this.eco });
    }
  }
  // Hip-and-gable (paljak) or gable (matbae) giwa roof centred on x,z = 0.
  roof({ W, D, y, H, R, tg = .42, lift = .5, pitch = .36, rows = 5, px, pz, plate, step = .5, dbl = true, gable = 'paljak', big = 1, brick = false, tip, col, seg = 12, rear = false }) {
    const m = gable === 'matbae'; if (m) { R = W; tg = 0; }
    const f = t => y + H * (.58 * t + .42 * t * t), hw = t => (m || t >= tg ? R : lerp(W, R, t / tg)), hd = t => D * (1 - t), Ld = Math.min(5, D * .9), cs = .16 * lift / .5;
    const g = (d, t) => Math.max(0, 1 - Math.max(0, d) / Ld) ** 2.4 * (m ? (1 - t) * .5 : Math.max(0, 1 - t / tg) ** 1.2);
    const rl = (x, t) => .28 * big * Math.min(1, Math.abs(x) / R) ** 2 * Math.max(0, (t - tg) / (1 - tg)) ** 2;
    const front = s => (x, t) => { const k = g(hw(t) - Math.abs(x), t); return [x + Math.sign(x) * cs * k, f(t) + lift * k + rl(x, t), s * (hd(t) + (m ? 0 : cs * k))]; };
    const side = s => (z, t) => { const k = g(hd(t) - Math.abs(z), t); return [s * (hw(t) + cs * k), f(t) + lift * k, z + Math.sign(z) * cs * k]; };
    const topX = x => Math.abs(x) <= R + 1e-6 ? 1 : tg * (W - Math.abs(x)) / (W - R), topZ = z => Math.min(tg, 1 - Math.abs(z) / D);
    const o = { step, dbl, seg, ...(tip && { tip }), ...(col && { col }) };
    for (const s of [1, -1]) {
      const lite = rear && s < 0; this.tiles(front(s), W, topX, { pitch, rows: lite ? Math.ceil(rows / 2) : rows }); this.eave(u => front(s)(u * W, 0), u => [Math.max(-px, Math.min(px, u * W)) * (m ? W / px * .985 : 1), plate, s * pz], W, { ...o, side: s, step: lite ? step * 2.5 : step });
      if (!m) { this.tiles(side(s), D, topZ, { pitch, rows: Math.max(2, rows - 2) }); this.eave(u => side(s)(u * D, 0), u => [s * px, plate, Math.max(-pz, Math.min(pz, u * D))], D, { ...o, side: -s, seg: Math.max(6, seg - 4) }); }
      // gable wall, barge boards and verge
      const gx = s * (m ? px + .06 : R - .5), z0 = hd(tg) * (m ? 1 : .96), N = 5, prof = [];
      for (let i = 0; i <= N * 2; i++) { const t = i <= N ? lerp(tg, 1, i / N) : lerp(1, tg, (i - N) / N); prof.push([gx, f(t) - .12 + (t === tg && m ? 0 : 0), (i <= N ? 1 : -1) * hd(t) * (m ? 1 : .97)]); }
      if (!m) { const c = brick ? C.brick : C.redDark; this.face(s > 0 ? prof : [...prof].reverse(), mul(c, .9)); const zz = z0; this.face(s > 0 ? [[R, f(tg), zz], [R, f(tg), -zz], [gx, f(tg) + .1, -zz], [gx, f(tg) + .1, zz]] : [[-R, f(tg), -zz], [-R, f(tg), zz], [gx, f(tg) + .1, zz], [gx, f(tg) + .1, -zz]], C.tile);
        const nb = brick || this.eco ? 0 : Math.round(z0 / .32); for (let i = -nb + 1; i < nb; i++) { const z = i / nb * z0, t = 1 - Math.abs(z) / D; this.box(gx - .03, gx + .03, f(tg), f(t) - .2, z - .035, z + .035, mul(C.red, .75), { skip: 'tb' + (s > 0 ? 'w' : 'e') }); }
        if (brick) for (let j = 0; j < 6; j++) { const h = f(tg) + .2 + j * (H * .09), t = Math.min(.97, (() => { let q = tg; while (q < 1 && f(q) < h + .25) q += .01; return q; })()), w = hd(t) * .95; if (w > .2) this.box(gx - .03, gx + .03, h, h + .09, -w, w, C.lime, { skip: (s > 0 ? 'w' : 'e') + 'tb' }); }
      } else { this.face((s > 0 ? prof : [...prof].reverse()), mul(C.plaster, .85)); for (const q of [.3, .62]) { const h = plate + (f(1) - plate) * q, w = pz * (1 - q) * .95; this.box(Math.min(gx, gx + s * .1), Math.max(gx, gx + s * .1), h - .12, h + .12, -w, w, C.red, { skip: '' }); } this.box(Math.min(gx, gx + s * .1), Math.max(gx, gx + s * .1), plate, f(1) - .4, -.14, .14, C.red, { skip: 't' }); }
      for (const q of [1, -1]) for (let i = 0, e = this.eco ? 2 : 4; i < e; i++) {
        const t0 = lerp(tg, 1, i / e), t1 = lerp(tg, 1, (i + 1) / e), a = front(q)(s * R, t0), b = front(q)(s * R, t1), dn = (v, d) => [v[0] + s * .02, v[1] - d, v[2]], h = .42 * big;
        const Q = [dn(a, h), dn(a, -.02), dn(b, -.02), dn(b, h)], K = [C.redDark, C.red, C.red, C.redDark]; (s * q > 0) ? this.face(Q.reverse(), K) : this.face(Q, K);
        const I = [dn(a, h), dn(b, h), [gx, b[1] - .25, b[2]], [gx, a[1] - .25, a[2]]]; this.face(I, mul(C.redDark, .7), { n: [0, -1, 0] });
      }
      // ridges down the verge and out along the hips
      for (const q of [1, -1]) {
        const pth = []; for (let i = 0; i <= 4; i++) { const v = front(q)(s * (R - .12), lerp(1, m ? .03 : tg, i / 4)); pth.push([v[0], v[1] + .02, v[2]]); }
        this.ridge(pth, .26 * big, .28 * big);
        if (!m) { const h = []; for (let i = 0; i <= 5; i++) { const t = lerp(tg, .03, i / 5), v = front(q)(s * hw(t), t); h.push([v[0], v[1] + (i === 5 ? .1 : 0), v[2]]); } this.ridge(h, .26 * big, .26 * big); }
      }
    }
    const top = []; for (let i = 0; i <= 8; i++) { const x = (-1 + i / 4) * (R - .05); top.push([x, f(1) + rl(x, 1) - .04, 0]); } this.ridge(top, .36 * big, .55 * big);
    for (const s of [1, -1]) { const x = s * (R - .1), h = f(1) + rl(R, 1); this.at(x, h + .3 * big, 0, s > 0 ? 0 : Math.PI, () => { this.box(-.38 * big, .16 * big, 0, .34 * big, -.15, .15, C.ridge, { skip: '' }); this.box(-.1 * big, .2 * big, .34 * big, .62 * big, -.12, .12, mul(C.ridge, 1.3), { skip: '' }); }); }
    return f(1) + .28 * big + .92 * big;
  }
  // Many-sided pointed roof (moim). Corners at angle 0, 360/n and so on.
  polyRoof({ n, r, y, H, lift = .4, pitch = .3, rows = 6, pr, plate, step = .34, finial = 1.1 }) {
    const h = Math.PI / n, a = r * Math.sin(h), m = r * Math.cos(h), Ld = a * .95, f = t => y + H * (.5 * t + .5 * t * t);
    for (let i = 0; i < n; i++) this.at(0, 0, 0, (2 * i + 1) * h, () => {
      const S = (x, t) => { const w = a * (1 - t), k = Math.max(0, 1 - Math.max(0, w - Math.abs(x)) / Ld) ** 2.2 * Math.max(0, 1 - t) ** 1.6, s = Math.sign(x), c = .14 * k; return [x + s * c * Math.sin(h), f(t) + lift * k, m * (1 - t) + c * Math.cos(h)]; };
      this.tiles(S, a, x => 1 - Math.abs(x) / a, { pitch, rows });
      this.eave(u => S(u * a, 0), u => [u * pr * Math.sin(h), plate, pr * Math.cos(h)], a, { step, dbl: true, seg: 8 });
      const p = []; for (let j = 0; j <= 7; j++) { const t = lerp(.97, .02, j / 7), v = S(a * (1 - t), t); p.push([v[0], v[1] + (j === 7 ? .09 : 0), v[2]]); } this.ridge(p, .24, .25);
    });
    const t = f(1) - .1;
    this.post(0, 0, [[t - .25, .5], [t + .08, .46, 1.2], [t + .1, .3], [t + .2, .22], [t + .34, .36, 1.4], [t + .52, .34, 1.2], [t + .6, .16], [t + .7, .25, 1.4], [t + .86, .2], [t + .92, .08], [t + finial, .02, 1.5]], 10, mul(C.ridge, 1.4));
    return t + finial;
  }
  // Stone faced wall between two plan points: coursed blocks over dark joints.
  ashlar(a, b, y0, y1, { rows = 3, len = 1.1, col = C.stone, rough = .02, gap = .012, out = .03 } = {}) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz, nz = ux, P = (s, y, o) => [a[0] + ux * s + nx * o, y, a[1] + uz * s + nz * o];
    this.face([P(0, y0, 0), P(L, y0, 0), P(L, y1, 0), P(0, y1, 0)], mul(col, .42));
    const h = (y1 - y0) / rows;
    for (let j = 0; j < rows; j++) for (let s = -(j % 2) * len * .5; s < L - .02;) {
      const e = Math.min(L, s + len * (.75 + this.r() * .5)), q = Math.max(0, s), w = () => (this.r() - .5) * 2 * rough, g = gap, c = this.v(col, .14);
      if (e - q > .06) this.face([P(q + g, y0 + j * h + g + w(), out), P(e - g, y0 + j * h + g + w(), out), P(e - g, y0 + (j + 1) * h - g + w(), out), P(q + g, y0 + (j + 1) * h - g + w(), out)], [mul(c, .82), mul(c, .82), c, c]);
      s = e;
    }
  }
  // Rectangular stone terrace with kerb, buried to y0.
  terrace(x0, x1, z0, z1, y0, y1, { rows = 3, len = 1.1, col = C.stone, top = C.gravel, kerb = .32, sides = 'nsew' } = {}) {
    const W = { s: [[x0, z1], [x1, z1]], e: [[x1, z1], [x1, z0]], n: [[x1, z0], [x0, z0]], w: [[x0, z0], [x0, z1]] };
    for (const s of sides) this.ashlar(...W[s], y0, y1 - .14, { rows, len, col });
    this.box(x0 - .08, x1 + .08, y1 - .14, y1, z0 - .08, z1 + .08, mul(col, 1.12), { skip: 'bt' });
    const k = kerb, X0 = x0 - .08, X1 = x1 + .08, Z0 = z0 - .08, Z1 = z1 + .08, c = mul(col, 1.2), f = (a, b, d, e) => this.face([[a, y1, e], [b, y1, e], [b, y1, d], [a, y1, d]], this.v(c, .05));
    f(X0, X1, Z0, Z0 + k); f(X0, X1, Z1 - k, Z1); f(X0, X0 + k, Z0 + k, Z1 - k); f(X1 - k, X1, Z0 + k, Z1 - k);
    f(X0 + k, X1 - k, Z0 + k, Z1 - k); const u = this.b.buckets[0]; const n = u.color.length - 12; for (let i = 0; i < 12; i++) u.color[n + i] = top[i % 3];
  }
  // Steps descending toward +Z from (z, y1) to y0. cheeks: side stones.
  steps(x0, x1, z, y1, y0, n, { tread = .32, col = C.stone, cheek = .3 } = {}) {
    const h = (y1 - y0) / n; for (let i = 0; i < n; i++) this.box(x0, x1, y0 - .4, y1 - i * h, z + i * tread - .02, z + (i + 1) * tread, this.v(col, .1), { lo: .8, skip: 'bn' + (cheek ? 'ew' : '') });
    if (cheek) for (const [a, b] of [[x0 - cheek, x0], [x1, x1 + cheek]]) { const e = z + n * tread + .12, c = this.v(mul(col, 1.05), .05); this.face([[a, y1 + .08, z], [a, y0 + .16, e], [b, y0 + .16, e], [b, y1 + .08, z]], mul(c, 1.1)); this.face([[a, y0 - .4, e], [b, y0 - .4, e], [b, y0 + .16, e], [a, y0 + .16, e]], c); this.face([[b, y0 - .4, e], [b, y0 - .4, z], [b, y1 + .08, z], [b, y0 + .16, e]], c); this.face([[a, y0 - .4, z], [a, y0 - .4, e], [a, y0 + .16, e], [a, y1 + .08, z]], c); }
  }
  // Bracket cluster above a post, projecting toward local +Z.
  bracket(x, y, z, ry, tiers = 2, k = 1) {
    if (this.eco) return this.at(x, y, z, ry, () => { this.box(-.38 * k, .38 * k, .06 * k, .24 * k, -.02, .1 * k, C.jade, { lo: .5, skip: 'tn' }); const a = [-.07 * k, 0, 0], b = [-.07 * k, .1 * k, .5 * k], c = [-.07 * k, .32 * k, .62 * k], d = [-.07 * k, .4 * k, 0], m = q => [-q[0], q[1], q[2]]; this.face([a, b, c, d], C.jade); this.face([a, b, c, d].map(m).reverse(), C.jade); this.face([b, m(b), m(c), c], C.cream); this.face([a, m(a), m(b), b], C.redDark); });
    this.at(x, y, z, ry, () => {
      this.box(-.17 * k, .17 * k, 0, .15 * k, -.17 * k, .17 * k, C.ochre, { lo: .6, skip: 'tn' });
      for (let i = 0; i < tiers; i++) {
        const y0 = (.15 + i * .24) * k, w = (.42 + i * .13) * k, o = (.3 + i * .27) * k, c = i % 2 ? C.jadeLight : C.jade;
        this.box(-w, w, y0, y0 + .14 * k, -.07 * k, .07 * k, c, { lo: .5, skip: 'tn' });
        this.face([[-.06 * k, y0, 0], [-.06 * k, y0 + .02, o], [-.06 * k, y0 + .2 * k, o + .16 * k], [-.06 * k, y0 + .2 * k, 0]], mul(C.jade, .8)); this.face([[.06 * k, y0 + .02, o], [.06 * k, y0, 0], [.06 * k, y0 + .2 * k, 0], [.06 * k, y0 + .2 * k, o + .16 * k]], mul(C.jade, .8));
        this.face([[-.06 * k, y0 + .02, o], [.06 * k, y0 + .02, o], [.06 * k, y0 + .2 * k, o + .16 * k], [-.06 * k, y0 + .2 * k, o + .16 * k]], C.cream);
        if (tiers > 1) this.box(-w * .8, w * .8, y0 + .14 * k, y0 + .25 * k, o - .05, o + .06, C.ochre, { lo: .6, skip: 'tn' });
      }
    });
  }
  // One lattice door leaf in the XY plane facing +Z.
  leaf(x0, x1, y0, y1, z, { n = 4, m = 5, flower = false, panel = .3, frame = C.jade, lit = true } = {}) {
    const f = .07, ym = y0 + (y1 - y0) * panel;
    if (this.eco) {
      const R = (a, b, c, d, o, q, g) => this.face([[a, c, z + o], [b, c, z + o], [b, d, z + o], [a, d, z + o]], q, { glow: g }); if (panel > .1) { R(x0, x1, y0, ym, .02, frame); R(x0 + .1, x1 - .1, y0 + .1, ym - .08, .04, C.ochre); }
      R(x0, x1, ym, y1, .015, C.paper, lit); R(x0, x0 + f, ym, y1, .04, frame); R(x1 - f, x1, ym, y1, .04, frame); R(x0 + f, x1 - f, y1 - f, y1, .04, frame); R(x0 + f, x1 - f, ym, ym + f, .04, frame);
      for (const t of [1 / 3, 2 / 3]) { R(lerp(x0, x1, t) - .015, lerp(x0, x1, t) + .015, ym + f, y1 - f, .035, mul(frame, .8)); R(x0 + f, x1 - f, lerp(ym, y1, t) - .015, lerp(ym, y1, t) + .015, .035, mul(frame, .8)); } return;
    }
    this.box(x0, x1, y0, ym, z, z + .05, frame, { lo: .7, skip: 'btn' }); this.box(x0 + .13, x1 - .13, y0 + .12, ym - .1, z + .05, z + .062, C.ochre, { skip: 'bnew' });
    this.face([[x0, ym, z + .015], [x1, ym, z + .015], [x1, y1, z + .015], [x0, y1, z + .015]], C.paper, { glow: lit });
    for (const [a, b, c, d] of [[x0, x0 + f, ym, y1], [x1 - f, x1, ym, y1], [x0 + f, x1 - f, y1 - f, y1], [x0 + f, x1 - f, ym, ym + f]]) this.box(a, b, c, d, z, z + .06, frame, { skip: 'btn' });
    const bar = (a, b, w) => this.beam(a, b, w, .03, flower ? C.ochre : mul(frame, .8), { end: false }), X0 = x0 + f, X1 = x1 - f, Y0 = ym + f, Y1 = y1 - f, zz = z + .035;
    if (flower) { const d = Math.max(X1 - X0, .3) * .62; for (let y = Y0; y < Y1 - .05; y += d) { const e = Math.min(y + d, Y1); this.face([[X0, y, zz], [X0 + .05, y, zz], [X1, e, zz], [X1 - .05, e, zz]], C.ochre); this.face([[X1 - .05, y, zz + .004], [X1, y, zz + .004], [X0 + .05, e, zz + .004], [X0, e, zz + .004]], C.brick); this.box((X0 + X1) / 2 - .06, (X0 + X1) / 2 + .06, (y + e) / 2 - .06, (y + e) / 2 + .06, zz, zz + .03, C.cream, { skip: 'btnew' }); } }
    else { for (let i = 1; i < n; i++) { const x = lerp(X0, X1, i / n); this.face([[x - .012, Y0, zz], [x + .012, Y0, zz], [x + .012, Y1, zz], [x - .012, Y1, zz]], mul(frame, .8)); } for (let i = 1; i < m; i++) { const y = lerp(Y0, Y1, i / m); this.face([[X0, y - .012, zz], [X1, y - .012, zz], [X1, y + .012, zz], [X0, y + .012, zz]], mul(frame, .8)); } }
  }
  // Complete timber hall. xs, zs: post grid lines. Openings per side: 'door' | 'flower' | 'wall' | 'open' | 'board' | 'win'.
  hall({ xs, zs, y = 0, h = 3, post = .19, sides = {}, tiers = 2, bk = 1, mid = 1, roof, leaves = 3, plaque = 0, base = true, wallCol = C.plaster, n = 10 }) {
    const [x0, x1, z0, z1] = [xs[0], xs.at(-1), zs[0], zs.at(-1)], top = y + h, S = { front: 'door', back: 'wall', left: 'wall', right: 'wall', ...sides };
    const P = []; for (const x of xs) for (const z of zs) if (x === x0 || x === x1 || z === z0 || z === z1) P.push([x, z]);
    for (const [x, z] of P) if (this.eco) { if (base) this.box(x - post * 1.4, x + post * 1.4, y - .05, y + .12, z - post * 1.4, z + post * 1.4, C.stone, { skip: 'b' }); this.post(x, z, [[y + (base ? .1 : 0), post, .8], [top, post * .9, .75]], 6, C.red); } else { if (base) this.post(x, z, [[y - .05, post * 1.9, .8], [y + .12, post * 1.6, 1.1]], 7, C.stone, { cap: true, wob: .16 }); this.post(x, z, [[y + (base ? .1 : 0), post * .98, .75], [y + h * .35, post * 1.06], [top - .5, post * .92], [top - .45, post * .92, .6], [top, post * .88, .5]], n, C.red); }
    const runs = [['front', xs, z1, 0], ['back', [...xs].reverse().map(v => -v), -z0, Math.PI], ['right', [...zs].reverse().map(v => -v), x1, Math.PI / 2], ['left', zs, -x0, -Math.PI / 2]];
    for (const [name, us, d, ry] of runs) this.at(0, 0, 0, ry, () => {
      const a = us[0], b = us.at(-1), kind = S[name];
      const sk = this.eco && kind !== 'open' ? 'nt' : 'n'; this.box(a - .3, b + .3, top - .34, top - .02, d - .11, d + .11, C.jade, { lo: .55, skip: sk }); this.box(a - .38, b + .38, top, top + .16, d - .2, d + .2, C.red, { lo: .6, skip: sk });
      for (let i = 0; i < us.length - 1; i++) {
        const u0 = us[i] + post * .8, u1 = us[i + 1] - post * .8, w = u1 - u0, k = Array.isArray(kind) ? kind[i] : kind, t = top - .36;
        // painted ends of the tie beam
        if (!this.eco || i % 2 === 0) for (const [p, q] of [[us[i] + .24, us[i] + .24 + w * .16], [us[i + 1] - .24 - w * .16, us[i + 1] - .24]]) { this.face([[p, top - .3, d + .118], [q, top - .3, d + .118], [q, top - .06, d + .118], [p, top - .06, d + .118]], C.ochre); if (!this.eco) this.face([[p + .05, top - .25, d + .126], [q - .05, top - .25, d + .126], [q - .05, top - .11, d + .126], [p + .05, top - .11, d + .126]], C.blue); }
        if (k === 'open' || !k) continue;
        if (k === 'wall') { this.box(u0 - .05, u1 + .05, y, t, d - .07, d + .03, wallCol, { lo: .72, hi: .55, skip: 'btnew' }); if (this.eco) { this.box(u0, u1, y + h * .42, y + h * .42 + .16, d + .03, d + .05, C.red, { skip: 'nbewt' }); continue; } this.box(u0, u1, y + h * .42, y + h * .42 + .16, d + .03, d + .08, C.red, { skip: 'nbew' }); this.box((u0 + u1) / 2 - .07, (u0 + u1) / 2 + .07, y, t, d + .03, d + .075, C.red, { skip: 'ntb' }); }
        else if (k === 'board') { const m = Math.max(this.eco ? 2 : 3, Math.round(w / (this.eco ? 1.1 : .36))); for (let j = 0; j < m; j++) this.box(u0 + w * j / m + .01, u0 + w * (j + 1) / m - .01, y, t, d - .04, d + (j % 2 ? .02 : .04), this.v(C.woodOld, .2), { lo: .7, hi: .6, skip: 'btn' }); }
        else { const door = k !== 'win', f = k === 'flower', m = typeof leaves === 'function' ? leaves(i, name) : leaves, yb = door ? y + .22 : y + .85, yt = Math.min(t - .06, y + 2.55); this.box(u0, u1, y, yb, d - .08, d + .08, door ? C.red : wallCol, { lo: .6, skip: this.eco ? 'nbew' : 'nb' }); this.box(u0, u1, yt, t, d - .06, d + .04, C.redDark, { hi: .5, skip: this.eco ? 'ntbew' : 'ntb' }); if (t - yt > .5) this.box(u0 + .1, u1 - .1, yt + .12, t - .08, d + .04, d + .05, C.jade, { hi: .5, skip: 'nbtew' }); for (let j = 0; j < m; j++) this.leaf(u0 + w * j / m + .015, u0 + w * (j + 1) / m - .015, yb, yt, d - .02, { flower: f, panel: door ? .28 : .02 }); }
      }
      for (let i = 0; i < us.length - 1; i++) for (let j = 0, q = roof.rear && name !== 'front' ? 0 : mid; j < (tiers && !(roof.rear && name === 'back') ? 1 + q : 0); j++) { const u = lerp(us[i], us[i + 1], j / (1 + q)); if (i || j) this.bracket(u, top + .16, d + .06, 0, tiers, bk); }
      if (tiers) this.box(a, b, top + .16, roof.plate + .05, d - .09, d + .02, C.lime, { lo: .55, hi: .3, skip: 'nbtew' }); else this.box(a, b, top + .16, roof.plate + .05, d - .09, d + .05, C.red, { hi: .4, skip: 'nbtew' });
    });
    if (tiers) for (const [x, z, r] of [[x0, z0, -.75], [x1, z0, .75], [x1, z1, .25], [x0, z1, -.25]]) this.bracket(x, top + .16, z, r * Math.PI, tiers, bk * 1.05);
    if (plaque) this.plaque(0, roof.plate - .05, z1 + .55 + tiers * .15, plaque);
    return this.roof({ px: x1 + (roof.gable === 'matbae' ? 0 : .1), pz: z1 + .1, ...roof });
  }
  // Dark board with invented pale strokes: no real calligraphy is reproduced.
  plaque(x, y, z, w) {
    this.at(x, y, z, 0, () => { const h = w * .36; this.box(-w / 2, w / 2, -h / 2, h / 2, -.06, .02, C.jade, { skip: '' }); this.face([[-w * .45, -h * .38, .03], [w * .45, -h * .38, .03], [w * .45, h * .38, .03], [-w * .45, h * .38, .03]], C.black);
      for (let i = -1; i <= 1; i++) for (const [a, b, c, d] of [[[-.11, .11, .22, .27], [-.08, .08, .1, .14], [-.02, .02, -.02, .22], [-.12, .12, -.04, .01], [-.1, -.06, -.27, -.06], [.05, .09, -.27, -.02], [-.06, .05, -.18, -.14]], [[-.12, -.08, .1, .24], [-.12, -.08, -.24, 0], [-.04, .11, .2, .24], [-.04, 0, -.25, .24], [.07, .11, -.25, .24], [0, .07, .02, .06], [0, .07, -.16, -.12]], [[-.03, .02, .14, .27], [-.11, .11, .16, .2], [-.09, .09, .04, .08], [-.12, .12, -.08, -.04], [-.02, .02, -.26, -.04], [-.08, .08, -.17, -.13], [-.12, .12, -.28, -.24]]][i + 1]) this.face([[(i * .3 + a) * w, c * h, .04], [(i * .3 + b) * w, c * h, .04], [(i * .3 + b) * w, d * h, .04], [(i * .3 + a) * w, d * h, .04]], C.cream); });
  }
  // Faceted boulder or cliff lump.
  rock(x, y, z, rx, ry, rz, col = C.rock, seed = 0, rings = 4, seg = 8) {
    const P = (i, j) => { const a = (i % seg) / seg * Math.PI * 2 + j * .35, e = j / rings * Math.PI * .56, k = j === 0 ? 1 : .78 + .44 * hash(i % seg, j, seed + 1); return [x + Math.cos(a) * Math.sin(e) * rx * k, y + Math.cos(e) * ry * (.85 + .3 * hash(j ? i % seg : 0, j, seed + 2)), z + Math.sin(a) * Math.sin(e) * rz * k]; };
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1), s = q => mul(this.v(col, .07), .72 + .35 * Math.max(0, (q[1] - y) / ry)); if (j) this.face([a, b, c], [s(a), s(b), s(c)]); this.face([a, c, d], [s(a), s(c), s(d)]); }
  }
  // Red pine. dir: lean direction, lean: horizontal reach of the crown.
  pine(x, y, z, { h = 8, lean = 1.5, dir = 0, r = .24, pads = 9, spread = 2.6, seed = 1, sink = .6 } = {}) {
    const q = mulberry32(seed * 977 + 13), dx = Math.cos(dir), dz = Math.sin(dir), K = 9;
    const T = t => { const s = Math.sin(t * 5 + seed) * .22 * h / 8 * t, l = lean * (t ** 1.3); return [x + dx * l - dz * s, y - sink + (h + sink) * t * (1 - .06 * lean / h * t), z + dz * l + dx * s]; };
    const bark = (t, n, c) => mul(mix(c, [.42, .16, .07], Math.min(1, t * 1.3)), .7 + .3 * n[1] + .22 * hash(t * 40, n[0] * 9, seed));
    this.tube(Array.from({ length: K + 1 }, (_, i) => T(i / K * .97)), t => r * (1.25 - .95 * t) * (t < .08 ? 1.35 : 1), 7, C.bark, { shade: bark });
    for (let i = 0; i < pads; i++) {
      const t = lerp(.5, 1, (i + .6) / pads), a = i * 2.4 + seed, l = spread * (1.12 - .62 * t) * (.75 + q() * .5) * (i === pads - 1 ? .15 : 1), o = T(t * .96), e = [o[0] + Math.cos(a) * l + dx * lean * .12, o[1] + .25 + l * .1 * q(), o[2] + Math.sin(a) * l + dz * lean * .12];
      const m = o.map((v, k) => lerp(v, e[k], .5) + (k === 1 ? .16 : 0)); if (l > .5) this.tube([o, m, e], s => r * .36 * (1.1 - s * .75), 4, mul(C.bark, 1.2), { cap: false });
      this.foliage(e[0], e[1] + .1, e[2], spread * (.44 + .2 * q()), .34 + .14 * q(), seed * 31 + i);
    }
  }
  // Flat cloud of needles: a low dome with a ragged rim and upright tufts.
  foliage(x, y, z, r, h, seed) {
    const n = 11, k = j => .72 + .5 * hash(j % n, 7, seed), col = mul(C.pine, .8 + .5 * hash(seed, 3)), R = (j, f, up) => { const a = (j % n) / n * Math.PI * 2 + seed; return [x + Math.cos(a) * r * f * k(j), y + up, z + Math.sin(a) * r * f * k(j)]; };
    const ap = [x, y + h, z], under = mul(col, .7), sun = mul(col, 1.75);
    for (let j = 0; j < n; j++) {
      const a = R(j, .55, h * (.6 + .35 * hash(j, 1, seed))), b = R(j + 1, .55, h * (.6 + .35 * hash((j + 1) % n, 1, seed))), c = R(j + 1, 1, -.02), d = R(j, 1, -.02);
      this.face([ap, b, a], [sun, sun, sun]); this.face([a, b, c, d], [sun, sun, mul(col, .8), mul(col, .8)]); this.face([d, c, [x, y - h * .25, z]], [mul(col, .75), mul(col, .75), under], { n: [d[0] - x, .25 * r, d[2] - z] });
      const g = (j + .5) / n * Math.PI * 2 + seed, w = .2 * r, f = .82 + .4 * hash(j, 5, seed), px = x + Math.cos(g) * r * f, pz = z + Math.sin(g) * r * f; this.face([[px * .94 + x * .06 - Math.sin(g) * w, y + .02, pz * .94 + z * .06 + Math.cos(g) * w], [px * .94 + x * .06 + Math.sin(g) * w, y + .02, pz * .94 + z * .06 - Math.cos(g) * w], [px + Math.cos(g) * .22 * r, y + .16, pz + Math.sin(g) * .22 * r]], [col, col, sun], { n: [Math.cos(g) * .4, 1, Math.sin(g) * .4] });
      const v = R(j, .35 + .4 * hash(j, 9, seed), h * .55), e = .13 * r; this.face([[v[0] - e, v[1], v[2]], [v[0] + e, v[1], v[2] + e * .6], [v[0], v[1] + h * .75, v[2]]], [col, col, sun], { n: [.2, 1, .2] });
    }
  }
  // Ground pad with a ragged rock and turf slope down to the terrain. T(x,z): terrain height relative to the model.
  skirt(cx, cz, rad, T, { out = 5, n = 40, top = C.soil, rockCol = C.rock, seed = 1, rings = 5, deep = 1, rockAt = .7, y = 0, jag = .5, cap = true } = {}) {
    const P = [], K = [];
    for (let j = 0; j <= rings; j++) { P.push([]); K.push([]); for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, r0 = typeof rad === 'function' ? rad(a) : rad, s = j / rings, R = r0 + out * s * (.75 + .5 * hash(i, 11, seed)), px = cx + Math.cos(a) * R, pz = cz + Math.sin(a) * R, g = T(px, pz) - deep, drop = y - T(cx + Math.cos(a) * r0, cz + Math.sin(a) * r0);
      const steep = drop > 1 ? s ** .75 : s, w = j && j < rings ? jag * noise(px * .9, pz * .9, seed) * Math.min(1, Math.max(.15, drop / 3)) : 0, py = j ? Math.min(y + (drop < 0 ? 1.2 : -.04) + w * .3, lerp(y, g, steep) + w) : y - .02;
      P[j].push([px, j === rings ? g : py, pz]); const st = Math.min(1, Math.max(0, drop / 2.2)) * rockAt; K[j].push(mul(mix(j ? C.grass : top, rockCol, j ? st * (.6 + .5 * hash(i, j, seed)) : .15), .8 + .4 * hash(i, j, seed + 4)));
    } }
    if (cap) for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.face([[cx, y - .02, cz], P[0][j], P[0][i]], [top, K[0][j], K[0][i]], { n: [0, 1, 0] }); }
    for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; const [a, b, c, d] = [P[j][i], P[j][k], P[j + 1][k], P[j + 1][i]], [A, B, D, E] = [K[j][i], K[j][k], K[j + 1][k], K[j + 1][i]]; if ((i + j) % 2) { this.face([a, b, c], [A, B, D]); this.face([a, c, d], [A, D, E]); } else { this.face([a, b, d], [A, B, E]); this.face([b, c, d], [B, D, E]); } }
  }
  lantern(x, y, z, s = 1) { this.box(x - .12 * s, x + .12 * s, y - .34 * s, y, z - .12 * s, z + .12 * s, C.paper, { glow: true, skip: '' }); this.box(x - .15 * s, x + .15 * s, y, y + .05, z - .15 * s, z + .15 * s, C.black, { skip: '' }); }
  count() { return this.b.buckets.map(k => k.idx.length / 3); }
  async save(id) { const r = await exportHeritageGlb(this.b, { prefix: id.replaceAll('-', '_'), outPath: path.join(ROOT, 'public/models/heroes', id + '.glb') }); console.log(id, r.triangles, 'triangles', 'y', r.minY.toFixed(2), r.maxY.toFixed(2), r.spanX.toFixed(1) + ' x ' + r.spanZ.toFixed(1)); }
}

export const isMain = url => process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(url);

// Low railing between two plan points: sill, pierced apron, curved uprights and a round handrail.
export function railing(k, a, b, y, { h = .62, step = .62, col = C.red } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  k.at(a[0], y, a[1], ry, () => {
    k.box(0, L, 0, .08, -.05, .05, col, { skip: 'b' }); k.box(0, L, .25, .3, -.035, .035, col, { skip: '' }); k.box(0, L, .08, .25, -.015, .015, C.jade, { skip: 'btew' });
    k.tube([[-.08, h, 0], [L + .08, h, 0]], .045, 6, col); const n = Math.max(1, Math.round(L / step));
    for (let i = 0; i <= n; i++) { const x = L * i / n; k.beam([x, .02, 0], [x, h - .02, 0], .06, .06, i % 2 ? C.jade : col, { end: false, top: true }); if (i < n) k.box(x + L / n * .32, x + L / n * .68, .13, .2, -.022, .022, C.cream, { skip: 'btew' }); }
  });
}

// Six sided pavilion shared by Uisangdae and Hajodae. pr: post ring, er: eave ring.
// Projecting balcony rail: a narrow ledge, a slotted red board and pale carved stays leaning outward to the hand rail.
function flared(k, a, m, y) {
  const w = z => a * z / m, o = m + .42, e = m + .62;
  k.face([[-w(m), y, m], [w(m), y, m], [w(o), y, o], [-w(o), y, o]].reverse(), C.wood, { n: [0, 1, 0] });
  k.box(-w(o), w(o), y - .16, y + .3, o - .04, o, C.red, { lo: .7, skip: 'ew' }); k.face([[-w(m), y - .2, m], [w(m), y - .2, m], [w(o), y - .16, o], [-w(o), y - .16, o]], mul(C.redDark, .8), { n: [0, -1, 0] });
  for (let i = 0; i < 7; i++) { const u = -1 + 2 * (i + .5) / 7, p = u * w(o), q = u * w(e); k.face([[p - .11, y + .06, o + .005], [p + .11, y + .06, o + .005], [p + .11, y + .17, o + .005], [p - .11, y + .17, o + .005]], C.jade); if (i < 6) { const v = u + 1 / 7, r = v * w(o), t = v * w(e); k.beam([r, y - .2, o + .03], [t, y + .84, e], .1, .09, C.cream, { end: false, top: true }); k.beam([r, y + .1, o + .1], [t * .995, y + .55, e - .04], .055, .1, C.jadeLight, { end: false }); } void p; void q; }
  k.tube([[-w(e) - .06, y + .9, e], [w(e) + .06, y + .9, e]], .05, 6, C.red);
}
export function hexPavilion(k, { pr = 3.25, er = 4.75, floor = .5, h = 2.95, roofH = 2.05, plaque = 1.3, open = [0], stoneR = 4.1, stilt = 0, finial = 1.1 } = {}) {
  const V = (r, i) => [Math.cos(i * Math.PI / 3) * r, Math.sin(i * Math.PI / 3) * r];
  for (let i = 0; i < 6; i++) { const a = V(stoneR, i + 1), b = V(stoneR, i); k.ashlar(a, b, -.9, .16, { rows: 3, len: .95 }); k.face([[0, .16, 0], [a[0], .16, a[1]], [b[0], .16, b[1]]], k.v(C.stone, .1), { n: [0, 1, 0] }); }
  const top = floor + h;
  for (let i = 0; i < 6; i++) {
    const [x, z] = V(pr, i), [x1, z1] = V(pr, i + 1);
    if (stilt) { // square granite legs under the timber posts, painted collars at their heads
      k.at(x, 0, z, -(i * Math.PI / 3), () => k.box(-.27, .27, .1, stilt, -.27, .27, k.v(mul(C.stone, 1.05), .06), { lo: .85 }));
      k.post(x, z, [[stilt, .19, .75], [top - .75, .175]], 10, C.red); k.post(x, z, [[top - .75, .185], [top - .7, .185, 1.6], [top - .4, .185, 2.2], [top - .1, .185, .8], [top, .18, .6]], 10, C.jadeLight);
    } else { k.post(x, z, [[.1, .33, .8], [.3, .3], [.36, .22, 1.15]], 8, C.stone, { cap: true }); k.post(x, z, [[.34, .165, .8], [floor + h * .4, .175], [top - .48, .155], [top - .44, .155, .55], [top, .15, .5]], 12, C.red); }
    const g = (i + .5) * Math.PI / 3, ry = Math.PI / 2 - g, m = pr * Math.cos(Math.PI / 6), a = pr * .5;
    k.at(0, 0, 0, ry, () => {
      k.box(-a, a, floor - .22, floor - .02, m - .09, m + .09, C.red, { lo: .6, skip: 'nb' });
      const n = 9; for (let j = 0; j < n; j++) { const p = -a + 2 * a * j / n, q = p + 2 * a / n - .015, c = k.v(C.wood, .2); k.face([[p, floor, m], [q, floor, m], [q * .02, floor, 0], [p * .02, floor, 0]], c, { n: [0, 1, 0] }); }
      k.box(-a, a, top - .32, top - .04, m - .09, m + .09, C.jade, { lo: .55, skip: '' }); k.box(-a - .12, a + .12, top, top + .13, m - .16, m + .16, C.red, { lo: .6, skip: 'b' });
      for (const s of [-1, 1]) { k.face([[s * a * .8 - .2, top - .28, m + .1], [s * a * .8 + .2, top - .28, m + .1], [s * a * .8 + .2, top - .08, m + .1], [s * a * .8 - .2, top - .08, m + .1]], C.ochre); k.face([[s * a * .8 - .13, top - .24, m + .11], [s * a * .8 + .13, top - .24, m + .11], [s * a * .8 + .13, top - .12, m + .11], [s * a * .8 - .13, top - .12, m + .11]], C.blue);
        // carved brace under the tie beam
        k.face([[s * (a - .12), top - .32, m], [s * (a - .12), top - .78, m], [s * (a - .62), top - .32, m]], C.jadeLight); k.face([[s * (a - .12), top - .32, m - .05], [s * (a - .62), top - .32, m - .05], [s * (a - .12), top - .78, m - .05]], C.jade); }
      for (const u of [-.34, .34]) k.bracket(u * 2 * a * .5, top + .13, m, 0, 1, .8);
      k.box(-a, a, top + .13, top + .62, m - .05, m + .03, C.lime, { lo: .6, hi: .35, skip: 'btew' });
      // coffered ceiling
      k.face([[-a, top + .5, m], [0, top + .72, 0], [a, top + .5, m]], [C.jade, C.ochre, C.jade], { n: [0, -1, 0] });
      if (stilt) {
        k.box(-a, a, stilt + .02, floor - .22, m - .06, m + .06, mul(C.red, .8), { lo: .7, skip: 'ew' });
        if (open.includes(i)) k.steps(-1.02, 1.02, m + .1, floor, .16, 6, { cheek: 0, tread: .31 }); else flared(k, a, m, floor);
      } else if (!open.includes(i)) railing(k, [-a + .12, m], [a - .12, m], floor);
      else k.steps(-.75, .75, m + .08, floor, .16, 2, { cheek: 0, tread: .3 });
    });
    k.bracket(x, top + .13, z, ry + Math.PI / 6, 2, .85);
    void x1; void z1;
  }
  if (plaque) k.at(0, 0, 0, 0, () => k.plaque(0, top + .32, pr * Math.cos(Math.PI / 6) + .42, plaque));
  k.lantern(0, top + .32, 0, 1.2);
  return k.polyRoof({ n: 6, r: er, y: top + .62, H: roofH, pr: pr + .12, plate: top + .7, finial });
}

// Free standing wall with a small tile roof between two plan points. face: 'rubble' | 'ashlar' | 'wonjang' (tile courses with round stones).
export function capWall(k, a, b, y0, y1, { th = .5, len = .62, rows = 4, inner = 'rubble', outer = 'rubble', cap = true, col = C.rock, buried = 1.2, ends = true, pitch = .34, space = 1.15, seg = 8 } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), h = y1 - y0;
  k.at(a[0], 0, a[1], ry, () => {
    for (const s of [1, -1]) k.at(s > 0 ? 0 : L, 0, 0, s > 0 ? 0 : Math.PI, () => {
      const kind = s > 0 ? inner : outer, z = th / 2;
      if (kind === 'wonjang') {
        k.ashlar([0, z], [L, z], y0 - buried, y0 + h * .22, { rows: 2, len: 1.2, col: C.stone });
        const lo = y0 + h * .22, n = Math.round((y1 - lo) / .2); k.face([[0, lo, z], [L, lo, z], [L, y1, z], [0, y1, z]], mul(C.brick, .95));
        for (let i = 0; i < n; i++) { const y = lo + (y1 - lo) * (i + .25) / n; k.box(0, L, y, y + .07, z, z + .03, k.v(i % 2 ? C.lime : [.3, .2, .14], .08), { skip: 'bewn' }); }
        const m = Math.max(1, Math.round(L / space)), R = Math.max(2, Math.round((y1 - lo) / (space * .54))); for (let r = 0; r < R; r++) for (let i = 0; i < m; i++) { const x = L * (i + .5) / m, y = lo + (y1 - lo) * (r + .5) / R, q = .155; k.face(Array.from({ length: seg }, (_, j) => [x + Math.cos(j * Math.PI * 2 / seg) * q, y + Math.sin(j * Math.PI * 2 / seg) * q, z + .055]), k.v(mul(C.stone, 1.35), .08)); }
      } else k.ashlar([0, z], [L, z], y0 - buried, y1, { rows, len, col, rough: kind === 'rubble' ? .05 : .01, gap: .025, out: .035 });
    });
    if (ends) for (const s of [0, 1]) k.at(s ? L : 0, 0, 0, s ? Math.PI / 2 : -Math.PI / 2, () => k.face([[-th / 2, y0 - buried, 0], [th / 2, y0 - buried, 0], [th / 2, y1, 0], [-th / 2, y1, 0]], col));
    if (cap) { const w = th / 2 + .22, n = Math.max(2, Math.round(L / pitch)); for (let i = 0; i < n; i++) { const x = L * i / n, e = L * (i + 1) / n, m = (x + e) / 2, c = k.v(C.tile, .2); for (const s of [1, -1]) for (const [p, q, u, v] of [[x, m, .55, 1.35], [m, e, 1.35, .55]]) { const up = t => t > 1 ? .05 : 0, Q = [[p, y1 + .02 + up(u), s * w], [q, y1 + .02 + up(v), s * w], [q, y1 + .3, 0], [p, y1 + .3, 0]], K = [u, v, v, u].map(t => mul(c, t)); s > 0 ? k.face(Q, K) : k.face(Q.reverse(), K.reverse()); } } k.box(-.02, L + .02, y1 - .06, y1 + .03, -w + .03, w - .03, mul(C.lime, .6), { skip: 't' }); k.ridge([[0, y1 + .26, 0], [L, y1 + .26, 0]], .2, .18); }
  });
}

// Stone pagoda. tiers: [body half width, body height, roof half width, roof height] from the bottom.
export function pagoda(k, base, tiers, { steps = 3, lift = .1, col = mul(C.stone, .98), finial = true, lotus = true } = {}) {
  let y = 0; for (const [r, h, inset = 0] of base) { k.box(-r, r, y, y + h, -r, r, k.v(col, .06), { lo: .8, skip: 'b' }); if (inset) for (const s of [0, 1, 2, 3]) k.at(0, 0, 0, s * Math.PI / 2, () => { if (lotus) for (let i = 0; i < 6; i++) { const x = -r + (i + .5) * r / 3; k.face([[x - r / 7, y + h * .15, r + .008], [x + r / 7, y + h * .15, r + .008], [x + r / 9, y + h * .75, r + .02], [x, y + h * .92, r + .02], [x - r / 9, y + h * .75, r + .02]], mul(col, 1.25)); } }); y += h; }
  for (const [w, h, R, rh] of tiers) {
    k.box(-w * 1.12, w * 1.12, y, y + .07, -w * 1.12, w * 1.12, mul(col, .85), { skip: 'b' }); y += .07; k.box(-w, w, y, y + h, -w, w, k.v(col, .08), { lo: .85, hi: .7, skip: 'bt' }); y += h;
    for (let i = 0; i < steps; i++) { const q = w + (R - w) * (i + 1) / (steps + 1) * .8; k.box(-q, q, y, y + rh * .16, -q, q, mul(col, .62 + i * .08), { skip: 't' }); y += rh * .16; }
    const e = rh * .16, t = y + rh * .62, W = w * 1.12;
    for (const s of [0, 1, 2, 3]) k.at(0, 0, 0, s * Math.PI / 2, () => { const c = k.v(col, .07), A = [-R, y + lift, R], B = [0, y, R], D = [R, y + lift, R], up = q => [q[0], q[1] + e, q[2]]; k.face([[-R * .7, y, 0], B, A], mul(c, .5), { n: [0, -1, .2] }); k.face([[R * .7, y, 0], D, B], mul(c, .5), { n: [0, -1, .2] }); k.face([A, B, up(B), up(A)], mul(c, .95)); k.face([B, D, up(D), up(B)], mul(c, .95)); k.face([up(A), up(B), [0, t, W], [-W, t, W]], mul(c, 1.12)); k.face([up(B), up(D), [W, t, W], [0, t, W]], mul(c, 1.12)); });
    y = t - .01; k.face([[-W, y, W], [W, y, W], [W, y, -W], [-W, y, -W]], mul(col, 1.1));
  }
  const g = [.045, .06, .05]; if (finial) { k.box(-.26, .26, y, y + .2, -.26, .26, col, { skip: 'b' }); y += .2; k.post(0, 0, [[y, .2], [y + .1, .24, 1.3], [y + .22, .16], [y + .26, .3, 1.4], [y + .33, .3], [y + .35, .14, .7], ...Array.from({ length: 6 }, (_, i) => [[y + .38 + i * .1, .24 - i * .028, 1.4], [y + .45 + i * .1, .2 - i * .026, .8]]).flat(), [y + 1.02, .1, 1.4], [y + 1.14, .11, 1.6], [y + 1.3, .01, 1.6]], k.eco ? 6 : 9, g); y += 1.3; }
  return y;
}

// Plain sign lettering from straight strokes, no typeface. Units: a 0..1 box per letter part, y up.
const O8 = Array.from({ length: 8 }, (_, i) => { const p = j => [.5 + .5 * Math.cos(j * Math.PI / 4 + Math.PI / 8), .5 + .5 * Math.sin(j * Math.PI / 4 + Math.PI / 8)]; return [...p(i), ...p(i + 1)]; });
const JA = { 0: [[0, 1, 1, 1], [1, 1, .9, 0]], 2: [[0, 1, 0, 0], [0, 0, 1, 0]], 3: [[0, 1, 1, 1], [0, 1, 0, 0], [0, 0, 1, 0]], 5: [[0, 1, 1, 1], [1, 1, 1, .5], [0, .5, 1, .5], [0, .5, 0, 0], [0, 0, 1, 0]], 6: [[0, 1, 1, 1], [0, 0, 1, 0], [0, 1, 0, 0], [1, 1, 1, 0]], 7: [[0, 1, 0, 0], [1, 1, 1, 0], [0, .5, 1, .5], [0, 0, 1, 0]], 9: [[.5, 1, 0, 0], [.5, .7, 1, 0]], 11: O8, 12: [[0, 1, 1, 1], [.5, 1, 0, 0], [.5, .7, 1, 0]], 14: [[.3, 1, .7, 1], [0, .75, 1, .75], [.5, .75, 0, 0], [.5, .5, 1, 0]], 15: [[0, 1, 1, 1], [1, 1, .9, 0], [0, .5, .95, .5]], 16: [[0, 1, 1, 1], [0, .5, 1, .5], [0, 0, 1, 0], [0, 1, 0, 0]], 17: [[0, 1, 1, 1], [0, 0, 1, 0], [.3, 1, .3, 0], [.7, 1, .7, 0]], 18: [[.3, 1, .7, 1], [0, .75, 1, .75], ...O8.map(q => [q[0] * .7 + .15, q[1] * .55, q[2] * .7 + .15, q[3] * .55])] };
const MO = { 0: [[.3, 0, .3, 1], [.3, .5, 1, .5]], 1: [[.65, 0, .65, 1], [.1, .1, .1, .9], [.1, .5, .65, .5]], 2: [[.3, 0, .3, 1], [.3, .35, 1, .35], [.3, .65, 1, .65]], 4: [[.7, 0, .7, 1], [0, .5, .7, .5]], 5: [[.8, 0, .8, 1], [.4, .05, .4, .95], [0, .5, .4, .5]], 20: [[.5, 0, .5, 1]], 8: [[0, .1, 1, .1], [.5, .1, .5, 1]], 13: [[0, .9, 1, .9], [.5, .9, .5, 0]], 18: [[0, .5, 1, .5]] };
const JONG = { 1: 0, 4: 2, 8: 5, 16: 6, 17: 7, 19: 9, 21: 11 };
export function letters(k, text, x, y, z, size, col = C.white, { glow = true, w = .1 } = {}) {
  [...text].forEach((ch, i) => {
    const c = ch.codePointAt(0) - 0xac00; if (c < 0) return; const I = Math.floor(c / 588), V = Math.floor(c % 588 / 28), J = c % 28, hor = [8, 13, 18].includes(V), X = x + (i - (text.length - 1) / 2) * size * 1.12 - size / 2, up = J ? .42 : 0, H = 1 - up;
    const put = (L, a, b, c0, d) => { for (const [x0, y0, x1, y1] of L) { const p = [X + size * (a + x0 * b), y + size * (c0 + y0 * d)], q = [X + size * (a + x1 * b), y + size * (c0 + y1 * d)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / l * size * w / 2, (q[1] - p[1]) / l * size * w / 2]; k.face([[p[0] - u[0] + u[1], p[1] - u[1] - u[0], z], [q[0] + u[0] + u[1], q[1] + u[1] - u[0], z], [q[0] + u[0] - u[1], q[1] + u[1] + u[0], z], [p[0] - u[0] - u[1], p[1] - u[1] + u[0], z]], col, { glow, n: [0, 0, 1] }); } };
    if (hor) { put(JA[I] || [], .18, .64, up + H * .42, H * .5); put(MO[V], .02, .96, up + H * .02, H * .28); } else { put(JA[I] || [], .04, .5, up + H * .14, H * .74); put(MO[V] || [], .62, .36, up + H * .03, H * .94); }
    if (J) put(JA[JONG[J]] || [], .2, .62, .02, .32);
  });
}
// Glazed bay in the XY plane facing +Z: dark panes that light up at night, with mullions.
export function glazing(k, x0, x1, y0, y1, z, nx, ny, { frame = [.3, .31, .32], glass = [.05, .085, .1], bar = .06, depth = .08, lit = 1, seed = 1 } = {}) {
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = lerp(x0, x1, i / nx), b = lerp(x0, x1, (i + 1) / nx), c = lerp(y0, y1, j / ny), d = lerp(y0, y1, (j + 1) / ny), q = mul(glass, .7 + 1.1 * hash(i, j, seed)); k.face([[a, c, z], [b, c, z], [b, d, z], [a, d, z]], [q, q, mul(q, 1.8), mul(q, 1.8)], { glow: hash(i, j, seed + 9) < lit }); }
  for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx); k.box(x - bar / 2, x + bar / 2, y0, y1, z, z + depth, frame, { skip: 'btn' }); }
  for (let j = 0; j <= ny; j++) { const y = lerp(y0, y1, j / ny); k.box(x0, x1, y - bar / 2, y + bar / 2, z, z + depth * .8, frame, { skip: 'new' }); }
}

if (isMain(import.meta.url)) {
  const k = new Kit(41), ry = -1.167, base = 14.7, c = Math.cos(ry), s = Math.sin(ry);
  // Terrain plane fitted to the elevation tile, in model axes.
  const T = (x, z) => { const X = x * c + z * s, Z = -x * s + z * c; return 12.2 - .245 * X + .225 * Z - base; };
  hexPavilion(k, { open: [1] });
  k.skirt(0, 0, a => 6.4 + .9 * noise(Math.cos(a) * 2, Math.sin(a) * 2, 5), T, { out: 7, n: 44, rings: 6, seed: 8, jag: 1.3, rockAt: 1, deep: 1.2 });
  const at = (deg, r) => { const a = deg * Math.PI / 180; return [Math.cos(a) * r, Math.sin(a) * r]; };
  // Stepped flat stones to the entrance and boulders around the seaward edge
  for (let i = 0; i < 4; i++) k.box(-.7 + .12 * (i % 2), .7, -.3, .04, 4.35 + i * .62, 4.85 + i * .62, k.v(C.stone, .15), { skip: 'b' });
  [[-150, 6.6, 1.5], [-118, 7.2, 1.9], [-92, 6.9, 1.6], [-64, 7.4, 2.1], [-34, 6.8, 1.5], [-8, 7, 1.2], [178, 6.6, 1.1], [-105, 9.6, 2.4], [-48, 9.8, 2.6], [-78, 10.6, 2.2], [-20, 9.6, 1.9], [-135, 9.4, 2.2]].forEach(([d, r, q], i) => { const [x, z] = at(d, r); k.rock(x, Math.min(-.35, T(x, z) * (r > 9 ? .62 : .1)) - .3, z, q, q * .8, q * .9, mul(C.rock, .85 + .3 * hash(i, 2)), i * 3); });
  // The pines lean out over the water beside the pavilion.
  const pine = (d, r, o) => { const [x, z] = at(d, r); k.pine(x, -.1, z, o); };
  pine(-158, 6.1, { h: 8.2, lean: 3.4, dir: -2.3, r: .3, pads: 11, spread: 3, seed: 3 });
  pine(-22, 6.3, { h: 7, lean: 3, dir: -.9, r: .26, pads: 10, spread: 2.7, seed: 7 });
  pine(8, 6.5, { h: 9.2, lean: 1.6, dir: .2, r: .27, pads: 10, spread: 2.5, seed: 12 });
  // Rope fence posts along the edge
  const F = []; for (let d = -165; d <= -15; d += 15) F.push(at(d, 5.55)); F.forEach(([x, z], i) => { k.box(x - .06, x + .06, -.2, .95, z - .06, z + .06, C.woodOld, { skip: 'b' }); if (i) for (const y of [.45, .82]) k.beam([F[i - 1][0], y, F[i - 1][1]], [x, y, z], .035, .035, C.woodOld, { end: false }); });
  console.log(k.count()); await k.save('yangyang-naksansa-uisangdae');
}
