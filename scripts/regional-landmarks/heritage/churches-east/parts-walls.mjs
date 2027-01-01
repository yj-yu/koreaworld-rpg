// Walls with real openings for the churches of this group: arch outlines, pierced walls with reveals, ashlar joints,
// rubble courses, piers, cornices and the coping of a gable. Every function takes a frame of the Kit in
// gangwon/wonju-hanok.mjs: x to the right as seen from outside, y up, z out of the wall.
import { ShapeUtils, Vector2 } from 'three';

const { cos, sin, PI, max, min, hypot, round, floor, abs } = Math;
export const TAU = 2 * PI;
export const mixHex = (a, b, t) => '#' + [1, 3, 5].map(i => round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

// ---- outlines of openings, counter clockwise from the lower left corner --------------------------------------------
export const box = (u, y, w, h) => [[u - w / 2, y], [u + w / 2, y], [u + w / 2, y + h], [u - w / 2, y + h]];
export const disc = (u, y, r, n = 14, ry = r) => Array.from({ length: n }, (_, i) => [u + r * cos(i / n * TAU), y + ry * sin(i / n * TAU)]);
// Round arch, h is the full height. rise flattens the arch to a segment or basket shape.
export function round_(u, y, w, h, { n = 9, rise = w / 2 } = {}) {
  const s = y + h - rise;
  return [[u - w / 2, y], [u + w / 2, y], ...Array.from({ length: n }, (_, i) => { const a = i / (n - 1) * PI; return [u + w / 2 * cos(a), s + rise * sin(a)]; })];
}
// Pointed arch of two circles whose radius is k times the width.
export function pointed(u, y, w, h, { n = 6, k = 1 } = {}) {
  const r = w * k, c = r - w / 2, top = Math.sqrt(r * r - c * c), s = y + h - top, end = Math.acos(c / r), side = Array.from({ length: n }, (_, i) => { const a = end * i / (n - 1); return [r * cos(a) - c, s + r * sin(a)]; });
  return [[u - w / 2, y], [u + w / 2, y], ...side.map(([x, v]) => [u + x, v]), ...side.slice(0, -1).reverse().map(([x, v]) => [u - x, v])];
}

// Stretches of a horizontal line at height y that lie in the polygon and outside the holes.
export function spans(P, y, holes = []) {
  const cut = Q => { const x = []; Q.forEach(([a, b], i) => { const [c, d] = Q[(i + 1) % Q.length]; if ((b > y) !== (d > y)) x.push(a + (y - b) / (d - b) * (c - a)); }); x.sort((p, q) => p - q); return Array.from({ length: x.length >> 1 }, (_, i) => [x[2 * i], x[2 * i + 1]]); };
  let S = cut(P);
  for (const [a, c] of holes.flatMap(cut)) S = S.flatMap(([p, q]) => (c <= p || a >= q ? [[p, q]] : [[p, a], [c, q]].filter(([m, n]) => n - m > 1e-3)));
  return S;
}
export const both = (A, B) => A.flatMap(([a, c]) => B.map(([p, q]) => [max(a, p), min(c, q)]).filter(([m, n]) => n > m));
export const turn = P => P.map(([x, y]) => [y, x]).reverse();

/** Wall P with openings. Each opening gets a reveal t deep. */
export function pierce(f, P, holes, hex, { t = .3, d = 0, reveal = hex } = {}) {
  const v = [P, ...holes].map(r => r.map(p => new Vector2(...p))), all = [P, ...holes].flat(), c = f.v(hex, .02), r = f.v(reveal, .02).map(x => x * .86);
  for (const T of ShapeUtils.triangulateShape(v[0], v.slice(1))) {
    const [a, b, e] = T.map(i => all[i]), up = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]) > 0;
    f.poly((up ? [a, b, e] : [a, e, b]).map(([x, y]) => [x, y, d]), c);
  }
  if (t) for (const H of holes) H.forEach((p, i) => { const q = H[(i + 1) % H.length]; f.poly([[...p, d], [...q, d], [...q, d - t], [...p, d - t]], r); });
}
export const fill = (f, P, d, hex, bucket = 0) => f.poly(P.map(([x, y]) => [x, y, d]), hex, bucket);

/** Moulded surround w wide standing d out of the wall. An arch stays open at the sill unless closed. */
export function surround(f, P, w, d, hex, { closed = false, base = 0, flat = false } = {}) {
  const L = closed ? P : [...P.slice(1), P[0]], n = L.length, out = L.map((p, i) => {
    const a = L[closed ? (i + n - 1) % n : max(0, i - 1)], b = L[closed ? (i + 1) % n : min(n - 1, i + 1)], N = (q, r) => { const l = hypot(r[0] - q[0], r[1] - q[1]); return l < 1e-6 ? null : [(r[1] - q[1]) / l, -(r[0] - q[0]) / l]; };
    const n0 = N(a, p) || N(p, b), n1 = N(p, b) || n0, k = w / max(.5, 1 + n0[0] * n1[0] + n0[1] * n1[1]); return [p[0] + (n0[0] + n1[0]) * k, p[1] + (n0[1] + n1[1]) * k];
  });
  const c = f.v(hex, .02), lo = c.map(x => x * .8);
  for (let i = 0; i < n - (closed ? 0 : 1); i++) {
    const j = (i + 1) % n, [p, q, r, s] = [L[i], out[i], out[j], L[j]];
    f.poly([[...p, base + d], [...q, base + d], [...r, base + d], [...s, base + d]], c); if (flat) continue;
    f.poly([[...q, base + d], [...q, base], [...r, base], [...r, base + d]], lo);
    if (d > .1) f.poly([[...s, base + d], [...s, base], [...p, base], [...p, base + d]], lo); // a thin moulding hides its inner edge
  }
}

/** Sunk joints of ashlar or its imitation in render: courses h high, blocks about w long. */
export function joints(f, P, holes, { h = .5, w = 1.1, y0 = 0, y1 = 99, d = .008, hex = '#8f897c', t = .022, upright = true } = {}) {
  const ys = P.map(p => p[1]), top = min(y1, max(...ys)), c = f.v(hex, .02), bar = (a, b, p, q) => f.poly([[a, p, d], [b, p, d], [b, q, d], [a, q, d]], c);
  for (let y = max(y0, min(...ys)), r = 0; y < top - .02; y += h, r++) {
    for (const [a, b] of spans(P, y + 1e-3, holes)) bar(a, b, y - t / 2, y + t / 2);
    if (!upright) continue;
    const y2 = min(top, y + h), S = both(spans(P, y + .02, holes), spans(P, y2 - .02, holes));
    for (const [a, b] of S) for (let u = Math.ceil((a + .25) / w) * w + (r % 2 ? w / 2 : 0); u < b - .2; u += w) if (u > a + .2) bar(u - t / 2, u + t / 2, y, y2);
  }
}

/** Rough coursed stones laid on a mortar wall. Every stone is one face with a darker lower edge, proud of the mortar. */
export function rubble(f, P, holes, { h = .34, w = .62, tones, d = .05, gap = .025, y0, chamfer = false } = {}) {
  const ys = P.map(p => p[1]), top = max(...ys), R = f.rng;
  for (let y = y0 ?? min(...ys); y < top - .1;) {
    const y2 = min(top, y + h * (.78 + .44 * R())), S = both(spans(P, y + .02, holes), spans(P, y2 - .02, holes));
    for (const [a, b] of S) for (let u = a; u < b - .05;) {
      let e = u + w * (.55 + .9 * R()); if (b - e < w * .4) e = b;
      const j = () => (R() - .5) * .035, z = d * (.6 + .8 * R()), c = f.v(tones[floor(R() * tones.length)], .1), lo = c.map(x => x * .74), g = gap;
      const q = [[u + g, y + g + j(), z], [e - g, y + g + j(), z], [e - g, y2 - g + j(), z], [u + g, y2 - g + j(), z]];
      f.poly(q, [lo, lo, c, c]); if (chamfer) f.poly([q[3], q[2], [e, y2, 0], [u, y2, 0]], c.map(x => min(1, x * 1.12)));
      u = e;
    }
    y = y2;
  }
}

/** Stepped mouldings along x from u0 to u1. steps = [[y0, y1, out], ...]. The ends return to the wall. */
export function cornice(f, u0, u1, steps, hex, { ends = 'ew', back = 0 } = {}) {
  for (const [a, b, o] of steps) f.box(u0 - (ends.includes('w') ? o - back : 0), u1 + (ends.includes('e') ? o - back : 0), a, b, back, o, hex, { skip: 'n' + (ends.includes('w') ? '' : 'w') + (ends.includes('e') ? '' : 'e'), amt: .02 });
}
/** Buttress with sloping weatherings. tiers = [[y0, y1, depth], ...] from below. */
export function buttress(f, u, w, tiers, hex, { slope = .3, cap = hex } = {}) {
  tiers.forEach(([a, b, d], i) => {
    const e = tiers[i + 1]?.[2] ?? 0, s = min(slope, (b - a) / 2), x0 = u - w / 2, x1 = u + w / 2, c = f.v(hex, .03);
    f.box(x0, x1, a, b, 0, d, c, { skip: 'nbt' });
    f.poly([[x0, b, d], [x1, b, d], [x1, b + s, e], [x0, b + s, e]], f.v(cap, .03));
    f.poly([[x1, b, d], [x1, b, e], [x1, b + s, e]], c); f.poly([[x0, b, e], [x0, b, d], [x0, b + s, e]], c);
  });
}
/** Raking coping on a line of points [x, y] from left to right: w thick, z0 to z1. */
export function coping(f, L, w, z0, z1, hex) {
  const c = f.v(hex, .02), lo = c.map(x => x * .75);
  for (let i = 0; i + 1 < L.length; i++) {
    const [a, b] = L[i], [p, q] = L[i + 1];
    f.poly([[a, b, z1], [p, q, z1], [p, q + w, z1], [a, b + w, z1]], c); f.poly([[p, q, z0], [a, b, z0], [a, b + w, z0], [p, q + w, z0]], c);
    f.poly([[a, b + w, z1], [p, q + w, z1], [p, q + w, z0], [a, b + w, z0]], c.map(x => min(1, x * 1.08))); f.poly([[a, b, z0], [p, q, z0], [p, q, z1], [a, b, z1]], lo);
  }
  const [a, b] = L[0], [p, q] = L.at(-1);
  f.poly([[a, b, z0], [a, b, z1], [a, b + w, z1], [a, b + w, z0]], c); f.poly([[p, q, z1], [p, q, z0], [p, q + w, z0], [p, q + w, z1]], c);
}
/** Frames of the four sides of a box plan, each with its half width: front, right, back, left. */
export const sides = (k, X, Z, cx = 0, cz = 0) => [[k.at(cx, cz + Z), X], [k.at(cx + X, cz, PI / 2), Z], [k.at(cx, cz - Z, PI), X], [k.at(cx - X, cz, -PI / 2), Z]];
export const near = (a, b) => abs(a - b) < 1e-6;
/** Rectangular body with openings. holes = { s, e, n, w: [outline, ...] } in the frame of that side, centred on it. Sides in skip are left out. Returns the four frames. */
export function block(k, [x0, x1], [z0, z1], [y0, y1], hex, { holes = {}, skip = '', top = true, t = .3, topHex = hex } = {}) {
  const X = (x1 - x0) / 2, Z = (z1 - z0) / 2, F = Object.fromEntries(sides(k, X, Z, x0 + X, z0 + Z).map(([f, h], i) => ['senw'[i], Object.assign(f, { half: h })]));
  for (const [s, f] of Object.entries(F)) if (!skip.includes(s)) pierce(f, box(0, y0, f.half * 2, y1 - y0), holes[s] ?? [], hex, { t });
  if (top) k.poly([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], k.v(topHex, .02));
  return F;
}
/** Moulding round all sides of a rectangular body. */
export function belt(k, [x0, x1], [z0, z1], steps, hex) { for (const [a, b, o] of steps) k.box(x0 - o, x1 + o, a, b, z0 - o, z1 + o, hex, { skip: '', amt: .02 }); }
