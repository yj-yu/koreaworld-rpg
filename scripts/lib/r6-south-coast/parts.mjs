// Placing, roofs, stone skin, glazing, rails and lamps, copied from scripts/lib/r5-mountains/parts.mjs of this repository.
import { addBox, addPolyFrustum, addStrut, edge, ribbon, mulberry32, hexToLinear, GLOW } from '../leveled-kit.mjs';

/** Run fn, then turn and move everything it added. */
export function place(L, { x = 0, y = 0, z = 0, ry = 0 }, fn) {
  const all = [...L.b.buckets, ...L.d.buckets], from = all.map(k => k.pos.length), c = Math.cos(ry), s = Math.sin(ry);
  fn(L);
  all.forEach((k, n) => {
    for (let i = from[n]; i < k.pos.length; i += 3) {
      const [a, , b] = [k.pos[i], 0, k.pos[i + 2]], [p, , q] = [k.norm[i], 0, k.norm[i + 2]];
      k.pos[i] = x + a * c + b * s; k.pos[i + 1] += y; k.pos[i + 2] = z - a * s + b * c;
      k.norm[i] = p * c + q * s; k.norm[i + 2] = -p * s + q * c;
    }
  });
}

/** Point of a placed frame, for collision outlines. */
export const at = ({ x = 0, z = 0, ry = 0 }, [a, b]) => [x + a * Math.cos(ry) + b * Math.sin(ry), z - a * Math.sin(ry) + b * Math.cos(ry)].map(v => +v.toFixed(2));
export const boxPts = (f, x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => at(f, p));

/** Walkable sloped strip from a (height ya) to c (height yc), given in world axes. */
export const ramp = (pts, a, ya, c, yc) => { const dx = c[0] - a[0], dz = c[1] - a[1], k = (yc - ya) / (dx * dx + dz * dz); return { pts, slope: [ya, dz * k, -a[1], dx * k, -a[0]].map(v => +v.toFixed(4)) }; };


/** The four faces of a box as edges that look outward: front (+z), right, back, left. */
export const faces = (x0, x1, z0, z1) => [edge([x0, z1], [x1, z1], -1), edge([x1, z1], [x1, z0], -1), edge([x1, z0], [x0, z0], -1), edge([x0, z0], [x0, z1], -1)];
/** Irregular stones on a face: mortar sheet, toned blocks, optional only up close. */
export function rubble(L, e, { s0 = 0, s1 = e.len, y0, y1, o = 0, hex = 0xa39b8d, course = .42, len = .7, seed = 1, joint = 0x77716a, near = true }) {
  const rng = mulberry32(seed), k = near ? L.d : L.b; e.quad(L.b, s0, s1, y0, y1, o, near ? hex : joint);
  const n = Math.max(1, Math.round((y1 - y0) / course)), h = (y1 - y0) / n;
  for (let r = 0; r < n; r++) for (let s = s0; s < s1 - .02;) { let q = Math.min(s1, s + len * (.6 + rng() * .9)); if (s1 - q < len * .4) q = s1; e.quad(k, s + .025, q - .025, y0 + r * h + .025, y0 + (r + 1) * h - .025, o + .015, tone(hex, .82 + rng() * .34)); s = q; }
}
/** Gable roof along x with thickness, seams up close, and a boarded underside. */
export function shedRoof({ b, d }, { x0, x1, z0, z1, zr = (z0 + z1) / 2, y0, yr, y2 = y0, t = .22, hex = 0x4c5154, under = 0x9a7b5a, edgeHex = 0x35393b, seam = .6 }) {
  for (const [z, y] of [[z1, y0], [z0, y2]]) {
    if (Math.abs(z - zr) < .01) continue; const k = Math.sign(z - zr), N = [0, Math.abs(z - zr), k * (yr - y)];
    b.pushQuad(0, [x0, y + t, z], [x1, y + t, z], [x1, yr + t, zr], [x0, yr + t, zr], hex, N);
    b.pushQuad(0, [x0, y, z], [x1, y, z], [x1, yr, zr], [x0, yr, zr], under, N.map(v => -v));
    b.pushQuad(0, [x0, y, z], [x1, y, z], [x1, y + t, z], [x0, y + t, z], edgeHex, [0, 0, k]);
    for (const [x, s] of [[x0, -1], [x1, 1]]) b.pushQuad(0, [x, y, z], [x, y + t, z], [x, yr + t, zr], [x, yr, zr], edgeHex, [s, 0, 0]);
    if (seam) for (let x = x0 + seam; x < x1 - .1; x += seam) for (const s of [-1, 1]) d.pushQuad(0, [x + s * .03, y + t, z], [x, y + t + .06, z], [x, yr + t + .06, zr], [x + s * .03, yr + t, zr], tone(hex, 1.12), [s, 1, 0]);
  }
  addBox(b, x0, x1, yr + t - .04, yr + t + .07, zr - .16, zr + .16, edgeHex);
}
/** Glazed wall in one plane with frame bars. */
export function glazing(L, e, { s0, s1, y0, y1, n, o = -.08, glass = 0x50646e, frame = 0x3c4144, lit = null, rows = [.72], near = false }) {
  const w = (s1 - s0) / n, k = near ? L.d : L.b;
  for (let i = 0; i < n; i++) { const on = lit?.(i); e.quad(L.b, s0 + i * w, s0 + (i + 1) * w, y0, y1, o, on ? 0x6e7472 : glass, on ? GLOW : 1); }
  for (let i = 0; i <= n; i++) e.bar(k, s0 + i * w - .04, s0 + i * w + .04, y0, y1, o, o + .08, frame);
  for (const r of rows) e.bar(L.d, s0, s1, y0 + (y1 - y0) * r - .035, y0 + (y1 - y0) * r + .035, o, o + .07, frame);
  e.bar(k, s0, s1, y1 - .09, y1, o, o + .1, frame); e.bar(k, s0, s1, y0, y0 + .1, o, o + .1, frame);
}
/** Garden lamp: post and a lit head. */
export function lamp({ b, d }, x, z, y = 0, h = 3.6, hex = 0x3b4043) {
  addPolyFrustum(b, { cx: x, cz: z, y0: y - .8, y1: y + h, r0: .07, r1: .05, sides: 5, hex }); addPolyFrustum(d, { cx: x, cz: z, y0: y, y1: y + .3, r0: .15, r1: .12, sides: 6, hex });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + h - .02, y1: y + h + .22, r0: .13, r1: .17, sides: 6, hex: 0xffe2b0, bucket: GLOW, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y + h + .22, y1: y + h + .3, r0: .3, r1: .1, sides: 6, hex });
}
/** Thin rail with posts: two flat bars and slim posts. */
export function rail(b, pts, { h = 1, gap = 1.6, hex = 0x5a5f60, bars = [.5, 1], r = .025 } = {}) {
  for (const k of bars) ribbon(b, pts.map(p => [p[0], p[1] + h * k, p[2]]), k === 1 ? .07 : .04, hex);
  for (let i = 0; i + 1 < pts.length; i++) { const [p, q] = [pts[i], pts[i + 1]], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / gap)); for (let j = i ? 1 : 0; j <= n; j++) { const a = p.map((v, m) => v + (q[m] - v) * j / n); addStrut(b, a, [a[0], a[1] + h, a[2]], r, hex); } }
}
/** Bench with slatted seat on two feet. */
export function bench({ b, d }, x, z, y = 0, w = 1.6, wood = 0x8b6a49) { addBox(b, x - w / 2, x + w / 2, y + .38, y + .45, z - .22, z + .22, wood, 0, { bottom: true }); for (const s of [-1, 1]) addBox(b, x + s * w * .36 - .05, x + s * w * .36 + .05, y - .3, y + .38, z - .18, z + .18, 0x6f6c66); for (const o of [-.08, .08]) d.pushQuad(0, [x - w / 2, y + .455, z + o - .01], [x + w / 2, y + .455, z + o - .01], [x + w / 2, y + .455, z + o + .01], [x - w / 2, y + .455, z + o + .01], 0x4a3726, [0, 1, 0]); }
/** Hip roof with thickness and a boarded underside back to the wall line. */
export function hipRoof({ b, d }, { X, Z, y, h, wx, wz, hex, under = 0x8a6f55, t = .2, course = .55 }) {
  const R = Math.max(.01, X - Z), run = [[[-X, Z], [X, Z], [R, 0], [-R, 0], [0, h, 0]], [[X, -Z], [-X, -Z], [-R, 0], [R, 0]], [[X, Z], [X, -Z], [R, 0], [R, 0]], [[-X, -Z], [-X, Z], [-R, 0], [-R, 0]]];
  for (const [p, q, r, s] of run) {
    const N = [q[1] - p[1], 0, -(q[0] - p[0])].map(v => -v), l = Math.hypot(...N), n = [N[0] / l * h, Math.min(X, Z), N[2] / l * h]; if (n[0] * p[0] + n[2] * p[1] < 0) { n[0] *= -1; n[2] *= -1; }
    b.pushQuad(0, [p[0], y + t, p[1]], [q[0], y + t, q[1]], [r[0], y + h + t, r[1]], [s[0], y + h + t, s[1]], hex, n);
    b.pushQuad(0, [p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + t, q[1]], [p[0], y + t, p[1]], tone(hex, .6), [n[0], 0, n[2]]);
    const k = ([x, z]) => [Math.sign(x) * wx, y, Math.sign(z) * wz]; b.pushQuad(0, [p[0], y, p[1]], [q[0], y, q[1]], k(q), k(p), under, [0, -1, 0]);
    const m = Math.round(Math.hypot(h, Z) / course), L = (a, c, u) => [a[0] + (c[0] - a[0]) * u, y + t + h * u + .012, a[1] + (c[1] - a[1]) * u];
    for (let i = 1; i < m; i++) d.pushQuad(0, L(p, s, i / m), L(q, r, i / m), L(q, r, i / m + .012), L(p, s, i / m + .012), tone(hex, .72), n);
  }
  addBox(b, -R - .1, R + .1, y + h + t - .03, y + h + t + .14, -.16, .16, tone(hex, .65));
}
export const tone = (hex, k) => [16, 8, 0].reduce((v, s) => v | Math.max(0, Math.min(255, Math.round((hex >> s & 255) * k))) << s, 0);
/** Solid steps going down from z0 (y1) to z1 (y0). */
export function steps(b, x0, x1, z0, z1, y0, y1, n, hex = 0xa8a297, deep = .5) {
  for (let i = 0; i < n; i++) addBox(b, x0, x1, y0 - (i ? 0 : deep), y0 + (y1 - y0) * (i + 1) / n, z0, z1 - (z1 - z0) * i / n, i % 2 ? hex : tone(hex, .94));
}
/** One flat upward face, for floors and paving. */
export const floor = (b, x0, x1, z0, z1, y, hex) => b.pushQuad(0, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex, [0, 1, 0]);
/** Telescope dome: a half ball of radius r on y with a dark shutter slit toward angle a. */
export function dome(L, x, z, y, r, a, { hex = 0xcfd2d1, sides = 20, rows = 5, slit = .3 } = {}) {
  const P = (u, v, k = 1) => [x + Math.cos(u) * Math.cos(v) * r * k, y + Math.sin(v) * r * k, z + Math.sin(u) * Math.cos(v) * r * k], T = Math.PI * 2;
  const mesh = (b, u0, u1, v0, v1, n, m, k, hex) => { const at = [], no = [], ix = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, v = v0 + (v1 - v0) * j / m; at.push(P(u, v, k)); no.push([Math.cos(u) * Math.cos(v), Math.sin(v), Math.sin(u) * Math.cos(v)]); if (i < n && j < m) { const p = j * (n + 1) + i; ix.push(p, p + 1, p + n + 2, p, p + n + 2, p + n + 1); } } b.pushIndexedMesh(0, at, no, at.map(() => hexToLinear(hex)), ix); };
  mesh(L.b, 0, T, 0, Math.PI / 2, sides, rows, 1, hex);
  // Shutter: raised strip from the rim over the top, with a dark gap beside it.
  const c = Math.cos(a), s = Math.sin(a), w = r * slit, strip = (b, o0, o1, k, v0, v1, hex) => { const n = 10, q = (o, v) => { const m = r * k; const h = Math.sqrt(Math.max(0, m * m - o * o)); const f = h * Math.cos(v); return [x + c * f - s * o, y + h * Math.sin(v), z + s * f + c * o]; }; const m = o1 - o0 > r * .3 ? 4 : 1; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const g = v0 + (v1 - v0) * i / n, e = v0 + (v1 - v0) * (i + 1) / n, A = o0 + (o1 - o0) * j / m, C = o0 + (o1 - o0) * (j + 1) / m; b.pushQuad(0, q(A, g), q(A, e), q(C, e), q(C, g), hex, [c * Math.cos((g + e) / 2), Math.sin((g + e) / 2), s * Math.cos((g + e) / 2)]); } };
  strip(L.b, -w, w, 1.012, .12, 1.95, 0x24292d);
  strip(L.b, w * .95, w * 1.45, 1.03, .05, 2.05, tone(hex, .86)); strip(L.b, -w * 1.45, -w * .95, 1.03, .05, 2.05, tone(hex, .86));
  strip(L.d, -w, w, 1.03, .05, .3, tone(hex, .92));
  for (let i = 0; i < sides / 2; i++) { const u = i * T * 2 / sides; for (let j = 0; j < 4; j++) { const v = j * .36, e = v + .36, t = .012; L.d.pushQuad(0, P(u - t, v, 1.008), P(u - t, e, 1.008), P(u + t, e, 1.008), P(u + t, v, 1.008), tone(hex, .8), P(u, v + .18).map((q, k) => q - [x, y, z][k])); } }
}
