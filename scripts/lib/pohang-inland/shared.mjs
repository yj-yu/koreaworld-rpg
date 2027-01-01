// Helpers for scripts/gen-pohang-inland-details.mjs, partly copied from scripts/lib/ulsan/shared.mjs
// and scripts/lib/pohang/common.mjs. Local metres, x east, z south.
import { MATTE, GLASS, GLOW, slab, walls, tube, edge, ringArea, latLonToXZ, xzToLatLon } from '../leveled-kit.mjs';
export * from '../leveled-kit.mjs';
export { place, at, boxPts, steps, tone, strip } from './hanok.mjs';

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

/** Thin upright or flat bar as two crossed quads would cost more: one ribbon box of 3 faces. */
export const lerp = (a, b, t) => a + (b - a) * t;
export const quadUp = (b, x0, x1, z0, z1, y, hex, bucket = 0) => b.pushQuad(bucket, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], hex, [0, 1, 0]);
export const quadDown = (b, x0, x1, z0, z1, y, hex, bucket = 0) => b.pushQuad(bucket, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], hex, [0, -1, 0]);

// Plain stroke letters for place names on a 1 by 1 square, y up.
const A = [[.8, 1, .8, .42], [.8, .72, .98, .72]], NG = ['o', .52, .2, .19], YEO = [[.84, 1, .84, .42], [.56, .84, .84, .84], [.56, .64, .84, .64]];
const GLYPH = {
  포: [[.12, .92, .88, .92], [.32, .92, .32, .5], [.68, .92, .68, .5], [.12, .5, .88, .5], [.5, .5, .5, .16], [.04, .16, .96, .16]],
  항: [[.2, 1, .46, 1], [.06, .87, .6, .87], ['o', .33, .64, .15], ...A, NG],
  경: [[.08, .94, .5, .94], [.5, .94, .16, .48], ...YEO, NG],
  주: [[.16, .94, .84, .94], [.5, .94, .16, .58], [.5, .8, .84, .58], [.04, .4, .96, .4], [.5, .4, .5, .02]],
  공: [[.2, .96, .8, .96], [.8, .96, .76, .7], [.5, .76, .5, .52], [.04, .52, .96, .52], NG],
  여: [['o', .28, .5, .24], [.84, 1, .84, .02], [.52, .66, .84, .66], [.52, .36, .84, .36]],
  객: [[.06, .94, .44, .94], [.44, .94, .1, .46], [.62, .98, .62, .42], [.9, 1, .9, .4], [.62, .7, .9, .7], [.2, .28, .9, .28], [.9, .28, .9, 0]],
  선: [[.3, .96, .06, .5], [.28, .78, .52, .5], [.84, 1, .84, .3], [.56, .72, .84, .72], [.2, .32, .2, .04], [.2, .04, .88, .04]],
  터: [[.1, .9, .56, .9], [.1, .9, .1, .16], [.1, .54, .52, .54], [.1, .16, .56, .16], [.84, 1, .84, .02], [.6, .54, .84, .54]],
  미: [[.12, .86, .56, .86], [.12, .86, .12, .2], [.56, .86, .56, .2], [.12, .2, .56, .2], [.84, 1, .84, .02]],
  널: [[.1, .96, .1, .56], [.1, .56, .54, .56], [.84, 1, .84, .5], [.58, .76, .84, .76], [.16, .42, .84, .42], [.84, .42, .84, .22], [.16, .22, .84, .22], [.16, .22, .16, 0], [.16, 0, .9, 0]],
};
/** Letters on a plane: at(u, v) gives the world point, u right, v up, in metres. */
export function letters(b, text, at, size, hex, normal, bucket = GLOW, { gap = 1.16, w = .1 } = {}) {
  const x0 = -(text.length * size * gap - size * (gap - 1)) / 2;
  [...text].forEach((ch, k) => {
    const px = x0 + k * size * gap, p = (u, v) => at(px + u * size, v * size);
    const line = (a, c, e, f) => { const l = Math.hypot(e - a, f - c) || 1, dx = (e - a) / l * w / 2, dy = (f - c) / l * w / 2;
      b.pushQuad(bucket, p(a - dx + dy, c - dy - dx), p(e + dx + dy, f + dy - dx), p(e + dx - dy, f + dy + dx), p(a - dx - dy, c - dy + dx), hex, normal); };
    for (const s of GLYPH[ch]) if (s[0] !== 'o') line(...s); else for (let i = 0; i < 10; i++) {
      const q = (a, r) => p(s[1] + Math.cos(a) * r, s[2] + Math.sin(a) * r), a = i / 5 * Math.PI, c = (i + 1) / 5 * Math.PI, r = s[3] - w / 2, R = s[3] + w / 2;
      b.pushQuad(bucket, q(a, r), q(a, R), q(c, R), q(c, r), hex, normal);
    }
  });
}

/** Local ring in metres to [[lat, lon], ...] for a patch. */
export function ringLatLon(lat, lon, ring) {
  const [X, Z] = latLonToXZ(lat, lon);
  return ring.map(([x, z]) => { const p = xzToLatLon(X + x, Z + z), [a, o] = Array.isArray(p) ? p : [p.lat, p.lon]; return [+a.toFixed(6), +o.toFixed(6)]; });
}
export { MATTE, GLASS, GLOW };
