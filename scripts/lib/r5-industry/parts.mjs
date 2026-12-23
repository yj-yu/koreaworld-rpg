// Small shapes shared by the industrial, dam and harbour models.
import { addBox, addPolyFrustum, addStrut, lathe, ribbon, slab, tube, GLOW } from '../leveled-kit.mjs';

/** Box turned by `a` radians about its own centre. */
export function turned(b, cx, cz, a, w, d, y0, y1, hex, { top = true, bottom = false, bucket = 0 } = {}) {
  const c = Math.cos(a), s = Math.sin(a);
  const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [cx + c * i * w / 2 - s * j * d / 2, cz + s * i * w / 2 + c * j * d / 2]);
  prism(b, p, y0, y1, hex, { top, bottom, bucket });
  return p;
}

/** Upright block over a ring. */
export function prism(b, ring, y0, y1, hex, { top = true, bottom = false, bucket = 0, cap = hex } = {}) {
  const mx = ring.reduce((s, p) => s + p[0], 0) / ring.length, mz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const area = ring.reduce((s, [x, z], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + x * v - u * z; }, 0);
  ring.forEach(([x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length], k = area > 0 ? 1 : -1;
    b.pushQuad(bucket, [x, y0, z], [x, y1, z], [u, y1, v], [u, y0, v], hex, [(v - z) * k, 0, (x - u) * k]);
  });
  if (top) slab(b, ring, y1, cap, { bucket });
  if (bottom) slab(b, ring, y0, hex, { down: true, bucket });
  return [mx, mz];
}

/** Low round island: kerb, planted ring and paved middle. */
export function island(b, r, { paved = 0, down = -4, kerb = 0xb9b5aa, grass = 0x8a8a5c, pave = 0xa9a59b, sides = 28 } = {}) {
  lathe(b, 0, 0, [[r, down], [r, .22], [r - .35, .22]], kerb, { sides });
  lathe(b, 0, 0, [[r - .35, .22], [r - .36, .16], [paved, .2]], grass, { sides });
  if (paved) addPolyFrustum(b, { y0: .1, y1: .26, r0: paved, r1: paved, sides, hex: pave });
}

/** Ground floodlight aimed at the middle. */
export function flood(b, x, z, y = .2) {
  const a = Math.atan2(-z, -x);
  turned(b, x, z, a, .3, .55, y, y + .42, 0x4a4e50);
  turned(b, x + Math.cos(a) * .16, z + Math.sin(a) * .16, a, .04, .45, y + .1, y + .36, 0xfff0d0, { bucket: GLOW });
}

/** Street or yard lamp. */
export function lamp(b, d, x, z, h = 5, { a = 0, y = 0, hex = 0x7f868a } = {}) {
  tube(b, [[x, y - 1, z], [x, y + h, z]], t => .075 - t * .03, hex, { sides: 5 });
  const u = Math.cos(a), w = Math.sin(a);
  addStrut(b, [x, y + h, z], [x + u * 1.1, y + h + .15, z + w * 1.1], .035, hex);
  turned(b, x + u * 1.35, z + w * 1.35, a, .7, .24, y + h + .1, y + h + .2, hex);
  turned(b, x + u * 1.35, z + w * 1.35, a, .6, .18, y + h + .05, y + h + .1, 0xfff0d0, { bucket: GLOW, bottom: true });
  addPolyFrustum(d, { cx: x, cz: z, y0: y - .1, y1: y + .3, r0: .16, r1: .13, sides: 6, hex });
}

/** Thin rail: posts and bars drawn as strips. */
export function rail(b, pts, { h = 1.1, bars = 3, gap = 1.6, hex = 0x9aa3a8, w = .05 } = {}) {
  for (let k = 1; k <= bars; k++) ribbon(b, pts.map(([x, y, z]) => [x, y + h * k / bars, z]), k === bars ? w * 1.4 : w * .6, hex);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(L / gap));
    const ax = [(q[0] - p[0]) / L, 0, (q[2] - p[2]) / L];
    for (let j = 0; j <= n; j++) { const at = p.map((v, k) => v + (q[k] - v) * j / n); ribbon(b, [at, [at[0], at[1] + h, at[2]]], w, hex, { across: ax }); }
  }
}
export { addBox };
