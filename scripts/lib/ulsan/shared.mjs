// Small helpers shared by the Ulsan models.
import { slab, walls, tube, edge, ringArea } from '../leveled-kit.mjs';

export const TAU = Math.PI * 2;

/** Points on a circle, x = cos, z = sin. */
export const circle = (cx, cz, r, n, off = 0) => Array.from({ length: n }, (_, i) => {
  const a = off + i / n * TAU; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
});

/** Plain vertical wall around a ring. */
export const ringWall = (b, ring, y0, y1, hex, bucket = 0, o = 0) => walls(ring, e => e.quad(b, 0, e.len, y0, y1, o, hex, bucket));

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

/** Solid prism: walls, top and an optional underside. */
export function prism(b, ring, y0, y1, hex, { bucket = 0, top = hex, under = false } = {}) {
  ringWall(b, ring, y0, y1, hex, bucket);
  if (top != null) slab(b, ring, y1, top);
  if (under) slab(b, ring, y0, hex, { down: true });
}

/** Parapet: raised rim inside the roof edge so the roof is a real tray. */
export function parapet(b, ring, y, h, w, hex, roofHex) {
  const inner = grow(ring, -w);
  slab(b, inner, y, roofHex);
  ringWall(b, ring, y, y + h, hex);
  ringWall(b, inner.slice().reverse(), y, y + h, hex);
  slab(b, ring, y + h, hex, { holes: [inner] });
}

/** Circular rail of k bars and n posts. */
export function ringRail(b, cx, cz, r, y, h, { n = 16, bars = 2, hex = 0x9aa3a8, t = .03, off = 0 } = {}) {
  const c = circle(cx, cz, r, n, off);
  for (let k = 1; k <= bars; k++) tube(b, c.map(([x, z]) => [x, y + h * k / bars, z]), t, hex, { sides: 4, closed: true });
  for (const [x, z] of c) tube(b, [[x, y, z], [x, y + h, z]], t, hex, { sides: 4 });
}

/** Edge of an octagon or other ring, for doors and windows on facet i. */
export const facet = (ring, i) => edge(ring[i], ring[(i + 1) % ring.length], ringArea(ring) > 0 ? 1 : -1);

/** Framed opening on an edge: frame bars round a dark or lit pane. */
export function opening(L, e, s0, s1, y0, y1, { hex = 0x3f5563, bucket = 1, frame = 0xd4d2ca, t = .1, o = .05, bars = 1, cross = 0 } = {}) {
  e.quad(L.b, s0, s1, y0, y1, o, hex, bucket);
  const f = L.d;
  e.bar(f, s0 - t, s0, y0, y1 + t, 0, o + .07, frame); e.bar(f, s1, s1 + t, y0, y1 + t, 0, o + .07, frame);
  e.bar(f, s0, s1, y1, y1 + t, 0, o + .07, frame); e.bar(f, s0 - t, s1 + t, y0 - t, y0, 0, o + .12, frame);
  for (let i = 1; i <= bars; i++) { const s = s0 + (s1 - s0) * i / (bars + 1); e.bar(f, s - .03, s + .03, y0, y1, o, o + .05, frame); }
  for (let i = 1; i <= cross; i++) { const y = y0 + (y1 - y0) * i / (cross + 1); e.bar(f, s0, s1, y - .025, y + .025, o, o + .04, frame); }
}
