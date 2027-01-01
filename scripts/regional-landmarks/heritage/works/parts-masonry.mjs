// Stone, brick and concrete surfaces of the works group. Every face lies in the plane z 0 of the Kit frame it is given, x to the
// right, facing +z. Top edges may be a height or a function of x, holes are [x0, x1, y0, y1].
import { lerp, range } from './parts-site.mjs';

const fn = v => (typeof v === 'function' ? v : () => v);
const { max, min, round, sin, cos, PI, hypot } = Math;
const pick = (k, list) => list[k.rng() * list.length | 0];
const free = (holes, x0, x1, y0, y1) => !holes.some(h => x1 > h[0] && x0 < h[1] && y1 > h[2] && y0 < h[3]);

// Plain face between two edges, cut round holes in columns. n steps follow a sloping edge.
export function plane(k, x0, x1, low, high, hex, { holes = [], z = 0, n = 1 } = {}) {
  const L = fn(low), H = fn(high), xs = [...new Set([...range(n + 1, i => lerp(x0, x1, i / n)), ...holes.flatMap(h => [h[0], h[1]])])].filter(x => x >= x0 && x <= x1).sort((a, b) => a - b);
  const piece = (a, c, la, lc, ha, hc) => (ha - la > .001 || hc - lc > .001) && k.poly([[a, la, z], [c, lc, z], [c, hc, z], [a, ha, z]], k.v(hex, .03));
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i], c = xs[i + 1], m = (a + c) / 2, cut = holes.filter(h => m > h[0] && m < h[1]).sort((p, q) => p[2] - q[2]);
    let la = L(a), lc = L(c);
    for (const h of cut) { if (h[2] > max(la, lc)) piece(a, c, la, lc, h[2], h[2]); la = lc = h[3]; }
    piece(a, c, la, lc, max(la, H(a)), max(lc, H(c)));
  }
}

// Rubble laid in pale mortar: uneven six-sided stones in rough courses, a little proud of the joint.
export function rubble(k, x0, x1, low, high, { size = .5, holes = [], stones = ['#77736b', '#8b867c', '#69665f', '#958d7e', '#7d7a74'], mortar = '#aaa69b', gap = .05, proud = .05 } = {}) {
  const L = fn(low), H = fn(high), xs = range(9, i => lerp(x0, x1, i / 8)), y0 = min(...xs.map(L)), y1 = max(...xs.map(H));
  plane(k, x0, x1, low, high, mortar, { holes, n: 8 });
  for (let y = y0, r = 0; y < y1 - .1; r++) {
    const h = size * (.62 + .4 * k.rng());
    for (let x = x0 - size * k.rng() * .8; x < x1;) {
      const w = size * (.75 + .95 * k.rng()), a = max(x0, x) + gap / 2, c = min(x1, x + w) - gap / 2, j = () => (k.rng() - .5) * size * .24, m = lerp(a, c, .3 + .4 * k.rng());
      x += w;
      if (c - a < .12 || !free(holes, a, c, y, y + h)) continue;
      const cy = (v, p) => max(L(p) + .02, min(H(p) - .03, v)), z = proud * (.6 + .8 * k.rng());
      const P = [[a, y + gap + j()], [m, y + gap / 2 + j() * .5], [c, y + gap + j()], [c - gap * k.rng(), y + h - gap + j()], [m + j(), y + h + j() * .4], [a + gap * k.rng(), y + h - gap + j()]].map(([p, q]) => [p, cy(q, p), z]);
      if (P[4][1] - P[1][1] > .08) k.poly(P, k.v(pick(k, stones), .1));
    }
    y += h;
  }
}

// Upright tower of revolution in brick: every course is a ring of single bricks, each second course turned by half a brick.
export function brickRing(k, r, y0, y1, { course = .13, n = 24, tones, joint = '#6b4a3c', sides = n, turn = 0, skip = () => false }) {
  const rows = round((y1 - y0) / course), h = (y1 - y0) / rows, R = fn(r);
  for (let c = 0; c < rows; c++) {
    const a = y0 + c * h, y = a + h, off = (c % 2) * .5 + turn, ra = R(a), ry = R(y - h * .12), P = (i, q, v) => { const t = (i + off) / sides * 2 * PI; return [q * sin(t), v, q * cos(t)]; };
    for (let i = 0; i < sides; i++) {
      if (skip((i + .5 + off) / sides * 2 * PI % (2 * PI), a + h / 2)) continue;
      const N = [i, i + 1].map(j => { const t = (j + off) / sides * 2 * PI; return [sin(t), 0, cos(t)]; }), t = k.v(pick(k, tones), .1);
      k.poly([P(i, ra, a), P(i + 1, ra, a), P(i + 1, ry, y - h * .12), P(i, ry, y - h * .12)], t, 0, [N[0], N[1], N[1], N[0]]);
      k.poly([P(i, ry - .012, y - h * .12), P(i + 1, ry - .012, y - h * .12), P(i + 1, ry - .012, y), P(i, ry - .012, y)], joint, 0, [N[0], N[1], N[1], N[0]]);
    }
  }
}

// Arched opening that stands proud of the surface behind it: rim, reveal and a dark back.
export function archway(k, w, h, { t = .16, depth = .24, rim = '#9a6b45', hole = '#17130f', n = 8, y = 0, spring = max(0, h - w / 2), back = .03 } = {}) {
  const ring = (g, z) => [[w / 2 + g, y, z], ...range(n + 1, i => { const a = PI * i / n; return [(w / 2 + g) * cos(a), y + spring + (h - spring + g) * sin(a), z]; }), [-w / 2 - g, y, z]];
  const I = ring(0, depth), O = ring(t, depth), J = ring(0, back), B = ring(t * 1.3, -.25), c = k.v(rim, .05), d = c.map(v => v * .45);
  for (let i = 0; i + 1 < I.length; i++) {
    k.poly([I[i], O[i], O[i + 1], I[i + 1]], k.v(rim, .12)); k.poly([O[i], B[i], B[i + 1], O[i + 1]], c); k.poly([J[i], I[i], I[i + 1], J[i + 1]], [d, c, c, d]);
  }
  k.poly(J, hole);
}

// Loose heap or neat stack of bricks in a box of the frame, drawn brick by brick.
export function brickStack(k, x, z, y, { nx = 3, ny = 4, nz = 2, size = [.24, .09, .13], tones = ['#a8825c', '#8d6a4a', '#2f2a27', '#b8926a'], loose = .1 } = {}) {
  const [l, h, w] = size;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (let m = 0; m < nz; m++) {
    if (k.rng() < loose * j) continue;
    const e = () => (k.rng() - .5) * loose * l, X = x + (i - (nx - 1) / 2 + (j % 2) * .25) * l * 1.04 + e(), Z = z + (m - (nz - 1) / 2) * w * 1.05 + e();
    k.box(X - l / 2, X + l / 2, y + j * h, y + j * h + h * .92, Z - w / 2, Z + w / 2, pick(k, tones), { amt: .1 });
  }
}

// Round ended concrete body: outline of a stadium 2a long (x) and 2c deep, tapering from bottom to top. bands = [y, scale, hex].
export function roundedPier(k, a, c, bands, { n = 5, cap = true } = {}) {
  const P = range(4 * n, i => { const t = (i + .5) / (4 * n) * 2 * PI, s = v => Math.sign(v) * Math.abs(v) ** .55; return [a * s(sin(t)), c * s(cos(t))]; });
  const N = P.map((p, i) => { const q = P[(i + 1) % P.length], o = P[(i + P.length - 1) % P.length], d = [q[0] - o[0], q[1] - o[1]], l = hypot(...d); return [-d[1] / l, .03, d[0] / l]; });
  for (let b = 0; b + 1 < bands.length; b++) {
    const [y, s, h] = bands[b], [Y, S, H] = bands[b + 1], lo = k.v(h, .03), hi = k.v(H, .03);
    P.forEach((p, i) => { const j = (i + 1) % P.length, q = P[j]; k.poly([[p[0] * s, y, p[1] * s], [q[0] * s, y, q[1] * s], [q[0] * S, Y, q[1] * S], [p[0] * S, Y, p[1] * S]], [lo, lo, hi, hi], 0, [N[i], N[j], N[j], N[i]]); });
  }
  const [y, s, h] = bands.at(-1); if (cap) k.poly(P.map(([x, z]) => [x * s, y, z * s]), h);
}
