// Shapes that ships, aircraft and engines have in common, laid on sculpt() of public/nature/kit.js: a smooth skin over cross sections, wings, wheels, rails,
// stairs, numerals. Frame of an exhibit: +z ahead, +x to port, y up from the ground it stands on (ships: from the quay). Metres, colours in sRGB 0..1.
const { PI, abs, cos, hypot, max, min, sin } = Math;

/** Smooth skin over a grid of points, rows[i][j] = [x, y, z]. Outside is where (next column) x (next row) points; flip turns it round.
 *  col: a colour, or (i, j) => colour of a face, null for an opening. closed: the last column joins the first. crease: neighbouring faces that turn more than this (cosine) keep an edge */
export function skin(S, rows, col, { closed = false, flip = false, crease = .5 } = {}) {
  const n = rows.length - 1, m = rows[0].length - (closed ? 0 : 1), w = rows[0].length, face = [];
  const at = (i, j) => rows[i][(j + w) % w];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const [a, b, c, d] = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], u = [0, 1, 2].map(k => c[k] - a[k]), v = [0, 1, 2].map(k => d[k] - b[k]);
    const q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...q) * (flip ? -1 : 1);
    face.push(abs(l) < 1e-9 ? null : q.map(e => e / l));
  }
  const near = (i, j) => (i < 0 || i >= n ? null : closed ? face[i * m + (j + m) % m] : j < 0 || j >= m ? null : face[i * m + j]);
  const corner = (own, i, j) => { // the faces round a corner that go on smoothly from this one
    const s = [0, 0, 0];
    for (const f of [near(i, j), near(i - 1, j), near(i, j - 1), near(i - 1, j - 1)]) if (f && f[0] * own[0] + f[1] * own[1] + f[2] * own[2] > crease) for (let k = 0; k < 3; k++) s[k] += f[k];
    const l = hypot(...s) || 1;
    return s.map(e => e / l);
  };
  const same = (p, q) => abs(p[0] - q[0]) + abs(p[1] - q[1]) + abs(p[2] - q[2]) < 1e-6;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const own = near(i, j);
    if (!own) continue;
    const c = typeof col === 'function' ? col(i, j) : col;
    if (!c) continue; // an opening
    let ring = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
    if (flip) ring = ring.reverse();
    const P = ring.map(([a, b]) => at(a, b)), N = ring.map(([a, b]) => corner(own, a, b));
    if (!same(P[0], P[1]) && !same(P[1], P[2]) && !same(P[0], P[2])) S.tri(P[0], P[1], P[2], c, [N[0], N[1], N[2]]);
    if (!same(P[0], P[2]) && !same(P[2], P[3]) && !same(P[0], P[3])) S.tri(P[0], P[2], P[3], c, [N[0], N[2], N[3]]);
  }
}

/** Round body along z through rings [z, y, half width, half height, power]: power 2 is an ellipse, more is boxier. Ends stay open unless they come to a point */
export function body(S, rings, col, { n = 14, x = 0, crease } = {}) {
  const rows = rings.map(([z, y, rx, ry = rx, p = 2]) => Array.from({ length: n }, (_, j) => {
    const a = j / n * 2 * PI + PI / n, c = cos(a), s = sin(a);
    return [x + rx * Math.sign(c) * abs(c) ** (2 / p), y + ry * Math.sign(s) * abs(s) ** (2 / p), z];
  }));
  skin(S, rows, col, { closed: true, crease });
}
/** Flat round end of a body, facing along z (way 1) or against it */
export function disc(S, x, y, z, rx, ry, way, col, n = 14) {
  const p = i => { const a = i / n * 2 * PI + PI / n; return [x + rx * cos(a), y + ry * sin(a), z]; };
  for (let i = 0; i < n; i++) way > 0 ? S.tri([x, y, z], p(i), p(i + 1), col) : S.tri([x, y, z], p(i + 1), p(i), col);
}

/** Wing, fin or blade between stations [x, y, leading edge z, chord, thickness]. up: the thickness lies along x (a fin) instead of y */
export function wing(S, stations, col, { up = false } = {}) {
  const shape = [[0, 0], [.12, .42], [.38, .5], [1, .02], [1, -.02], [.38, -.5], [.12, -.42]]; // share of the chord behind the nose, share of the thickness
  const rows = stations.map(([x, y, z, chord, thick]) => shape.map(([a, t]) => (up ? [x + t * thick, y, z - a * chord] : [x, y + t * thick, z - a * chord])));
  const out = up ? stations.at(-1)[1] > stations[0][1] : stations.at(-1)[0] < stations[0][0];
  skin(S, rows, col, { closed: true, flip: !out, crease: .3 });
  const end = rows.at(-1), c = typeof col === 'function' ? col(rows.length - 2, 0) : col;
  for (let i = 1; i < end.length - 1; i++) out ? S.tri(end[0], end[i], end[i + 1], c) : S.tri(end[0], end[i + 1], end[i], c);
}

/** Wheel that rolls along z: x its middle, r, width, side of the hub that is seen (1, -1 or 0 for both) */
export function wheel(S, x, y, z, r, wide, tyre, hub, n = 12) {
  S.bar([x - wide / 2, y, z], [x + wide / 2, y, z], r, r, n, tyre, 2);
  for (const s of [-1, 1]) S.bar([x, y, z], [x + s * (wide / 2 + .012), y, z], r * .55, r * .5, n, hub, 1);
}

/** Railing along points [x, y, z] of a deck edge: posts and two lines */
export function railing(S, points, col, { high = 1.05, gap = 2.4, r = .025 } = {}) {
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b] = [points[i], points[i + 1]], len = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = max(1, Math.round(len / gap));
    for (let j = i ? 1 : 0; j <= k; j++) { const p = a.map((v, e) => v + (b[e] - v) * j / k); S.bar(p, [p[0], p[1] + high, p[2]], r * 1.3, r * 1.3, 4, col); }
    for (const h of [.55, 1]) S.bar([a[0], a[1] + high * h, a[2]], [b[0], b[1] + high * h, b[2]], r, r, 4, col);
  }
}

/** Steps from [x, y, z] up along +z or -z (way) to y1. Treads and two stringers with a handrail */
export function stair(S, x, y0, z0, y1, wide, way, col, rail = col) {
  const rise = y1 - y0, n = max(1, Math.ceil(rise / .19)), run = n * .25;
  for (let i = 0; i < n; i++) S.box(x, y0 + rise * (i + 1) / n - .05, z0 + way * (i + .5) * .25, wide, .05, .27, col);
  for (const s of [-1, 1]) {
    const e = x + s * wide / 2;
    S.bar([e, y0, z0], [e, y1, z0 + way * run], .06, .06, 4, col);
    S.bar([e, y0 + 1, z0], [e, y1 + 1, z0 + way * run], .025, .025, 4, rail);
    for (const t of [0, .5, 1]) S.bar([e, y0 + rise * t, z0 + way * run * t], [e, y0 + rise * t + 1, z0 + way * run * t], .025, .025, 4, rail);
  }
  return run;
}

// Block numerals of hull and tail numbers: the strokes of a figure on a 3 x 5 grid as [x0, y0, x1, y1]
const BARS = { a: [0, 4, 3, 5], b: [2, 2, 3, 5], c: [2, 0, 3, 3], d: [0, 0, 3, 1], e: [0, 0, 1, 3], f: [0, 2, 1, 5], g: [0, 2, 3, 3], i: [1, 0, 2, 5] };
const FIGURES = { 0: 'abcdef', 1: 'i', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
/** Number on a surface. at(u, v): point of the surface u metres to the right as read and v metres up */
export function numerals(S, text, high, col, at) {
  const k = high / 5, step = 3.9 * k;
  [...text].forEach((c, i) => {
    for (const s of FIGURES[c]) {
      const [x0, y0, x1, y1] = BARS[s], u = v => (v + i * 3.9) * k - (text.length * step - .9 * k) / 2;
      S.quad(at(u(x0), y0 * k), at(u(x1), y0 * k), at(u(x1), y1 * k), at(u(x0), y1 * k), col);
    }
  });
}

/** Value of a table [[t, v], ...] at t, straight between its rows */
export function along(table, t) {
  let i = 1;
  while (i < table.length - 1 && table[i][0] < t) i++;
  const [a, b] = [table[i - 1], table[i]], k = max(0, min(1, (t - a[0]) / (b[0] - a[0])));
  return a[1] + (b[1] - a[1]) * k;
}
