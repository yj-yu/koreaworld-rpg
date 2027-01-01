// Small shape helpers shared by the Daegu landmarks.
import { tube, slab, walls, edge, GLASS, GLOW } from '../leveled-kit.mjs';

export const TAU = Math.PI * 2;
export const polar = (r, a, cx = 0, cz = 0) => [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
/** Regular ring, flat sides facing the axes for n = 8. */
export const ngon = (r, n = 8, cx = 0, cz = 0, off = Math.PI / n) => Array.from({ length: n }, (_, i) => polar(r, off + i / n * TAU, cx, cz));
export const lerp = (a, c, t) => a + (c - a) * t;
export const mix = (p, q, t) => p.map((v, k) => lerp(v, q[k], t));

/** Outward quad between a ring at y0 and a matching ring at y1. */
export function loft(b, r0, y0, r1, y1, hex, bucket = 0, skip = null) {
  const cx = r0.reduce((s, p) => s + p[0], 0) / r0.length, cz = r0.reduce((s, p) => s + p[1], 0) / r0.length;
  r0.forEach((p, i) => {
    if (skip?.(i)) return;
    const j = (i + 1) % r0.length, q = r0[j], u = r1[i], v = r1[j];
    let ex = q[0] - p[0], ez = q[1] - p[1];
    if (Math.hypot(ex, ez) < 1e-6) { ex = v[0] - u[0]; ez = v[1] - u[1]; }
    let n = [ez, 0, -ex];
    const mx = (p[0] + q[0]) / 2 - cx, mz = (p[1] + q[1]) / 2 - cz;
    if (n[0] * mx + n[2] * mz < 0) n = n.map(t => -t);
    const l = Math.hypot(n[0], n[2]) || 1; n = [n[0] / l, 0, n[2] / l];
    // Lean of the face sets how much it looks up or down.
    const run = ((u[0] + v[0]) / 2 - (p[0] + q[0]) / 2) * n[0] + ((u[1] + v[1]) / 2 - (p[1] + q[1]) / 2) * n[2], rise = y1 - y0;
    const m = Math.hypot(run, rise) || 1;
    b.pushQuad(bucket, [p[0], y0, p[1]], [u[0], y1, u[1]], [v[0], y1, v[1]], [q[0], y0, q[1]], hex, [n[0] * rise / m, -run / m, n[2] * rise / m]);
  });
}

/** Grow or shrink a convex ring by d metres. */
export function grow(ring, d) {
  const A = ring.reduce((s, [x, z], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + x * v - u * z; }, 0) > 0 ? 1 : -1;
  return ring.map((p, i) => {
    const a = ring[(i - 1 + ring.length) % ring.length], c = ring[(i + 1) % ring.length];
    const n = (s, t) => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1; return [(t[1] - s[1]) / l * A, -(t[0] - s[0]) / l * A]; };
    const n0 = n(a, p), n1 = n(p, c), k = 1 + n0[0] * n1[0] + n0[1] * n1[1];
    return [p[0] + (n0[0] + n1[0]) / Math.max(.4, k) * d, p[1] + (n0[1] + n1[1]) / Math.max(.4, k) * d];
  });
}

/** Slab with a thick edge: top, soffit and rim. */
export function plate(b, ring, y0, y1, hex, { soffit = hex, rim = hex, holes = [] } = {}) {
  slab(b, ring, y1, hex, { holes });
  slab(b, ring, y0, soffit, { holes, down: true });
  loft(b, ring, y0, ring, y1, rim);
}

/** Curtain wall: one glass plane, mullions and transoms, a few lit panes. */
export function curtain({ b, d }, e, { s0 = 0, s1 = e.len, y0, y1, bay = 3, rows = 2, glass = 0x4c6574, frame = 0xc9ccca, lit = null, glow = 0x7f8885, depth = .12, fine = true }) {
  const n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n, h = (y1 - y0) / rows;
  for (let r = 0; r < rows; r++) {
    // Join neighbouring panes of one kind into one quad.
    let from = 0;
    for (let c = 1; c <= n; c++) {
      const was = !!lit?.(from, r);
      if (c < n && !!lit?.(c, r) === was) continue;
      e.quad(b, s0 + from * w, s0 + c * w, y0 + r * h, y0 + (r + 1) * h, 0, was ? glow : glass, was ? GLOW : GLASS); from = c;
    }
  }
  for (let c = 0; c <= n; c++) { const s = Math.min(s1 - .05, Math.max(s0 + .05, s0 + c * w)); e.quad(b, s - .06, s + .06, y0, y1, depth, frame); if (fine) for (const k of [-1, 1]) d.pushQuad(0, e.p(s + k * .06, y0, 0), e.p(s + k * .06, y1, 0), e.p(s + k * .06, y1, depth), e.p(s + k * .06, y0, depth), frame, [e.dx * k, 0, e.dz * k]); }
  for (let r = 0; r <= rows; r++) { const y = Math.min(y1 - .06, Math.max(y0 + .06, y0 + r * h)); e.bar(d, s0, s1, y - .05, y + .05, 0, depth - .03, frame); }
}

/** Stairs down along the outward side of an edge. */
export function steps(b, e, s0, s1, top, count, { rise = .16, run = .34, hex = 0xb4b0a8, o = 0 } = {}) {
  for (let i = 0; i < count; i++) e.bar(b, s0, s1, top - (i + 1) * rise - (i === count - 1 ? .5 : 0), top - i * rise, o + i * run - (i ? 0 : 0), o + (i + 1) * run, hex);
}

export { tube, slab, walls, edge };
