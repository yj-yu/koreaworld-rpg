// Shared surface tools for the two-wheelers. Plain numbers, no renderer: the scooter bake (scripts/lib/fleet-bake/scooter.js) and
// the bicycles built in the browser (bicycle.js) emit the same triangles through `emit(color, a, b, c)`.
// q scales the segment counts, so one design can be written at showroom and street density.
const { PI, sin, cos, abs, hypot, max, min, round, sign } = Math;
export const TAU = 2 * PI;
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };
export const flipX = p => [-p[0], ...p.slice(1)];

// Point on a Catmull-Rom curve through pts, t in 0..1. Points may have any number of components.
export function curve(pts, t) {
  const n = pts.length - 1, u = min(max(t, 0), 1) * n, i = min(n - 1, Math.floor(u)), f = u - i;
  const b = pts[i], c = pts[i + 1], a = pts[i - 1] || b.map((v, k) => 2 * v - c[k]), d = pts[i + 2] || c.map((v, k) => 2 * v - b[k]);
  return b.map((v, k) => .5 * (2 * v + (c[k] - a[k]) * f + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * f * f + (3 * v - a[k] - 3 * c[k] + d[k]) * f ** 3));
}
export const resample = (pts, n) => Array.from({ length: n + 1 }, (_, i) => curve(pts, i / n));

// bar and body are the fewest sides of a tube and of a pod, boxes with a corner radius up to `crisp` stay plain.
export function kit(emit, q = 1, { bar = 8, body = 10, crisp = .003 } = {}) {
  const seg = (n, least = 3) => max(least, round(n * q));
  // No more sides than a bar of this radius can show: 27 on a wheel, 8 on a 4 cm tube, 3 on a wire.
  const sides = (n, r) => min(n, max(3, round(54 * Math.sqrt(r))));
  const quad = (c, a, b, d, e) => { emit(c, a, b, d); emit(c, a, d, e); };
  // Rows of points. color is a value or (row, column) => value, null leaves a hole.
  function grid(color, P, { closed = false, flip = false } = {}) {
    const pick = typeof color === 'function' ? color : () => color;
    for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + (closed ? 0 : 1) < P[i].length; j++) {
      const k = (j + 1) % P[i].length, c = pick(i, j);
      if (c == null) continue;
      if (flip) quad(c, P[i][j], P[i][k], P[i + 1][k], P[i + 1][j]);
      else quad(c, P[i][j], P[i + 1][j], P[i + 1][k], P[i][k]);
    }
    return P;
  }
  function cap(color, ring, flip) {
    const m = ring.reduce((s, p) => add(s, p, 1 / ring.length), [0, 0, 0]);
    ring.forEach((p, i) => { const r = ring[(i + 1) % ring.length]; flip ? emit(color, m, r, p) : emit(color, m, p, r); });
  }
  // Round bar along a smooth path. r is a radius, [r0, r1, ...] along the path or t => radius; flat squashes it along `up`.
  function tube(color, path, r, { n = 14, k = path.length > 2 ? 7 : 1, caps = true, up, flat = 1, bevel = true } = {}) {
    const rad = typeof r === 'function' ? r : Array.isArray(r) ? t => curve(r.map(v => [v]), t)[0] : () => r, wide = max(rad(0), rad(.5), rad(1));
    const steps = path.length > 2 ? min(seg((path.length - 1) * k, path.length - 1), (path.length - 1) * 3) : k, pts = resample(path, steps), m = sides(seg(n, n < 7 ? min(n, 4) : bar), wide);
    let side = null;
    const rings = [];
    pts.forEach((p, i) => {
      const d = unit(add(pts[min(steps, i + 1)], pts[max(0, i - 1)], -1));
      let s = side || (up ? cross(up, d) : cross(d, abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]));
      s = side = unit(add(s, d, -dot(s, d)));
      const v = cross(d, s), w = rad(i / steps);
      const ring = (o, w) => Array.from({ length: m }, (_, j) => add(add(add(p, d, o), s, w * cos(TAU * j / m)), v, w * flat * sin(TAU * j / m)));
      const lip = caps && bevel && wide > .02 ? w * .22 : 0;
      if (!i && lip) rings.push(ring(-0, w - lip));
      rings.push(ring(i ? (i === steps ? -lip : 0) : lip, w));
      if (i === steps && lip) rings.push(ring(0, w - lip));
    });
    grid(typeof color === 'function' ? i => color(i / rings.length) : color, rings, { closed: true, flip: true });
    if (caps) { const c = typeof color === 'function' ? color : () => color; cap(c(0), rings[0], true); cap(c(1), rings.at(-1), false); }
    return rings;
  }
  // Turned part. rows are [distance along the axis, radius, color of the band after it].
  function lathe(color, rows, at, { axis = [1, 0, 0], n = 32, from = 0, to = TAU, least = 6 } = {}) {
    const a = unit(axis), u = unit(abs(a[0]) > .9 ? [0, 0, 1] : cross(a, abs(a[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = cross(u, a);
    const whole = to - from > TAU - 1e-6, m = max(least, sides(seg(n), max(...rows.map(r => r[1])))), point = (x, r, f) => add(add(add(at, a, x), u, r * cos(f)), v, r * sin(f));
    const P = rows.map(([x, r]) => Array.from({ length: whole ? m : m + 1 }, (_, j) => point(x, r, from + (to - from) * j / m)));
    return grid(i => rows[i][2] ?? color, P, { closed: whole });
  }
  // Smooth sheet through a net of control points. rim turns its border inwards by that depth, away from the outside.
  // inside: a point behind the sheet. Returns the evaluated points for `over`.
  function patch(color, net, nu, nv, { rim = 0, rimColor = color, inside = [0, .6, 0], mirror = true, edges = [1, 1, 1, 1] } = {}) {
    const cols = seg(nv, net[0].length - 1), rows = seg(nu, net.length - 1);
    const across = net.map(r => resample(r, cols));
    const P = Array.from({ length: rows + 1 }, (_, i) => across[0].map((_, j) => curve(across.map(r => r[j]), i / rows)));
    const normal = (i, j) => {
      const a = add(P[min(rows, i + 1)][j], P[max(0, i - 1)][j], -1), b = add(P[i][min(cols, j + 1)], P[i][max(0, j - 1)], -1), n = unit(cross(a, b));
      return dot(n, add(P[i][j], [P[i][j][0] * .4 + inside[0] * .6, inside[1], inside[2]], -1)) < 0 ? n.map(v => -v) : n;
    };
    const mid = [rows >> 1, cols >> 1], out = normal(...mid);
    const a = add(P[mid[0] + 1][mid[1]], P[mid[0]][mid[1]], -1), b = add(P[mid[0]][mid[1] + 1], P[mid[0]][mid[1]], -1), flip = dot(cross(a, b), out) < 0;
    const lips = !rim ? [] : [
      edges[0] && P[0].map((p, j) => [p, normal(0, j)]), edges[1] && P[rows].map((p, j) => [p, normal(rows, j)]),
      edges[2] && P.map((r, i) => [r[0], normal(i, 0)]), edges[3] && P.map((r, i) => [r[cols], normal(i, cols)]),
    ].filter(Boolean);
    for (const m of mirror ? [p => p, flipX] : [p => p]) {
      grid(color, P.map(r => r.map(m)), { flip: flip !== (m === flipX) });
      for (const line of lips) grid(rimColor, [line.map(([p]) => m(p)), line.map(([p, n]) => m(add(p, n, -rim)))]);
    }
    return P;
  }
  // Closed body along +Z from [z, half width, bottom, top, x] stations with a superellipse section.
  function pod(color, stations, { n = 24, k = 5, p = .7, caps = true, smooth = true } = {}) {
    const rows = smooth ? resample(stations.map(s => [...s, 0].slice(0, 5)), seg((stations.length - 1) * k, stations.length - 1)) : stations, m = seg(n, body);
    const pw = v => sign(v) * abs(v) ** p;
    const P = rows.map(([z, w, b, t, x = 0]) => Array.from({ length: m }, (_, j) => { const f = TAU * j / m; return [x + w * pw(cos(f)), (b + t) / 2 + (t - b) / 2 * pw(sin(f)), z]; }));
    grid(color, P, { closed: true, flip: true });
    if (caps) { cap(color, P[0], true); cap(color, P.at(-1), false); }
    return P;
  }
  // Rounded box: centre, size, corner radius.
  function box(color, at, [w, h, d], r = .004, turn) {
    if (r < crisp || min(w, h, d) < .022) { // small part: plain faces
      const T = turn || (p => p), c = (x, y, z) => add(at, T([x * w / 2, y * h / 2, z * d / 2])), P = [-1, 1].map(y => [c(1, y, 1), c(-1, y, 1), c(-1, y, -1), c(1, y, -1)]);
      grid(color, P, { closed: true }); quad(color, P[0][3], P[0][2], P[0][1], P[0][0]); quad(color, ...P[1]);
      return;
    }
    const s = r < .003 ? 1 : seg(r < .008 ? 2 : 3, 1), H = [w / 2 - r, h / 2 - r, d / 2 - r], T = turn || (p => p), m = 4 * (s + 1);
    const ring = (y, k) => Array.from({ length: m }, (_, j) => {
      const c = j / (s + 1) | 0, f = (c + (j % (s + 1)) / s) * PI / 2, sx = c === 0 || c === 3 ? 1 : -1, sz = c < 2 ? 1 : -1;
      return add(at, T([sx * H[0] + r * k * cos(f), y, sz * H[2] + r * k * sin(f)]));
    });
    const P = [];
    for (let i = 0; i <= s; i++) { const f = -PI / 2 + i / s * PI / 2; P.push(ring(-H[1] + r * sin(f), cos(f))); }
    for (let i = 0; i <= s; i++) { const f = i / s * PI / 2; P.push(ring(H[1] + r * sin(f), cos(f))); }
    grid(color, P, { closed: true });
    cap(color, P[0], false); cap(color, P.at(-1), true);
  }
  // Coil spring between two points.
  function coil(color, a, b, r, wire, turns, n = 5) {
    const d = unit(add(b, a, -1)), s = unit(cross(d, [1, 0, 0])), v = cross(d, s), m = seg(turns * 11, turns * 8);
    tube(color, Array.from({ length: m + 1 }, (_, i) => { const f = TAU * turns * i / m; return add(add(mix(a, b, i / m), s, r * cos(f)), v, r * sin(f)); }), wire, { n, k: 1 / q });
  }
  return { seg, emit, quad, grid, cap, tube, lathe, patch, pod, box, coil };
}

// Height field of an evaluated sheet: over(P, 0, 1, 2) gives z for (x, y).
export function over(P, a, b, c) {
  const T = [];
  for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < P[i].length; j++) T.push([P[i][j], P[i + 1][j], P[i][j + 1]], [P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]]);
  return (u, v) => {
    let best = NaN, near = NaN, miss = Infinity;
    for (const [p, q, r] of T) {
      const x1 = q[a] - p[a], y1 = q[b] - p[b], x2 = r[a] - p[a], y2 = r[b] - p[b], D = x1 * y2 - x2 * y1;
      if (abs(D) < 1e-9) continue;
      let s = ((u - p[a]) * y2 - (v - p[b]) * x2) / D, t = ((v - p[b]) * x1 - (u - p[a]) * y1) / D;
      if (min(s, t, 1 - s - t) > -1e-6) { const z = p[c] + s * (q[c] - p[c]) + t * (r[c] - p[c]); if (!(z <= best)) best = z; continue; }
      if (best === best) continue;
      // Just past the border: hold the height of the nearest edge.
      s = max(0, s); t = max(0, t); const k = max(1, s + t); s /= k; t /= k;
      const d = hypot(p[a] + s * x1 + t * x2 - u, p[b] + s * y1 + t * y2 - v);
      if (d < miss) { miss = d; near = p[c] + s * (q[c] - p[c]) + t * (r[c] - p[c]); }
    }
    return best === best ? best : near;
  };
}

// Shared normals across creases gentler than `crease` radians, then an indexed vertex list.
export function weld(pos, col, tag, crease = .87) {
  const n = pos.length / 3, face = new Float64Array(pos.length), lim = cos(crease), at = new Map(), key = new Array(n);
  for (let i = 0; i < n; i += 3) {
    const p = k => [pos[(i + k) * 3], pos[(i + k) * 3 + 1], pos[(i + k) * 3 + 2]], c = cross(add(p(1), p(0), -1), add(p(2), p(0), -1));
    for (let k = 0; k < 3; k++) { face.set(c, (i + k) * 3); const v = p(k), s = key[i + k] = v.map(x => round(x * 2e4)).join(); let l = at.get(s); if (!l) at.set(s, l = []); l.push(i + k); }
  }
  const P = [], N = [], C = [], T = [], index = [], seen = new Map();
  for (let i = 0; i < n; i++) {
    const a = [face[i * 3], face[i * 3 + 1], face[i * 3 + 2]], l = hypot(...a);
    let s = a;
    if (l > 1e-14) for (const j of at.get(key[i])) if (j !== i) { const b = [face[j * 3], face[j * 3 + 1], face[j * 3 + 2]]; if (dot(a, b) > lim * l * hypot(...b)) s = add(s, b); }
    s = unit(s);
    const id = key[i] + '|' + s.map(v => round(v * 60)) + '|' + col[i * 3] + ',' + col[i * 3 + 1] + ',' + col[i * 3 + 2] + '|' + tag[i];
    let v = seen.get(id);
    if (v === undefined) { seen.set(id, v = P.length / 3); P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); N.push(...s); C.push(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]); T.push(tag[i]); }
    index.push(v);
  }
  return { position: P, normal: N, color: C, tag: T, index };
}
