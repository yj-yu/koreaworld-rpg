// Timber hall builder for the Wonju group: straight tile courses cut at the hips, rafters, brackets, lattice doors.
// Metres, +Y up, front +Z. Shares buckets with heritage-park-kit (0 matte, 2 glow).
import { createHeritageBuilder, exportHeritageGlb, hexToLinear, mulberry32 } from '../../lib/heritage-park-kit.mjs';

export const C = {
  tile: '#3b4046', tileHi: '#5b6167', ridge: '#2c3035', mortar: '#a9a69b',
  red: '#7c3226', redDark: '#4f2119', green: '#2f6656', greenHi: '#4f8f78', teal: '#2c5f74', ochre: '#b98a3f',
  timber: '#75523a', timberDark: '#4a3425', board: '#6b4a33', plaster: '#d9d0bd', paper: '#e6dcc0',
  stone: '#aaa498', stoneDark: '#827c71', stoneHi: '#c3bdb0', soffit: '#8d8168', earth: '#a7977b',
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const col = (h, f = 1) => { const c = hexToLinear(h); return c.map(v => Math.min(1, v * f)); };

export class Kit {
  constructor({ seed = 1, emissive = [0.78, 0.55, 0.27], rough = 0.82 } = {}) {
    this.b = createHeritageBuilder({ seed, emissive, matteOpts: { rough, metal: 0 } });
    this.rng = mulberry32(seed); this.m = [0, 0, 0, 0];
  }
  at(x, z, ry = 0, y = 0) {
    const k = Object.create(this), [cx, cy, cz, r] = this.m, c = Math.cos(r), s = Math.sin(r);
    k.m = [cx + x * c + z * s, cy + y, cz - x * s + z * c, r + ry]; return k;
  }
  w(p) { const [cx, cy, cz, r] = this.m, c = Math.cos(r), s = Math.sin(r); return [cx + p[0] * c + p[2] * s, cy + p[1], cz - p[0] * s + p[2] * c]; }
  v(h, amt = 0.08) { return col(h, 1 - amt + this.rng() * amt * 2); }
  // polygon fan, counter clockwise from outside; c = colour or one colour per vertex; n = optional local normals
  poly(pts, c, bucket = 0, normals = null) {
    const bk = this.b.buckets[bucket], P = pts.map(p => this.w(p)), out = [];
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < P.length; i++) { const a = P[i], d = P[(i + 1) % P.length]; nx += (a[1] - d[1]) * (a[2] + d[2]); ny += (a[2] - d[2]) * (a[0] + d[0]); nz += (a[0] - d[0]) * (a[1] + d[1]); }
    const l = Math.hypot(nx, ny, nz); if (l < 1e-6) return; const fn = [nx / l, ny / l, nz / l];
    const o = bk.pos.length / 3, many = Array.isArray(c) && Array.isArray(c[0]);
    P.forEach((p, i) => {
      let n = fn; if (normals) { const r = this.m[3], q = normals[i], cs = Math.cos(r), s = Math.sin(r); n = [q[0] * cs + q[2] * s, q[1], -q[0] * s + q[2] * cs]; }
      bk.pos.push(...p); bk.norm.push(...n); bk.color.push(...(many ? c[i] : Array.isArray(c) ? c : col(c)));
    });
    for (let i = 1; i < P.length - 1; i++) {
      const a = P[0], d = P[i], e = P[i + 1], u = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], t = [e[0] - a[0], e[1] - a[1], e[2] - a[2]];
      if (Math.hypot(u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]) > 1e-6) bk.idx.push(o, o + i, o + i + 1);
    }
  }
  // skip: letters of faces to leave out (n s e w t b); bottom is off unless asked
  box(x0, x1, y0, y1, z0, z1, h, { skip = 'b', bucket = 0, amt = 0.06, low = 1 } = {}) {
    const c = Array.isArray(h) ? h : this.v(h, amt), d = c.map(v => v * low), g = [d, d, c, c], S = f => !skip.includes(f);
    if (S('s')) this.poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], g, bucket);
    if (S('n')) this.poly([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], g, bucket);
    if (S('e')) this.poly([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], g, bucket);
    if (S('w')) this.poly([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], g, bucket);
    if (S('t')) this.poly([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], c, bucket);
    if (S('b')) this.poly([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], d, bucket);
  }
  cyl(x, z, y0, y1, r0, r1, n, h, { cap = false, low = 1, bucket = 0 } = {}) {
    const c = Array.isArray(h) ? h : this.v(h, 0.05), d = c.map(v => v * low), P = [];
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; P.push([Math.sin(a), Math.cos(a)]); }
    for (let i = 0; i < n; i++) {
      const [a, e] = P[i], [f, g] = P[(i + 1) % n], k = (r0 - r1) / Math.max(0.01, y1 - y0), N = (u, w) => { const l = Math.hypot(1, k); return [u / l, k / l, w / l]; };
      this.poly([[x + a * r0, y0, z + e * r0], [x + f * r0, y0, z + g * r0], [x + f * r1, y1, z + g * r1], [x + a * r1, y1, z + e * r1]], [d, d, c, c], bucket, n > 5 ? [N(a, e), N(f, g), N(f, g), N(a, e)] : null);
    }
    if (cap) this.poly(P.map(([a, e]) => [x + a * r1, y1, z + e * r1]), c, bucket);
  }
  // rectangular member from p to q, w wide and h tall; ends: 'both' | 'q' | ''
  beam(p, q, w, h, c, { ends = 'q', top = true, under = true, back = true, endCol = null, bucket = 0 } = {}) {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(d[0], d[2]) || 1e-6, flat = l < 1e-3;
    const sx = flat ? w / 2 : -d[2] / l * w / 2, sz = flat ? 0 : d[0] / l * w / 2, U = flat ? [0, 0, h / 2] : [0, h / 2, 0];
    const at = (o, a, b) => [o[0] + sx * a + U[0] * b, o[1] + U[1] * b, o[2] + sz * a + U[2] * b];
    const cc = Array.isArray(c) ? c : this.v(c, 0.07), lo = cc.map(v => v * 0.7);
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [at(p, a, b), at(q, a, b)]);
    const f = flat ? -1 : 1, Q = (a, e, g, i, k) => this.poly(f > 0 ? [a, e, g, i] : [i, g, e, a], k, bucket);
    Q(P[1][0], P[1][1], P[2][1], P[2][0], [lo, lo, cc, cc].slice()); if (back) Q(P[0][1], P[0][0], P[3][0], P[3][1], [lo, lo, cc, cc]);
    if (under) Q(P[0][0], P[0][1], P[1][1], P[1][0], lo); if (top) Q(P[3][1], P[3][0], P[2][0], P[2][1], cc);
    const e = endCol ? (Array.isArray(endCol) ? endCol : col(endCol)) : cc;
    if (ends) Q(P[0][1], P[3][1], P[2][1], P[1][1], e); if (ends === 'both') Q(P[1][0], P[2][0], P[3][0], P[0][0], e);
  }
  // three sided rafter, open on top, tip closed
  spar(p, q, w, h, c, tip) {
    const d = [q[0] - p[0], q[2] - p[2]], l = Math.hypot(...d) || 1e-6, sx = -d[1] / l * w / 2, sz = d[0] / l * w / 2, cc = this.v(c, 0.1), lo = cc.map(v => v * 0.55);
    const L = o => [o[0] - sx, o[1] + h / 2, o[2] - sz], M = o => [o[0], o[1] - h / 2, o[2]], N = o => [o[0] + sx, o[1] + h / 2, o[2] + sz];
    this.poly([L(q), L(p), M(p), M(q)], [cc, cc, lo, lo]); this.poly([M(q), M(p), N(p), N(q)], [lo, lo, cc, cc]); this.poly([L(q), M(q), N(q)], col(tip));
  }
  async save(id) {
    const outPath = new URL(`../../../public/models/heroes/${id}.glb`, import.meta.url).pathname;
    const r = await exportHeritageGlb(this.b, { prefix: id.replace(/(^|-)(\w)/g, (_, a, c) => c.toUpperCase()), outPath });
    console.log(id, r.triangles, 'tris', 'y', r.minY.toFixed(2), r.maxY.toFixed(2)); return r;
  }
}

/** Giwa roof over eave half extents EX, EZ (ridge along x). kind 'paljak' | 'matbae'. Returns the eave height function. */
export function roof(k, { EX, EZ, eave, rise, kind = 'paljak', split = 0.42, lift = 0.35, pitch = 0.42, rows = 4, half = null, plate, wallX, wallZ, rafters = 0.5, double = false,
  lod = 0, relief = false, rafterCol = C.red, tip = C.greenHi, gable = C.board, plasterRidge = false, buried = false }) {
  const pal = kind === 'paljak', sg = pal ? split : 0, GX = pal ? EX - sg * EZ : EX, top = eave + rise;
  const prof = s => eave + rise * (0.62 * s + 0.38 * s * s);
  const lf = (u, s) => lift * Math.pow(Math.min(1, Math.abs(u)), 5) * Math.max(0, 1 - s / (pal ? 0.75 : 1.6));
  const yMain = (x, s) => prof(s) + lf(x / (pal ? Math.max(GX, EX - s * EZ) : EX), s), yEnd = (z, s) => prof(s) + lf(z / Math.max(0.1, EZ * (1 - s)), s);
  const dark = col(C.tile), hi = col(C.tileHi);
  const course = (P, a, m, c, ea, em, ec, j) => {
    const f = 0.86 + k.rng() * 0.26, d = dark.map(v => v * f), h = hi.map(v => v * f), n = j;
    const q = [P(a, 0, 0), P(c, 0, 0), P(c, sg || 0.4, 0)], u = q[1].map((v, t) => v - q[0][t]), w = q[2].map((v, t) => v - q[1][t]), lu = Math.hypot(...u) || 1;
    let nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const ln = Math.hypot(...nn) || 1; nn = nn.map(v => v / ln);
    const tilt = f => { const v = nn.map((b, t) => b + u[t] / lu * f), l = Math.hypot(...v); return v.map(b => b / l); }, NL = tilt(-0.75), NR = tilt(0.75);
    if (!relief) {
      // one strip per course, rounded by its normals
      for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; k.poly([P(a, ea * t0, 0), P(c, ec * t0, 0), P(c, ec * t1, 0), P(a, ea * t1, 0)], [d, h, h, d], 0, [NL, NR, NR, NL]); }
      const A = P(a, 0, 0), D = P(c, 0, 0), dn = 0.12; k.poly([[A[0], A[1] - dn, A[2]], [D[0], D[1] - dn, D[2]], D, A], [d.map(v => v * 0.6), d.map(v => v * 0.6), h, d]); return;
    }
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, r = 0.075;
      const A = P(a, ea * t0, 0), B = P(m, em * t0, r), D = P(c, ec * t0, 0), E = P(a, ea * t1, 0), F = P(m, em * t1, r), G = P(c, ec * t1, 0);
      k.poly([A, B, F, E], [d, h, h, d]); k.poly([B, D, G, F], [h, d, d, h]);
      if (!i) { const dn = 0.12, q = p => [p[0], p[1] - dn, p[2]]; lod ? k.poly([q(A), q(D), B], [mix(d, [0, 0, 0], 0.3), mix(d, [0, 0, 0], 0.3), h]) : k.poly([q(A), q(D), D, B, A], [mix(d, [0, 0, 0], 0.3), mix(d, [0, 0, 0], 0.3), d, h, d]); }
    }
  };
  const nx = Math.max(6, Math.round(2 * (pal ? EX : EX) / pitch)), nz = Math.max(4, Math.round(2 * EZ / pitch)), nr = Math.max(2, rows);
  for (const side of [1, -1]) {
    const P = (x, s, r) => [x * side, yMain(x, s) + r, side * EZ * (1 - s)];
    const end = x => !pal || Math.abs(x) <= GX ? 1 : Math.max(0, (EX - Math.abs(x)) / EZ);
    for (let i = 0; i < nx; i++) {
      const a = -EX + 2 * EX * i / nx, c = -EX + 2 * EX * (i + 1) / nx, m = (a + c) / 2, big = Math.abs(m) <= GX;
      course(P, a, m, c, big ? 1 : Math.min(sg, end(a)), big ? 1 : end(m), big ? 1 : Math.min(sg, end(c)), big ? nr : Math.max(1, Math.round(nr * end(m))));
    }
  }
  if (pal) for (const side of [1, -1]) {
    const P = (z, s, r) => [side * (EX - s * EZ), yEnd(z, s) + r, -z * side];
    const end = z => Math.min(sg, Math.max(0, (EZ - Math.abs(z)) / EZ));
    for (let i = 0; i < nz; i++) { const a = -EZ + 2 * EZ * i / nz, c = -EZ + 2 * EZ * (i + 1) / nz, m = (a + c) / 2; course(P, a, m, c, end(a), end(m), end(c), Math.max(1, Math.round(nr * end(m)))); }
  }
  // gables, barge boards and ridges
  const GW = GX - (pal ? 0.45 : 0.3), z0 = EZ * (1 - sg), ribs = col(gable);
  for (const side of [1, -1]) {
    const N = 6, edge = []; for (let i = 0; i <= N; i++) { const s = sg + (1 - sg) * i / N; edge.push([s, EZ * (1 - s)]); }
    const base = pal ? prof(sg) - 0.05 : prof(0) - 0.1, zb = pal ? z0 : Math.min(EZ, wallZ + 0.35);
    const Y = z => prof(1 - Math.abs(z) / EZ) - 0.12, nb = Math.max(6, Math.round(2 * zb / (lod ? 1.3 : 0.7)));
    if (!buried) for (let i = 0; i < nb; i++) {
      const a = -zb + 2 * zb * i / nb, c = -zb + 2 * zb * (i + 1) / nb, f = 0.8 + 0.4 * k.rng(), q = ribs.map(v => v * f), x = side * GW;
      const L = Math.max(base, Y(a)), R = Math.max(base, Y(c)), p = [[x, base, -a], [x, base, -c], [x, R, -c], [x, L, -a]]; k.poly(side > 0 ? [p[0], p[1], p[2], p[3]] : [p[3], p[2], p[1], p[0]], q);
      if (relief && Math.min(L, R) - base > 0.2) k.box(x + (side > 0 ? 0 : -0.05), x + (side > 0 ? 0.05 : 0), base, (L + R) / 2 - 0.05, -a - 0.04, -a + 0.04, C.timberDark, { skip: side > 0 ? 'wtbn' : 'etbn' });
    }
    for (const f of [1, -1]) for (let i = 0, M = lod > 1 ? 1 : 2; i < M; i++) {
      const s0 = sg + (1 - sg) * i / M, s1 = sg + (1 - sg) * (i + 1) / M, x = side * (GX - 0.06), p = s => [x, yMain(GX, s), f * EZ * (1 - s)];
      const A = p(s0), B = p(s1), dn = (q, d) => [q[0], q[1] - d, q[2]];
      k.beam(dn(A, 0.24), dn(B, 0.24), 0.1, 0.34, C.redDark, { ends: '', top: false });
      k.beam([A[0] - side * 0.05, A[1] + 0.13, A[2]], [B[0] - side * 0.05, B[1] + 0.13, B[2]], 0.3, 0.26, C.ridge, { ends: '', under: false });
      if (i === 0) k.box(A[0] - 0.17, A[0] + 0.17, A[1], A[1] + 0.34, A[2] - 0.12, A[2] + 0.12, C.ridge);
    }
    if (pal) for (const f of [1, -1]) for (let i = 0, M = lod ? 1 : 2; i < M; i++) {
      const s0 = sg * i / M, s1 = sg * (i + 1) / M, p = s => [side * (EX - s * EZ), yMain(EX - s * EZ, s) + 0.13, f * EZ * (1 - s)];
      k.beam(p(s1), p(s0), 0.28, i ? 0.26 : 0.2, C.ridge, { under: false, ends: i ? '' : 'q', endCol: C.mortar });
    }
  }
  const RL = GX - 0.02, RN = lod ? 2 : 4, ry = x => prof(1) + (x / RL) ** 2 * lift * 0.55;
  for (let i = 0; i < RN; i++) {
    const a = -RL + 2 * RL * i / RN, c = -RL + 2 * RL * (i + 1) / RN, e = !i || i === RN - 1;
    k.beam(i ? [a, ry(a) + 0.2, 0] : [c, ry(c) + 0.2, 0], i ? [c, ry(c) + 0.2, 0] : [a, ry(a) + 0.2, 0], 0.34, 0.44, plasterRidge ? '#cfcabd' : C.ridge, { under: false, ends: e ? 'q' : '', endCol: C.mortar });
    if (relief) k.beam([a, ry(a) + 0.45, 0], [c, ry(c) + 0.45, 0], 0.42, 0.09, C.ridge, { ends: e ? 'both' : '' });
  }
  // chimi-less end tiles
  for (const s of [1, -1]) k.box(s * RL - 0.12, s * RL + 0.12, ry(RL) + (lod ? 0.4 : 0), ry(RL) + 0.62, -0.2, 0.2, C.ridge);
  // soffit, eave board and rafters
  const edgePt = (side, t) => side === 0 ? [t * EX, lf(t, 0), EZ] : side === 2 ? [-t * EX, lf(t, 0), -EZ] : side === 1 ? [EX, pal ? lf(t, 0) : 0, -t * EZ] : [-EX, pal ? lf(t, 0) : 0, t * EZ];
  const inner = (side, t) => side === 0 ? [t * wallX, wallZ] : side === 2 ? [-t * wallX, -wallZ] : side === 1 ? [wallX, -t * wallZ] : [-wallX, t * wallZ];
  const so = col(C.soffit, 0.62), si = col(C.soffit, 0.3), br = col(C.red, 0.8);
  for (const side of pal ? [0, 1, 2, 3] : [0, 2]) {
    const seg = lod > 1 ? 2 : lod ? 4 : 6, W = side % 2 ? EZ : EX, len = side % 2 ? wallZ : wallX;
    for (let i = 0; i < seg; i++) {
      const u = v => { const t = -1 + 2 * v / seg; return Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.4); }, t0 = u(i), t1 = u(i + 1), a = edgePt(side, t0), c = edgePt(side, t1), y = p => eave + p[1] - 0.13;
      const p = inner(side, pal ? t0 : t0 * EX / wallX), q = inner(side, pal ? t1 : t1 * EX / wallX);
      k.poly([[p[0], plate + 0.32, p[1]], [q[0], plate + 0.32, q[1]], [c[0], y(c), c[2]], [a[0], y(a), a[2]]], [si, si, so, so]);
      const o = side === 0 ? [0, 0, -0.04] : side === 2 ? [0, 0, 0.04] : side === 1 ? [-0.04, 0, 0] : [0.04, 0, 0], g = (r, d) => [r[0] + o[0], y(r) - d, r[2] + o[2]];
      k.poly([g(a, 0.1), g(c, 0.1), g(c, -0.02), g(a, -0.02)], br);
    }
    if (rafters && !(lod > 1 && side)) {
      const n = Math.round(2 * W / rafters);
      for (let i = 0; i <= n; i++) {
        const t = -1 + 2 * (i + 0.5) / (n + 1), e = edgePt(side, t), run = t * W, ii = Math.abs(run) <= len ? run : Math.sign(run) * len;
        const p = pal ? inner(side, ii / len) : inner(side, run / len), y1 = eave + e[1];
        const f = double && (side === 0 || double === 'all') ? 0.68 : 0.93, A = [p[0], plate + 0.2, p[1]], B = [p[0] + (e[0] - p[0]) * f, plate + 0.2 + (y1 - 0.24 - plate - 0.2) * f, p[1] + (e[2] - p[1]) * f];
        k.spar(A, B, 0.15, 0.16, rafterCol, tip);
        if (double && (side === 0 || double === 'all')) k.spar([B[0] + (A[0] - B[0]) * 0.12, B[1] + 0.1, B[2] + (A[2] - B[2]) * 0.12], [p[0] + (e[0] - p[0]) * 0.96, y1 - 0.2, p[1] + (e[2] - p[1]) * 0.96], 0.12, 0.13, rafterCol, tip);
      }
    }
  }
  if (pal) for (const sx of [1, -1]) for (const sz of [1, -1]) k.beam([sx * wallX * 0.98, plate + 0.1, sz * wallZ * 0.98], [sx * (EX - 0.12), eave + lift - 0.28, sz * (EZ - 0.12)], 0.22, 0.26, C.green, { top: false, endCol: C.ochre });
  return { top: ry(RL) + 0.62, GX };
}

/** One bay face in local x -w/2..w/2, outward +z. */
export function bay(k, type, w, y0, y1, { lod = 0, glow = false, wood = C.timber, panel = C.plaster, leaves = 0 } = {}) {
  const H = y1 - y0, x = w / 2;
  if (type === 'open') return;
  if (type === 'board') {
    const n = Math.max(3, Math.round(w / 0.36));
    for (let i = 0; i < n; i++) k.poly([[-x + w * i / n, y0, 0], [-x + w * (i + 1) / n, y0, 0], [-x + w * (i + 1) / n, y1, 0], [-x + w * i / n, y1, 0]], k.v(panel === C.plaster ? C.board : panel, 0.16));
    for (const y of [y0 + 0.08, y0 + H * 0.5, y1 - 0.08]) k.box(-x, x, y - 0.07, y + 0.07, 0, 0.06, wood, { skip: 'new' }); return;
  }
  if (type === 'wall' || type === 'stonewall') {
    const c = col(panel), d = c.map(v => v * 0.62), s = y0 + H * 0.34;
    if (type === 'stonewall') {
      const n = Math.max(2, Math.round(w / 0.55));
      for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const g = 0.018, a = -x + w * i / n + g, e = -x + w * (i + 1) / n - g, p = y0 + (s - y0) * j / 3 + g, q = y0 + (s - y0) * (j + 1) / 3 - g; k.poly([[a, p, 0.04], [e, p, 0.04], [e, q, 0.04], [a, q, 0.04]], k.v(C.stone, 0.22)); }
      k.poly([[-x, y0, 0], [x, y0, 0], [x, s, 0], [-x, s, 0]], C.mortar);
    }
    k.poly([[-x, type === 'wall' ? y0 : s, 0], [x, type === 'wall' ? y0 : s, 0], [x, y1, 0], [-x, y1, 0]], [c, c, d, d]);
    k.box(-x, x, s - 0.07, s + 0.07, 0, 0.07, wood, { skip: 'newb' });
    if (w > 2) k.box(-0.07, 0.07, s, y1 - 0.5, 0, 0.06, wood, { skip: 'nbt' }); return;
  }
  // lattice doors or a window over a low wall
  const sill = type === 'window' ? y0 + H * 0.33 : y0 + 0.14, head = Math.min(y1 - 0.12, y0 + Math.max(2.05, H * 0.8));
  if (type === 'window') k.poly([[-x, y0, 0], [x, y0, 0], [x, sill, 0], [-x, sill, 0]], k.v(panel, 0.05));
  else k.box(-x, x, y0, sill, -0.05, 0.1, wood, { skip: 'newb' });
  k.poly([[-x, head, 0], [x, head, 0], [x, y1, 0], [-x, y1, 0]], [col(panel, 0.8), col(panel, 0.8), col(panel, 0.5), col(panel, 0.5)]);
  k.box(-x, x, head - 0.05, head + 0.09, 0, 0.09, wood, { skip: 'new' });
  if (type === 'window') k.box(-x, x, sill - 0.08, sill + 0.05, 0, 0.09, wood, { skip: 'new' });
  const L = leaves || Math.max(2, Math.round(w / (lod ? 1.25 : 0.85))), lw = w / L, foot = type === 'door' ? (head - sill) * 0.26 : 0;
  for (let i = 0; i < L; i++) {
    const a = -x + lw * i, e = a + lw, f = 0.06, c = k.v(wood, 0.08), q = (p0, p1, r0, r1, z, cc, b = 0) => k.poly([[p0, r0, z], [p1, r0, z], [p1, r1, z], [p0, r1, z]], cc, b);
    q(a, e, sill, head, 0.02, glow ? col('#e8c88a') : k.v(C.paper, 0.05), glow ? 2 : 0);
    if (foot) q(a + f, e - f, sill + 0.05, sill + foot, 0.035, c.map(v => v * 0.8));
    q(a, a + f, sill, head, 0.055, c); q(e - f, e, sill, head, 0.055, c); if (lod < 2) { q(a, e, sill, sill + f, 0.056, c); q(a, e, head - f, head, 0.056, c); } if (foot) q(a, e, sill + foot, sill + foot + f, 0.056, c);
    const lo = sill + foot, nv = lod > 1 ? 3 : lod ? 4 : 5, d = c.map(v => v * 0.75);
    for (let j = 1; j < nv; j++) { const m = a + f + (lw - 2 * f) * j / nv; q(m - 0.013, m + 0.013, lo, head, 0.045, d); }
    for (const t of lod > 1 ? [0.45] : type === 'door' ? lod ? [0.2, 0.55, 0.85] : [0.12, 0.2, 0.5, 0.58, 0.86] : [0.2, 0.5, 0.8]) { const m = lo + (head - lo) * t; q(a, e, m - 0.013, m + 0.013, 0.046, d); }
  }
}

/** Long-stone platform with joints, coping and stairs. steps: [{side:'s'|'n'|'e'|'w', at, w}] */
export function podium(k, X, Z, y, { plain = false, deep = 4, steps = [], block = 1.3, courseH = 0.36, top = C.earth, coping = 0.2 } = {}) {
  const faces = [['s', X, Z, 0], ['e', Z, X, Math.PI / 2], ['n', X, Z, Math.PI], ['w', Z, X, -Math.PI / 2]];
  for (const [s, half, dist, r] of faces) {
    const f = k.at(0, 0, r), n = Math.max(2, Math.round(2 * half / block)), rows = Math.max(1, Math.round((y - coping) / courseH));
    f.poly([[-half, -deep, dist - 0.05], [half, -deep, dist - 0.05], [half, 0, dist - 0.05], [-half, 0, dist - 0.05]], col(C.stoneDark, 0.8));
    if (plain) { const n2 = Math.max(1, Math.round(half / 1.6)); for (let i = 0; i < n2; i++) f.poly([[-half + 2 * half * i / n2, 0, dist], [-half + 2 * half * (i + 1) / n2, 0, dist], [-half + 2 * half * (i + 1) / n2, y, dist], [-half + 2 * half * i / n2, y, dist]], k.v(C.stone, 0.15)); for (const st of steps.filter(t => t.side === s)) stairs(f.at(st.at || 0, dist + 0.06), st.w, y, { ...st, cheek: false }); f.box(-half, half, y - 0.16, y + 0.01, dist - 0.4, dist + 0.06, C.stoneHi, { skip: 'newb' }); continue; }
    f.poly([[-half, 0, dist - 0.05], [half, 0, dist - 0.05], [half, y, dist - 0.05], [-half, y, dist - 0.05]], col(C.stoneDark, 0.45));
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      const o = j % 2 ? 0.5 / n * 2 * half : 0, a = Math.min(half, -half + 2 * half * i / n + o), c = Math.min(half, a + 2 * half / n), h = (y - coping) / rows; if (c - a < 0.1) continue;
      f.poly([[a + 0.015, j * h + 0.012, dist - 0.02], [c - 0.015, j * h + 0.012, dist - 0.02], [c - 0.015, (j + 1) * h - 0.012, dist - 0.02], [a + 0.015, (j + 1) * h - 0.012, dist - 0.02]], k.v(C.stone, 0.14));
    }
    for (let i = 0; i < n; i++) f.box(-half + 2 * half * i / n, -half + 2 * half * (i + 1) / n - 0.012, y - coping, y + 0.01, dist - 0.5, dist + 0.06, C.stoneHi, { skip: 'new', amt: 0.1 });
    for (const st of steps.filter(t => t.side === s)) stairs(f.at(st.at || 0, dist + 0.06), st.w, y, st);
  }
  k.poly([[-X + 0.4, y, Z - 0.4], [X - 0.4, y, Z - 0.4], [X - 0.4, y, -Z + 0.4], [-X + 0.4, y, -Z + 0.4]], top);
}
/** Flight rising toward -z, top edge at z=0, height y from ground y0. */
export function stairs(k, w, y, { rise = 0.17, tread = 0.3, y0 = 0, cheek = true, color = C.stoneHi } = {}) {
  const n = Math.max(1, Math.round((y - y0) / rise)), h = (y - y0) / n;
  for (let i = 0; i < n; i++) { const z = i * tread, t = y - h * i; k.box(-w / 2, w / 2, y0 - (i === n - 1 ? 0.6 : 0), t - (i ? 0 : 0.004), z - 0.02, z + tread, color, { skip: 'nb', amt: 0.1, low: 0.8 }); }
  if (cheek) for (const s of [1, -1]) k.beam([s * (w / 2 + 0.13), y - 0.06, -0.1], [s * (w / 2 + 0.13), y0 - 0.1, n * tread + 0.15], 0.24, 0.42, C.stone, { ends: 'both' });
}

/** Whole hall. bx/bz are bay widths. faces: {s,n,e,w: type or array of types}. */
export function hall(k, o) {
  const { lod = 0, relief = false, bx, bz, base = 0.8, colH = 3.2, over = 1.5, rise = 3, kind = 'paljak', bracket = 'ik', faces = {}, r = 0.2, podiumOut = 1.2, steps = [{ side: 's', at: 0, w: 2.4 }], deep = 4,
    colCol = C.timber, beamCol = C.timber, wood = C.timber, panel = C.plaster, painted = false, double = false, bandAll = false, pitch = 0.42, rows = 4, rafters = 0.5, glow = [], porch = 0, inner = false, split = 0.42, lift = 0.35, sides = 8, gable = C.board, overEnd = null, plasterRidge = false, floor = null, colBase = 0 } = o;
  const sum = a => a.reduce((s, v) => s + v, 0), W = sum(bx), D = sum(bz), X = W / 2, Z = D / 2, y0 = base, plate = base + colH + (bracket === 'dapo' ? 1.0 : bracket === 'ik' ? 0.55 : 0.32), acc = (a, h) => a.reduce((s, v) => [...s, s.at(-1) + v], [-h]);
  const xs = acc(bx, X), zs = acc(bz, Z);
  if (base > 0) podium(k, X + podiumOut, Z + podiumOut, base, { deep, steps, plain: lod > 0, block: 2.1, courseH: 0.45 });
  const cols = []; xs.forEach((x, i) => zs.forEach((z, j) => { if (!i || !j || i === xs.length - 1 || j === zs.length - 1 || (porch && j === zs.length - 2) || inner) cols.push([x, z]); }));
  for (const [x, z] of cols) { if (lod < 2) k.cyl(x, z, y0 - 0.05, y0 + 0.16 + colBase, r * 1.7, r * 1.45, lod ? 4 : 6, C.stoneHi, { cap: !lod }); k.cyl(x, z, y0 + (lod < 2 ? 0.15 + colBase : 0), y0 + colH + 0.05, r, r * 0.9, sides, colCol, { low: 0.82 }); }
  if (floor != null) k.box(-X, X, y0 + floor - 0.18, y0 + floor, -Z, Z, C.board, { skip: '' });
  const side = { s: [xs, Z, 0, bx, X], n: [xs, Z, Math.PI, bx, X], e: [zs, X, Math.PI / 2, bz, Z], w: [zs, X, -Math.PI / 2, bz, Z] };
  for (const [s, [p, d, ang, b, hw]] of Object.entries(side)) {
    const f = k.at(0, 0, ang), n = b.length, T = faces[s] ?? 'wall', arr = Array.isArray(T) ? T : b.map(() => T), flip = s === 'n' || s === 'e';
    const P = flip ? p.map(v => -v).reverse() : p;
    const inset = s === 's' && porch ? bz.at(-1) : 0;
    for (let i = 0; i < n; i++) {
      const w = P[i + 1] - P[i], c = (P[i] + P[i + 1]) / 2, t = arr[i];
      if (t !== 'open') bay(f.at(c, d - inset - 0.03, 0), t, w - r * 1.7, y0 + 0.02, y0 + colH - 0.3, { lod, wood, panel, glow: glow.includes(s + i) });
    }
    if (inset) f.beam([-hw, y0 + colH - 0.14, d - inset], [hw, y0 + colH - 0.14, d - inset], 0.2, 0.3, beamCol, { ends: '' });
    f.beam([-hw - 0.3, y0 + colH - 0.14, d], [hw + 0.3, y0 + colH - 0.14, d], 0.22, 0.32, beamCol, { ends: 'both', top: bracket !== 'none' && false });
    if (painted && !lod && s === 's') for (let i = 0; i < n; i++) for (const [e, sg] of [[P[i] + r, 1], [P[i + 1] - r, -1]]) for (const [j, c] of [C.ochre, C.teal, C.red].entries()) { const a = e + sg * (0.1 + j * 0.16), g = a + sg * 0.12; f.poly([[Math.min(a, g), y0 + colH - 0.28, d + 0.118], [Math.max(a, g), y0 + colH - 0.28, d + 0.118], [Math.max(a, g), y0 + colH, d + 0.118], [Math.min(a, g), y0 + colH, d + 0.118]], c); }
    f.beam([-hw - (bracket === 'none' ? 0.5 : 0.1), plate + 0.1, d], [hw + (bracket === 'none' ? 0.5 : 0.1), plate + 0.1, d], 0.26, 0.26, painted ? C.red : beamCol, { ends: 'both', top: false });
    if (bracket !== 'none') {
      f.poly([[-hw, y0 + colH, d - 0.02], [hw, y0 + colH, d - 0.02], [hw, plate, d - 0.02], [-hw, plate, d - 0.02]], painted ? col(C.green, 0.45) : col(panel, 0.55));
      const pts = []; for (let i = 0; i <= n; i++) { pts.push([P[i], 1]); if (i < n && bracket === 'dapo') { const w = P[i + 1] - P[i], m = w > 3.1 ? 2 : 1; for (let j = 1; j <= m; j++) pts.push([P[i] + w * j / (m + 1), 1]); } else if (i < n) pts.push([(P[i] + P[i + 1]) / 2, 0]); }
      for (const [x, main] of pts) {
        const g = f.at(x, d);
        if (!main && lod) continue; if (!main) { g.box(-0.16, 0.16, y0 + colH + 0.02, plate, 0, 0.1, painted ? C.greenHi : wood, { skip: 'ntbew' }); continue; }
        const tiers = bracket === 'dapo' ? (s === 's' ? 3 : 2) : lod || s !== 's' ? 1 : 2, h = (plate - y0 - colH) / tiers;
        if (!lod) g.box(-0.2, 0.2, y0 + colH, y0 + colH + 0.16, 0.05, 0.22, painted ? C.red : wood, { skip: 'nbt' });
        for (let t = 0; t < tiers; t++) {
          const y = y0 + colH + h * t + 0.08, L = 0.32 + 0.25 * (t + 1), c = painted ? [C.green, C.greenHi, C.teal][t] : wood;
          g.beam([0, y + 0.06, 0], [0, y + (bracket === 'dapo' ? -0.06 : 0.12), L], 0.13, 0.19, c, { top: false, endCol: painted ? C.ochre : null });
          if (bracket === 'dapo') g.box(-0.34 - 0.1 * t, 0.34 + 0.1 * t, y, y + 0.17, 0.12 + 0.24 * t, 0.22 + 0.24 * t, painted ? [C.greenHi, C.red, C.green][t] : wood, { skip: 'nt' });
          else if (t === 0 && s === 's') g.box(-0.42, 0.42, y + 0.1, y + 0.24, -0.02, 0.1, c, { skip: 'nt' });
        }
      }
    }
  }
  const eave = plate + 0.42 - over * 0.12;
  const rf = roof(k, { lod, relief, EX: X + (overEnd ?? over), EZ: Z + over, eave, rise, kind, pitch, rows, rafters, double, plate, wallX: X, wallZ: Z, split, lift, gable, plasterRidge, rafterCol: painted ? C.red : C.timber, tip: painted ? C.greenHi : C.timberDark });
  return { X, Z, eave, plate, top: rf.top, EX: X + (overEnd ?? over), EZ: Z + over };
}

/** Plank floor or paving seen from above, balustrade with turned posts and cut panels. */
export function rail(k, p, q, h = 0.95, c = C.red, step = 0.85) {
  const d = Math.hypot(q[0] - p[0], q[2] - p[2]), a = Math.atan2(-(q[2] - p[2]), q[0] - p[0]), f = k.at(p[0], p[2], a, p[1]), n = Math.max(2, Math.round(d / step));
  f.beam([0, h, 0.06], [d, h, 0.06], 0.1, 0.1, c, { ends: 'both' }); f.beam([0, 0.08, 0], [d, 0.08, 0], 0.12, 0.14, c, { ends: 'both' }); f.beam([0, h * 0.52, 0], [d, h * 0.52, 0], 0.07, 0.08, c, { ends: '' });
  for (let i = 0; i <= n; i++) f.beam([d * i / n, 0.1, 0], [d * i / n, h, 0.05], 0.09, 0.09, c, { ends: '', top: false, under: false });
  for (let i = 0; i < n; i++) { const m = d * (i + 0.5) / n, w = d / n * 0.4; f.box(m - w, m + w, 0.18, h * 0.46, -0.015, 0.015, C.greenHi, { skip: 'ewb' }); }
}

/** Rubble wall with a tiled coping along a list of [x, z, groundY]. */
export function wall(k, pts, { h = 2, t = 0.5, seg = 2, deep = 3, body = C.earth } = {}) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0, g0 = 0] = pts[i], [x1, z1, g1 = 0] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0)), n = Math.max(1, Math.round(L / seg));
    for (let j = 0; j < n; j++) {
      const a = L * j / n, c = L * (j + 1) / n, g = g0 + (g1 - g0) * (j + 0.5) / n, y = g + h - 0.35, st = Math.abs(g1 - g0) > 0.4;
      for (const s of [1, -1]) {
        const F = (p, q, r0, r1, z, cc) => { const v = [[p, r0, s * z], [q, r0, s * z], [q, r1, s * z], [p, r1, s * z]]; f.poly(s > 0 ? v : v.reverse(), cc); };
        F(a, c, g - deep, g + 0.12, t / 2, col(C.stoneDark, 0.8)); const m = a + (c - a) * (0.35 + 0.3 * k.rng());
        F(a, m, g + 0.12, g + 0.62, t / 2, k.v(C.stone, 0.2)); F(m, c, g + 0.12, g + 0.62, t / 2, k.v(C.stoneDark, 0.2)); F(a, c, g + 0.62, y, t / 2, [col(body, 1), col(body, 1), col(body, 0.6), col(body, 0.6)]);
        const E = 0.3, hi = f.v(C.tileHi, 0.12), lo = f.v(C.tile, 0.12), q = [[a, y - 0.02, s * (t / 2 + E)], [c, y - 0.02, s * (t / 2 + E)], [c, y + 0.32, 0], [a, y + 0.32, 0]]; f.poly(s > 0 ? q : q.reverse(), [lo, hi, hi, lo]);
        F(a, c, y - 0.12, y - 0.02, t / 2 + E, col(C.ridge)); const u = [[a, y - 0.12, s * t / 2], [c, y - 0.12, s * t / 2], [c, y - 0.12, s * (t / 2 + E)], [a, y - 0.12, s * (t / 2 + E)]]; f.poly(s > 0 ? u : u.reverse(), col(C.ridge, 0.6));
      }
      f.beam([a, y + 0.36, 0], [c, y + 0.36, 0], 0.2, 0.2, C.ridge, { ends: st || j === n - 1 ? 'both' : '', under: false });
      if (st || !j || j === n - 1) for (const e of st ? [a, c] : !j ? [a] : [c]) { const r = e === c, q = [[e, g - deep, t / 2], [e, g - deep, -t / 2], [e, y, -t / 2], [e, y, t / 2]]; f.poly(r ? q : q.reverse(), col(C.stone, 0.75)); }
    }
  }
}

/** Two board leaves with cross rails, standing open by `open` radians, in local x -w/2..w/2. */
export function boardDoors(k, w, y0, h, { open = 1.35, c = C.red } = {}) {
  for (const s of [1, -1]) {
    const f = k.at(s * w / 2, 0, s > 0 ? Math.PI - open * -1 : -open * -1), L = w / 2 - 0.05;
    f.box(0, L, y0 + 0.05, y0 + h, -0.035, 0.035, c, { skip: 'b' });
    for (const y of [0.18, 0.82]) f.box(0.05, L - 0.05, y0 + h * y - 0.07, y0 + h * y + 0.07, -0.07, 0.07, C.redDark, { skip: 'bew' });
  }
}
