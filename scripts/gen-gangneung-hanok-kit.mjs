// Shared parts for the walled hanok sites of Gangneung: halls, gates, tiled walls and trees set on the sampled terrain.
// Imported by scripts/gen-<site>.mjs. Model axes are the site axes: +Z is the front, y = 0 is the terrain at the origin.
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  addBlob, addCurvedLogPillar, createHeritageBuilder, exportHeritageGlb, hexToLinear, latLonToXZ, mulberry32, sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const C = {
  tile: '#4a5058', tileEnd: '#87867f', dab: '#cdc9bf', ridge: '#4c5157', ridgeSide: '#66686a', wood: '#5f4430', woodDark: '#3d2c21',
  woodPale: '#8a6a49', maru: '#9b7046', plaster: '#ddd5c3', soffit: '#a89a82', paper: '#efe3c4', stone: '#a39c90',
  stoneDark: '#7d776d', earth: '#b39a78', soil: '#b6a78c', red: '#7c3026', green: '#2f6656', blue: '#345a72', white: '#d9d4c8',
  leaf: '#4d7038', pine: '#355934', gravel: '#b9b2a4',
};
const mul = (c, s) => c.map(v => Math.min(1, v * s));

export class Site {
  constructor({ id, lat, lon, ry = 0, reach = 60, step = 4, seed = 7 }) {
    Object.assign(this, { id, lat, lon, ry, step });
    this.b = createHeritageBuilder({ seed, matteOpts: { rough: .82, metal: 0 }, emissive: [.95, .66, .34] });
    this.rng = mulberry32(seed);
    const [ox, oz] = latLonToXZ(lat, lon), c = Math.cos(ry), s = Math.sin(ry);
    this.n = Math.ceil(reach / step) * 2 + 1; this.half = (this.n - 1) / 2 * step;
    const pts = [[ox, oz]];
    for (let j = 0; j < this.n; j++) for (let i = 0; i < this.n; i++) {
      const x = i * step - this.half, z = j * step - this.half;
      pts.push([ox + x * c + z * s, oz - x * s + z * c]);
    }
    const h = sampleDemPoints(pts);
    this.demY = h[0]; this.H = h.slice(1).map(v => v - h[0]); this.origin = [ox, oz];
  }

  /** Terrain height relative to the origin. */
  g(x, z) {
    const { n, step, half, H } = this;
    const u = Math.min(n - 1.001, Math.max(0, (x + half) / step)), v = Math.min(n - 1.001, Math.max(0, (z + half) / step));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    return (H[j * n + i] * (1 - a) + H[j * n + i + 1] * a) * (1 - b) + (H[(j + 1) * n + i] * (1 - a) + H[(j + 1) * n + i + 1] * a) * b;
  }

  count(label) { const n = this.b.buckets.reduce((a, q) => a + q.idx.length / 3, 0); if (process.env.TRIS) console.log('  +', label, n - (this.n0 ?? 0)); this.n0 = n; }

  tint(hex, amount = .1, shade = 1) { return mul(hexToLinear(hex), shade * (1 + (this.rng() - .5) * 2 * amount)); }

  /** Flat polygon turned to face the hint. col is one colour or one per corner. */
  poly(p, col, hint, bucket = 0) {
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const len = Math.hypot(nx, ny, nz); if (len < 1e-7) return;
    let n = [nx / len, ny / len, nz / len], cols = Array.isArray(col[0]) ? col : p.map(() => col);
    if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { p = [...p].reverse(); cols = [...cols].reverse(); n = n.map(v => -v); }
    const B = this.b.buckets[bucket], k = B.pos.length / 3;
    p.forEach((q, i) => { B.pos.push(...q); B.norm.push(...n); B.color.push(...cols[i]); });
    for (let i = 1; i < p.length - 1; i++) {
      const [a, b, c] = [p[0], p[i], p[i + 1]];
      if (Math.hypot(...cross(sub(b, a), sub(c, a))) > 1e-6) B.idx.push(k, k + i, k + i + 1);
    }
  }

  frame(x, z, rot = 0, y = 0) { return new Frame(this, x, z, rot, y); }

  /** Tiled wall along a polyline. Each length is level and steps with the ground. */
  wall(pts, { h = 1.75, t = .42, seg = 5, body = C.plaster, base = C.stoneDark, cap = true, stones = 0, tile = 1.4, block = 2.2, level = null } = {}) {
    for (let q = 1; q < pts.length; q++) {
      const [ax, az] = pts[q - 1], [bx, bz] = pts[q], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / seg));
      const ux = (bx - ax) / L, uz = (bz - az) / L, rot = Math.atan2(-uz, ux);
      for (let i = 0; i < n; i++) {
        const a = i / n * L, b = (i + 1) / n * L, m = (a + b) / 2, w = (b - a) / 2;
        const g0 = this.g(ax + ux * a, az + uz * a), g1 = this.g(ax + ux * b, az + uz * b), ref = level ?? Math.max(g0, g1), top = ref + h;
        const f = this.frame(ax + ux * m, az + uz * m, rot, 0), lo = level === null ? Math.min(g0, g1) - .8 : level - .1, mid = ref + h * .42;
        for (const s of [-1, 1]) {
const nb = Math.max(1, Math.round(w * 2 / block)), bx = k => -w + 2 * w * k / nb;
          for (let k = 0; k < nb; k++) f.quad([bx(k), lo, s * t * .56], [bx(k + 1), lo, s * t * .56], [bx(k + 1), mid, s * t * .53], [bx(k), mid, s * t * .53], this.tint(base, .2), [0, 0, s]);
          f.quad([-w, mid, s * t * .5], [w, mid, s * t * .5], [w, top, s * t * .46], [-w, top, s * t * .46], [this.tint(body, .05, .92), this.tint(body, .05, .92), this.tint(body, .04, .72), this.tint(body, .04, .72)], [0, 0, s]);
          for (let r = 0; r < stones; r++) {
            const cx = -w + (r + .2 + this.rng() * .5) / stones * 2 * w, cy = ref + .1 + this.rng() * h * (stones > 5 ? .58 : .24), rw = .16 + this.rng() * .14, rh = .09 + this.rng() * .06;
            f.quad([cx - rw, cy - rh, s * (t * .56 + .02)], [cx + rw, cy - rh * .8, s * (t * .56 + .02)], [cx + rw * .8, cy + rh, s * (t * .55 + .02)], [cx - rw * .9, cy + rh * .8, s * (t * .55 + .02)], this.tint(C.stone, .2), [0, 0, s]);
          }
        }
        for (const s of [-1, 1]) f.quad([s * w, lo, -t / 2], [s * w, lo, t / 2], [s * w, top, t * .46], [s * w, top, -t * .46], this.tint(body, .05, .8), [s, 0, 0]);
        if (!cap) { f.quad([-w, top, -t * .46], [w, top, -t * .46], [w, top, t * .46], [-w, top, t * .46], this.tint(C.stone), [0, 1, 0]); continue; }
        const e = t / 2 + .24, k = Math.max(1, Math.round(w * 2 / tile));
        for (const s of [-1, 1]) {
          for (let j = 0; j < k; j++) {
            const x0 = -w + j / k * 2 * w, x1 = -w + (j + 1) / k * 2 * w, c = this.tint(C.tile, .16);
f.quad([x0, top + .02, s * e], [x1, top + .02, s * e], [x1, top + .3, s * .06], [x0, top + .3, s * .06], j % 2 ? c : mul(c, .8), [0, 1, s]);
          }
          f.quad([-w, top - .12, s * e], [w, top - .12, s * e], [w, top + .02, s * e], [-w, top + .02, s * e], this.tint(C.tileEnd, .08, .8), [0, 0, s]);
        }
        for (const s of [-1, 1]) f.quad([-w, top + .2, s * .12], [w, top + .2, s * .12], [w, top + .45, 0], [-w, top + .45, 0], this.tint(C.ridge, .08), [0, .4, s]);
      }
    }
  }

  stones(pts, { r = .32, h = .09, hex = C.stone } = {}) {
    for (const [x, z] of pts) {
      const y = this.g(x, z), n = 6, ring = [], a0 = this.rng() * 3;
      for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2, q = r * (.82 + this.rng() * .36); ring.push([x + Math.cos(a) * q * 1.2, z + Math.sin(a) * q]); }
      const c = this.tint(hex, .14);
      this.poly(ring.map(p => [p[0], y + h, p[1]]), c, [0, 1, 0]);
      ring.forEach((p, i) => { const q = ring[(i + 1) % n]; this.poly([[p[0], y - .4, p[1]], [q[0], y - .4, q[1]], [q[0], y + h, q[1]], [p[0], y + h, p[1]]], mul(c, .8), [p[0] + q[0] - 2 * x, 0, p[1] + q[1] - 2 * z]); });
    }
  }

  /** Tall red pine of the east coast: a long bare leaning trunk under a flat crown. */
  pine(x, z, h = 11, seed = 1) {
    const r = mulberry32(seed * 91 + 5), y = this.g(x, z), a = r() * 6.28, lean = h * (.05 + r() * .1), b = this.b;
    const at = t => [x + Math.cos(a) * lean * t * t, y + h * t, z + Math.sin(a) * lean * t * t];
    const [p, q, s] = [at(.45), at(.8), at(.97)];
    this.log([x, y - .5, z], p, h * .024, h * .018, '#5f4a3b'); this.log(p, q, h * .018, h * .013, '#94593b'); this.log(q, s, h * .013, h * .006, '#a5663f');
    const pads = 5;
    for (let i = 0; i < pads; i++) {
      const t = .66 + i / pads * .33, d = (1 - t) * h * .42 + .25, w = a + i * 2.3 + r(), c = at(t), e = [c[0] + Math.cos(w) * d, c[1] + .25, c[2] + Math.sin(w) * d];
      if (i < 4) this.log(c, e, h * .006, h * .004, '#8a5539', 3);
      const k = h * (.125 + r() * .05);
      addBlob(b, { x: e[0], y: e[1] + .2, z: e[2], rx: k * 1.15, ry: k * .42, rz: k, shadeHex: '#1d3420', midHex: '#355934', sunHex: '#557844', jit: .2, sub: i < 1 ? 1 : 0, flattenBottom: .55, seed: seed * 13 + i });
    }
  }

  log(p, q, r0, r1, hex, sides = 5) {
    const d = sub(q, p), l = Math.hypot(...d), n = d.map(v => v / l), u = norm(cross(n, Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = cross(n, u), c = this.tint(hex, .08);
    for (let i = 0; i < sides; i++) {
      const o = k => { const a = k / sides * Math.PI * 2; return u.map((w, j) => w * Math.cos(a) + v[j] * Math.sin(a)); }, a = o(i), b = o(i + 1);
      this.poly([p.map((w, j) => w + a[j] * r0), p.map((w, j) => w + b[j] * r0), q.map((w, j) => w + b[j] * r1), q.map((w, j) => w + a[j] * r1)], mul(c, .82 + .3 * ((i % 2))), a.map((w, j) => w + b[j]));
    }
  }

  /** Low broadleaf tree with several smooth stems. */
  tree(x, z, h, { stems = 3, spread = .5, shade = '#2f4a26', mid = C.leaf, sun = '#7b9a50', bark = '#8b705a', r = .02, pads = 6, seed = 3 } = {}) {
    const k = mulberry32(seed * 57 + 1), y = this.g(x, z);
    for (let i = 0; i < stems; i++) {
      const a = i / stems * 6.28 + k(), m = [x + Math.cos(a) * h * spread * .22, y + h * .38, z + Math.sin(a) * h * spread * .22], e = [x + Math.cos(a) * h * spread * .62, y + h * .74, z + Math.sin(a) * h * spread * .62];
      this.log([x + Math.cos(a) * .12, y - .4, z + Math.sin(a) * .12], m, h * r, h * r * .75, bark); this.log(m, e, h * r * .75, h * r * .3, bark, 4);
    }
    for (let i = 0; i < pads; i++) {
      const a = i / (pads - 1) * 6.28 + k() * .5, d = i === pads - 1 ? 0 : h * spread * .6, q = h * (.15 + k() * .05);
      addBlob(this.b, { x: x + Math.cos(a) * d, y: y + h * (i === pads - 1 ? .88 : .7 + k() * .1), z: z + Math.sin(a) * d, rx: q * 1.15, ry: q * .8, rz: q * 1.05, shadeHex: shade, midHex: mid, sunHex: sun, jit: .12, sub: i % 3 ? 0 : 1, flattenBottom: .7, seed: seed + i * 7 });
    }
  }

  /** Clump of black bamboo: dark culms with sprays of narrow leaves. */
  ojuk(x, z, { n = 9, r = 1.1, h = 4.2, seed = 1 } = {}) {
    const k = mulberry32(seed * 31 + 3);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, d = r * Math.sqrt((i + .4) / n), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, y = this.g(px, pz), H = h * (.75 + k() * .4), l = .35 + k() * .5, w = a + k();
      const t = [px + Math.cos(w) * l, y + H, pz + Math.sin(w) * l], m = [px + Math.cos(w) * l * .3, y + H * .55, pz + Math.sin(w) * l * .3];
      this.log([px, y - .3, pz], m, .035, .03, '#241d20', 3); this.log(m, t, .03, .012, '#2e2627', 3);
      for (let j = 0; j < 7; j++) {
        const f = .38 + j * .1, o = f < .55 ? .3 + (f / .55) * .1 : f, c = [px + Math.cos(w) * l * o * o, y + H * f, pz + Math.sin(w) * l * o * o], b = k() * 6.28, L = .55 + k() * .35, dx = Math.cos(b), dz = Math.sin(b), W = .13;
        this.poly([c, [c[0] + dx * L * .5 - dz * W, c[1] + .1, c[2] + dz * L * .5 + dx * W], [c[0] + dx * L, c[1] - .16, c[2] + dz * L], [c[0] + dx * L * .5 + dz * W, c[1] + .1, c[2] + dz * L * .5 - dx * W]], this.tint(j % 3 ? '#4f7038' : '#7d9450', .2), [0, 1, 0]);
      }
    }
  }

  /** Square pond in a dressed stone curb, level with the higher bank, with lotus leaves and flowers. */
  pond(x0, x1, z0, z1, { leaves = 60, keep = () => true, islet = null } = {}) {
    const e = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], G = e.map(p => this.g(...p)), top = Math.max(...G, this.g((x0 + x1) / 2, (z0 + z1) / 2)) + .22, low = Math.min(...G) - .8, f = this.frame(0, 0), w = top - .16;
    const side = (a, b, c, d) => { const n = Math.max(1, Math.round((b - a + d - c) / 3)); for (let i = 0; i < n; i++) { const m = i / n, k = (i + 1) / n, along = b - a > d - c; f.box(along ? a + (b - a) * m : a, along ? a + (b - a) * k : b, low, top, along ? c : c + (d - c) * m, along ? d : c + (d - c) * k, this.tint(C.stone, .13), { ends: true }); } };
    side(x0 - .45, x1 + .45, z0 - .45, z0); side(x0 - .45, x1 + .45, z1, z1 + .45); side(x0 - .45, x0, z0, z1); side(x1, x1 + .45, z0, z1);
    // Turfed bank from the curb down to the lower ground
    const o = .45, B = [[x0 - o, z0 - o], [x1 + o, z0 - o], [x1 + o, z1 + o], [x0 - o, z1 + o]], out = B.map(([x, z]) => [x + Math.sign(x - (x0 + x1) / 2) * 3.4, z + Math.sign(z - (z0 + z1) / 2) * 3.4]);
    for (let q = 0; q < 4; q++) { const r = (q + 1) % 4, L = 4, P = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (q === 0) continue; for (let i = 0; i < L; i++) { const a = P(B[q], B[r], i / L), b = P(B[q], B[r], (i + 1) / L), c = P(out[q], out[r], (i + 1) / L), d = P(out[q], out[r], i / L); this.poly([[a[0], top - .14, a[1]], [b[0], top - .14, b[1]], [c[0], this.g(...c) - .25, c[1]], [d[0], this.g(...d) - .25, d[1]]], this.tint('#5b6340', .1), [0, 1, 0]); } }
    const nx = 5; for (let i = 0; i < nx; i++) for (let j = 0; j < nx; j++) { const X = k => x0 + (x1 - x0) * k / nx, Z = k => z0 + (z1 - z0) * k / nx; this.poly([[X(i), w, Z(j)], [X(i + 1), w, Z(j)], [X(i + 1), w, Z(j + 1)], [X(i), w, Z(j + 1)]], this.tint('#33514b', .16), [0, 1, 0]); }
    if (islet) { const [ix, iz, r] = islet; f.prism(ix, iz, [[w - .3, r * 1.05], [w + .45, r]], 9, this.tint(C.stone, .1)); f.prism(ix, iz, [[w + .45, r], [w + .8, r * .5]], 9, this.tint('#6d7a48', .1), true); }
    for (let i = 0; i < leaves; i++) {
      const x = x0 + .7 + this.rng() * (x1 - x0 - 1.4), z = z0 + .7 + this.rng() * (z1 - z0 - 1.4); if (!keep(x, z) || (islet && Math.hypot(x - islet[0], z - islet[1]) < islet[2] + .7)) continue;
      const r = .32 + this.rng() * .3, h = w + .05 + (i % 3) * .16 + this.rng() * .1, a = this.rng() * 6; this.poly(Array.from({ length: 6 }, (_, k) => [x + Math.cos(a + k * 1.047) * r, h + (k % 2) * .05, z + Math.sin(a + k * 1.047) * r]), this.tint(i % 4 ? '#5f8450' : '#83a062', .14), [0, 1, 0]);
      if (i % 6 === 0) for (let k = 0; k < 4; k++) { const q = k * 1.57 + a, c = [x + .1, h + .42, z]; this.poly([[c[0], c[1] - .06, c[2]], [c[0] + Math.cos(q) * .16, c[1] + .16, c[2] + Math.sin(q) * .16], [c[0] + Math.cos(q + 1.2) * .16, c[1] + .16, c[2] + Math.sin(q + 1.2) * .16]], this.tint('#e5a5b8', .08), [Math.cos(q), .4, Math.sin(q)]); }
    }
    return w;
  }

  shrub(x, z, r = .6, seed = 1, hex = '#48683a') {
    addBlob(this.b, { x, y: this.g(x, z) + r * .55, z, rx: r * 1.1, ry: r * .75, rz: r, shadeHex: '#26401f', midHex: hex, sunHex: '#74904c', jit: .15, sub: 0, flattenBottom: .85, seed });
  }

  async write({ preview = process.env.PREVIEW } = {}) {
    if (process.env.TRIS) console.log('total', this.b.buckets.map(q => q.idx.length / 3));
    if (preview) { // terrain for looking at the model on its slope, never shipped
      const { n, step, half } = this, up = 12;
      for (const B of this.b.buckets) for (let i = 1; i < B.pos.length; i += 3) B.pos[i] += up;
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
        const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => { const x = (i + a) * step - half, z = (j + b) * step - half; return [x, this.g(x, z) + up, z]; });
        this.poly(q, hexToLinear((i + j) % 2 ? '#8d8a6c' : '#878467'), [0, 1, 0]);
      }
      return exportHeritageGlb(this.b, { prefix: this.id, outPath: preview });
    }
    const r = await exportHeritageGlb(this.b, { prefix: this.id, outPath: path.join(ROOT, 'public/models/heroes', `${this.id}.glb`) });
    console.log(this.id, r.triangles, 'triangles', Math.round(r.bytes / 1024), 'KB y', r.minY.toFixed(2), r.maxY.toFixed(2), 'demY', this.demY);
    return r;
  }
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

class Frame {
  constructor(s, x, z, rot, y) { Object.assign(this, { s, x, z, y, rot, c: Math.cos(rot), n: Math.sin(rot) }); }
  p([a, b, c]) { return [this.x + a * this.c + c * this.n, this.y + b, this.z - a * this.n + c * this.c]; }
  v([a, b, c]) { return [a * this.c + c * this.n, b, -a * this.n + c * this.c]; }
  xz(a, c) { const p = this.p([a, 0, c]); return [p[0], p[2]]; }
  poly(pts, col, hint, bucket) { this.s.poly(pts.map(p => this.p(p)), col, this.v(hint), bucket); }
  quad(a, b, c, d, col, hint, bucket) { this.poly([a, b, c, d], col, hint, bucket); }
  box(x0, x1, y0, y1, z0, z1, col, { bottom = false, top = true, ends = true, bucket = 0, skip = null } = {}) {
    const q = (a, b, c, d, h, k = 1) => skip && skip[0] === h[0] && skip[1] === h[2] ? 0 : this.quad(a, b, c, d, mul(col, k), h, bucket);
    q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]); q([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1]);
    if (ends) { q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]); q([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0]); }
    if (top) q([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]);
    if (bottom) q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], .7);
  }
  prism(x, z, levels, sides, col, cap = false) {
    for (let k = 1; k < levels.length; k++) for (let i = 0; i < sides; i++) {
      const o = j => (j + .5) / sides * Math.PI * 2, a = o(i), b = o(i + 1), [y0, r0] = levels[k - 1], [y1, r1] = levels[k];
      this.quad([x + Math.cos(a) * r0, y0, z + Math.sin(a) * r0], [x + Math.cos(b) * r0, y0, z + Math.sin(b) * r0], [x + Math.cos(b) * r1, y1, z + Math.sin(b) * r1], [x + Math.cos(a) * r1, y1, z + Math.sin(a) * r1], mul(col, .9 + .16 * (i % 2)), [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)]);
    }
    if (cap) { const [y, r] = levels.at(-1); this.poly(Array.from({ length: sides }, (_, i) => { const a = (i + .5) / sides * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }), col, [0, 1, 0]); }
  }
  /** Square bar between two points, open at the inner end. */
  bar(a, b, w, h, col, end = null, flat = false) {
    const d = norm(sub(b, a)), u = norm(cross(d, [0, 1, 0])).map(v => v * w / 2), P = (q, s, t) => [q[0] + u[0] * s, q[1] + t * h / 2, q[2] + u[2] * s];
    if (!flat) this.quad(P(a, -1, -1), P(b, -1, -1), P(b, -1, 1), P(a, -1, 1), col, u.map(v => -v)); if (!flat) this.quad(P(a, 1, -1), P(b, 1, -1), P(b, 1, 1), P(a, 1, 1), col, u);
    this.quad(P(a, -1, -1), P(b, -1, -1), P(b, 1, -1), P(a, 1, -1), mul(col, .8), [0, -1, 0]);
    if (end) this.quad(P(b, -1, -1), P(b, 1, -1), P(b, 1, 1), P(b, -1, 1), end, d);
  }
  /** Low balustrade along a line at deck height, with splayed uprights and a round rail. */
  rail(a, b, y, out, hex = C.wood, h = .62) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / .85)), at = (t, o, q) => [a[0] + (b[0] - a[0]) * t + out[0] * o, y + q, a[1] + (b[1] - a[1]) * t + out[1] * o], c = this.s.tint(hex, .05), hint = [out[0], 0, out[1]];
    this.quad(at(0, 0, 0), at(1, 0, 0), at(1, .07, .3), at(0, .07, .3), mul(c, .8), hint);
    for (let i = 0; i <= n; i++) this.bar(at(i / n, 0, -.05), at(i / n, .16, h), .06, .06, c);
    this.bar(at(0, .16, h), at(1, .16, h), .08, .08, mul(c, 1.15));
  }
  /** Ridge of stacked tiles along a line, sides paler than the top course. */
  ridge(pts, w, h, shade = 1, sideHex = C.ridgeSide, inner = true) {
    const s = this.s, top = s.tint(C.ridge, .05, shade), side = s.tint(sideHex, .06, shade), L = pts.length;
    const across = pts.map((_, i) => { const d = norm(sub(pts[Math.min(L - 1, i + 1)], pts[Math.max(0, i - 1)])); return norm(cross(d, [0, 1, 0])); });
    const P = (i, a, y) => [pts[i][0] + across[i][0] * a * w / 2, pts[i][1] + y, pts[i][2] + across[i][2] * a * w / 2];
    for (let i = 1; i < L; i++) {
      for (const k of [-1, 1]) {
        this.quad(P(i - 1, k * .8, -.3), P(i, k * .8, -.3), P(i, k * .8, h * .72), P(i - 1, k * .8, h * .72), side, across[i].map(v => v * k));
        this.quad(P(i - 1, k * 1.1, h * .66), P(i, k * 1.1, h * .66), P(i, 0, h * 1.12), P(i - 1, 0, h * 1.12), top, [across[i][0] * k, 1.5, across[i][2] * k]);
      }
    }
    for (const i of inner ? [0, L - 1] : [0]) { const d = sub(pts[i], pts[i ? i - 1 : 1]); this.poly([P(i, -.8, -.3), P(i, .8, -.3), P(i, 1.1, h * .66), P(i, 0, h * 1.12), P(i, -1.1, h * .66)], s.tint(C.tileEnd, .05), d); }
  }
}


/** Collision for walls made with Site.wall, cut where the ground changes. */
export function wallColl(s, walls, h = 1.7, level = null) {
  const out = [];
  for (const pts of walls) for (let q = 1; q < pts.length; q++) {
    const [ax, az] = pts[q - 1], [bx, bz] = pts[q], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 11)), px = -(bz - az) / L * .3, pz = (bx - ax) / L * .3;
    for (let i = 0; i < n; i++) {
      const P = t => [ax + (bx - ax) * t, az + (bz - az) * t], a = P(i / n), b = P((i + 1) / n), r = v => +v.toFixed(2);
      out.push({ pts: [[a[0] + px, a[1] + pz], [b[0] + px, b[1] + pz], [b[0] - px, b[1] - pz], [a[0] - px, a[1] - pz]].map(p => p.map(r)), h: r((level ?? Math.max(s.g(...a), s.g(...b), s.g(...P((i + .5) / n)))) + h) });
    }
  }
  return out;
}

/** Write the manifest, and the catalog fields of this site as a JSON patch in the temporary folder. solid lists the closed rooms, podiums the decks people can stand on. */
export function publish(s, r, { treeR, outline, coll, podiums = [], meta = {}, title, notes, treeLabel, name }) {
  const c = Math.cos(s.ry), n = Math.sin(s.ry), turn = ([x, z]) => [+(x * c + z * n).toFixed(2), +(-x * n + z * c).toFixed(2)];
  const far = Math.max(...outline.map(p => Math.hypot(...p))), reach = Math.ceil(Math.max(far, r.spanX / 2));
  const patch = {
    hero: { lat: s.lat, lon: s.lon, h: +r.maxY.toFixed(2), exclusionRadius: Math.ceil(far) + 1, exclusionOutline: outline.map(turn), excludeYards: true }, demY: s.demY,
    meta: { r: reach, ry: s.ry, coll, plat: podiums.length ? podiums.map(p => ({ pts: p.pts.map(turn), h: p.h })) : null, yOff: 0, ...meta }, treeClear: [s.lat, s.lon, treeR ?? reach, treeLabel ?? name],
  };
  writeFileSync(path.join(tmpdir(), `${s.id}.patch.json`), JSON.stringify(patch));
  writeFileSync(path.join(ROOT, 'contributions/assets', `${s.id}.json`), JSON.stringify({ id: s.id, kind: 'landmark', name: title, files: [`models/heroes/${s.id}.glb`], license: 'CC-BY-SA-4.0', attribution: 'KO-OP (yj-yu/koreaworld-rpg)', author: 'yj-yu', ownWork: true, noBrands: true, aiAssisted: true, origin: [s.lon, s.lat], notes }, null, 2) + '\n');
}

/** Coursed stone platform with a dressed edge, buried on every side. relief sets rough stones proud of the joints. */
export function podium(s, f, pw, pd, { low, deepest, rows = 3, stoneW = 1.1, relief = 0 }) {
  for (const [ax, len, off] of [[0, pw, pd], [1, pd, pw]]) for (const k of [-1, 1]) {
    const at = (u, y, e = 0) => ax ? [k * (off + e), y, u] : [u, y, k * (off + e)], hint = ax ? [k, 0, 0] : [0, 0, k];
    const n = Math.min(rows, Math.max(1, Math.round(-deepest / .42)));
    f.quad(at(-len, low), at(len, low), at(len, deepest), at(-len, deepest), s.tint(C.stoneDark, .05, .8), hint);
    for (let r = 0; r < n; r++) {
      const a = deepest + (-.17 - deepest) * r / n, b = deepest + (-.17 - deepest) * (r + 1) / n, m = Math.max(2, Math.round(len * 2 / stoneW));
      if (relief) { // rough stones over dark joints
        f.quad(at(-len, a), at(len, a), at(len, b), at(-len, b), s.tint(C.stoneDark, .05, .55), hint); const h = b - a, w = 2 * len / m, j = () => (s.rng() - .5) * .1;
        for (let i = -(r % 2) / 2; i < m; i++) { const u0 = Math.max(-len, -len + i * w), u1 = Math.min(len, -len + (i + 1) * w), g = .035; if (u1 - u0 > .2) f.poly([at(u0 + g, a + h * .2 + j() * .6, relief), at(u0 + w * .12, a + g, relief), at(u1 - w * .1, a + g, relief), at(u1 - g, b - h * .3 + j() * .6, relief), at(u1 - w * .1, b - g, relief), at(u0 + w * .06, b - g, relief)], s.tint(C.stone, .24, .92), hint); }
      } else for (let i = 0; i < m; i++) f.quad(at(-len + i / m * 2 * len, a), at(-len + (i + 1) / m * 2 * len, a), at(-len + (i + 1) / m * 2 * len, b), at(-len + i / m * 2 * len, b), s.tint(C.stone, .16, .86), hint);
    }
    const e = .07; // capstones
    f.quad(at(-len - e, -.17, e), at(len + e, -.17, e), at(len + e, 0, e), at(-len - e, 0, e), s.tint(C.stone, .05, 1.08), hint);
    f.quad(at(-len - e, 0, e), at(len + e, 0, e), at(len - .4, 0, -.4), at(-len + .4, 0, -.4), s.tint(C.stone, .05, 1.12), [0, 1, 0]);
  }
  f.quad([-pw + .4, 0, -pd + .4], [pw - .4, 0, -pd + .4], [pw - .4, 0, pd - .4], [-pw + .4, 0, pd - .4], s.tint(C.soil, .03, .78), [0, 1, 0]);
}

/** Level yard on a retaining wall of coursed blocks. Returns the deck people stand on. */
export function terrace(s, [x0, x1, z0, z1], y, { rows = 0, stoneW = 1.6, hex = '#b3aca0', top = '#b7a586', sides = 'fblr', grid = 3 } = {}) {
  const P = { f: [[x0, z1], [x1, z1], [0, 0, 1]], b: [[x0, z0], [x1, z0], [0, 0, -1]], l: [[x0, z0], [x0, z1], [-1, 0, 0]], r: [[x1, z0], [x1, z1], [1, 0, 0]] };
  for (const k of sides) {
    const [a, b, n] = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], m = Math.max(1, Math.round(L / 6));
    for (let i = 0; i < m; i++) {
      const p = at(i / m), q = at((i + 1) / m), g0 = Math.min(y - .3, s.g(...p)) - .9, g1 = Math.min(y - .3, s.g(...q)) - .9, v = (r, h) => [r[0], h, r[1]], e = r => [r[0] + n[0] * .08, r[1] + n[2] * .08], c = s.tint(C.stoneDark, .05, .8);
      s.poly([v(p, g0), v(q, g1), v(q, y - .16), v(p, y - .16)], c, n); s.poly([v(e(p), y - .16), v(e(q), y - .16), v(e(q), y), v(e(p), y)], s.tint(C.stone, .05, 1.1), n);
      const deep = y - .16 - Math.min(g0, g1) - .7, R = rows || Math.max(1, Math.round(deep / .5)), w = Math.max(1, Math.round(L / m / stoneW));
      for (let r = 0; r < R; r++) for (let j = 0; j < w; j++) { const o = (r % 2) * .5, t = u => at((i + Math.min(1, Math.max(0, u / w))) / m), A = t(j + o + .02), B = t(j + 1 + o - .02), y1 = y - .18 - deep * r / R, y0 = y1 - deep / R + .03, f = u => [u[0] + n[0] * .03, u[1] + n[2] * .03]; if (y1 < Math.min(s.g(...A), s.g(...B)) - .3 || Math.hypot(A[0] - B[0], A[1] - B[1]) < .2) continue; s.poly([v(f(A), y0), v(f(B), y0), v(f(B), y1), v(f(A), y1)], s.tint(hex, .13), n); }
    }
  }
  const nx = Math.max(1, Math.round((x1 - x0) / (grid * 2))), nz = Math.max(1, Math.round((z1 - z0) / (grid * 2)));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const X = k => x0 + (x1 - x0) * k / nx, Z = k => z0 + (z1 - z0) * k / nz; s.poly([[X(i), y, Z(j)], [X(i + 1), y, Z(j)], [X(i + 1), y, Z(j + 1)], [X(i), y, Z(j + 1)]], s.tint(top, .05), [0, 1, 0]); }
  return { pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], h: +y.toFixed(2) };
}

/** Timber hall under a curved giwa roof. Bays are listed left to right (x) and front to back. Returns its frame and key heights. */
export function hall(s, o) {
  const count = () => s.b.buckets.reduce((a, q) => a + q.idx.length / 3, 0), t0 = count();
  const { x, z, rot = 0, bays, deep, wall = {}, pal = {}, fine = !o.simple, simple = false } = o;
  const P = { wood: C.wood, beam: C.wood, rafter: C.woodPale, plaster: C.plaster, end: C.woodPale, door: C.woodDark, sof: C.soffit, bracket: C.woodPale, ...pal };
  const pod = { h: .55, over: .9, steps: [], ...o.pod }, floor = o.floor ?? .45, colH = o.colH ?? 2.6, colR = o.colR ?? .14, round = o.round ?? false;
  const R = { type: 'paljak', ex: 1.25, ez: 1.25, slope: .62, lift: .42, pitch: simple ? 1.7 : fine ? .48 : .9, n: fine ? 3 : 2, raft: simple ? 0 : fine ? .62 : 1.5, double: false, ridge: .36, ...o.roof };
  const W = bays.reduce((a, b) => a + b) / 2, D = deep.reduce((a, b) => a + b) / 2;
  const xs = [-W], zs = [D]; for (const b of bays) xs.push(xs.at(-1) + b); for (const b of deep) zs.push(zs.at(-1) - b);
  const f0 = s.frame(x, z, rot, 0), corner = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => s.g(...f0.xz(a * (W + pod.over), b * (D + pod.over)))));
  const gmax = Math.max(...corner), gmin = Math.min(...corner), y0 = (o.y ?? gmin + (gmax - gmin) * .7) + pod.h, f = s.frame(x, z, rot, y0), low = gmin - y0 - .9;

  // Coursed stone podium
  const pw = W + pod.over, pd = D + pod.over;
  if (o.far) f.box(-pw, pw, low, 0, -pd, pd, s.tint(C.stone, .06, .92)); // halls seen only over other roofs: plain base, posts and timbers on the front alone
  else if (!o.noPod) {
    podium(s, f, pw, pd, { low, deepest: gmin - y0 - .25, rows: o.podRows ?? (fine ? 3 : 1), stoneW: o.stoneW ?? (fine ? 1.1 : 1.8), relief: o.relief });
    (pod.tiers ?? []).forEach((t, i) => podium(s, s.frame(x, z, rot, y0 - pod.drop * (i + 1)), pw + t, pd + t, { low: low + pod.drop * (i + 1), deepest: gmin - y0 + pod.drop * (i + 1) - .25, rows: 2, stoneW: 1, relief: o.relief }));
  }
  for (const [side, at, w = 1.6] of pod.steps) {
    const k = side === 'f' ? 1 : side === 'b' ? -1 : 0, m = side === 'r' ? 1 : -1;
    for (let i = 0, out = 0; i < 24; i++, out += .32) {
      const top = -.18 * (i + 1), px = k ? at : m * (pw + out + .16), pz = k ? k * (pd + out + .16) : at, ground = (pod.ground ?? s.g(...f.xz(px, pz))) - y0;
      if (top < ground - .02) break;
      const c = s.tint(C.stone, .08, 1.02);
      if (k) f.box(at - w / 2, at + w / 2, ground - .4, top, Math.min(k * (pd + out), k * (pd + out + .36)), Math.max(k * (pd + out), k * (pd + out + .36)), c, { skip: [0, -k] });
      else f.box(Math.min(m * (pw + out), m * (pw + out + .36)), Math.max(m * (pw + out), m * (pw + out + .36)), ground - .4, top, at - w / 2, at + w / 2, c, { skip: [-m, 0] });
    }
  }

  const ct = floor + colH;
  // Posts on footing stones
  const inner = o.inner ?? [];
  const spots = [...xs.flatMap((px, i) => zs.map((pz, j) => [px, pz, i, j])).filter(([, , i, j]) => i === 0 || j === 0 || i === xs.length - 1 || j === zs.length - 1 || inner.some(q => q[0] === i && q[1] === j))];
  for (const [px, pz, , pj] of spots) {
    if (o.far && pj) continue;
    if (!simple) f.prism(px, pz, [[-.06, colR * 1.9], [.16, colR * 1.55]], round && fine ? 8 : 4, s.tint(C.stone, .1), true);
    const c = s.tint(P.wood, .1);
    f.prism(px, pz, round && !fine ? [[.12, colR * 1.05], [ct, colR * .9]] : round ? [[.12, colR * 1.02], [ct * .4, colR * 1.08], [ct, colR * .86]] : [[.12, colR * 1.25], [ct, colR * 1.2]], round ? (fine ? 8 : 6) : 4, c);
  }
  // Raised floor
  const fl = o.floors ?? [[-W, W, -D, D, 'maru']];
  for (const [a, b, c, d, kind] of floor > .05 ? fl : []) {
    if (kind === 'maru') {
      const n = Math.max(2, Math.round((b - a) / (fine ? .55 : 1.1)));
      for (let i = 0; i < n; i++) f.quad([a + (b - a) * i / n, floor, c], [a + (b - a) * (i + 1) / n, floor, c], [a + (b - a) * (i + 1) / n, floor, d], [a + (b - a) * i / n, floor, d], s.tint(C.maru, .12, .82), [0, 1, 0]);
    } else f.quad([a, floor, c], [b, floor, c], [b, floor, d], [a, floor, d], s.tint('#c9b27e', .03, .8), [0, 1, 0]);
    for (const [p, q, h] of [[[a, d], [b, d], [0, 0, 1]], [[a, c], [b, c], [0, 0, -1]], [[a, c], [a, d], [-1, 0, 0]], [[b, c], [b, d], [1, 0, 0]]]) f.quad([p[0], floor - .24, p[1]], [q[0], floor - .24, q[1]], [q[0], floor, q[1]], [p[0], floor, p[1]], s.tint(P.wood, .06, .95), h);
  }

  const C0 = hexToLinear('#1c1713');
  const face = (a, b, n) => { // wall plane from a to b, u along it, o outwards
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    const at = (u, y, e) => [a[0] + d[0] * u + n[0] * e, y, a[1] + d[1] * u + n[1] * e], h = [n[0], 0, n[1]];
    const q = (u0, u1, y0, y1, e, col, bucket = 0) => f.quad(at(u0, y0, e), at(u1, y0, e), at(u1, y1, e), at(u0, y1, e), col, h, bucket);
    const slab = (u0, u1, y0, y1, e0, e1, col) => { q(u0, u1, y0, y1, e1, col); if (!fine) return; f.quad(at(u0, y0, e0), at(u1, y0, e0), at(u1, y0, e1), at(u0, y0, e1), mul(col, .65), [0, -1, 0]); f.quad(at(u0, y1, e0), at(u1, y1, e0), at(u1, y1, e1), at(u0, y1, e1), mul(col, 1.05), [0, 1, 0]); };
    return { L, at, q, slab, d, h };
  };
  const shade = (hex, k = .72) => { const a = s.tint(hex, .03, .98), b = mul(a, k); return [a, a, b, b]; };
  const leaf = (F, u0, u1, a, b, kind) => {
    const wood = s.tint(P.door, .08), fr = .055, sill = kind === 'full' ? a + (b - a) * .26 : a;
    F.q(u0, u1, a, b, .0, wood);
    F.q(u0 + fr, u1 - fr, sill + fr, b - fr, .012, s.tint(C.paper, .03), 2);
    if (kind === 'full') F.q(u0 + fr, u1 - fr, a + fr, sill - .02, .012, s.tint(P.panel ?? P.wood, .06, .85));
    const n = o.bars?.[0] ?? (simple ? 3 : Math.max(2, Math.round((u1 - u0) / (fine ? .16 : .24)))), t = fine ? .011 : .014;
    for (let i = 1; i < n; i++) { const u = u0 + fr + (u1 - u0 - 2 * fr) * i / n; F.q(u - t, u + t, sill + fr, b - fr, .026, wood); }
    const rows = o.bars ? Array.from({ length: o.bars[1] }, (_, i) => (i + 1) / (o.bars[1] + 1)) : o.lattice === 'grid' ? Array.from({ length: 5 }, (_, i) => (i + 1) / 6) : fine ? [.08, .14, .46, .52, .58, .88, .94] : [.12, .5, .88];
    for (const r of rows) { const y = sill + fr + (b - sill - 2 * fr) * r; F.q(u0 + fr, u1 - fr, y - t, y + t, .03, wood); }
  };
  const infill = (F, kind, ext) => {
    if (kind === 'open') return;
    const a = colR * .9, b = F.L - a, top = ct - .28, bot = ext ? floor : Math.min(floor, .3), beam = s.tint(P.beam, .06);
    if (kind === 'gate') { // plank leaves folded back into the passage
      F.slab(a, b, top - .16, top, -.08, .08, beam);
      for (const [u, k] of [[a + .06, 1], [b - .06, -1]]) { const w = (b - a) * .47, p = [F.at(u, .14, -.04), F.at(u + k * w * .25, .14, -w), F.at(u + k * w * .25, top - .18, -w), F.at(u, top - .18, -.04)]; f.quad(...p, s.tint(P.door, .1, 1.3), [F.d[0] * k, 0, F.d[1] * k]); }
      return;
    }
    if (o.stilts && ext) {} else if (bot < .32 && kind !== 'board') F.slab(a, b, 0, bot + .02, -.12, .05, s.tint(P.skirt ?? C.stoneDark, .06)); else if (floor > .3 && kind !== 'board') { F.q(a, b, 0, floor - (P.skirt ? 0 : .2), P.skirt ? .03 : -.03, P.skirt ? s.tint(P.skirt, .04) : s.tint(C.plaster, .05, .5)); }
    F.slab(a, b, bot, bot + .17, -.08, .085, beam);
    if (kind === 'board') {
      F.q(a, b, 0, bot, -.02, s.tint(C.stoneDark, .1));
      const n = Math.max(3, Math.round((b - a) / (fine ? .32 : .6)));
      for (let i = 0; i < n; i++) { const w = (b - a) / n, c = s.tint(P.board ?? P.wood, .16, .95); F.q(a + w * i, a + w * (i + 1), bot + .17, top, .01, [c, c, mul(c, .7), mul(c, .7)]); }
      F.slab(a, b, bot + (top - bot) * .5, bot + (top - bot) * .5 + .12, 0, .07, beam); return;
    }
    const pl = shade(P.plaster);
    if (kind === 'plain') { F.q(a, b, bot + .17, top, .015, pl); return; }
    if (kind === 'hi') { // plaster framed by thin timbers with a small dark lattice window under the eave
      F.q(a, b, bot + .17, top, .015, pl); const m = F.L / 2, y1 = top - .72; F.q(a, b, y1 - .12, y1, .05, beam); F.q(m - .5, m + .5, y1, top - .06, .04, s.tint(C.woodDark, .08)); for (const u of [m - .25, m, m + .25]) F.q(u - .03, u + .03, y1, top - .06, .06, s.tint(C.woodPale, .08)); for (const u of [m - .58, m + .5]) F.q(u, u + .08, bot + .17, top, .05, beam); return;
    }
    if (kind === 'wall') { F.q(a, b, bot + .17, top, .015, pl); F.slab(a, b, bot + (top - bot) * .46, bot + (top - bot) * .46 + .14, 0, .075, beam); return; }
    if (kind === 'duo') { // a dark doorway with its two papered leaves folded back over plaster
      F.q(a, b, bot + .17, top, .015, pl); const m = F.L / 2, w = Math.min(o.leafW ?? .56, (F.L - .3) / 4), y0 = bot + .17, y1 = Math.min(top - .25, bot + 2.05), x0 = m - w, x1 = m + w, white = shade(P.leaf ?? '#e6e3da', .8);
      F.slab(a, b, y1, y1 + .14, 0, .08, beam); F.q(x0, x1, y0, y1, .03, [mul(C0, .7), mul(C0, .7), C0, C0]);
      for (const u of [x0, x1]) F.q(u - .05, u + .05, y0, y1, .06, beam);
      for (const [p, q] of [[x0 - w - .02, x0 - .06], [x1 + .06, x1 + w + .02]]) { F.q(p, q, y0 + .05, y1 - .03, .1, white); F.q(p, q, y0 + .05, y0 + (o.apron ?? .34), .115, s.tint(P.panel ?? P.wood, .06)); }
      if (x0 - w > a + .15) for (const [p, q] of [[a, x0 - w - .02], [x1 + w + .02, b]]) F.q(p, q, bot + 1.05, bot + 1.17, .05, beam); return;
    }
    if (kind === 'door' || kind === 'plank') { // one dark plank leaf in plaster, or planks between a plaster foot and head
      F.q(a, b, bot + .17, top, .015, pl); const m = F.L / 2, d = kind === 'door', u0 = d ? m - .55 : a, u1 = d ? m + .55 : b, y0 = bot + (d ? .2 : .5), y1 = Math.min(top - .3, y0 + (d ? 2 : 1.55)), n = d ? 2 : Math.max(2, Math.round((b - a) / 1.1));
      F.slab(a, b, y1, y1 + .13, 0, .08, beam); if (!d) F.slab(a, b, y0 - .13, y0, 0, .08, beam); for (let i = 0; i < n; i++) F.q(u0 + (u1 - u0) * i / n + .02, u0 + (u1 - u0) * (i + 1) / n - .02, y0, y1, .05, s.tint(P.board ?? C.woodDark, .16, 1.05)); return;
    }
    if (kind === 'brick') { F.q(a, b, bot + .17, top, .015, pl); const y1 = bot + (top - bot) * .5; for (let r = 0; r < 4; r++) { const h = (y1 - bot - .17) / 4; F.q(a, b, bot + .17 + h * r + .02, bot + .17 + h * (r + 1) - .02, .06, s.tint('#8d6552', .12)); } F.slab(a, b, y1, y1 + .14, 0, .075, beam); return; }
    if (kind === 'win' || kind === 'tall') {
      const tall = kind === 'tall'; F.q(a, b, bot + .17, top, .015, pl); const m = F.L / 2, w = tall ? .5 : Math.min(.62, F.L * .28), y1 = bot + (tall ? .36 : .62), y2 = Math.min(top - .2, y1 + (tall ? 1.6 : 1.15));
      F.slab(a, b, y1 - .13, y1, 0, .08, beam); F.slab(m - w - .09, m + w + .09, y2, y2 + .1, 0, .08, beam);
      for (const k of [-1, 1]) F.q(m + k * (w + .045) - .045, m + k * (w + .045) + .045, y1, y2, .07, beam);
      leaf({ ...F, q: (p, q, r, t, e, c, k) => F.q(p, q, r, t, e + .03, c, k) }, m - w, m, y1, y2, 'half'); leaf({ ...F, q: (p, q, r, t, e, c, k) => F.q(p, q, r, t, e + .03, c, k) }, m, m + w, y1, y2, 'half'); return;
    }
    // Lattice doors, a transom over the head when the post is tall
    const n = /^\d/.test(kind) ? +kind[0] : F.L > 3.1 ? 4 : 2, head = Math.min(top - .02, bot + 2.15), w = (b - a) / n;
    for (let i = 0; i < n; i++) leaf(F, a + w * i, a + w * (i + 1), bot + .17, head, 'full');
    F.slab(a, b, head, head + .12, 0, .08, beam); if (top - head > .2) F.q(a, b, head + .12, top, .01, shade(P.plaster, .8));
  };
  const runs = { f: xs.slice(1).map((q, i) => [[xs[i], D], [q, D], [0, 1]]), b: xs.slice(1).map((q, i) => [[xs[i], -D], [q, -D], [0, -1]]), l: zs.slice(1).map((q, i) => [[-W, zs[i]], [-W, q], [-1, 0]]), r: zs.slice(1).map((q, i) => [[W, zs[i]], [W, q], [1, 0]]) };
  if (o.far) for (const [x0, z0, x1, z1, h] of [[-W, -D, W, -D, [0, 0, -1]], [-W, -D, -W, D, [-1, 0, 0]], [W, -D, W, D, [1, 0, 0]]]) { const c = s.tint(P.plaster, .03, .95), d = mul(c, .75); f.quad([x0, 0, z0], [x1, 0, z1], [x1, ct + .3, z1], [x0, ct + .3, z0], [c, c, d, d], h); }
  for (const k of o.far ? 'f' : 'fblr') runs[k].forEach(([a, b, n], i) => infill(face(a, b, n), (wall[k] ?? [])[i] ?? (wall[k] ?? ['wall']).at(-1), true));
  for (const [ax, i, j, kind, dir = 1] of o.partitions ?? []) { // ax x: plane across the depth at post line i, ax z: along the width at line j
    const F = ax === 'x' ? face([xs[i], zs[j]], [xs[i], zs[j + 1]], [dir, 0]) : face([xs[i], zs[j]], [xs[i + 1], zs[j]], [0, dir]); infill(F, kind, true);
  }
  // Tie beam and purlin around the head of the posts, cross beams between them
  const beams = (y0, y1, e, hex) => { for (const k of o.far ? 'f' : 'fblr') { const [a] = runs[k][0], [, b, n] = runs[k].at(-1), F = face(a, b, n); F.slab(-.12, F.L + .12, y0, y1, -.1, e, s.tint(hex, .04, .8)); } };
  beams(ct - .28, ct, .1, P.beam); beams(ct + .06, ct + .32, .13, P.purlin ?? P.beam);
  if (o.crossBeams !== false) for (let i = 1; i < xs.length - 1; i++) f.box(xs[i] - .13, xs[i] + .13, ct + .02, ct + .36, -D + .1, D - .1, s.tint(P.beam, .06, .62), { bottom: true, top: false, ends: false });
  if (o.bracket) for (const [px, pz, i, j] of spots) {
    const dirs = []; if (j === 0) dirs.push([0, 1]); if (j === zs.length - 1) dirs.push([0, -1]); if (R.type !== 'matbae') { if (i === 0) dirs.push([-1, 0]); if (i === xs.length - 1) dirs.push([1, 0]); }
    f.prism(px, pz, [[ct - .02, colR * 1.35], [ct + .1, colR * 1.9]], 4, s.tint(P.bracket, .05), false);
    for (const [dx, dz] of dirs) for (let t = 0; t < o.bracket; t++) {
      const e = .42 + t * .22, y = ct - .12 + t * .2, w = .07, U = (a, h, k) => [px + dx * a + dz * w * k, h, pz + dz * a + dx * w * k], c = s.tint(t % 2 ? P.bracket2 ?? P.bracket : P.bracket, .05);
      const prof = [[0, y - .1], [e * .6, y - .1], [e, y + .06], [e * .78, y + .14], [0, y + .14]];
      for (const k of [-1, 1]) f.poly(prof.map(([a, h]) => U(a, h, k)), c, [dz * k, 0, dx * k]);
      f.quad(U(e * .6, y - .1, -1), U(e * .6, y - .1, 1), U(e, y + .06, 1), U(e, y + .06, -1), mul(c, .75), [dx, -1, dz]); f.quad(U(0, y - .1, -1), U(0, y - .1, 1), U(e * .6, y - .1, 1), U(e * .6, y - .1, -1), mul(c, .6), [0, -1, 0]); f.quad(U(e, y + .06, -1), U(e, y + .06, 1), U(e * .78, y + .14, 1), U(e * .78, y + .14, -1), c, [dx, 1, dz]);
    }
  }

  const t1 = count(), top = roof(s, f, { W, D, yw: ct + .32, P, fine, simple, lean: o.far, ...R });
  for (const [i, chars, w = 1.5, col, ink] of o.plaques ?? (o.plaque ? [o.plaque] : [])) { // name board over the given bay, strokes only hint at the lettering
    const m = (xs[i] + xs[i + 1]) / 2, y = ct + (o.plaqueY ?? -.06), F = face([m - w / 2, D + .22], [m + w / 2, D + .22], [0, 1]);
    f.quad(F.at(0, y - .1, 0), F.at(w, y - .1, 0), F.at(w, y + .5, .16), F.at(0, y + .5, .16), s.tint(P.plaqueFrame ?? '#4a3024', .03), F.h); f.quad(F.at(.06, y - .04, .02), F.at(w - .06, y - .04, .02), F.at(w - .06, y + .44, .165), F.at(.06, y + .44, .165), s.tint(col ?? P.plaque ?? '#1d1a18', .02), F.h);
    const cw = (w - .2) / chars; for (let c = 0; c < chars; c++) for (let j = 0; j < 6; j++) { const z = (c * 5 + i) % 3, V = j > 2, u = .1 + cw * (c + (V ? .2 + (j - 3) * (.24 + z * .03) : .12 + ((j + z) % 3) * .08)), L = V ? .04 : cw * (.72 - ((j + z) % 3) * .15), v = V ? (j + z) % 3 * .07 : .05 + j * (.12 + z * .015), h = V ? .36 - (j + z) % 3 * .1 : .04, sl = V && (j + z) % 3 ? ((j + z) % 3 - 1.5) * .3 * cw : 0, rs = V ? 0 : ((j + z) % 2) * .03, e = q => .035 + (q + .04) / .54 * .16; f.quad(F.at(u, y + v, e(v)), F.at(u + L, y + v, e(v)), F.at(u + L + sl, y + v + h + rs, e(v + h)), F.at(u + sl, y + v + h, e(v + h)), s.tint(ink ?? P.ink ?? '#e8e0cb', .02), F.h); }
  }
  if (process.env.TRIS) console.log(x, z, 'body', t1 - t0, 'roof', count() - t1);
  const box = (ax, az, h) => { const c = [[-ax, -az], [ax, -az], [ax, az], [-ax, az]].map(q => f.xz(...q).map(v => +v.toFixed(2))); return { pts: c, h: +(y0 + h).toFixed(2) }; };
  const solid = (o.solid ?? [[-W - .1, W + .1, -D - .1, D + .1]]).map(([a, b, c, d]) => ({ pts: [[a, c], [b, c], [b, d], [a, d]].map(q => f.xz(...q).map(v => +v.toFixed(2))), h: +(y0 + top).toFixed(2) }));
  return { solid, f, y0, floorY: y0 + floor, ct, top: y0 + top, W, D, xs, zs, pw, pd, body: box(W + .1, D + .1, top), podium: { pts: box(pw, pd, 0).pts, h: +y0.toFixed(2) } };
}

export function roof(s, f, { fine = true, simple = false, lean = false, W, D, yw, P, type, ex, ez, slope, lift, pitch, n, raft, flat = false, double: dbl, ridge, gable, gableHex = C.plaster }) {
  const X = W + ex, Z = D + ez, rise = Z * slope, mat = type === 'matbae', dg = mat ? 0 : (gable ?? Math.min(Z * .52, ex + W * .35)), gx = X - dg, eave = yw + .02;
  const curve = t => t * (.66 + .34 * t), up = (c, d) => lift * Math.pow(Math.max(0, 1 - c / Math.max(3.4, Math.min(X, Z) * .85)), 2.1) * Math.max(0, 1 - d / (Z * .8));
  const flare = (c, d) => .22 * Math.pow(Math.max(0, 1 - c / 3), 2) * Math.max(0, 1 - d / 1.2);
  // Skin height d metres in from the eave, c metres from the corner. The end hips share it, so the corners meet.
  const yy = (d, c) => eave + rise * curve(d / Z) + up(c, d);
  const long = (px, d, k) => { const c = X - Math.abs(px); return [px, yy(d, mat ? c + 1.2 : c), k * (Z - d + flare(c, d))]; };
  const end = (pz, d, k) => { const c = Z - Math.abs(pz); return [k * (X - d + flare(c, d)), yy(d, c), pz]; };
  const course = (pt, a0, b, da, db, hint, segs, step) => {
    const a = a0;
    const m = Math.max(1, Math.round((b - a) / step));
    for (let i = 0; i < m; i++) {
      const u = [a + (b - a) * i / m, a + (b - a) * (i + .5) / m, a + (b - a) * (i + 1) / m], dm = q => da + (db - da) * (q - a) / (b - a), base = s.tint(C.tile, .13), ns = Math.max(1, Math.round(segs * Math.max(dm(u[1]), .1) / Z + .3));
      if (simple && !flat) { const A = k => pt(u[0], dm(u[0]) * k / ns), E = k => pt(u[2], dm(u[2]) * k / ns), lo = q => [q[0], q[1] - .2, q[2]]; for (let k = 0; k < ns; k++) f.quad(A(k), E(k), E(k + 1), A(k + 1), mul(base, i % 2 ? 1.05 : .82), hint); f.quad(lo(A(0)), lo(E(0)), E(0), A(0), s.tint(C.tileEnd, .1, .5), [hint[0], 0, hint[2]]); continue; }
      if (flat) { // cover and trough rows as alternate strips, a dabbed end tile on each cover row
        const A = k => pt(u[0], dm(u[0]) * k / ns), E = k => pt(u[2], dm(u[2]) * k / ns), h = [hint[0], 0, hint[2]], lo = q => [q[0], q[1] - .24, q[2]], cover = i % 2 === 0;
        for (let k = 0; k < ns; k++) f.quad(A(k), E(k), E(k + 1), A(k + 1), mul(base, cover ? 1.2 : .66), hint);
        const a = A(0), e = E(0);
        if (cover) { const v = Math.min(b, a0 + (b - a0) * (i + 2) / m), z = pt(v, 0); f.quad(lo(a), lo(z), z, a, s.tint(P.fascia ?? C.woodDark, .06), h); const o = q => [q[0] + h[0] * .015, q[1], q[2] + h[2] * .015]; f.quad(o([a[0], a[1] - .13, a[2]]), o([e[0], e[1] - .13, e[2]]), o([e[0], e[1] + .02, e[2]]), o([a[0], a[1] + .02, a[2]]), s.tint(C.dab, .07), h); }
        continue;
      }
      const at = (j, k) => { const p = pt(u[j], dm(u[j]) * k / ns); return j === 1 ? [p[0], p[1] + .075, p[2]] : p; };
      for (let k = 0; k < ns; k++) { const c = mul(base, .9 + s.rng() * .2); f.quad(at(0, k), at(1, k), at(1, k + 1), at(0, k + 1), c, hint); f.quad(at(1, k), at(2, k), at(2, k + 1), at(1, k + 1), mul(c, .78), hint); }
      const [A, B, E] = [at(0, 0), at(1, 0), at(2, 0)], down = q => [q[0], q[1] - (fine ? .1 : .19), q[2]], h = [hint[0], 0, hint[2]];
      if (!fine) { f.poly([down(A), down(E), E, B, A], s.tint(C.tileEnd, .1, .5), h); continue; }
      f.quad(down(A), down(E), E, A, s.tint(C.tileEnd, .1, .55), h); { const m = [B[0] + h[0] * .012, B[1], B[2] + h[2] * .012], x = [(E[0] - A[0]) * .3, 0, (E[2] - A[2]) * .3], w = s.tint(C.dab, .06); f.quad([m[0] - x[0], m[1] - .14, m[2] - x[2]], [m[0] + x[0], m[1] - .14, m[2] + x[2]], [m[0] + x[0] * .7, m[1] + .01, m[2] + x[2] * .7], [m[0] - x[0] * .7, m[1] + .01, m[2] - x[2] * .7], w, h); } const lo = q => [q[0], q[1] - .24, q[2]]; f.quad(lo(A), lo(E), down(E), down(A), s.tint(P.fascia ?? C.woodDark, .06), h);
    }
  };
  for (const k of [-1, 1]) {
    course((u, d) => long(u, d, k), -gx, gx, Z, Z, [0, 1, k], n, pitch);
    if (mat) continue;
    course((u, d) => long(u, d, k), -X, -gx, 0, dg, [0, 1, k], n, pitch); course((u, d) => long(u, d, k), gx, X, dg, 0, [0, 1, k], n, pitch);
    const zc = Z - dg;
    if (zc > .1) course((u, d) => end(u, d, k), -zc, zc, dg, dg, [k, 1, 0], n, pitch);
    course((u, d) => end(u, d, k), -Z, -zc, 0, dg, [k, 1, 0], n, pitch); course((u, d) => end(u, d, k), zc, Z, dg, 0, [k, 1, 0], n, pitch);
  }
  // Gables with barge boards
  for (const k of [-1, 1]) {
    const gi = mat ? W + .05 : gx - .22, ds = Array.from({ length: fine ? 5 : 3 }, (_, i) => dg + (Z - dg) * i / (fine ? 4 : 2)), sk = (d, e, dy) => { const p = long(gx - .01, d, 1); return [k * e, p[1] + dy, Z - d]; };
    const line = ds.map(d => sk(d, gi, -.1)), back = [...line].reverse().slice(1).map(p => [p[0], p[1], -p[2]]);
    const lowY = mat ? yw - .05 : yy(dg, Z) - .05, g = [...line, ...back]; g[0] = [g[0][0], Math.max(lowY, g[0][1] - .05), g[0][2]];
    if (mat) f.poly([[k * gi, lowY, D], ...line.filter(p => p[2] < D), ...back.filter(p => p[2] > -D), [k * gi, lowY, -D]], s.tint(gableHex, .03, .7), [k, 0, 0]);
    else f.poly(g, s.tint(gableHex, .03, .82), [k, 0, 0]);
    for (const m of [-1, 1]) for (let i = 1; i < ds.length; i++) {
      const a = sk(ds[i - 1], gx, 0), b = sk(ds[i], gx, 0), Q = (p, dy, e = 0) => [p[0] + k * e, p[1] + dy, p[2] * m];
      f.quad(Q(a, -.44, .02), Q(b, -.44, .02), Q(b, -.02, .02), Q(a, -.02, .02), s.tint(P.barge ?? C.wood, .05), [k, 0, 0]); if (!lean) f.quad(Q(a, -.44, .02), Q(b, -.44, .02), Q(b, -.3, -Math.max(.2, mat ? X - W : .2)), Q(a, -.3, -Math.max(.2, mat ? X - W : .2)), s.tint(P.sof, .04, .5), [0, -1, 0]);
    }
    if (lean) continue;
    if (!mat) for (let i = -3; i <= 3; i++) { const pz = i * (Z - dg) * .22, t = sk(Z - Math.abs(pz), gi, -.3)[1], b = lowY; if (t > b + .1) f.quad([k * (gi + .03), b, pz - .035], [k * (gi + .03), b, pz + .035], [k * (gi + .03), t, pz + .035], [k * (gi + .03), t, pz - .035], s.tint(C.wood, .05), [k, 0, 0]); }
    else if (P.windBoard) { // boards hung under the barge to shelter the gable
      const n = 9, yt = pz => sk(Z - Math.abs(pz), gx - .3, -.3)[1], q = i => -D - ez * .35 + (2 * D + ez * .7) * i / n;
      for (let i = 0; i < n; i++) { const a = q(i), b = q(i + 1), lo = yw - .75; f.quad([k * (gx - .14), lo, a + .02], [k * (gx - .14), lo, b - .02], [k * (gx - .14), yt(b), b - .02], [k * (gx - .14), yt(a), a + .02], s.tint(P.windBoard, .09), [k, 0, 0]); }
    } else { const t = yw + (yy(Z, 9) - yw) * .45; f.box(k * gi - .08, k * gi + .1, t, t + .2, -D * .55, D * .55, s.tint(P.beam, .05, .8), { bottom: true }); f.box(k * gi - .08, k * gi + .1, t, yy(Z, 9) - .2, -.1, .1, s.tint(P.beam, .05, .8)); }
  }
  // Soffit and rafters
  const wallAt = (u, L) => Math.max(-L, Math.min(L, u));
  const under = (pt, half, wl, other, k, side) => {
    const m = lean ? 2 : simple || flat && !fine ? 4 : raft && raft < .8 ? 8 : 6, inn = u => side ? [k * other, yw + .22, wallAt(u, wl)] : [wallAt(u, wl), yw + .22, k * other], col = s.tint(P.sof, .03, .62), outc = s.tint(P.sof, .03, fine ? .9 : .6), drop = p => [p[0], p[1] - .23, p[2]];
    for (let i = 0; i < m; i++) { const a = -half + 2 * half * i / m, b = -half + 2 * half * (i + 1) / m; f.quad(drop(pt(a, .04, k)), drop(pt(b, .04, k)), inn(b), inn(a), [outc, outc, col, col], [0, -1, 0]); }
    if (!raft) return;
    const c = Math.round(2 * half / raft);
    for (let i = 0; i <= c; i++) {
      const u = -half + .12 + (2 * half - .24) * i / c, e = pt(u, .2, k), w = inn(u); f.bar([w[0], yw + .1, w[2]], [e[0], e[1] - .33 - (dbl ? .1 : 0), e[2]].map((v, j) => dbl ? w[j] * .3 * (j === 1 ? 0 : 1) + (j === 1 ? v + .06 : v * .7) : v), .13, .13, s.tint(P.rafter, .08, .8), s.tint(P.end, .05), !fine || flat);
      if (dbl) f.bar([w[0] * .5 + e[0] * .5, e[1] - .16, w[2] * .5 + e[2] * .5], [e[0], e[1] - .3, e[2]], .1, .1, s.tint(P.flying ?? P.rafter, .08, .9), s.tint(P.end, .05));
    }
  };
  for (const k of [-1, 1]) { under(long, X, mat ? X : W, D, k, false); if (!mat) under(end, Z, D, W, k, true); }
  // Ridges
  const nr = fine && !flat ? 4 : simple ? 1 : 2, crest = yy(Z, 99), rr = Array.from({ length: fine ? 7 : simple ? 3 : 5 }, (_, i) => { const u = -1 + i / (fine ? 3 : simple ? 1 : 2); return [u * (gx - .02), crest + .1 + Math.pow(Math.abs(u), 3) * .2, 0]; });
  f.ridge(rr, .34, ridge, 1, P.ridgeSide);
  for (const k of [-1, 1]) for (const m of [-1, 1]) {
    const rake = Array.from({ length: nr + 1 }, (_, i) => { const d = Z - .12 - (Z - .12 - dg - (mat ? .1 : 0)) * i / nr, p = long(k * (gx - .16), d, m); return [p[0], p[1] + .06 + (i === nr ? .1 : 0), p[2]]; });
    f.ridge(rake, .26, ridge * .55, .95, P.ridgeSide, false);
    if (!mat) f.ridge(Array.from({ length: nr + 1 }, (_, i) => { const d = dg - (dg - .1) * i / nr, p = long(k * (X - d), d, m); return [p[0], p[1] + .05 + (i === nr ? .12 : 0), p[2]]; }), .27, ridge * .58, .95, undefined, false);
  }
  return crest + .3 + ridge * 1.12;
}
