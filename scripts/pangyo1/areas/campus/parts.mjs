// Curved office blocks for this area: floor bands that meet at every corner, glass behind them, walls left out where two blocks touch.
import { offset, along, outline, GLASS, GLOW } from '../../site.mjs';
import { roof } from '../../../lib/district/offices.mjs';

const gap = ([x, z], [a, b], [c, d]) => { const t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t); };
/** Convex hull: collision outlines may not be hollow, and curved walls are hollow by a few decimetres. */
export function hull(points) {
  const pts = [...points].sort((p, q) => p[0] - q[0] || p[1] - q[1]), half = list => { const out = []; for (const p of list) { while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (p[1] - out.at(-2)[1]) - (out.at(-1)[1] - out.at(-2)[1]) * (p[0] - out.at(-2)[0]) <= 0) out.pop(); out.push(p); } return out.slice(0, -1); };
  return [...half(pts), ...half(pts.reverse())];
}
/** Mapped outline without points that move it by less than `eps` metres. */
export function plan(key, eps = .6) {
  const r = outline(key), thin = pts => { if (pts.length < 3) return pts; let k = 0, m = 0; for (let i = 1; i < pts.length - 1; i++) { const v = gap(pts[i], pts[0], pts.at(-1)); if (v > m) { m = v; k = i; } } return m <= eps ? [pts[0], pts.at(-1)] : [...thin(pts.slice(0, k + 1)).slice(0, -1), ...thin(pts.slice(k))]; };
  let far = 0; r.forEach((p, i) => { if (Math.hypot(p[0] - r[0][0], p[1] - r[0][1]) > Math.hypot(r[far][0] - r[0][0], r[far][1] - r[0][1])) far = i; });
  return [...thin(r.slice(0, far + 1)).slice(0, -1), ...thin([...r.slice(far), r[0]]).slice(0, -1)];
}
/**
 * Block of `floors` storeys above a glass street storey. G: floor level of the street storey.
 * next: [[ring, height above sea level]] of blocks that touch this one; the shared wall is drawn only above them.
 * masses: convex pieces for collision. fins: spacing of uprights seen from afar, 0 for none.
 */
export function strips(a, ring, { G, lobby = 5, floors, h = 4.2, band = 1.3, out = .4, wall = 0xdcdfdf, glass = 0x46606f, lit = .16, bay = 3, fins = 0, finHex = wall, next = [], masses = [ring], core = null, floor = 0xa09f98, finW = .28, box = 0x9aa7ac, line = 0 }) {
  const lo = a.groundSpan(ring)[0] - 2, y0 = G + lobby, top = y0 + floors * h, big = offset(ring, out), n = ring.length;
  const low = ring.map((p, i) => { const m = along(p, ring[(i + 1) % n], .5); return Math.max(-1e9, ...next.filter(([r]) => r.some((q, k) => gap(m, q, r[(k + 1) % r.length]) < 1.4)).map(([, y]) => y)); });
  a.walls(ring, (e, i) => {
    const from = Math.max(lo, low[i]); if (from >= top) return;
    if (from < y0) { e.quad(a.b, 0, e.len, a.up(from), a.up(y0), 0, 0x43545b, GLASS); const k = Math.max(1, Math.round(e.len / 4)); for (let c = 0; c < k; c++) { e.quad(a.b, c * e.len / k, c * e.len / k + .16, a.up(from), a.up(y0), .05, 0x4a5257); if (a.rnd() < .4 && G > from) e.quad(a.b, (c + .1) * e.len / k, (c + .95) * e.len / k, a.up(G) + .2, a.up(y0) - .4, .03, 0x7d7663, GLOW); } }
    const g = Math.max(from, y0); e.quad(a.b, 0, e.len, a.up(g), a.up(top), 0, glass, GLASS);
    const k = Math.max(1, Math.round(e.len / bay)), w = e.len / k;
    for (let f = 0; f < floors; f++) { const y = y0 + f * h; if (y < from - .1) continue; for (let c = 0; c < k; c++) if (e.len > 1.5 && a.rnd() < lit) e.quad(a.b, c * w + .08, (c + 1) * w - .08, a.up(y) + band * .6, a.up(y) + h - band * .4, .02, 0x566a73, GLOW); }
    for (let c = 1; c < k; c++) e.quad(a.d, c * w - .035, c * w + .035, a.up(g), a.up(top), .04, 0x98a2a7);
  });
  const P = a.ring(ring), Q = a.ring(big);
  a.walls(big, (e, i) => {
    const j = (i + 1) % n, [p, q, u, v] = [P[i], P[j], Q[j], Q[i]], at = (r, y) => [r[0], a.up(y), r[1]];
    for (let f = 0; f <= floors; f++) {
      const y = y0 + f * h - band * .4, t = f < floors ? y + band : top + .6; if (y < low[i] - .1) continue;
      e.quad(a.b, 0, e.len, a.up(y), a.up(t), 0, wall);
      a.b.pushQuad(0, at(p, y), at(v, y), at(u, y), at(q, y), wall, [0, -1, 0]); if (f < floors) a.d.pushQuad(0, at(p, t), at(v, t), at(u, t), at(q, t), wall, [0, 1, 0]);
      if (line) e.quad(a.d, 0, e.len, a.up(y) + band * .45, a.up(y) + band * .45 + .1, .015, line);
    }
    if (fins && e.len > fins) { const k = Math.round(e.len / fins), g = Math.max(y0, low[i]); for (let c = 0; c < k; c++) { const s = (c + .5) * e.len / k; e.quad(a.b, s - finW / 2, s + finW / 2, a.up(g), a.up(top), .02, finHex); } }
  });
  roof(a, big, top + .1, { hex: wall, h: .9, floor, core });
  for (const m of masses) a.mass(hull(m), lo, top + 1, box);
  return top + 1;
}
/** Flat patches on a roof, a little above its floor: gardens, solar fields, machine yards. top is what strips() returned. */
export function patches(a, top, list) {
  const deck = top - .9;
  for (const [hex, ring, up = .06, bucket = 0] of list) {
    a.slab(ring, deck + up, hex, { bucket });
    if (up > .3) a.cap(ring, deck, deck + up);
    if (up > .5) a.walls(ring, e => e.quad(a.b, 0, e.len, a.up(deck), a.up(deck + up), 0, hex));
  }
}
/** Dark solar field over a convex ring: rows of tilted strips are too fine for a roof seen from below, so it is one plane with pale lines. */
export function solarField(a, top, [p, q, r, s], rows = 7) {
  patches(a, top, [[0x2c3543, [p, q, r, s], .5]]);
  for (let i = 1; i < rows; i++) { const u = a.at(along(p, q, i / rows)), v = a.at(along(s, r, i / rows)), l = Math.hypot(v[0] - u[0], v[1] - u[1]), dx = -(v[1] - u[1]) / l * .12, dz = (v[0] - u[0]) / l * .12, y = a.up(top - .36); a.b.pushQuad(0, [u[0] - dx, y, u[1] - dz], [u[0] + dx, y, u[1] + dz], [v[0] + dx, y, v[1] + dz], [v[0] - dx, y, v[1] - dz], 0x8793a0, [0, 1, 0]); }
}
