// Six sided concrete valve houses of old waterworks: faces of a regular hexagon as wall frames, mouldings that run round it, corner
// piers, ringed domes, arched hoods, valves. A flat side looks along +z. Plans are given by the distance r from the middle to a side.
import { range } from '../works/parts-site.mjs';
import { weathered } from '../industry/parts-concrete.mjs';

const { PI, cos, hypot, sin, tan } = Math, N = 6, HALF = tan(PI / N);
/** Corners at distance r of the sides, counter clockwise seen from above, the front side runs from the last corner to the first. */
export const hexagon = r => range(N, i => { const a = PI / N + i * 2 * PI / N, R = r / cos(PI / N); return [R * sin(a), R * cos(a)]; });
export const faces = (k, r) => range(N, i => Object.assign(k.at(r * sin(i * 2 * PI / N), r * cos(i * 2 * PI / N), i * 2 * PI / N), { half: r * HALF }));

/** Rings [r, y] joined from bottom to top, one colour or one a band. cap closes the top. */
export function rings(k, P, hex, { cap = false, amt = .03, smooth = false } = {}) {
  P.slice(1).forEach(([r1, y1], j) => {
    const [r0, y0] = P[j], A = hexagon(r0), B = hexagon(r1), h = Array.isArray(hex) ? hex[j % hex.length] : hex; if (hypot(r1 - r0, y1 - y0) < 1e-4) return;
    range(N, i => { const p = (i + N - 1) % N, nx = y1 - y0, l = hypot(nx, r0 - r1) || 1, n = q => [q[0] / hypot(...q) * nx / l, (r0 - r1) / l, q[1] / hypot(...q) * nx / l]; k.poly([[A[p][0], y0, A[p][1]], [A[i][0], y0, A[i][1]], [B[i][0], y1, B[i][1]], [B[p][0], y1, B[p][1]]], k.v(h, amt), 0, smooth ? [n(A[p]), n(A[i]), n(B[i]), n(B[p])] : null); });
  });
  if (cap) { const [r, y] = P.at(-1); k.poly(hexagon(r).map(([x, z]) => [x, y, z]), k.v(Array.isArray(hex) ? hex.at(-1) : hex, amt)); }
}

/** Stained faces from y0 to y1; paint(i) gives the options of face i, or null to leave it to the caller. Returns the frames. */
export function drum(k, r, y0, y1, paint) { const F = faces(k, r); F.forEach((f, i) => { const o = paint(i); if (o) weathered(f, -f.half, f.half, y0, y1, o); }); return F; }

/** Flat pier folded round every corner: w wide on both sides, d thick. */
export function corners(k, r, y0, y1, hex, { w = .3, d = .07, amt = .04 } = {}) {
  for (const f of faces(k, r + d)) for (const s of [-1, 1]) {
    const a = s * f.half, b = s * (f.half - w), [p, q] = s < 0 ? [a, b] : [b, a], c = k.v(hex, amt), lo = c.map(v => v * .8);
    f.poly([[p, y0, 0], [q, y0, 0], [q, y1, 0], [p, y1, 0]], [lo, lo, c, c]); const e = [[b, y0, -d], [b, y0, 0], [b, y1, 0], [b, y1, -d]]; f.poly(s > 0 ? e : e.reverse(), lo);
  }
}

/** Round dome that rises in broad flat rings from radius R at y to height h, n steps, the crown closed by a disc. tone(j, i) is a colour. */
export function steppedDome(k, R, y, h, { n = 5, sides = 24, lip = .07, tone } = {}) {
  const at = (r, v, i) => [r * sin(i / sides * 2 * PI), v, r * cos(i / sides * 2 * PI)], prof = j => { const t = j / n; return [R * cos(t * PI / 2 * .93), y + h * sin(t * PI / 2)]; };
  range(n, j => {
    const [r0, a] = prof(j), [r1, b] = prof(j + 1), up = a + lip;
    range(sides, i => { const c = k.v(tone(j, i), .05), lo = c.map(v => v * .66); k.poly([at(r0, a, i), at(r0, a, i + 1), at(r0 - .02, up, i + 1), at(r0 - .02, up, i)], lo); k.poly([at(r0 - .02, up, i), at(r0 - .02, up, i + 1), at(r1, b, i + 1), at(r1, b, i)], c); });
  });
  const [r, v] = prof(n); if (r > .02) k.poly(range(sides, i => at(r, v, i)), tone(n, 0));
}

/** Moulded hood over an arched opening of half width a, rise c, springing at y: a bent band that runs out level at both ends. */
export function hood(f, u, y, a, c, { w = .16, d = .16, run = .55, hex, n = 12 } = {}) {
  const L = [[-a - run, 0], [-a - .02, 0], ...range(n - 1, i => { const t = PI - PI * (i + 1) / n; return [a * cos(t), c * sin(t)]; }), [a + .02, 0], [a + run, 0]], C = f.v(hex, .03), lo = C.map(v => v * .72);
  L.slice(1).forEach(([x1, y1], i) => {
    const [x0, y0] = L[i], P = (x, v, z) => [u + x, y + v, z];
    f.poly([P(x0, y0, d), P(x1, y1, d), P(x1, y1 + w, d), P(x0, y0 + w, d)], C); f.poly([P(x0, y0 + w, d), P(x1, y1 + w, d), P(x1, y1 + w, 0), P(x0, y0 + w, 0)], C); f.poly([P(x0, y0, 0), P(x1, y1, 0), P(x1, y1, d), P(x0, y0, d)], lo);
    f.poly([P(x0, y0 + w, d * .6), P(x1, y1 + w, d * .6), P(x1, y1 + w * 1.5, d * .4), P(x0, y0 + w * 1.5, d * .4)], lo);
  });
  for (const [x, s] of [[-a - run, -1], [a + run, 1]]) { const e = [[u + x, y, d], [u + x, y, 0], [u + x, y + w, 0], [u + x, y + w, d]]; f.poly(s > 0 ? e : e.reverse(), lo); }
}

/** Bent vent pipe of a buried tank, painted green. */
export function gooseneck(k, x, z, y, { h = 1, r = .14, hex = '#2f6b4a' } = {}) {
  const f = k.at(x, z, k.rng() * 6, y), n = 6, R = .3, P = [[0, -.8, 0], [0, h, 0], ...range(n, i => { const a = PI * (i + 1) / n; return [R - R * cos(a), h + R * sin(a), 0]; }), [2 * R, h - .12, 0]];
  P.slice(1).forEach((q, i) => { const p = P[i], d = q.map((v, j) => v - p[j]), l = hypot(...d), U = [-d[1] / l, d[0] / l], ring = (o, m) => { const a = m * PI / 3; return [o[0] + U[0] * r * cos(a), o[1] + U[1] * r * cos(a), o[2] + r * sin(a)]; }; range(6, m => f.poly([ring(p, m), ring(p, m + 1), ring(q, m + 1), ring(q, m)].reverse(), hex)); });
}
/** Hand wheel on a spindle over a valve pit. */
export function handWheel(k, x, z, y, { h = .9, r = .28, hex = '#2f6b4a' } = {}) { k.cyl(x, z, y - .5, y + h, .05, .05, 6, hex); range(10, i => { const a = i * PI / 5, b = a + PI / 5; k.beam([x + r * sin(a), y + h, z + r * cos(a)], [x + r * sin(b), y + h, z + r * cos(b)], .05, .05, hex, { ends: '' }); if (i % 5 < 1) k.beam([x + r * sin(a), y + h, z + r * cos(a)], [x, y + h, z], .04, .04, hex, { ends: '' }); }); }
