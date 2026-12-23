// Small helpers for the round 7 Busan and Ulsan models (copied from r6-ulsan/shared.mjs, same repository).
import { addBox, slab, walls, ringArea, ribbon } from '../leveled-kit.mjs';

export const TAU = Math.PI * 2;
export const lerp = (a, b, t) => a + (b - a) * t;
export const range = n => Array.from({ length: n }, (_, i) => i);

/** Points on a circle, x = cos, z = sin. */
export const circle = (cx, cz, r, n, off = 0) => range(n).map(i => [cx + Math.cos(off + i / n * TAU) * r, cz + Math.sin(off + i / n * TAU) * r]);

/** Turn everything already built: local x goes to (cos a, sin a), then move. */
export function place(L, a, dx = 0, dz = 0, dy = 0) {
  const c = Math.cos(a), s = Math.sin(a);
  for (const k of [L.b, L.d]) for (const { pos, norm } of k.buckets) for (let i = 0; i < pos.length; i += 3) {
    const [x, z] = [pos[i], pos[i + 2]], [u, v] = [norm[i], norm[i + 2]];
    pos[i] = c * x - s * z + dx; pos[i + 1] += dy; pos[i + 2] = s * x + c * z + dz;
    norm[i] = c * u - s * v; norm[i + 2] = s * u + c * v;
  }
}

/** Build a part in its own axes and add it to L turned by a and moved. */
export function part(L, make, a, dx, dz, dy = 0) {
  const at = [L.b, L.d].map(k => k.buckets.map(q => q.pos.length));
  make(L);
  const c = Math.cos(a), s = Math.sin(a);
  [L.b, L.d].forEach((k, n) => k.buckets.forEach(({ pos, norm }, m) => {
    for (let i = at[n][m]; i < pos.length; i += 3) {
      const [x, z] = [pos[i], pos[i + 2]], [u, v] = [norm[i], norm[i + 2]];
      pos[i] = c * x - s * z + dx; pos[i + 1] += dy; pos[i + 2] = s * x + c * z + dz;
      norm[i] = c * u - s * v; norm[i + 2] = s * u + c * v;
    }
  }));
}

export const ringWall = (b, ring, y0, y1, hex, bucket = 0, o = 0) => walls(ring, e => e.quad(b, 0, e.len, y0, y1, o, hex, bucket));

/** Solid prism: walls, top and an optional underside. */
export function prism(b, ring, y0, y1, hex, { bucket = 0, top = hex, under = false } = {}) {
  ringWall(b, ring, y0, y1, hex, bucket);
  if (top != null) slab(b, ring, y1, top);
  if (under) slab(b, ring, y0, hex, { down: true });
}

/** Ring pushed outward by m metres (mitred corners). */
export function grow(ring, m) {
  const s = ringArea(ring) > 0 ? 1 : -1, n = ring.length;
  return ring.map((p, i) => {
    const a = ring[(i + n - 1) % n], c = ring[(i + 1) % n];
    const u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const n1 = [u[1] / lu * s, -u[0] / lu * s], n2 = [v[1] / lv * s, -v[0] / lv * s];
    const k = Math.max(.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] + (n1[0] + n2[0]) / k * m, p[1] + (n1[1] + n2[1]) / k * m];
  });
}

/** Raised rim round a flat roof. */
export function parapet(b, ring, y, h, w, hex, roofHex) {
  const inner = grow(ring, -w);
  slab(b, inner, y, roofHex);
  ringWall(b, ring, y, y + h, hex);
  ringWall(b, inner.slice().reverse(), y, y + h, hex);
  slab(b, ring, y + h, hex, { holes: [inner] });
}

/** Low tent along points: two faces a span, for ridges seen from afar. */
export function tent(b, pts, w, h, hex) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i], q = pts[i + 1], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, n = [(q[2] - p[2]) / l * w / 2, -(q[0] - p[0]) / l * w / 2];
    for (const k of [1, -1]) b.pushQuad(0, [p[0] + n[0] * k, p[1] - .15, p[2] + n[1] * k], [q[0] + n[0] * k, q[1] - .15, q[2] + n[1] * k], [q[0], q[1] + h, q[2]], [p[0], p[1] + h, p[2]], hex, [n[0] * k, w * .4, n[1] * k]);
  }
}

/** Square bar along points: two sides and a top, for roof ridges. */
export function ridgeBar(b, pts, w, h, hex, side = hex) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i], q = pts[i + 1], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, n = [(q[2] - p[2]) / l * w / 2, -(q[0] - p[0]) / l * w / 2];
    const at = (c, k, y) => [c[0] + n[0] * k, c[1] + y, c[2] + n[1] * k];
    b.pushQuad(0, at(p, 1, -.1), at(q, 1, -.1), at(q, 1, h), at(p, 1, h), side, [n[0], 0, n[1]]);
    b.pushQuad(0, at(p, -1, -.1), at(q, -1, -.1), at(q, -1, h), at(p, -1, h), side, [-n[0], 0, -n[1]]);
    b.pushQuad(0, at(p, 1, h), at(q, 1, h), at(q, -1, h), at(p, -1, h), hex, [0, 1, 0]);
  }
  for (const [c, o] of [[pts[0], pts[1]], [pts.at(-1), pts.at(-2)]]) {
    const l = Math.hypot(c[0] - o[0], c[2] - o[2]) || 1, d = [(c[0] - o[0]) / l, 0, (c[2] - o[2]) / l], m = [d[2] * w / 2, -d[0] * w / 2];
    const at = (k, y) => [c[0] + m[0] * k, c[1] + y, c[2] + m[1] * k];
    b.pushQuad(0, at(1, -.1), at(-1, -.1), at(-1, h), at(1, h), side, d);
  }
}

export const TILE = 0x474d55, TILE_ROW = 0x5f666e, RIDGE = 0x4e555d;

/**
 * Tiled roof with the ridge along x. kind 'paljak' (hip and gable) or
 * 'matbae' (gable). ex, ez half eaves; rx half ridge; hx, hz half of the
 * column plan, where the soffit ends. Concave slopes, lifted corners.
 */
export function giwaRoof(L, { kind = 'paljak', ex, ez, rx = ex, hx, hz, eave, ridge, split = .5, lift = .5, soffit = 0x5d7f70, rafter = 0x83503c, gable = 0x7a4a38, nx = 10, rows = .55, ridgeH = .55, tile = TILE, row = TILE_ROW, rise = .9, seg = 4, plain = false, gap = .62, rowW = .16 }) {
  const { b, d } = L, pal = kind === 'paljak', gs = pal ? split : 1, S = plain ? 4 : 6;
  const bar = (k, pts, w, h, hex, side) => plain ? tent(k, pts, w * 1.5, h, hex) : ridgeBar(k, pts, w, h, hex, side);
  const f = t => 1 - (1 - t) ** 1.38;
  const half = t => pal ? (t < gs ? rx : lerp(rx, ex, (t - gs) / (1 - gs))) : rx;
  const y = (t, u) => lerp(ridge, eave, f(t)) + lift * (.35 + .65 * t * t) * Math.abs(u) ** 3;
  const top = (t, u, s) => [u * half(t), y(t, u), s * t * ez];
  const side = (t, v, s) => [s * half(t), y(t, 1) + (y(t, v) - y(t, 1)) , v * t * ez];
  const ts = pal ? plain ? [0, gs, gs, 1] : [0, gs * .5, gs, (1 + gs) / 2, 1] : seg < 4 ? [0, .45, 1] : [0, .33, .67, 1];
  const shade = (i, j) => (i + j) % 2 ? tile : tile + 0x030303;
  for (const s of [-1, 1]) {
    for (let j = 0; j + 1 < ts.length; j++) for (let i = 0; i < nx; i++) {
      if (ts[j] === ts[j + 1]) continue;
      const u0 = -1 + 2 * i / nx, u1 = -1 + 2 * (i + 1) / nx;
      b.pushQuad(0, top(ts[j], u0, s), top(ts[j], u1, s), top(ts[j + 1], u1, s), top(ts[j + 1], u0, s), shade(i, j));
    }
    if (pal) for (let j = 2; j + 1 < ts.length; j++) for (let i = 0; i < S; i++) {
      const v0 = -1 + 2 * i / S, v1 = -1 + 2 * (i + 1) / S;
      // Along the gable foot the hip starts level, so the lift fades there.
      b.pushQuad(0, side(ts[j], v0, s), side(ts[j], v1, s), side(ts[j + 1], v1, s), side(ts[j + 1], v0, s), shade(i, j));
    }
    // Tile rows, close up only.
    const n = Math.floor(ex / rows), steps = plain ? 1 : 2;
    for (let i = -n; i <= n; i++) {
      const x = i * rows, pts = [];
      const from = pal && Math.abs(x) > rx ? gs + (Math.abs(x) - rx) / (ex - rx) * (1 - gs) : 0;
      for (let k = 0; k <= steps; k++) { const t = lerp(from, 1, k / steps), p = [x, 0, s * t * ez]; p[1] = y(t, x / half(t)) + .05; pts.push(p); }
      if (Math.abs(x) < (pal ? ex : rx)) ribbon(d, pts, rowW, row, { across: [1, 0, 0] });
    }
    if (pal) for (let i = -Math.floor(ez / rows); i <= ez / rows; i++) {
      const z = i * rows, a = Math.max(gs, Math.abs(z) / ez);
      if (a > .97) continue;
      ribbon(d, [0, 1].map(k => { const t = lerp(a, 1, k), p = side(t, z / (t * ez), s); p[1] += .05; return p; }), rowW, row, { across: [0, 0, 1] });
    }
    // Eave edge: pale tile ends over a red fascia, and the soffit under it.
    const edges = [range(nx + 1).map(i => top(1, -1 + 2 * i / nx, s))], wallAt = [[hx, hz, 0, s]];
    if (pal) { edges.push(range(S + 1).map(i => side(1, -1 + 2 * i / S, s))); wallAt.push([hx, hz, s, 0]); }
    edges.forEach((e, q) => {
      for (let i = 0; i + 1 < e.length; i++) {
        const [p, r] = [e[i], e[i + 1]], dn = (c, k) => [c[0], c[1] - k, c[2]], out = q ? [s, 0, 0] : [0, 0, s];
        b.pushQuad(0, p, r, dn(r, .34), dn(p, .34), rafter, out);
        d.pushQuad(0, [p[0] + out[0] * .03, p[1], p[2] + out[2] * .03], [r[0] + out[0] * .03, r[1], r[2] + out[2] * .03], [r[0] + out[0] * .03, r[1] - .16, r[2] + out[2] * .03], [p[0] + out[0] * .03, p[1] - .16, p[2] + out[2] * .03], 0xb9b6ab, out);
        const inn = c => q ? [s * hx, c[1] * 0 + eave + rise, c[2] / ez * hz] : [c[0] / (pal ? ex : rx) * hx, eave + rise, s * hz];
        b.pushQuad(0, dn(p, .34), dn(r, .34), inn(r), inn(p), soffit, [0, -1, 0]);
      }
      const len = q ? 2 * ez : 2 * (pal ? ex : rx), m = Math.round(len / gap);
      if (!plain) for (let i = 1; i < m; i++) {
        const u = -1 + 2 * i / m, p = q ? side(1, u, s) : top(1, u, s), w = q ? [s * hx, eave + rise - .05, u * hz] : [u * hx, eave + rise - .05, s * hz];
        ribbon(d, [[p[0], p[1] - .4, p[2]], w], .17, rafter, { across: q ? [0, 0, 1] : [1, 0, 0] });
      }
    });
    if (pal) {
      // Gable wall set back under the slopes, with barge boards.
      const g = s * (rx - .55), foot = y(gs, 1), z = gs * ez;
      b.pushTri(0, [g, foot - .3, -z], [g, foot - .3, z], [g, ridge - .05, 0], gable, [s, 0, 0]);
      for (const v of [-1, 1]) {
        const at = (t, k) => [s * rx, y(t, 1) - k, v * t * ez];
        for (const [t0, t1] of [[0, gs / 2], [gs / 2, gs]]) b.pushQuad(0, at(t0, 0), at(t1, 0), at(t1, .5), at(t0, .5), 0x6a3a2c, [s, 0, 0]);
        bar(b, [0, gs / 2, gs].map(t => [s * (rx - .2), y(t, 1) + .02, v * t * ez]), .34, .3, TILE_ROW, RIDGE);
        bar(b, [gs, (1 + gs) / 2, 1].map(t => { const p = side(t, v, s); return [p[0] - s * .1, p[1], p[2] - v * .1]; }), .36, .32, TILE_ROW, RIDGE);
      }
      for (let i = -2; i <= 2; i++) { const zz = i * z * .24, h = lerp(ridge, foot, Math.abs(zz) / z) - .5; ribbon(d, [[g + s * .04, foot, zz], [g + s * .04, h, zz]], .12, 0x5b3226, { across: [0, 0, 1] }); }
    } else {
      const at = (t, v, k) => [s * rx, y(t, 1) - k, v * t * ez], g = s * hx;
      for (const v of [-1, 1]) {
        for (let j = 0; j + 1 < ts.length; j++) {
          b.pushQuad(0, at(ts[j], v, 0), at(ts[j + 1], v, 0), at(ts[j + 1], v, .5), at(ts[j], v, .5), 0x6a3a2c, [s, 0, 0]);
          const w = (t, k) => [g, Math.max(eave + rise - .1, y(t, .8) - k), v * t * ez];
          if (ts[j] * ez < hz) {
            const t1 = Math.min(ts[j + 1], hz / ez);
            b.pushQuad(0, w(ts[j], .15), w(t1, .15), [g, eave + rise - .1, v * t1 * ez], [g, eave + rise - .1, v * ts[j] * ez], gable, [s, 0, 0]);
          }
          b.pushQuad(0, at(ts[j], v, .2), at(ts[j + 1], v, .2), [g, y(ts[j + 1], .8) - .2, v * ts[j + 1] * ez], [g, y(ts[j], .8) - .2, v * ts[j] * ez], soffit, [0, -1, 0]);
        }
        bar(b, ts.map(t => [s * (rx - .2), y(t, 1) + .02, v * t * ez]), .32, .26, TILE_ROW, RIDGE);
      }
    }
  }
  bar(b, range(seg * 2 + 1).map(i => { const u = -1 + i / seg; return [u * rx, y(0, u) - .05, 0]; }), .42, ridgeH, TILE_ROW, RIDGE);
  for (const v of [-1, 1]) ribbon(d, range(seg * 2 + 1).map(i => { const u = -1 + i / seg; return [u * rx, y(0, u) + ridgeH * .45, v * .23]; }), .09, 0xb9b6ab);
  for (const s of [-1, 1]) addBox(b, s * rx - .2, s * rx + .2, y(0, 1), y(0, 1) + ridgeH * 1.45, -.2, .2, RIDGE);
  return { y, top };
}

/** Round column with one smooth-looking ring of sides. */
export function post(b, x, z, y0, y1, r, hex, sides = 8, r1 = r) {
  const at = [], normals = [], index = [], n = sides;
  for (let i = 0; i <= n; i++) for (const [y, q] of [[y0, r], [y1, r1]]) {
    const a = i / n * TAU; at.push([x + Math.cos(a) * q, y, z + Math.sin(a) * q]); normals.push([Math.cos(a), 0, Math.sin(a)]);
    if (y === y1 && i < n) { const k = i * 2; index.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  }
  const c = [16, 8, 0].map(s => (hex >> s & 255) / 255), lin = c.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  b.pushIndexedMesh(0, at, normals, at.map(() => lin), index);
}

/** Straight stair rising towards -dir. dir is the outward direction [x, z]. */
export function stair(b, cx, cz, dir, w, y0, y1, run, hex, { n = Math.max(1, Math.round((y1 - y0) / .17)), cheek = 0 } = {}) {
  const [dx, dz] = dir, sx = -dz, sz = dx, at = (s, o, y) => [cx + sx * s + dx * o, y, cz + sz * s + dz * o];
  for (let i = 0; i < n; i++) {
    const o1 = run * (1 - i / n), o0 = run * (1 - (i + 1) / n), y = y0 + (y1 - y0) * (i + 1) / n, l = y0 + (y1 - y0) * i / n;
    b.pushQuad(0, at(-w / 2, o1, i ? l : y0 - 1), at(w / 2, o1, i ? l : y0 - 1), at(w / 2, o1, y), at(-w / 2, o1, y), hex, [dx, 0, dz]);
    b.pushQuad(0, at(-w / 2, o1, y), at(w / 2, o1, y), at(w / 2, o0, y), at(-w / 2, o0, y), hex + 0x050505, [0, 1, 0]);
  }
  for (const s of [-1, 1]) {
    const c = cheek || .02, k = s * (w / 2 + c);
    for (const q of [s * w / 2, k]) b.pushQuad(0, at(q, run + .1, y0 - 1), at(q, 0, y0 - 1), at(q, 0, y1 + cheek * .5), at(q, run + .1, y0 + cheek * .5), hex - 0x080808, [sx * s, 0, sz * s]);
    if (cheek) b.pushQuad(0, at(s * w / 2, run + .1, y0 + cheek * .5), at(k, run + .1, y0 + cheek * .5), at(k, 0, y1 + cheek * .5), at(s * w / 2, 0, y1 + cheek * .5), hex, [0, 1, 0]);
  }
}
