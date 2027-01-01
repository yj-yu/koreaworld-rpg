// Iho Tewoo horse lights, Jeju: a white horse at the free end of the long north
// breakwater and a red one at the end of the short south mole, 85 m apart, each
// 12 m high with the lantern on its head, lit in 2009. The breakwater lines, the
// armour slopes and the bearing of the horses, both facing back along their mole
// to the land, follow what is seen from above. The sea is y = S, x east, z south
// (ry 0). Heights above the sea and the details of the sculpture are estimated.
import { BOTH, addBox, addPolyFrustum, addQuad, addStrut, addTri, finishModel, jitter, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2009), id = 'jeju-iho-horse-lighthouses', S = 3, D = S + 1.9, TAU = Math.PI * 2;
const conc = 0x9c9990, wet = 0x575a53, dark = 0x33373a;
// Quad turned so that it faces away from the point c.
const out = (p, q, r, s, c, hex) => { const u = q.map((v, i) => v - p[i]), v = r.map((w, i) => w - p[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const m = p.map((w, i) => (w + r[i]) / 2 - c[i]); n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? addQuad(b, s, r, q, p, hex) : addQuad(b, p, q, r, s, hex); };

function horse(ox, oz, heading, hex) {
  const cf = Math.cos(heading), sf = Math.sin(heading), Y = D + .55;
  const at = (f, y, w) => [ox + f * cf - w * sf, Y + y, oz + f * sf + w * cf];
  // Skin over rounded sections: [forward, up, tilt, half depth, half width].
  const skin = (rows, { n = 16, e = .72, c = hex, caps = [1, 1], w0 = 0 } = {}) => {
    const ring = ([f, y, t, a, w]) => Array.from({ length: n }, (_, k) => { const g = k / n * TAU + TAU / n / 2, x = Math.cos(g), z = Math.sin(g), p = Math.sign(x) * Math.abs(x) ** e * a, q = Math.sign(z) * Math.abs(z) ** e * w; return at(f + Math.cos(t) * p, y + Math.sin(t) * p, w0 + q); });
    const R = rows.map(ring), mid = rows.map(([f, y]) => at(f, y, w0));
    for (let i = 1; i < R.length; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; out(R[i - 1][k], R[i][k], R[i][j], R[i - 1][j], mid[i].map((v, m) => (v + mid[i - 1][m]) / 2), c); }
    for (const [i, o] of [[0, 1], [R.length - 1, R.length - 2]]) if (caps[i ? 1 : 0]) for (let k = 1; k < n - 1; k += 2) out(R[i][0], R[i][k], R[i][k + 1], R[i][(k + 2) % n], mid[o], c);
  };
  // Trunk: chest, barrel and round quarters.
  skin([[-2.95, 5.45, Math.PI / 2, .62, .55], [-2.72, 5.4, Math.PI / 2, 1.15, 1.1], [-2.1, 5.32, Math.PI / 2, 1.5, 1.5], [-1, 5.2, Math.PI / 2, 1.42, 1.52], [.3, 5.18, Math.PI / 2, 1.38, 1.46], [1.4, 5.35, Math.PI / 2, 1.52, 1.45], [2.25, 5.5, Math.PI / 2, 1.38, 1.2], [2.72, 5.6, Math.PI / 2, .85, .75]], { n: 14 });
  // Four stout legs that hold the ladder, knees and hooves.
  for (const s of BOTH) {
    skin([[1.75, 0, 0, .62, .56], [1.72, .5, 0, .5, .46], [1.7, .62, 0, .4, .37], [1.62, 2.1, 0, .46, .42], [1.6, 2.7, 0, .55, .47], [1.5, 4.2, 0, .9, .62], [1.45, 5, 0, .95, .5]], { n: 8, w0: s * .92, caps: [0, 0] });
    skin([[-2.15, 0, 0, .62, .56], [-2.2, .5, 0, .5, .46], [-2.24, .62, 0, .4, .37], [-2.42, 2, 0, .44, .42], [-2.3, 2.7, .25, .58, .48], [-1.95, 3.9, .15, 1.08, .66], [-1.9, 5, 0, 1.1, .5]], { n: 8, w0: s * .95, caps: [0, 0] });
  }
  // Arched neck and long head.
  skin([[1.35, 5.6, -.25, 1.42, 1.05], [1.75, 6.9, -.3, 1.12, .92], [2.15, 7.9, -.35, .95, .78], [2.55, 8.8, -.45, .84, .68], [2.95, 9.45, -.7, .74, .6]], { n: 12 });
  skin([[2.35, 9.75, .95, .42, .42], [2.75, 9.62, .92, .78, .64], [3.3, 9.25, .92, .74, .62], [3.95, 8.72, .9, .56, .48], [4.5, 8.22, .85, .48, .42], [4.78, 7.98, .8, .3, .28]], { n: 12 });
  // Mane in cropped blocks, forelock, tail.
  for (let i = 0; i < 9; i++) { const t = i / 8, f = .22 + t * 2.0 - t * t * .1, y = 6.75 + t * 3.2, h = .55 - .12 * t, a = 2.28 - t * .5, c = shade(hex, i % 2 ? .9 : .82), W = .2;
    const p = [[f - .1, y - .33], [f + Math.cos(a) * h - .06, y - .33 + Math.sin(a) * h], [f + Math.cos(a) * h + .2, y + .2 + Math.sin(a) * h], [f + .4, y + .3]], m = at(f + .2, y + .1, 0);
    for (const s of BOTH) out(...p.map(([u, v]) => at(u, v, s * W)), at(f, y, 0), c); for (let k = 0; k < 4; k++) { const u = p[k], v = p[(k + 1) % 4]; out(at(...u, -W), at(...v, -W), at(...v, W), at(...u, W), m, c); } }
  skin([[-2.7, 6.2, 1.2, .3, .26], [-3.25, 5.9, .6, .34, .3], [-3.62, 5, .15, .42, .34], [-3.72, 3.9, 0, .4, .3], [-3.6, 2.95, -.1, .16, .14]], { n: 8, c: shade(hex, .86) });
  for (const s of BOTH) {
    skin([[2.6, 10.05, -.2, .24, .13], [2.62, 10.4, -.2, .22, .12], [2.66, 10.82, -.2, .04, .03]], { n: 6, w0: s * .42, c: shade(hex, .94) });
    // Eye, nostril and mouth on the flat of the cheek.
    const disc = (f, y, w, r, c, k = 8) => { for (let i = 0; i < k; i++) { const g = i / k * TAU, h = g + TAU / k; const T = [at(f, y, s * w), at(f + Math.cos(g) * r, y + Math.sin(g) * r, s * w), at(f + Math.cos(h) * r, y + Math.sin(h) * r, s * w)]; s > 0 ? addTri(b, T[0], T[2], T[1], c) : addTri(b, ...T, c); } };
    disc(3.22, 9.5, .665, .19, shade(hex, .7)); disc(3.22, 9.5, .685, .12, dark); disc(4.5, 8.25, .45, .09, dark, 6);
    addStrut(b, at(4.62, 7.82, s * .36), at(4.02, 8.2, s * .5), .035, shade(hex, .6), 0);
  }
  // Lantern on the crown behind the ears, with a guard ring.
  const P = (y0, y1, r0, r1, c, sides = 10) => { const [x, , z] = at(2.2, 0, 0); addPolyFrustum(b, { cx: x, cz: z, y0: Y + y0, y1: Y + y1, r0, r1, sides, hex: c }); };
  P(9.6, 10.35, .5, .46, shade(hex, .9)); P(10.35, 10.45, .66, .66, shade(hex, .8)); P(10.45, 11.05, .3, .3, 0xb9c4bd); P(11.05, 11.15, .4, .4, shade(hex, .8)); P(11.15, 11.42, .36, .06, shade(hex, .9));
  // Service door in the off hind quarter, plinth and step.
  const plate = (f0, f1, y0, y1, w, c) => out(at(f0, y0, w), at(f1, y0, w), at(f1, y1, w), at(f0, y1, w), at(f0, y0, w - .3), c);
  plate(-.95, -.15, 4.45, 5.85, 1.565, shade(hex, .72)); plate(-.88, -.22, 4.52, 5.78, 1.585, shade(hex, .92)); plate(-.36, -.29, 5.05, 5.25, 1.6, dark);
  for (let k = 0; k < 11; k++) addStrut(b, at(-.8, .35 + k * .38, 1.5), at(-.3, .35 + k * .38, 1.5), .022, shade(hex, .75), 0);
  for (const f of [-.8, -.3]) addStrut(b, at(f, 0, 1.5), at(f, 5.6 - .9, 1.5), .035, shade(hex, .75), 0);
  for (const [r, y0, y1, c] of [[0, -.3, 0, conc], [.45, -.6, -.3, 0x8a877e]]) { const k = [[-3.4 - r, -2 - r], [3 + r, -2 - r], [3 + r, 2 + r], [-3.4 - r, 2 + r]]; for (let i = 0; i < 4; i++) { const u = k[i], v = k[(i + 1) % 4]; out(at(u[0], y0, u[1]), at(v[0], y0, v[1]), at(v[0], y1, v[1]), at(u[0], y1, u[1]), at(0, y0, 0), shade(c, .9)); } out(...k.map(([f, w]) => at(f, y1, w)), at(0, y1 - 1, 0), c); }
}

// Armour unit: only the blunt leg that stands up from each is drawn.
function unit(x, y, z, r = 1.65) {
  const a = b.rng() * TAU, h = 1.3 + b.rng() * .5, lx = (b.rng() - .5) * 1.4, lz = (b.rng() - .5) * 1.4, c = jitter(b, y < S + .7 ? 0x7d7a70 : 0xa19d90, .13);
  const q = (k, f, t) => [x + lx * t + Math.cos(a + k * TAU / 3) * r * f, y - .2 + h * t, z + lz * t + Math.sin(a + k * TAU / 3) * r * f];
  for (let k = 0; k < 3; k++) addQuad(b, q(k + 1, 1, 0), q(k, 1, 0), q(k, .42, 1), q(k + 1, .42, 1), shade(c, .9 + k * .05));
  addTri(b, q(2, .42, 1), q(1, .42, 1), q(0, .42, 1), shade(c, 1.12));
}
// Breakwater: cast deck with joints, a broad raised wall on the sea side (w < 0),
// an armour slope outside it and a rubble slope or quay face inside.
const bed = 0x5f5c52;
function mole(pts, half, { wall: wallH = 0, arm = 8, rub = 0, a0 = 0, a1 = 0 }) {
  for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1], pts[i]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, n = Math.max(1, Math.round(L / 14));
    const at = (t, w, y) => [p[0] + ux * t - uz * w, y, p[1] + uz * t + ux * w];
    for (let k = 0; k < n; k++) {
      const s = k * L / n, e = (k + 1) * L / n, m = at((s + e) / 2, 0, S), c = jitter(b, conc, .08), wall = wallH && (i > 1 || k) ? wallH : 0, W0 = wall ? -half + 3.2 : -half;
      out(at(s, W0, D), at(e - .05, W0, D), at(e - .05, half, D), at(s, half, D), [m[0], 0, m[2]], c);
      out(at(e - .05, W0, D - .01), at(e, W0, D - .01), at(e, half, D - .01), at(e - .05, half, D - .01), [m[0], 0, m[2]], dark);
      if (wall) { const T = D + wall, d = jitter(b, 0xa8a498, .07); out(at(s, -half, T), at(e - .05, -half, T), at(e - .05, W0, T), at(s, W0, T), [m[0], 0, m[2]], d); out(at(s, W0, D), at(e, W0, D), at(e, W0, T), at(s, W0, T), at((s + e) / 2, W0 - 1, D), shade(c, .8)); if (k % 2 === 0) out(at(s + 1, half - .3, D + .3), at(s + 1.6, half - .3, D + .3), at(s + 1.6, half - .05, D + .3), at(s + 1, half - .05, D + .3), m, 0xb49a3c); }
      out(at(s, half, 0), at(e, half, 0), at(e, half, S + .5), at(s, half, S + .5), m, wet); out(at(s, half, S + .5), at(e, half, S + .5), at(e, half, D), at(s, half, D), m, shade(c, .85));
      out(at(s, -half, S), at(e, -half, S), at(e, -half, D + wall), at(s, -half, D + wall), m, shade(c, .85));
    }
    for (const [t, y0, on] of [[L / n, D, i === 1 && wallH], [L, 0, i === pts.length - 1]]) if (on || t === L && i === pts.length - 1) { const T = D + wallH; if (wallH) out(at(t, -half, y0), at(t, -half + 3.2, y0), at(t, -half + 3.2, T), at(t, -half, T), at(L / 2, 0, S), shade(conc, .85)); if (t === L) out(at(t, -half, 0), at(t, half, 0), at(t, half, D), at(t, -half, D), at(L / 2, 0, S), shade(conc, .85)); }
    const s = i === 1 ? a0 : 0, e = i === pts.length - 1 ? L - a1 : L + (wallH ? arm + half * .8 : arm * .4), up = D - .3;
    if (arm) { out(at(s, -half, up), at(e, -half, up), at(e, -half - arm, S - .6), at(s, -half - arm, S - .6), at(L / 2, 0, 0), bed); out(at(s, -half - arm, 0), at(e, -half - arm, 0), at(e, -half - arm, S - .6), at(s, -half - arm, S - .6), at(L / 2, 0, S), wet);
      const R = Math.round(arm / 2.7); for (let j = 0; j < R; j++) for (let t = s + 1 + j % 2 * 1.4; t < e; t += 3.75) { const f = (j + .5) / R, v = at(t + b.rng() * .7, -half - arm * f - (b.rng() - .5) * .7, 0); unit(v[0], up + (S - .6 - up) * f, v[2]); } }
    if (rub) { out(at(s, half, D - .5), at(L - rub, half, D - .5), at(L - rub, half + rub, S - .6), at(s, half + rub, S - .6), at(L / 2, 0, 0), 0x57564d); }
  }
}
// Mound of units over a polygon, highest at the middle.
function mound(P, top) {
  let cx = 0, cz = 0; for (const p of P) { cx += p[0] / P.length; cz += p[1] / P.length; }
  const lo = S - .6, inn = P.map(p => [cx + (p[0] - cx) * .72, cz + (p[1] - cz) * .72]);
  for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = inn[i], v = inn[(i + 1) % P.length], o = [cx, 0, cz]; out([p[0], lo, p[1]], [q[0], lo, q[1]], [v[0], top, v[1]], [u[0], top, u[1]], o, bed); const t = [[u[0], top, u[1]], [v[0], top, v[1]], [cx, top, cz]]; const up = (v[0] - u[0]) * (cz - u[1]) - (v[1] - u[1]) * (cx - u[0]) < 0; addTri(b, ...(up ? t : [t[1], t[0], t[2]]), bed); out([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], lo, q[1]], [p[0], lo, p[1]], o, wet); }
  const inside = (x, z, k) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i].map((v, n) => (n ? cz : cx) + (v - (n ? cz : cx)) * k), c = P[j].map((v, n) => (n ? cz : cx) + (v - (n ? cz : cx)) * k); if (a[1] > z !== c[1] > z && x < (c[0] - a[0]) * (z - a[1]) / (c[1] - a[1]) + a[0]) r = !r; } return r; };
  return (keep) => { const xs = P.map(p => p[0]), zs = P.map(p => p[1]); for (let z = Math.min(...zs), j = 0; z < Math.max(...zs); z += 3, j++) for (let x = Math.min(...xs) + j % 2 * 1.5; x < Math.max(...xs); x += 3.4) { const X = x + (b.rng() - .5) * .8, Z = z + (b.rng() - .5) * .8; if (inside(X, Z, .97) && keep(X, Z)) unit(X, inside(X, Z, .72) ? top : inside(X, Z, .86) ? (top + lo) / 2 : lo + .1, Z); } };
}
const W = [3.1, -42.4], R = [-3.6, 43.2], C = [141.9, -223.3], wd = [.609, -.793], off = (p, d, t, w) => [p[0] + d[0] * t - d[1] * w, p[1] + d[1] * t + d[0] * w];
const beyond = (p, d, back, h) => (x, z) => { const t = (x - p[0]) * d[0] + (z - p[1]) * d[1], w = -(x - p[0]) * d[1] + (z - p[1]) * d[0]; return !(t > -back - 1.2 && Math.abs(w) < h + 1.2); };
mole([off(W, wd, -5.2, 0), C, [206.5, -176.2]], 4, { wall: 1.5, arm: 8, rub: 4, a0: 12, a1: 6 });
mound([[-18.5, -35], [5, -13.5], [26.8, -38.8], [17.6, -49.6], [6, -44], [-3.6, -54]], D - .5)(beyond(W, wd, 5.2, 4));
addPolyFrustum(b, { cx: C[0], cz: C[1], y0: S, y1: D + .012, r0: 4.1, r1: 4.1, sides: 10, hex: conc });
{ const e = off(W, wd, -5.2, 0), q = [[-4], [4]].map(([w]) => off(e, wd, 0, w)); out([q[0][0], 0, q[0][1]], [q[1][0], 0, q[1][1]], [q[1][0], D, q[1][1]], [q[0][0], D, q[0][1]], [W[0], D, W[1]], shade(conc, .85)); }
const J = [15.8, 43.6], rl = Math.hypot(J[0] - R[0], J[1] - R[1]), rd = [(J[0] - R[0]) / rl, (J[1] - R[1]) / rl];
mole([off(R, rd, -4.8, 0), J, [49, 59]], 4, { arm: 5.4, a0: 4, a1: 11 });
mound([[-17, 38], [-16, 55], [-11, 61], [-3.5, 59], [-4, 47], [2, 37], [-6, 33]], D - .6)(beyond(R, rd, 4.8, 4));
addPolyFrustum(b, { cx: J[0], cz: J[1], y0: 0, y1: D + .012, r0: 4.05, r1: 4.05, sides: 10, hex: conc });
{ const e = off(R, rd, -4.8, 0), q = [-4, 4].map(w => off(e, rd, 0, w)); out([q[0][0], 0, q[0][1]], [q[1][0], 0, q[1][1]], [q[1][0], D, q[1][1]], [q[0][0], D, q[0][1]], [R[0], D, R[1]], shade(conc, .85)); }
horse(W[0] + .6, W[1] + .5, Math.atan2(-.793, .609), 0xd6d4cc); horse(...R, Math.atan2(rd[1], rd[0]), 0x9a3026);
// Bollards, a steel rail on the bay side of the south mole and a name board at its root.
for (const [p, d, w, n] of [[J, [.905, .425], 3.4, 3], [[20, -64.4], wd, 3.4, 3]]) for (let i = 0; i < n; i++) { const [x, z] = off(p, d, 5 + i * 11, w); addPolyFrustum(b, { cx: x, cz: z, y0: D, y1: D + .35, r0: .16, r1: .13, sides: 6, hex: dark }); addPolyFrustum(b, { cx: x, cz: z, y0: D + .35, y1: D + .45, r0: .22, r1: .22, sides: 6, hex: dark }); }
for (const x of [36.2, 39.4]) addBox(b, x - .06, x + .06, D - .2, D + 2.2, 50.2, 50.32, 0x6d4a33, 0); addBox(b, 35.9, 39.7, D + 1.05, D + 2.1, 50.3, 50.38, 0x6d4a33, 0);
signText(b, (u, y, d = 0) => [37.8 + u, y, 50.39 + d], '이호테우 말등대', 0, D + 1.38, .38, { d: .02, hex: 0xd9d3c5, bucket: 0 });
await finishModel(b, id, { quantum: .0075, fine: 1 });
