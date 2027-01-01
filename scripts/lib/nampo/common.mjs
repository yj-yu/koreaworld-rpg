// Shared parts for the Nampo area landmarks: curtain walls, shells, stairs, lamps.
import { GLASS, GLOW, addBox, surface, tube, slab, ringArea, edge, mulberry32 } from '../leveled-kit.mjs';

export const WHITE = 0xd8d6d0, CONC = 0xb9b6ae, STEEL = 0x8f979c, DARK = 0x3c4247, STONE = 0xa39e94;
export const TINTS = [0x466a78, 0x4d7280, 0x3f616f, 0x557b87];

/** Curtain wall on one edge. ys are floor lines. Bands are standard, mullions detailed. */
export function curtain({ b, d }, e, { s0 = 0, s1 = e.len, ys, bay = 3, band = .55, bandOut = .22, bandHex = WHITE, tints = TINTS, lit = .14, glow = 0x787568, mull = 0xc9ccca, mullEvery = 1, transom = true, seed = 1, o = 0 }) {
  const rng = mulberry32(seed), n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n;
  for (let f = 0; f + 1 < ys.length; f++) {
    const y0 = ys[f], y1 = ys[f + 1];
    for (let c = 0; c < n; c++) {
      const on = rng() < lit, a = s0 + c * w;
      e.quad(b, a, a + w, y0 + band / 2, y1 - band / 2, o, on ? glow : tints[Math.floor(rng() * tints.length)], on ? GLOW : GLASS);
      if (c % mullEvery === 0 && c) e.bar(d, a - .045, a + .045, y0 + band / 2, y1 - band / 2, o, o + .12, mull);
      if (transom) e.quad(d, a, a + w, y0 + (y1 - y0) * .36, y0 + (y1 - y0) * .36 + .07, o + .05, mull);
    }
  }
  for (let f = 0; f < ys.length; f++) e.bar(b, s0, s1, ys[f] - band / 2, ys[f] + band / 2, o - .02, o + bandOut, bandHex);
}

/** Curved plate with a top, an underside `t` below and closed rims. fn(u, v) is the top. */
export function plate(b, fn, nu, nv, t, hex, under = hex) {
  const at = typeof t === 'function' ? t : () => t;
  const low = (u, v) => { const p = fn(u, v); return [p[0], p[1] - at(u, v), p[2]]; };
  surface(b, fn, nu, nv, hex); surface(b, (u, v) => low(1 - u, v), nu, nv, under);
  for (const [n, f] of [[nu, (u, v) => (v ? fn : low)(u, 0)], [nu, (u, v) => (v ? fn : low)(1 - u, 1)], [nv, (u, v) => (v ? fn : low)(0, 1 - u)], [nv, (u, v) => (v ? fn : low)(1, u)]])
    surface(b, f, n, 1, hex);
}

/** Prism walls from y0 to y1 plus roof. */
export function prism(b, ring, y0, y1, hex, { roof = hex, bucket = 0 } = {}) {
  const out = ringArea(ring) > 0 ? 1 : -1;
  ring.forEach((p, i) => { const e = edge(p, ring[(i + 1) % ring.length], out); e.quad(b, 0, e.len, y0, y1, 0, hex, bucket); });
  if (roof !== null) slab(b, ring, y1, roof);
}

/** Move a ring inwards (negative) or outwards by k metres. Convex or mild corners only. */
export function offsetRing(ring, k) {
  const s = ringArea(ring) > 0 ? 1 : -1, n = ring.length;
  return ring.map((p, i) => {
    const a = ring[(i - 1 + n) % n], c = ring[(i + 1) % n];
    const nrm = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(r[1] - q[1]) / l * s, -(r[0] - q[0]) / l * s]; };
    const u = nrm(a, p), v = nrm(p, c), m = 1 + u[0] * v[0] + u[1] * v[1];
    return [p[0] + (u[0] + v[0]) / Math.max(.4, m) * k, p[1] + (u[1] + v[1]) / Math.max(.4, m) * k];
  });
}

/** Straight flight from [x, y, z] by run metres along unit dir, width w. */
export function stairs(b, [x, y, z], [dx, dz], w, rise, run, n, hex = CONC) {
  const px = -dz, pz = dx, h = rise / n, r = run / n;
  const p = (s, t, yy) => [x + dx * s + px * t, yy, z + dz * s + pz * t];
  for (let i = 0; i < n; i++) {
    const s = i * r, yy = y + i * h;
    b.pushQuad(0, p(s, -w / 2, yy), p(s, w / 2, yy), p(s, w / 2, yy + h), p(s, -w / 2, yy + h), hex, [-dx, 0, -dz]);
    b.pushQuad(0, p(s, -w / 2, yy + h), p(s, w / 2, yy + h), p(s + r, w / 2, yy + h), p(s + r, -w / 2, yy + h), hex, [0, 1, 0]);
  }
  for (const t of [-w / 2, w / 2]) b.pushQuad(0, p(0, t, y - .4), p(0, t, y + h), p(run, t, y + rise + .01), p(run, t, y + rise - 1), hex, [px * Math.sign(t), 0, pz * Math.sign(t)]);
}

/** Post lamp with a small lit head. */
export function lamp(b, x, z, y = 0, h = 4.2, hex = 0x5b6166) {
  tube(b, [[x, y, z], [x, y + h, z]], .055, hex, { sides: 5 });
  addBox(b, x - .22, x + .22, y + h, y + h + .1, z - .22, z + .22, hex, 0, { bottom: true });
  addBox(b, x - .15, x + .15, y + h - .16, y + h, z - .15, z + .15, 0xb0ab9c, GLOW, { top: false, bottom: true });
}

export const lerp = (a, c, t) => a + (c - a) * t;
export const smooth = t => t * t * (3 - 2 * t);

/** Turn triangles whose winding disagrees with their stored normal, so both sided shading stays right. */
export function fixWinding(L) {
  for (const k of [L.b, L.d]) for (const { pos, norm, idx } of k.buckets) for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], u = [0, 1, 2].map(m => pos[b + m] - pos[a + m]), v = [0, 1, 2].map(m => pos[c + m] - pos[a + m]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if ([0, 1, 2].reduce((s, m) => s + n[m] * (norm[a + m] + norm[b + m] + norm[c + m]), 0) < 0) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  }
}

/** Local frame: s along [dx, dz], t to its right (clockwise seen from above). */
export function frame(ox, oz, dx, dz) {
  const xz = (s, t) => [ox + dx * s - dz * t, oz + dz * s + dx * t], P = (s, y, t) => { const p = xz(s, t); return [p[0], y, p[1]]; };
  const N = (s, t) => [dx * s - dz * t, 0, dz * s + dx * t];
  const box = (b, s0, s1, y0, y1, t0, t1, hex, k = 0, { bottom = false, top = true } = {}) => {
    b.pushQuad(k, P(s0, y0, t1), P(s1, y0, t1), P(s1, y1, t1), P(s0, y1, t1), hex, N(0, 1)); b.pushQuad(k, P(s1, y0, t0), P(s0, y0, t0), P(s0, y1, t0), P(s1, y1, t0), hex, N(0, -1));
    b.pushQuad(k, P(s1, y0, t1), P(s1, y0, t0), P(s1, y1, t0), P(s1, y1, t1), hex, N(1, 0)); b.pushQuad(k, P(s0, y0, t0), P(s0, y0, t1), P(s0, y1, t1), P(s0, y1, t0), hex, N(-1, 0));
    if (top) b.pushQuad(k, P(s0, y1, t1), P(s1, y1, t1), P(s1, y1, t0), P(s0, y1, t0), hex, [0, 1, 0]);
    if (bottom) b.pushQuad(k, P(s0, y0, t0), P(s1, y0, t0), P(s1, y0, t1), P(s0, y0, t1), hex, [0, -1, 0]);
  };
  return { xz, P, N, box, ring: r => r.map(p => xz(...p)) };
}
