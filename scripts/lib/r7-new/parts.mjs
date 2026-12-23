// Turned groups, walls with openings, roofs, steps (from scripts/lib/r6-daegu/parts.mjs):
// gable roofs, steps and lamps. Axes: x east, z south, y up.
import { ShapeUtils, Vector2 } from 'three';
import { addBox, addPolyFrustum, GLASS, GLOW } from '../leveled-kit.mjs';

/** Run fn in local axes, then turn (ry) and move what it added. */
export function group(L, cx, cz, ry, fn, cy = 0) {
  const marks = [L.b, L.d].map(k => k.buckets.map(q => q.pos.length));
  fn();
  const c = Math.cos(ry), s = Math.sin(ry);
  [L.b, L.d].forEach((k, m) => k.buckets.forEach((q, i) => {
    for (let n = marks[m][i]; n < q.pos.length; n += 3) {
      const [x, z, nx, nz] = [q.pos[n], q.pos[n + 2], q.norm[n], q.norm[n + 2]];
      q.pos[n] = cx + x * c + z * s; q.pos[n + 1] += cy; q.pos[n + 2] = cz - x * s + z * c;
      q.norm[n] = nx * c + nz * s; q.norm[n + 2] = nz * c - nx * s;
    }
  }));
}

/** A vertical plane from a to b seen from outside with a on the left. */
export function plane([x0, z0], [x1, z1]) {
  const len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len;
  const n = [-dz, 0, dx], P = (s, y, o = 0) => [x0 + dx * s + n[0] * o, y, z0 + dz * s + n[2] * o];
  const quad = (B, s0, s1, y0, y1, o, hex, k = 0) => B.pushQuad(k, P(s0, y0, o), P(s1, y0, o), P(s1, y1, o), P(s0, y1, o), hex, n);
  // projecting bar with front, top, bottom and ends
  const bar = (B, s0, s1, y0, y1, o0, o1, hex, { ends = true, low = true, glow = false } = {}) => {
    quad(B, s0, s1, y0, y1, o1, hex, glow ? GLOW : 0);
    B.pushQuad(0, P(s0, y1, o0), P(s1, y1, o0), P(s1, y1, o1), P(s0, y1, o1), hex, [0, 1, 0]);
    if (low) B.pushQuad(0, P(s0, y0, o0), P(s1, y0, o0), P(s1, y0, o1), P(s0, y0, o1), hex, [0, -1, 0]);
    if (ends) for (const [s, k] of [[s0, -1], [s1, 1]]) B.pushQuad(0, P(s, y0, o0), P(s, y1, o0), P(s, y1, o1), P(s, y0, o1), hex, [dx * k, 0, dz * k]);
  };
  return { len, n, P, quad, bar, dx, dz };
}

/** Opening outlines in (s, y). arch: 0 flat, >0 rise of a round head, 'gothic' pointed. */
export function opening(sc, y, w, h, arch = 0, seg = 4) {
  const l = sc - w / 2, r = sc + w / 2, pts = [[l, y], [r, y]];
  if (!arch) pts.push([r, y + h], [l, y + h]);
  else if (arch === 'gothic') {
    // two arcs struck from the opposite springing points
    const top = w * .866, sp = y + h - top; pts.push([r, sp]);
    for (let i = 1; i <= seg; i++) { const a = i / seg * Math.PI / 3; pts.push([l + w * Math.cos(a), sp + w * Math.sin(a)]); }
    for (let i = seg - 1; i >= 0; i--) { const a = i / seg * Math.PI / 3; pts.push([r - w * Math.cos(a), sp + w * Math.sin(a)]); }
  } else {
    const sp = y + h - arch, R = (w * w / 4 + arch * arch) / (2 * arch), a0 = Math.asin(Math.min(1, w / 2 / R)) * (arch > w / 2 ? 1 : 1);
    for (let i = 0; i <= seg; i++) { const a = a0 - 2 * a0 * i / seg; pts.push([sc + R * Math.sin(a), y + h - R + R * Math.cos(a)]); }
    pts[2][1] = sp; pts[pts.length - 1][1] = sp;
  }
  return pts;
}

/** Fill an outline (s, y) with triangles on plane e at offset o. */
export function face(B, e, outline, holes, o, hex, k = 0) {
  const all = [outline, ...holes].flat(), V = a => a.map(p => new Vector2(...p));
  const area = a => ShapeUtils.area(V(a));
  const out = area(outline) < 0 ? [...outline].reverse() : outline, inn = holes.map(h => area(h) > 0 ? [...h].reverse() : h), pts = [out, ...inn].flat();
  if (pts.length !== all.length) throw Error('face');
  for (const t of ShapeUtils.triangulateShape(V(out), inn.map(V))) { const [a, b, c] = t.map(i => e.P(pts[i][0], pts[i][1], o)); B.pushTri(k, a, b, c, hex, e.n); }
}

/**
 * Wall face with openings. Each hole: { pts, glass, lit, sill, head, bars: [cols, rows], frame }.
 * Glass and sill stay in the standard version, reveals and bars are close-up.
 */
export function wall(L, e, outline, holes, hex, { depth = .22, reveal = hex, frame = 0xd9d6cc, glass = 0x46555c, trim = 0xbdb6a6, k = 0 } = {}) {
  face(L.b, e, outline, holes.map(h => h.pts), 0, hex, k);
  for (const h of holes) {
    const p = h.pts, dp = h.depth ?? depth, ss = p.map(q => q[0]), ys = p.map(q => q[1]);
    const s0 = Math.min(...ss), s1 = Math.max(...ss), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (h.fill !== null) face(L.b, e, p, [], -dp, h.fill ?? h.glass ?? glass, h.fill !== undefined ? 0 : h.lit ? GLOW : GLASS);
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length]; if (h.noSill && a[1] === y0 && b[1] === y0) return;
      const m = [e.dx * (a[1] - b[1]) / 1, b[0] - a[0], e.dz * (a[1] - b[1])];
      (h.deep ? L.b : L.d).pushQuad(0, e.P(...a, 0), e.P(...b, 0), e.P(...b, -dp), e.P(...a, -dp), reveal, m);
    });
    if (h.sill !== 0) e.bar(L.b, s0 - .08, s1 + .08, y0 - (h.sill ?? .14), y0, 0, .08, h.sillHex ?? trim, { low: false });
    const f = h.frame ?? frame, [c, r] = h.bars ?? [2, 2], t = .055, o = -dp + .05;
    if (f === null) continue;
    // clip bars to the opening by walking its outline
    const span = (axis, v) => { const x = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], u = a[axis], w = b[axis]; if ((u - v) * (w - v) < 0) x.push(a[1 - axis] + (b[1 - axis] - a[1 - axis]) * (v - u) / (w - u)); }); return [Math.min(...x), Math.max(...x)]; };
    for (let i = 1; i < c; i++) { const s = s0 + (s1 - s0) * i / c + 1e-4, [a, b] = span(0, s); e.quad(L.d, s - t / 2, s + t / 2, a, b, o, f); }
    for (let i = 1; i < r; i++) { const y = y0 + (y1 - y0) * i / r + 1e-4, [a, b] = span(1, y); e.quad(L.d, a, b, y - t / 2, y + t / 2, o + .01, f); }
    // frame round the edge
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], cx = (s0 + s1) / 2, cy = (y0 + y1) / 2, q = a2 => { const u = cx - a2[0], v = cy - a2[1]; return [a2[0] + Math.sign(u) * Math.min(.08, Math.abs(u)), a2[1] + Math.sign(v) * Math.min(.08, Math.abs(v))]; };
      L.d.pushQuad(0, e.P(...a, o), e.P(...b, o), e.P(...q(b), o), e.P(...q(a), o), f, e.n);
    });
  }
}

/** Faint course lines on a wall between openings, close-up only. */
export function courses(L, e, s0, s1, y0, y1, step, holes, hex, h = .025, o = .006) {
  for (let y = y0; y < y1; y += step) {
    let runs = [[s0, s1]];
    for (const q of holes) {
      const ss = q.pts.map(p => p[0]), ys = q.pts.map(p => p[1]), a = Math.min(...ss) - .14, b = Math.max(...ss) + .14;
      if (y < Math.min(...ys) - .2 || y > Math.max(...ys) + .1) continue;
      runs = runs.flatMap(([u, v]) => b <= u || a >= v ? [[u, v]] : [[u, a], [b, v]].filter(r => r[1] - r[0] > .05));
    }
    for (const [u, v] of runs) e.quad(L.d, u, v, y, y + h, o, hex);
  }
}

/** Four planes round a box footprint: south, east, north, west. */
export const box4 = (x0, x1, z0, z1) => [plane([x0, z1], [x1, z1]), plane([x1, z1], [x1, z0]), plane([x1, z0], [x0, z0]), plane([x0, z0], [x0, z1])];

/** One roof plane given by four corners, with thickness and rolled seams. up = [a, b] eave, [c, d] ridge. */
export function roofPlane(L, a, b, c, d, hex, { thick = .16, seam = 0, seamHex = hex, edge = 0xcfcabd, under = 0x9a8f7e } = {}) {
  const lo = p => [p[0], p[1] - thick, p[2]], u = [0, 1, 2].map(i => b[i] - a[i]), v = [0, 1, 2].map(i => d[i] - a[i]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[1] < 0) n = n.map(x => -x);
  const q = Math.hypot(...n); n = n.map(x => x / q);
  L.b.pushQuad(0, a, b, c, d, hex, n); L.b.pushQuad(0, lo(a), lo(b), lo(c), lo(d), under, n.map(x => -x));
  const mid = [a, b, c, d].reduce((s, p) => s.map((x, i) => x + p[i] / 4), [0, 0, 0]);
  for (const [p, r] of [[a, b], [b, c], [d, a]]) { const m = [(p[0] + r[0]) / 2 - mid[0], 0, (p[2] + r[2]) / 2 - mid[2]]; L.b.pushQuad(0, lo(p), lo(r), r, p, edge, m); }
  if (!seam) return;
  const k = Math.max(1, Math.round(Math.hypot(...u) / seam)), mix = (p, r, t) => p.map((x, i) => x + (r[i] - x) * t), side = u.map(x => x / Math.hypot(...u));
  for (let i = 1; i < k; i++) {
    const p = mix(a, b, i / k), r = mix(d, c, i / k), up = z => z.map((x, j) => x + n[j] * .07), w = (z, s) => z.map((x, j) => x + side[j] * s * .05 + n[j] * .008);
    L.d.pushQuad(0, w(p, -1), up(p), up(r), w(r, -1), seamHex, n.map((x, j) => x * .6 - side[j] * .8));
    L.d.pushQuad(0, w(p, 1), up(p), up(r), w(r, 1), seamHex, n.map((x, j) => x * .6 + side[j] * .8));
  }
}

/** Straight steps descending along +z from (y top, z start). */
export function steps(B, x0, x1, z, yTop, n, hex, { rise = .16, run = .3, down = .4 } = {}) {
  for (let i = 0; i < n; i++) addBox(B, x0, x1, yTop - (n) * rise - down, yTop - i * rise, z + i * run, z + (i + 1) * run, hex);
}

/** Park lamp post, the globe lit at night. */
export function lamp(L, x, z, h = 3.6, y = 0) {
  addPolyFrustum(L.b, { cx: x, cz: z, y0: y - .4, y1: y + h, r0: .07, r1: .045, sides: 5, hex: 0x3b3f42 });
  addPolyFrustum(L.b, { cx: x, cz: z, y0: y + h, y1: y + h + .34, r0: .13, r1: .19, sides: 6, hex: 0xf2e2bd, bucket: GLOW });
  addPolyFrustum(L.b, { cx: x, cz: z, y0: y + h + .34, y1: y + h + .5, r0: .24, r1: .03, sides: 6, hex: 0x3b3f42 });
}
