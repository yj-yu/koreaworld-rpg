// Mesh helpers shared by the Taebaek, Jeongseon and Yeongwol landmark generators.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { addBlob, createHeritageBuilder, exportHeritageGlb, hexToLinear, mulberry32 } from './lib/heritage-park-kit.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
export const mix = (a, b, t) => { const p = hexToLinear(a), q = hexToLinear(b); return p.map((v, i) => v + (q[i] - v) * t); };

export class Site {
  constructor(id, { seed = 7, emissive = [0.85, 0.62, 0.32] } = {}) {
    this.id = id; this.b = createHeritageBuilder({ emissive, seed, matteOpts: { rough: 0.86, metal: 0.02 } });
    this.rng = mulberry32(seed); this.f = p => p; this.stack = [];
  }
  // Run fn in a frame moved to (x, y, z) and turned by ry about +y.
  at(x, y, z, ry, fn) {
    const c = Math.cos(ry), s = Math.sin(ry), up = this.f;
    this.f = p => up([x + p[0] * c + p[2] * s, y + p[1], z - p[0] * s + p[2] * c]);
    fn(); this.f = up; return this;
  }
  tint(color, vary = 0) { const k = 1 + (this.rng() * 2 - 1) * vary; return hexToLinear(color).map(v => Math.min(1, v * k)); }
  // Convex polygon, counter clockwise from outside. shade: one factor per corner.
  face(pts, color, { vary = 0, shade, glow = false } = {}) {
    const col = this.tint(color, vary), P = pts.map(this.f), n = [0, 0, 0];
    for (let i = 0; i < P.length; i++) { const a = P[i], q = P[(i + 1) % P.length]; n[0] += (a[1] - q[1]) * (a[2] + q[2]); n[1] += (a[2] - q[2]) * (a[0] + q[0]); n[2] += (a[0] - q[0]) * (a[1] + q[1]); }
    if (Math.hypot(...n) < 1e-7) return;
    const N = unit(n), bk = this.b.buckets[glow ? 2 : 0], k = bk.pos.length / 3;
    P.forEach((p, i) => { bk.pos.push(...p); bk.norm.push(...N); bk.color.push(...col.map(v => Math.min(1, v * (shade ? shade[i] : 1)))); });
    for (let i = 1; i + 1 < P.length; i++) bk.idx.push(k, k + i, k + i + 1);
  }
  // Box by centre base: x, z centre, y0 to y1. ao darkens the lower or upper edge.
  box(x, y0, z, w, y1, d, color, { vary = 0, lo = 1, hi = 1, top = true, bottom = false, glow = false, skip = '' } = {}) {
    const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, o = { vary: 0, shade: [lo, lo, hi, hi], glow }, col = this.tint(color, vary);
    if (!skip.includes('f')) this.face([[a, y0, e], [b, y0, e], [b, y1, e], [a, y1, e]], col, o);
    if (!skip.includes('b')) this.face([[b, y0, c], [a, y0, c], [a, y1, c], [b, y1, c]], col, o);
    if (!skip.includes('r')) this.face([[b, y0, e], [b, y0, c], [b, y1, c], [b, y1, e]], col, o);
    if (!skip.includes('l')) this.face([[a, y0, c], [a, y0, e], [a, y1, e], [a, y1, c]], col, o);
    if (top) this.face([[a, y1, e], [b, y1, e], [b, y1, c], [a, y1, c]], col, { shade: [hi, hi, hi, hi], glow });
    if (bottom) this.face([[a, y0, c], [b, y0, c], [b, y0, e], [a, y0, e]], col, { shade: [lo, lo, lo, lo].map(v => v * .6), glow });
  }
  // Square timber or steel bar between two points; w across, h deep.
  bar(p, q, w, h, color, { vary = 0, ends = false, glow = false, open = false } = {}) {
    const d = unit(sub(q, p)), s = unit(Math.abs(d[1]) > .97 ? [0, 0, 1] : cross(d, [0, 1, 0])), u = cross(s, d), col = this.tint(color, vary);
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add(mul(s, i * w / 2), mul(u, j * h / 2)));
    const A = c.map(o => add(p, o)), B = c.map(o => add(q, o));
    for (let i = 0; i < 4; i++) { if (open && i === 2) continue; const j = (i + 1) % 4; this.face([A[j], A[i], B[i], B[j]], col, { glow, shade: i === 0 ? [.7, .7, .7, .7] : undefined }); }
    if (ends) { this.face(A, col, { glow }); this.face([...B].reverse(), col, { glow }); }
  }
  // Turned post, tank or cone: profile [[y, r], ...], smooth sided.
  turn(x, z, profile, color, { sides = 10, vary = 0, cap = true, phase = 0, glow = false, flat = false, sx = 1, sz = 1, shade } = {}) {
    const col = this.tint(color, vary), bk = this.b.buckets[glow ? 2 : 0], pt = (y, r, i) => { const a = phase + i / sides * Math.PI * 2; return [x + Math.cos(a) * r * sx, y, z + Math.sin(a) * r * sz]; };
    for (let k = 0; k + 1 < profile.length; k++) {
      const [y0, r0] = profile[k], [y1, r1] = profile[k + 1], s0 = shade ? shade[k] : 1, s1 = shade ? shade[k + 1] : 1;
      if (flat) { for (let i = 0; i < sides; i++) this.face([pt(y0, r0, i + 1), pt(y0, r0, i), pt(y1, r1, i), pt(y1, r1, i + 1)], col, { shade: [s0, s0, s1, s1] , glow }); continue; }
      const base = bk.pos.length / 3, L = Math.hypot(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / L, nr = (y1 - y0) / L, o = this.f([0, 0, 0]);
      for (const [y, r, s] of [[y0, r0, s0], [y1, r1, s1]]) for (let i = 0; i <= sides; i++) {
        const a = phase + i / sides * Math.PI * 2, n = sub(this.f([Math.cos(a) * nr, ny, Math.sin(a) * nr]), o);
        bk.pos.push(...this.f(pt(y, r, i))); bk.norm.push(...unit(n)); bk.color.push(...col.map(v => Math.min(1, v * s)));
      }
      for (let i = 0; i < sides; i++) { const a = base + i, c = a + sides + 1; if (r0 > 1e-4) bk.idx.push(a + 1, a, c); if (r1 > 1e-4) bk.idx.push(a + 1, c, c + 1); }
    }
    const [yt, rt] = profile[profile.length - 1];
    if (cap && rt > 1e-3) this.face(Array.from({ length: sides }, (_, i) => pt(yt, rt, sides - i)), col, { glow });
  }
  tube(path, r, color, { sides = 6, vary = 0 } = {}) {
    const col = this.tint(color, vary), rings = path.map((p, i) => {
      const d = unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)])), s = unit(Math.abs(d[1]) > .97 ? [1, 0, 0] : cross(d, [0, 1, 0])), u = cross(s, d), R = Array.isArray(r) ? r[i] : r;
      return Array.from({ length: sides }, (_, k) => { const a = k / sides * Math.PI * 2; return [add(p, add(mul(s, Math.cos(a) * R), mul(u, Math.sin(a) * R))), add(mul(s, Math.cos(a)), mul(u, Math.sin(a)))]; });
    }), bk = this.b.buckets[0], o = this.f([0, 0, 0]), base = bk.pos.length / 3;
    for (const R of rings) for (const [p, n] of R) { bk.pos.push(...this.f(p)); bk.norm.push(...unit(sub(this.f(n), o))); bk.color.push(...col); }
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < sides; k++) { const a = base + i * sides + k, c = base + i * sides + (k + 1) % sides; bk.idx.push(c, a, a + sides, c, a + sides, c + sides); }
  }
  // Ribbed sheet or slate wall from p to q (plan points), y0 to y1(t), outward on the right of p to q reversed.
  ribbed(p, q, y0, y1, color, { pitch = 1, depth = .07, vary = .1, lo = .7, hi = 1 } = {}) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / pitch)), nx = -(q[1] - p[1]) / L, nz = (q[0] - p[0]) / L;
    const Y0 = typeof y0 === 'function' ? y0 : () => y0, Y1 = typeof y1 === 'function' ? y1 : () => y1;
    const P = (t, o) => [p[0] + (q[0] - p[0]) * t + nx * o, 0, p[1] + (q[1] - p[1]) * t + nz * o], up = (v, y) => [v[0], y, v[2]];
    for (let i = 0; i < n; i++) {
      const col = this.tint(color, vary), a = i / n, m = (i + .5) / n, b = (i + 1) / n, A = P(a, 0), M = P(m, depth), B = P(b, 0);
      this.face([up(A, Y0(a)), up(M, Y0(m)), up(M, Y1(m)), up(A, Y1(a))], col, { shade: [lo, lo, hi, hi] });
      this.face([up(M, Y0(m)), up(B, Y0(b)), up(B, Y1(b)), up(M, Y1(m))], col, { shade: [lo, lo, hi, hi] });
    }
  }
  // Tiled roof slope. surf(u, t) with u -1..1 along the eave and t 0 eave to 1 ridge.
  slope(surf, width, { pitch = .42, rows = 5, rib = .07, tile = '#454a51', under = '#5b4030', thick = .16, vary = .16, close = true, lite = false } = {}) {
    const n = Math.max(3, Math.round(width / pitch)), P = (u, t, dy = 0) => { const p = surf(u, t); return [p[0], p[1] + dy, p[2]]; };
    const a = surf(-1, 0), b = surf(1, 0), c = surf(0, .5), flip = cross(sub(b, a), sub(c, a))[1] < 0, F = (pts, col, o) => { if (flip) { pts = [...pts].reverse(); if (o?.shade) o = { ...o, shade: [...o.shade].reverse() }; } this.face(pts, col, o); };
    for (let i = 0; i < n; i++) {
      const u0 = -1 + 2 * i / n, u1 = -1 + 2 * (i + .5) / n, u2 = -1 + 2 * (i + 1) / n, col = this.tint(tile, vary);
      for (let r = 0; r < rows; r++) {
        const t0 = r / rows, t1 = (r + 1) / rows, s0 = .84 + .16 * t0, s1 = .84 + .16 * t1;
        F([P(u0, t0), P(u1, t0, rib), P(u1, t1, rib), P(u0, t1)], col, { shade: [.72 * s0, 1.12 * s0, 1.12 * s1, .72 * s1] });
        F([P(u1, t0, rib), P(u2, t0), P(u2, t1), P(u1, t1, rib)], col, { shade: [1.12 * s0, .72 * s0, .72 * s1, 1.12 * s1] });
      }
      F([P(u0, 0, -thick * .55), P(u1, 0, -thick * .7), P(u1, 0, rib), P(u0, 0)], col, { shade: [.75, .75, 1.35, 1.1] });
      F([P(u1, 0, -thick * .7), P(u2, 0, -thick * .55), P(u2, 0), P(u1, 0, rib)], col, { shade: [.75, .75, 1.1, 1.35] });
    }
    if (close) { const m = lite ? 4 : 6, h = 2; for (let i = 0; i < m; i++) for (let r = 0; r < h; r++) { const u0 = -1 + 2 * i / m, u1 = u0 + 2 / m, t0 = r / h, t1 = t0 + 1 / h; F([P(u1, t0, -thick), P(u0, t0, -thick), P(u0, t1, -thick), P(u1, t1, -thick)], under, { shade: [.75, .75, .45, .45] }); } }
  }
  /* Korean tiled roof over a plan of half length hx and half depth hz at the eave.
     kind gable (matbae), hipgable (paljak). ridge: half ridge length. */
  giwa({ hx, hz, eave, crest, ridge, kind = 'hipgable', lift = .35, tile = '#454a51', edge = '#30343a', pitch = .42, rows = 5, gable = '#c9b99a', board = '#6b3a2b', rafters = '#7a4a34', rafterPitch = .5, round = .085, brow = .42, lite = false }) {
    const sag = t => .28 * t + .72 * t ** 1.55, H = crest - eave, hip = kind === 'hipgable', gz = hz * brow, tz = 1 - gz / hz, yS = eave + H * sag(tz), rx = ridge ?? (hip ? hx - hz * .72 : hx);
    const L = u => lift * Math.abs(u) ** 5;
    // Long slopes: below the brow they narrow to the gable plane along the hip.
    const long = s => (u, t) => {
      const z = hz * (1 - t), k = hip ? Math.min(1, t / tz) : 0, w = hip ? hx + (rx - hx) * k : hx;
      return [u * w, eave + H * sag(t) + L(u) * (1 - .55 * t), s * z];
    };
    for (const s of [1, -1]) this.slope(long(s), hx * 2, { pitch, rows: rows + (lite ? 0 : 1), tile, lite });
    if (hip) for (const s of [1, -1]) this.slope((u, t) => [s * (hx + (rx - hx) * t), eave + (yS - eave) * (sag(t * tz) / sag(tz)) + L(u) * (1 - .55 * t * tz), u * (hz + (gz - hz) * t)], hz * 2, { pitch, rows: lite ? 1 : 3, tile, lite });
    for (const s of [1, -1]) {
      const X = s * (hip ? rx : hx), N = lite ? 3 : 6, lo = hip ? tz : 0, edgePts = [];
      for (let i = 0; i <= N; i++) edgePts.push(long(1)(s, lo + (1 - lo) * i / N));
      // Gable wall and bargeboards.
      const back = edgePts.map(p => [p[0], p[1], -p[2]]), inX = X - s * (hip ? .34 : .55), base = edgePts[0][1] - (hip ? .1 : 0);
      if (hip) {
        const w = [...edgePts.map(p => [inX, p[1] - .12, p[2]]), ...[...back].reverse().slice(1).map(p => [inX, p[1] - .12, p[2]])];
        const poly = [[inX, base - .25, -gz], [inX, base - .25, gz], ...w];
        this.face(s > 0 ? [...poly].reverse() : poly, gable, { shade: poly.map((p, i) => i < 2 ? 1 : .62) });
      }
      for (const row of [edgePts, back]) for (let i = 0; i < N; i++) this.bar([row[i][0] - s * .06, row[i][1] - .2, row[i][2]], [row[i + 1][0] - s * .06, row[i + 1][1] - .2, row[i + 1][2]], .09, .34, board, { vary: .06 });
      for (const row of [edgePts, back]) this.tube(row.map(p => [p[0], p[1] + .08, p[2]]), .1, edge, { sides: lite ? 3 : 5 });
      if (hip) for (const z of [1, -1]) this.tube([0, .25, .5, .75, 1].map(t => { const p = long(z)(s, t * tz); return [p[0], p[1] + .08, p[2]]; }), .11, edge, { sides: lite ? 3 : 5 });
    }
    const R = lite ? 4 : 8, top = Array.from({ length: R + 1 }, (_, i) => { const u = -1 + i * 2 / R, p = long(1)(u, 1); return [p[0], p[1] + .16, 0]; });
    for (let i = 0; i < R; i++) { this.bar(top[i], top[i + 1], .26, .42, edge, { vary: .08, ends: i === 0 || i === R - 1 }); if (!lite) this.bar(add(top[i], [0, .24, 0]), add(top[i + 1], [0, .24, 0]), .34, .07, '#5a5f65'); }
    for (const s of [0, R]) this.box(top[s][0] * .985, top[s][1] + .1, 0, .32, top[s][1] + .62, .24, edge);
    if (rafters) {
      const put = (p, q, col) => { this.bar(p, q, round * 2, round * 2, col, { vary: .12, open: true }); this.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const d = unit(sub(p, q)), sd = unit(cross([0, 1, 0], d)), up = cross(d, sd); return add(add(p, mul(d, .004)), add(mul(sd, i * round), mul(up, j * round))); }), '#c9a36b'); };
      const nx = Math.round(hx * 2 / rafterPitch);
      for (const s of [1, -1]) for (let i = 0; i < nx; i++) { const u = -1 + 2 * (i + .5) / nx, e = long(s)(u, .03), f = long(s)(u * .97, .3); put([e[0], e[1] - .28, e[2]], [f[0], f[1] - .34, f[2]], rafters); }
      if (hip) { const nz = Math.round(hz * 2 / rafterPitch); for (const s of [1, -1]) for (let i = 1; i < nz - 1; i++) { const z = hz * (-1 + 2 * (i + .5) / nz), y = eave + L(z / hz); put([s * (hx - .1), y - .24, z], [s * (hx - hz * .34), y + H * .16 - .2, z * .92], rafters); } }
    }
    return { crest: crest + .7 };
  }
  // Dressed stone course wall: blocks with their own tone and slightly open joints, along +x at z facing +z.
  masonry(x0, x1, y0, y1, z, { course = .42, block = .9, color = '#9d968a', vary = .16, proud = .035 } = {}) {
    const rows = Math.max(1, Math.round((y1 - y0) / course)), h = (y1 - y0) / rows;
    this.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], mix(color, '#2c2a26', .55));
    for (let r = 0; r < rows; r++) { const n = Math.max(1, Math.round((x1 - x0) / block)), w = (x1 - x0) / n, o = r % 2 ? .5 : 0; for (let i = -o; i < n; i++) { const a = Math.max(x0, x0 + i * w) + .012, b = Math.min(x1, x0 + (i + 1) * w) - .012; if (b - a < .1) continue; this.face([[a, y0 + r * h + .012, z + proud], [b, y0 + r * h + .012, z + proud], [b, y0 + (r + 1) * h - .012, z + proud], [a, y0 + (r + 1) * h - .012, z + proud]], color, { vary }); } }
  }
  // Uncut fieldstone: a squashed, irregular six to eight sided lump.
  stone(x, y, z, w, h, d, color, { vary = .2, turn = 0 } = {}) {
    const n = 6, r = () => .82 + this.rng() * .3, lo = [], mid = [], hi = [];
    for (let i = 0; i < n; i++) { const a = turn + i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = r(); lo.push([x + c * w / 2 * q * .86, y, z + s * d / 2 * q * .86]); mid.push([x + c * w / 2 * q, y + h * (.45 + this.rng() * .15), z + s * d / 2 * q]); hi.push([x + c * w / 2 * q * .72, y + h * (.9 + this.rng() * .14), z + s * d / 2 * q * .72]); }
    const col = this.tint(color, vary);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.face([lo[j], lo[i], mid[i], mid[j]], col, { shade: [.62, .62, .92, .92] }); this.face([mid[j], mid[i], hi[i], hi[j]], col, { shade: [.95, .95, 1.06, 1.06] }); }
    this.face([...hi].reverse(), col, { shade: hi.map(() => 1.1) });
  }
  // Tall red pine with a bare trunk and flat needle pads near the top.
  pine(x, y, z, h, { lean = .06, dir = 0, pads = 5, seed = 1, spread = 1 } = {}) {
    const g = mulberry32(seed * 7919 + 13), r = h * .017 + .06, P = t => [x + Math.cos(dir) * lean * h * t * t + Math.sin(t * 5 + seed) * h * .012, y + h * t, z + Math.sin(dir) * lean * h * t * t + Math.cos(t * 4 + seed) * h * .012];
    this.tube([-.04, .12, .4].map(P), [r * 1.25, r, r * .82], '#5b4636', { sides: 6 }); this.tube([.4, .7, .97].map(P), [r * .82, r * .6, r * .2], '#a4623f', { sides: 5 });
    for (let i = 0; i < pads; i++) {
      const t = i === pads - 1 ? .98 : .6 + .34 * i / pads, a = seed + i * 2.4, d = i === pads - 1 ? 0 : h * (.09 + .05 * g()) * spread, b = P(t), q = [b[0] + Math.cos(a) * d, b[1] + h * .02, b[2] + Math.sin(a) * d], R = h * (.115 + .04 * g()) * spread, c = this.f(q);
      if (d) this.bar(P(t - .05), q, .09, .09, '#8c5539');
      addBlob(this.b, { x: c[0], y: c[1], z: c[2], rx: R * 1.1, ry: R * .42, rz: R, shadeHex: '#16301d', midHex: '#2c4d2b', sunHex: '#4f7040', jit: .24, sub: 1, flattenBottom: .5, seed: seed * 31 + i });
    }
  }
  /* Terraced earth pad: outline [[x, z], ...] seen from above clockwise in x east, z south, top at y, falling
     outward by run over depth, with a buried foot. */
  mound(outline, y, depth, run, color, { topColor = color, vary = .05 } = {}) {
    let cx = 0, cz = 0; for (const p of outline) { cx += p[0] / outline.length; cz += p[1] / outline.length; }
    const A = outline.map(p => [p[0], y, p[1]]), B = outline.map(p => { const d = Math.hypot(p[0] - cx, p[1] - cz); return [p[0] + (p[0] - cx) / d * run, y - depth, p[1] + (p[1] - cz) / d * run]; });
    let ar = 0; outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length]; ar += p[0] * q[1] - q[0] * p[1]; });
    const n = A.length, flip = ar > 0;
    this.face(flip ? [...A].reverse() : A, topColor);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, f = [B[i], B[j], A[j], A[i]]; this.face(flip ? [...f].reverse() : f, color, { vary }); }
  }
  async save() {
    const outPath = path.join(ROOT, 'public/models/heroes', `${this.id}.glb`), r = await exportHeritageGlb(this.b, { prefix: this.id.replace(/-/g, '_'), outPath });
    console.log(this.id, r.triangles, 'tris, y', r.minY.toFixed(2), r.maxY.toFixed(2), 'span', r.spanX.toFixed(1), r.spanZ.toFixed(1)); return r;
  }
}
export const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// Bilinear lookup into a sampled elevation grid stored in decimetres.
export const terrain = (x0, z0, step, nx, dm) => (x, z) => {
  const nz = dm.length / nx, u = Math.min(nx - 1.001, Math.max(0, (x - x0) / step)), v = Math.min(nz - 1.001, Math.max(0, (z - z0) / step)), i = u | 0, j = v | 0, a = u - i, b = v - j, g = (p, q) => dm[q * nx + p] / 10;
  return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b;
};
