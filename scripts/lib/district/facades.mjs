// Facades and outdoor parts shared by the districts. World metres and metres above sea level, like site.mjs.
// `e` is one wall edge from area.walls(). Every pattern puts what is seen from the street in the standard version
// and joints, thin frames and handrails in the detailed one.
import { fin, plant, roofSurface, ribbon, addBlob, lathe, along, GLASS, GLOW } from './site.mjs';

/** Glass set back behind a lattice of slim uprights and floor bands: precast or painted metal grids. */
export function lattice(a, e, { s0 = 0, s1 = e.len, y0, floors, h, bay = 1.6, post = .42, band = .55, out = .12, depth = .35, wall = 0xe4e4e0, glass = 0x3f5c74, glow = 0x566a73, lit = .16, sill = 0, major = 0, wide = 0 }) {
  const lo = a.up(y0), n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n;
  e.quad(a.b, s0, s1, lo, lo + floors * h, -depth, glass, GLASS);
  for (let f = 0; f < floors; f++) {
    const y = lo + f * h;
    for (let c = 0; c < n; c++) if (a.rnd() < lit) e.quad(a.b, s0 + c * w + post / 2, s0 + (c + 1) * w - post / 2, y + band / 2 + sill, y + h - band / 2, -depth + .03, glow, GLOW);
    if (sill) e.quad(a.b, s0, s1, y + band / 2, y + band / 2 + sill, -depth + .05, wall);
    e.quad(a.d, s0, s1, y + h * .68, y + h * .68 + .07, -depth + .06, 0xaab2b5);
  }
  for (let f = 0; f <= floors; f++) fin(a.b, e, s0, s1, Math.max(lo, lo + f * h - band / 2), Math.min(lo + floors * h, lo + f * h + band / 2), -depth, out * .8, wall);
  for (let c = 0; c <= n; c++) {
    const big = major && c % major === 0 ? (wide || post * 1.8) : post, s = Math.min(s1 - big / 2, Math.max(s0 + big / 2, s0 + c * w));
    fin(a.b, e, s - big / 2, s + big / 2, lo, lo + floors * h, -depth, out, wall);
  }
}
/** Ribbon windows under broad metal louvre bands, one a floor. */
export function louvres(a, e, { s0 = 0, s1 = e.len, y0, floors, h, window = 1.5, out = .45, wall = 0xb9bdbf, dark = 0x7f868a, glass = 0x35526a, glow = 0x566a73, lit = .15, bay = 3.6 }) {
  const n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n;
  for (let f = 0; f < floors; f++) {
    const y = a.up(y0) + f * h, t = y + window, k = (h - window) / 5;
    e.quad(a.b, s0, s1, y, t, -.25, glass, GLASS);
    for (let c = 0; c < n; c++) if (a.rnd() < lit) e.quad(a.b, s0 + c * w + .08, s0 + (c + 1) * w - .08, y + .1, t - .1, -.22, glow, GLOW);
    for (let c = 1; c < n; c++) e.quad(a.d, s0 + c * w - .04, s0 + c * w + .04, y, t, -.2, 0x9aa2a6);
    fin(a.b, e, s0, s1, t, y + h, -.25, out, wall);
    e.quad(a.b, s0, s1, t + k * 2.1, t + k * 2.35, out + .015, dark); e.quad(a.b, s0, s1, t + k * 3.7, t + k * 3.95, out + .015, dark);
    for (const j of [.9, 1.5, 3, 4.5]) e.quad(a.d, s0, s1, t + k * j, t + k * j + .07, out + .015, dark);
    if (e.len > 12) for (let i = 0; i < e.len / 14; i++) { const s = s0 + a.rnd() * (s1 - s0 - 6), j = 1 + Math.floor(a.rnd() * 3); e.quad(a.d, s, s + 3 + a.rnd() * 3, t + k * j, t + k * j + .22, out + .06, 0xd3d6d6); }
  }
}
/** Curtain wall with floor bands and slim uprights standing proud of the glass. */
export function finned(a, e, { s0 = 0, s1 = e.len, y0, floors, h, bay = 1.5, band = .5, wall = 0xe6e7e4, dark = 0x2d363c, glass = 0x486271, glow = 0x566a73, lit = .18, every = 1, proud = .28, fins = true }) {
  const lo = a.up(y0), n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n;
  e.quad(a.b, s0, s1, lo, lo + floors * h, 0, glass, GLASS);
  for (let f = 0; f < floors; f++) {
    const y = lo + f * h;
    for (let c = 0; c < n; c++) if (a.rnd() < lit) e.quad(a.b, s0 + c * w + .06, s0 + (c + 1) * w - .06, y + band, y + h - .15, .02, glow, GLOW);
    fin(a.b, e, s0, s1, y - band / 2, y + band / 2, 0, proud + .1, wall);
    e.quad(a.d, s0, s1, y + h * .35, y + h * .35 + .06, .03, 0x8d979c);
  }
  if (fins) for (let c = 0; c <= n; c++) { const s = Math.min(s1 - .05, Math.max(s0 + .05, s0 + c * w)); if (c % every === 0) fin(a.b, e, s - .05, s + .05, lo, lo + floors * h, 0, proud, dark); else e.quad(a.d, s - .03, s + .03, lo, lo + floors * h, .03, dark); }
}
/** Shop or lobby front from the sloping ground up to `top`: glass between posts, dark plinth, warm light at night. */
export function shopfront(a, e, { s0 = 0, s1 = e.len, low, top, o = 0, bay = 3, frame = 0x3a4146, glow = 0x7d7663, lit = .55, head = .5, wall = 0xd9d9d5 }) {
  const lo = a.up(low), hi = a.up(top), n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n;
  e.quad(a.b, s0, s1, lo, hi - head, o, 0x50636c, GLASS); fin(a.b, e, s0, s1, hi - head, hi, o, o + .1, wall);
  const foot = Math.max(lo, hi - 4.2);
  for (let c = 0; c < n; c++) if (a.rnd() < lit) e.quad(a.b, s0 + c * w + .1, s0 + (c + 1) * w - .1, foot + .15, hi - head - .1, o + .02, glow, GLOW);
  for (let c = 0; c <= n; c++) { const s = Math.min(s1 - .07, Math.max(s0 + .07, s0 + c * w)); e.quad(a.b, s - .07, s + .07, lo, hi - head, o + .05, frame); }
  e.quad(a.d, s0, s1, hi - head - 1, hi - head - .92, o + .05, frame);
}
/** Handrail along model points [[x, y, z], ...], flat bars and posts: 2 triangles each. Close-up version only. */
export function rail(a, points, { h = 1.1, gap = 2.6, bars = 2, hex = 0xc3c8ca } = {}) {
  for (let i = 0; i + 1 < points.length; i++) {
    const p = points[i], q = points[i + 1], l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(l / gap)), at = (t, y) => p.map((v, k) => v + (q[k] - v) * t + (k === 1 ? y : 0));
    for (let k = 1; k <= bars; k++) ribbon(a.d, [at(0, h * k / bars), at(1, h * k / bars)], k === bars ? .07 : .03, hex);
    for (let k = 0; k <= n; k++) ribbon(a.d, [at(k / n, 0), at(k / n, h)], .05, hex, { across: [(q[0] - p[0]) / l, 0, (q[2] - p[2]) / l] });
  }
}
/** Closed block: walls all round, a roof and no floor. */
export function prism(a, ring, low, top, hex, { detail = false, roof = hex } = {}) {
  if (!detail && top - low > .25) roofSurface(a.b, a.ring(ring), a.up(low), a.up(top), { housing: true });
  a.walls(ring, e => e.quad(detail ? a.d : a.b, 0, e.len, a.up(low), a.up(top), 0, hex)); a.slab(ring, top, roof, { detail });
}
/** Raised deck: slab with a pale edge, glass front below it down to the ground, handrail on top. `skip` lists edges left bare. */
export function deck(a, ring, top, { edge = 0xdcdcd8, floor = 0xb4b1a8, front = true, skip = [], handrail = true, gaps = [], thick = .9, low } = {}) {
  a.slab(ring, top, floor); a.floor(ring, top);
  a.walls(ring, (e, i) => {
    if (skip.includes(i)) return;
    const mid = e.p(e.len / 2, 0), base = low ?? a.ground(mid[0] + a.X, mid[2] + a.Z) - 3;
    fin(a.b, e, 0, e.len, a.up(top) - thick, a.up(top) + .12, 0, .15, edge);
    if (front && top - base > 5) shopfront(a, e, { low: base, top: top - thick, o: -.6, head: .3 }); else e.quad(a.b, 0, e.len, a.up(base), a.up(top) - thick, 0, edge);
    if (handrail) {
      // `gaps`: [x, z, width] in world metres, where a bridge or a stair meets the edge.
      const at = v => e.p(v, a.up(top) + .1, -.1), cut = gaps.map(([x, z, w]) => { const [u, v] = a.at([x, z]), o = e.p(0, 0), t = (u - o[0]) * e.dx + (v - o[2]) * e.dz; return Math.hypot(u - e.p(t, 0)[0], v - e.p(t, 0)[2]) < 1.5 && t > 0 && t < e.len ? [t - w / 2, t + w / 2] : null; }).find(Boolean);
      for (const [s, t] of cut ? [[.1, cut[0]], [cut[1], e.len - .1]] : [[.1, e.len - .1]]) if (t - s > .5) rail(a, [at(s), at(t)]);
    }
  });
}
/** Straight stair between two world points. Its lower end reaches into the ground. */
export function stairs(a, from, to, y0, y1, width, hex = 0xc9c6bd) {
  a.ramp(from, to, y0, y1, width);
  const n = Math.max(2, Math.round(Math.abs(y1 - y0) / .2)), [p, q] = [a.at(from), a.at(to)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l;
  const at = (t, s, y) => [p[0] + dx * l * t - dz * s * width / 2, a.up(y), p[1] + dz * l * t + dx * s * width / 2];
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, y = y0 + (y1 - y0) * (i + 1) / n, o = y0 + (y1 - y0) * i / n;
    a.b.pushQuad(0, at(t0, -1, o), at(t0, -1, y), at(t0, 1, y), at(t0, 1, o), hex, [-dx, 0, -dz]);
    a.b.pushQuad(0, at(t0, -1, y), at(t1, -1, y), at(t1, 1, y), at(t0, 1, y), hex, [0, 1, 0]);
  }
  for (const s of [-1, 1]) {
    const b = [at(0, s, y0 - 3), at(0, s, y0 + .9), at(1, s, y1 + .9), at(1, s, y0 - 3)]; a.b.pushQuad(0, ...b, hex, [-dz * s, 0, dx * s]);
    rail(a, [at(0, s, y0 + .9), at(1, s, y1 + .9)], { h: .9, gap: 2, bars: 2 });
  }
}
/** Round columns at world points. */
export function columns(a, points, low, top, r, hex = 0xe2e2de) { for (const p of points) { const [x, z] = a.at(p); lathe(a.b, x, z, [[r, a.up(low)], [r, a.up(top)]], hex, { sides: 10 }); } }
/** Rows of tilted solar panels between two world points, `rows` deep. */
export function solar(a, from, to, y, { rows = 3, pitch = 3.2, w = 2.1, tilt = .9 } = {}) {
  const [p, q] = [a.at(from), a.at(to)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, Y = a.up(y);
  for (let r = 0; r < rows; r++) {
    const at = (s, o, h) => [p[0] + dx * s - dz * (r * pitch + o), Y + h, p[1] + dz * s + dx * (r * pitch + o)];
    const panel = [at(0, 0, .5), at(l, 0, .5), at(l, w, .5 + tilt), at(0, w, .5 + tilt)];
    a.b.pushQuad(0, ...panel, 0x2a3a55, [0, 1, 0]);
    roofSurface(a.b, panel.reverse().map(([x, , z]) => [x, z]), Y, Y + .5 + tilt, { fall: [tilt, w] });
    for (let s = 1.7; s < l; s += 1.7) a.d.pushQuad(0, at(s, 0, .53), at(s + .06, 0, .53), at(s + .06, w, .53 + tilt), at(s, w, .53 + tilt), 0x9fb0bf, [0, 1, 0]);
  }
}
/** Planter with shrubs along a line. */
export function planter(a, from, to, y, { w = 1.4, h = .5, hex = 0xb9b5ab, green = 0x5c7442 } = {}) {
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]), ring = [along(from, to, 0, w / 2), along(from, to, 1, w / 2), along(from, to, 1, -w / 2), along(from, to, 0, -w / 2)];
  prism(a, ring, y - 1, y + h, hex, { roof: green });
  for (let s = .8; s < l; s += 3.2) { const [x, z] = a.at(along(from, to, s / l, (a.rnd() - .5) * .3)); addBlob(a.d, { x, y: a.up(y + h) + .2, z, rx: .8, ry: .5, rz: .7, hex: green, sub: 0, seed: 1 + Math.floor(a.rnd() * 99) }); }
}
export { plant };
