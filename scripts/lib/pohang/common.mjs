// Shared helpers for scripts/gen-pohang-details.mjs. Local metres, x east, z south.
import { MATTE, GLASS, GLOW, tube, hexToLinear, createLeveled as base } from '../leveled-kit.mjs';

/** Kit builders that turn a face around when its given normal opposes the winding. */
export function createLeveled(opts) {
  const L = base(opts);
  for (const k of [L.b, L.d]) {
    const quad = k.pushQuad.bind(k), tri = k.pushTri.bind(k);
    const back = (a, c, e, n) => { const m = cross(add(c, a, -1), add(e, a, -1)); return m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < 0; };
    k.pushQuad = (bk, a, c, e, f, hex, n) => n && back(a, c, e, n) ? quad(bk, f, e, c, a, hex, n) : quad(bk, a, c, e, f, hex, n);
    k.pushTri = (bk, a, c, e, hex, n) => n && back(a, c, e, n) ? tri(bk, e, c, a, hex, n) : tri(bk, a, c, e, hex, n);
  }
  return L;
}

export const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
export const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export const cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
export const lerp = (a, b, t) => a + (b - a) * t;

/** Box with a free direction: centre line p to q, half width w, from y-h to y. */
export function beam(b, p, q, w, h, hex, bucket = 0, { ends = true, bottom = true } = {}) {
  const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, s = [-(q[2] - p[2]) / l * w, 0, (q[0] - p[0]) / l * w];
  const P = [add(p, s), add(p, s, -1), add(q, s, -1), add(q, s)], D = P.map(v => [v[0], v[1] - h, v[2]]);
  const quad = (a, c, e, f, n) => b.pushQuad(bucket, a, c, e, f, hex, n);
  const f = unit([q[0] - p[0], 0, q[2] - p[2]]), n = unit(s);
  quad(P[0], P[1], P[2], P[3], [0, 1, 0]);
  if (bottom) quad(D[0], D[3], D[2], D[1], [0, -1, 0]);
  quad(P[0], P[3], D[3], D[0], n); quad(P[1], D[1], D[2], P[2], n.map(v => -v));
  if (ends) { quad(P[0], D[0], D[1], P[1], f.map(v => -v)); quad(P[3], P[2], D[2], D[3], f); }
}

/** Box turned by angle a about y, centred at x, z. a = 0 keeps the long side on x. */
export function rbox(b, x, z, a, w, d, y0, y1, hex, bucket = 0) {
  const c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2;
  beam(b, [x - c, y1, z - s], [x + c, y1, z + s], d / 2, y1 - y0, hex, bucket);
}

/** Smooth points through control points (Catmull-Rom, any dimension). */
export function spline(points, per = 8, closed = false) {
  const n = points.length, out = [], at = i => closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < per; k++) {
    const t = k / per, [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push(q.map((v, m) => .5 * (2 * v + (r[m] - p[m]) * t + (2 * p[m] - 5 * v + 4 * r[m] - s[m]) * t * t + (3 * v - p[m] - 3 * r[m] + s[m]) * t * t * t)));
  }
  if (!closed) out.push([...points[n - 1]]);
  return out;
}

/** Evenly spaced points along a line; returns points and total length. */
export function resample(points, step) {
  const d = [0];
  for (let i = 1; i < points.length; i++) d.push(d[i - 1] + Math.hypot(...points[i].map((v, k) => v - points[i - 1][k])));
  const len = d.at(-1), n = Math.max(1, Math.round(len / step)), out = [];
  for (let k = 0, i = 1; k <= n; k++) {
    const s = len * k / n;
    while (i < d.length - 1 && d[i] < s) i++;
    const t = (s - d[i - 1]) / (d[i] - d[i - 1] || 1);
    out.push(points[i - 1].map((v, m) => lerp(v, points[i][m], t)));
  }
  return { points: out, len };
}

/** Sweep a cross section [[side, up], ...] along points. Flat shaded quads. */
export function sweep(b, points, section, hex, { bucket = 0, closed = false, open = false } = {}) {
  const n = points.length, rings = points.map((p, i) => {
    const a = points[closed ? (i + n - 1) % n : Math.max(0, i - 1)], c = points[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1, s = [-(c[2] - a[2]) / l, 0, (c[0] - a[0]) / l];
    return section.map(([o, u]) => [p[0] + s[0] * o, p[1] + u, p[2] + s[2] * o]);
  });
  const m = section.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < (open ? m - 1 : m); k++) {
    const r = rings[i], q = rings[(i + 1) % n], j = (k + 1) % m;
    b.pushQuad(bucket, r[k], r[j], q[j], q[k], typeof hex === 'function' ? hex(k, i) : hex);
  }
}

/** Points shifted sideways by o and up by u along a walkway line. */
export const offset = (points, o, u = 0) => points.map((p, i) => {
  const a = points[Math.max(0, i - 1)], c = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1;
  return [p[0] - (c[2] - a[2]) / l * o, p[1] + u, p[2] + (c[0] - a[0]) / l * o];
});

/** Simple post and rail fence along a line of points. gaps: [[x, z, r], ...] stay open. */
export function fence(b, d, points, { gaps = [], ...o } = {}) {
  let runs = [points];
  for (const [gx, gz, r] of gaps) runs = runs.flatMap(line => {
    const out = [[]], inside = p => Math.hypot(p[0] - gx, p[2] - gz) < r;
    line.forEach((p, i) => {
      if (!inside(p)) out.at(-1).push(p);
      const q = line[i + 1]; if (!q) return;
      const dx = q[0] - p[0], dz = q[2] - p[2], fx = p[0] - gx, fz = p[2] - gz, A = dx * dx + dz * dz, B = fx * dx + fz * dz, D = B * B - A * (fx * fx + fz * fz - r * r);
      if (D <= 0) return;
      for (const [t, end] of [[(-B - Math.sqrt(D)) / A, 1], [(-B + Math.sqrt(D)) / A, 0]]) if (t > 0 && t < 1) { const m = p.map((v, k) => lerp(v, q[k], t)); if (end) { out.at(-1).push(m); out.push([]); } else { if (out.at(-1).length) out.push([]); out.at(-1).push(m); } }
    });
    return out;
  });
  for (const run of runs) if (run.length > 1) fenceRun(b, d, run, o);
}
function fenceRun(b, d, points, { h = 1.2, hex = 0xb9bec0, wires = 5, r = .022, top = .035, every = 1, wireHex = hex } = {}) {
  tube(b, points.map(p => add(p, [0, h, 0])), top, hex, { sides: 3 });
  points.forEach((p, i) => { if (i % every === 0) post(b, p, h, r * 1.3, hex); });
  // A wire is one thin upright ribbon, both sides drawn.
  for (let k = 1; k <= wires; k++) {
    const y = h * k / (wires + 1);
    for (let i = 0; i + 1 < points.length; i++) d.pushQuad(0, add(points[i], [0, y, 0]), add(points[i], [0, y + .025, 0]), add(points[i + 1], [0, y + .025, 0]), add(points[i + 1], [0, y, 0]), wireHex);
  }
}
export function post(b, p, h, r, hex, bucket = 0) {
  const c = [[r, 0], [0, r], [-r, 0], [0, -r]].map(([x, z]) => [p[0] + x, p[1], p[2] + z]);
  c.forEach((v, i) => { const w = c[(i + 1) % 4]; b.pushQuad(bucket, v, add(v, [0, h, 0]), add(w, [0, h, 0]), w, hex); });
}
export { MATTE, GLASS, GLOW, hexToLinear };
/** Turn a finished model about y so that local +z points along (sin, cos). */
export function turnModel(L, sin, cos) {
  const l = Math.hypot(sin, cos), s = sin / l, c = cos / l;
  for (const k of [L.b, L.d]) for (const q of k.buckets) for (const a of [q.pos, q.norm]) for (let i = 0; i < a.length; i += 3) { const x = a[i], z = a[i + 2]; a[i] = x * c + z * s; a[i + 2] = -x * s + z * c; }
  return L;
}
// Plain stroke letters for place names on a 1 by 1 square, y up.
const GLYPH = {
  죽: [[.15, .95, .85, .95], [.5, .95, .18, .66], [.5, .95, .82, .66], [.05, .55, .95, .55], [.5, .55, .5, .4], [.18, .3, .82, .3], [.82, .3, .82, .02]],
  도: [[.18, .92, .82, .92], [.18, .92, .18, .5], [.18, .5, .82, .5], [.5, .5, .5, .16], [.04, .16, .96, .16]],
  시: [[.36, .92, .06, .22], [.33, .72, .62, .22], [.84, 1, .84, .02]],
  장: [[.08, .93, .6, .93], [.34, .93, .06, .5], [.34, .75, .6, .5], [.8, 1, .8, .42], [.8, .72, .98, .72], ['o', .52, .2, .2]],
  포: [[.12, .92, .88, .92], [.32, .92, .32, .5], [.68, .92, .68, .5], [.12, .5, .88, .5], [.5, .5, .5, .16], [.04, .16, .96, .16]],
  항: [[.2, 1, .46, 1], [.06, .87, .6, .87], ['o', .33, .64, .15], [.8, 1, .8, .42], [.8, .72, .98, .72], ['o', .52, .2, .19]],
  역: [['o', .28, .74, .2], [.84, 1, .84, .42], [.54, .84, .84, .84], [.54, .64, .84, .64], [.2, .32, .84, .32], [.84, .32, .84, .02]],
};
/** Letters facing +z, centred on x, with the lower edge at y. */
export function letters(b, text, x, y, z, size, hex, bucket = GLOW, { gap = 1.18, w = .085 } = {}) {
  const n = text.length, x0 = x - (n * size * gap - size * (gap - 1)) / 2;
  [...text].forEach((ch, k) => {
    const px = x0 + k * size * gap, line = (a, c, e, f) => {
      const l = Math.hypot(e - a, f - c) || 1, dx = (e - a) / l * w * .5, dy = (f - c) / l * w * .5, p = (u, v) => [px + u * size, y + v * size, z];
      b.pushQuad(bucket, p(a - dx + dy, c - dy - dx), p(e + dx + dy, f + dy - dx), p(e + dx - dy, f + dy + dx), p(a - dx - dy, c - dy + dx), hex, [0, 0, 1]);
    };
    for (const s of GLYPH[ch]) if (s[0] !== 'o') line(...s); else for (let i = 0; i < 12; i++) {
      const at = (a, r) => [px + (s[1] + Math.cos(a) * r) * size, y + (s[2] + Math.sin(a) * r) * size, z], a = i / 6 * Math.PI, c = (i + 1) / 6 * Math.PI, r = s[3] - w / 2, R = s[3] + w / 2;
      b.pushQuad(bucket, at(a, r), at(a, R), at(c, R), at(c, r), hex, [0, 0, 1]);
    }
  });
}
