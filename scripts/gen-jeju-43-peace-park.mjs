// Memorial hall of the Jeju 4.3 Peace Park, Bonggae-dong. The official site and
// the Encyclopedia of Korean Culture give four storeys over one basement and a
// form taken from a vessel. Plan and roof follow the aerial picture: an ellipse of
// about 76 by 56 m, long axis 28 degrees east of north, a green glass rim, a tan
// roof deck with a large oval glass dome, an arc of roof lights and rows of
// louvred panels, porch and canopies at the south end, basalt garden walls. The
// mapped footprint (73 by 50 m) agrees. Height, cladding and openings are
// estimated. Architecture only: sculptures and name stones are not reproduced.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { LAVA, lavaFace, runFrame } from './lib/jeju-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(43, [.62, .53, .38]), id = 'jeju-43-peace-park', G = 4, F = G - .5;
const skin = 0xa9a498, skinD = 0x8b877d, rim = 0xbdb8ab, basalt = 0x514f4e, glass = 0x3f5058, frame = 0x4d5253, roofC = 0x9c8d78, teal = 0x6d8f88, Y = G + 3.95, lead = 0x5c5f60;
const AX = 27.4, AZ = 37.4, N = 72, H0 = F + 3.5, H1 = F + 15;
const pt = (k, y, i) => { const a = i / N * 2 * Math.PI; return [Math.sin(a) * AX * k, y, Math.cos(a) * AZ * k]; };
// Profile of the vessel: a quick swell above the foot, then nearly upright.
const prof = t => .8 + .2 * Math.sin(Math.min(1, t) * Math.PI / 2) ** .8;
const seg = (k, i, w = 1) => { const p = pt(k, 0, i), q = pt(k, 0, i + w), l = Math.hypot(q[0] - p[0], q[2] - p[2]), t = [(q[0] - p[0]) / l, (q[2] - p[2]) / l]; return [l, (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[2] + t[1] * u + t[0] * d]]; };
const mid = i => { const m = (i + .5) % N; return Math.min(m, N - m); };            // steps from the front axis
const open = i => mid(i) < 4;                                                      // tall glazed cut over the door

// Foot: basalt where the hill meets it, recessed glass towards the forecourt.
for (let i = 0; i < N; i++) {
  if (open(i)) continue;
  const [l, f] = seg(.785, i), g = i > 9 && i < 44;
  if (!g) { panel(b, f, 0, l, .4, H0 + .3, 0, jitter(b, basalt, .14)); continue; }
  panel(b, f, 0, l, 0, F + .5, .06, basalt);
  panel(b, f, 0, l, F + .5, H0 + .2, 0, jitter(b, b.rng() < .3 ? 0x7c8a8a : glass, .1), b.rng() < .5 && !open(i) ? GLOW : 0);
  bar(b, f, -.07, .07, F + .4, H0 + .2, 0, .14, frame); bar(b, f, 0, l, F + 2.35, F + 2.45, 0, .1, frame);
}
// Shell in ten tiers of cladding, each lapping the one below.
const T = 10, lev = t => H0 + (H1 - H0) * t, slits = new Set();
for (let i = 0; i < N; i++) if (!open(i) && i % 3 !== 1 && mid(i) > 5) for (const j of [3, 6]) if (b.rng() < .42) slits.add(i + '_' + j);
for (let j = 0; j < T; j++) for (let i = 0; i < N; i++) {
  if (open(i)) continue;
  const t0 = j / T, t1 = (j + 1) / T, A = pt(prof(t0) + .004, lev(t0) + .03, i + .012), B = pt(prof(t0) + .004, lev(t0) + .03, i + .988), C = pt(prof(t1), lev(t1) - .03, i + .988), D = pt(prof(t1), lev(t1) - .03, i + .012);
  const tone = 1.03 - (T - j) * .012 + Math.sin(i * 1.9 + j * 2.3) * .035;
  if (j > 7) { addQuad(b, A, B, C, D, jitter(b, j === 8 ? 0x5d7f7a : teal, .07)); if (i % 2 === 0) { const o = P => [P[0] * 1.006, P[1], P[2] * 1.006], E = pt(prof(t0) + .004, lev(t0), i + .1), H = pt(prof(t1), lev(t1), i + .1); addQuad(b, o(A), o(E), o(H), o(D), 0xb9c4be); } continue; }
  addQuad(b, A, B, C, D, shade(skin, tone));
  if (slits.has(i + '_' + j)) {
    const m = (P, Q, u) => P.map((v, k) => v + (Q[k] - v) * u), out = P => { const r = Math.hypot(P[0] / AX, P[2] / AZ) || 1, s = 1 + .0025 / r; return [P[0] * s, P[1], P[2] * s]; };
    const L = .4, R = .6, q = [m(m(A, B, L), m(D, C, L), .04), m(m(A, B, R), m(D, C, R), .04), m(m(A, B, R), m(D, C, R), .96), m(m(A, B, L), m(D, C, L), .96)].map(out);
    addQuad(b, ...q, b.rng() < .5 ? 0x8b8f86 : glass, GLOW);
  }
}
// Dark backing behind the joints, and the soffit under the swell.
for (let i = 0; i < N; i += 2) for (let j = 0; j < 5; j++) if (!open(i) && !open(i + 1)) addQuad(b, pt(prof(j / 5) - .012, lev(j / 5), i), pt(prof(j / 5) - .012, lev(j / 5), i + 2), pt(prof((j + 1) / 5) - .012, lev((j + 1) / 5), i + 2), pt(prof((j + 1) / 5) - .012, lev((j + 1) / 5), i), 0x827e75);
for (let i = 0; i < N; i++) {
  addQuad(b, pt(.77, H0 + .02, i), pt(.77, H0 + .02, i + 1), pt(.81, H0 + .02, i + 1), pt(.81, H0 + .02, i), skinD);
  // rim, inner parapet and the roof sunk behind it
  const r = [[1.0, H1 - .02], [1.012, H1 + .05], [1.012, H1 + .55], [.975, H1 + .55], [.965, H1 - .7]];
  for (let k = 0; k < 4; k++) addQuad(b, pt(r[k][0], r[k][1], i), pt(r[k][0], r[k][1], i + 1), pt(r[k + 1][0], r[k + 1][1], i + 1), pt(r[k + 1][0], r[k + 1][1], i), [0x86a39c, 0x86a39c, 0x8fada5, 0x6b8a84][k]);
  addTri(b, pt(.966, H1 - .7, i), pt(.966, H1 - .7, i + 1), [0, H1 - .7, 0], shade(roofC, .97 + (i * 5 % 7) * .01));
}
// Large oval glass dome with white ribs, kerb and grid.
const Q = H1 - .7, dome = (t, i) => { const a = i / 36 * 2 * Math.PI; return [Math.sin(a) * 8.7 * t, Q + .5 + 3.1 * Math.sqrt(Math.max(0, 1 - t * t)) , Math.cos(a) * 20 * t]; };
for (let i = 0; i < 36; i++) { const k = [1, .86, .62, .33], w = t => { const a = dome(t, i), c = dome(t, i + 1); return [[a[0], Q, a[2]], [c[0], Q, c[2]], [c[0], Q + .75, c[2]], [a[0], Q + .75, a[2]]]; }; addQuad(b, ...w(1.04), 0xc9c8c0); { const p = w(1.04), q = w(.98); addQuad(b, p[3], p[2], q[2], q[3], 0xc9c8c0); }
  for (let j = 0; j < 3; j++) addQuad(b, dome(k[j], i), dome(k[j], i + 1), dome(k[j + 1], i + 1), dome(k[j + 1], i), jitter(b, 0x46645f, .14), i % 3 ? 0 : GLOW); addTri(b, dome(.33, i), dome(.33, i + 1), dome(0, 0), 0x4b6a64); }
const onDome = (x, z) => { const t = Math.min(1, Math.hypot(x / 8.7, z / 20)); return [x, Q + .56 + 3.1 * Math.sqrt(1 - t * t), z]; };
for (let k = -4; k <= 4; k++) { const z = k * 4.2, X = 8.7 * Math.sqrt(1 - (z / 20) ** 2); for (let i = 0; i < 6; i++) { const p = onDome(-X + X * i / 3, z), q = onDome(-X + X * (i + 1) / 3, z); addQuad(b, [p[0], p[1], p[2] + .1], [q[0], q[1], q[2] + .1], [q[0], q[1], q[2] - .1], [p[0], p[1], p[2] - .1], 0xc4cbc5); } }
for (const x of [-5.4, -2.7, 0, 2.7, 5.4]) { const Z = 20 * Math.sqrt(1 - (x / 8.7) ** 2); for (let i = 0; i < 8; i++) { const p = onDome(x, -Z + Z * i / 4), q = onDome(x, -Z + Z * (i + 1) / 4); addQuad(b, [p[0] - .05, p[1], p[2]], [q[0] - .05, q[1], q[2]], [q[0] + .05, q[1], q[2]], [p[0] + .05, p[1], p[2]], 0xb4beb8); } }
// Arc of roof lights on the north-west side.
for (let n = 0; n < 24; n++) { const i = 42 + n / 2, y0 = Q + .3, y1 = Q + 1.1, hex = n % 2 ? 0x3f6a68 : 0x56807c; addQuad(b, pt(.92, y0, i), pt(.92, y0, i + .5), pt(.7, y1, i + .5), pt(.7, y1, i), hex, n % 6 ? 0 : GLOW); addQuad(b, pt(.7, Q, i + .5), pt(.7, Q, i), pt(.7, y1, i), pt(.7, y1, i + .5), skinD); }
// Louvred panel rows, plant, dark cooling box.
for (const [u, v] of [[-15.9, 13.6], [-13.2, 20.8], [-9.4, 27.2], [6.8, 26.6], [-1.6, 32.2]]) { const L = v > 30 ? 5.6 : 6.6; addQuad(b, [u - L, Q + .35, v + 1.2], [u + L, Q + .35, v + 1.2], [u + L, Q + 1.05, v - 1.2], [u - L, Q + 1.05, v - 1.2], 0x4a5254); addQuad(b, [u + L, Q, v - 1.2], [u - L, Q, v - 1.2], [u - L, Q + 1.05, v - 1.2], [u + L, Q + 1.05, v - 1.2], 0x6f7574); for (let k = 0; k < 9; k++) { const x = u - L + (k + .5) * L * 2 / 9; addQuad(b, [x - .08, Q + .4, v + 1.2], [x + .08, Q + .4, v + 1.2], [x + .08, Q + 1.1, v - 1.2], [x - .08, Q + 1.1, v - 1.2], 0x8d9593); } }
for (const [u, v, w, d, h, c] of [[12.8, -3.6, 3.6, 4, 1.8, 0xc3c0b6], [12.6, 1.4, 2, 2.2, 1.2, 0x9ea19d], [13.4, 4.8, 1.8, 2, 1.1, 0xb5b4ac], [11.4, 7.6, 2.2, 2.4, 1.3, 0x9ea19d], [14.6, 8.4, 1.6, 4, .9, 0xa9aba6], [13.6, 16, 6.6, 6, 1.5, 0x47504f]]) { addBox(b, u - w / 2, u + w / 2, Q, Q + h, v - d / 2, v + d / 2, c); if (w > 5) for (let k = 0; k < 6; k++) addBox(b, u - w / 2, u + w / 2, Q + h, Q + h + .12, v - d / 2 + k + .1, v - d / 2 + k + .5, 0x68716f); }
// Glazed cut over the entrance: three floors of glass set back between deep jambs.
{
  const i0 = -4, i1 = 4, z = AZ * .765, x = pt(.8, 0, i1)[0] + 1.4, f = wallFrame('front', z), cols = 8, rows = 8, w = 2 * x / cols, y0 = Y, y1 = H1 - .75, h = (y1 - y0) / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) panel(b, f, -x + i * w, -x + (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, 0, jitter(b, b.rng() < .3 ? 0x7f8c8b : glass, .12), b.rng() < .45 ? GLOW : 0);
  for (let i = 0; i <= cols; i++) bar(b, f, -x + i * w - .05, -x + i * w + .05, y0, y1, 0, .2, frame);
  for (let j = 1; j <= rows; j++) bar(b, f, -x, x, y0 + j * h - .04, y0 + j * h + .04, 0, j % 3 ? .1 : .3, j % 3 ? frame : skinD);
  for (const k of BOTH) for (let j = 0; j < T; j++) {
    const a = pt(prof(j / T), lev(j / T), k * 4), c = pt(prof((j + 1) / T), lev((j + 1) / T), k * 4), q = [[a[0], a[1], z], a, c, [c[0], c[1], z]];
    addQuad(b, ...(k < 0 ? q : q.reverse()), shade(rim, .94));
  }
  for (let i = -4; i < 4; i++) { addQuad(b, pt(1, H1 - 1.6, i), pt(1, H1 - 1.6, i + 1), pt(1, H1, i + 1), pt(1, H1, i), skin); }
  addQuad(b, pt(1, H1 - 1.6, -4), [-x, H1 - 1.6, z], [x, H1 - 1.6, z], pt(1, H1 - 1.6, 4), skinD);
  // doors, glass porch and canopy with the name
  const g = wallFrame('front', z + .22);
  for (const u of [-3, 0, 3]) { bar(b, g, u - 1.25, u + 1.25, Y, Y + 2.7, 0, .08, 0x2f3638); for (const s of BOTH) panel(b, g, u + s * .62 - .55, u + s * .62 + .55, Y + .1, Y + 2.6, .1, shade(glass, 1.15), GLOW); for (const s of BOTH) bar(b, g, u + s * .1 - .02, u + s * .1 + .02, Y + .8, Y + 1.7, .12, .18, 0xa9aaa6); }
  const ze = 44.6; addBox(b, -4.6, 7.4, Y + 3.2, Y + 3.55, z, ze, lead); addBox(b, -4.4, 7.2, Y + 3.1, Y + 3.2, z, ze - .2, rim); addBox(b, -3.9, 6.7, Y + 3.55, Y + 3.62, z + 9.4, ze - .5, teal);
  for (const u of [-3.9, 1.4, 6.7]) for (const w of [38.2, 44]) addPolyFrustum(b, { cx: u, cz: w, y0: Y - .3, y1: Y + 3.15, r0: .18, r1: .18, sides: 8, hex: lead });
  for (const k of BOTH) { const w = wallFrame(k < 0 ? 'left' : 'right', k < 0 ? 4 : 6.8), c = q => k < 0 ? [38.4, 43.8][q] : [-43.8, -38.4][q]; panel(b, w, c(0), c(1), Y, Y + 3.1, 0, 0x7f9a95); const q = (u, y, d) => w(-u, y, -d - .03); panel(b, q, -c(1), -c(0), Y, Y + 3.1, 0, 0x7f9a95); for (let i = 0; i < 5; i++) bar(b, w, c(0) + i * 1.35 - .04, c(0) + i * 1.35 + .04, Y, Y + 3.1, -.06, .06, frame); }
  const f0 = wallFrame('front', ze), s = (u, y, d) => f0(u + 1.4, y, d), size = .92, y = Y + 3.72, hex = 0xcfc9ba, m = { d: .03, hex, w: .15 };
  signText(b, s, '제주', -3.72, y, size, m); signText(b, s, '평화기념관', 1.9, y, size, m);
  const o = -2.42, st = (a, c, e, h2) => bar(b, s, o + a * size, o + c * size, y + e * size, y + h2 * size, 0, .06, hex);
  st(.42, .57, 0, 1); st(0, .7, .24, .38); st(0, .14, .24, .98);                       // 4
  st(.84, .99, .02, .17);                                                               // point
  for (const e of [0, .43, .86]) st(1.16, 1.72, e, e + .14); st(1.58, 1.72, 0, 1);      // 3
  bar(b, s, -5.6, 5.4, Y + 3.55, Y + 3.7, -.1, .1, lead);
}
// Paved court at the south end, level with the hillside.
addBox(b, -8.5, 13, .6, Y - .03, 27.5, 47.5, 0x5d5b59); paving(b, -8.5, 13, 27.5, 47.5, Y, { size: 2.7, hex: 0x968f83, joint: .014 });
// Terrain relative to the pivot (elevation tiles) for the garden pieces.
const GU = [-44, -32, -22, -11, 0, 11, 22, 32, 44], GV = [-54, -44, -36, -26, -13, 0, 13, 26, 34, 40, 46, 54], DEM = [[-1.1, -.4, -.2, -.2, -.2, -.2, -.8, -1.3, -1.2], [-.4, -.2, -.2, -.3, -.5, -.7, -1.2, -1.4, -1], [-.2, -.1, -.3, -.6, -1, -1.3, -1.7, -1.7, -1.3], [-.6, -.1, -.2, -.7, -1.4, -1.8, -2.3, -2.3, -2], [-.6, -.3, -.2, -.4, -.9, -1.8, -2.4, -2.3, -2.3], [.2, .1, -.2, .2, 0, -1.1, -1.6, -1.7, -2.1], [.9, 1.1, .8, .9, .8, -.1, -.4, -1, -1.4], [1.6, 2, 2.1, 2.4, 1.9, .8, .1, -.7, -.9], [2.6, 3, 2.8, 3.2, 2.9, 1.8, .8, 0, -.2], [3.7, 4.2, 3.6, 3.7, 3.5, 2.6, 1.5, .7, .4], [4.7, 5.3, 4.7, 4.3, 4, 3.3, 2.2, 1.3, .9], [5.7, 6.6, 5.9, 5.1, 4.8, 4.3, 3.2, 2.2, 1.5]];
const gr = (u, v) => { const k = (A, x) => { x = Math.min(A.at(-1), Math.max(A[0], x)); let i = 0; while (i < A.length - 2 && A[i + 1] < x) i++; return [i, (x - A[i]) / (A[i + 1] - A[i])]; }, m = (a, c, t) => a + (c - a) * t, [i, s] = k(GU, u), [j, t] = k(GV, v); return G + m(m(DEM[j][i], DEM[j][i + 1], s), m(DEM[j + 1][i], DEM[j + 1][i + 1], s), t); };
// Aerial picture position (metres from the old pin) to model axes.
const W = (x, z) => { const c = Math.cos(-.497), q = Math.sin(-.497), X = x - 8.5, Z = z - 1.5; return [X * c - Z * q, X * q + Z * c]; };
// Low basalt walls that frame the garden.
for (const [P, h] of [[[[-38.2, -8.2], [-13, -25.2]], 1.3], [[[22.7, -49], [40.4, -20.4], [49, -10.5]], 1.2], [[[49, -10.5], [61, 6]], 1.2], [[[23.2, 33.6], [47.5, 17.6]], 1.4], [[[-27.3, 21.7], [-17, 33.4]], 1.2]]) for (let k = 1; k < P.length; k++) { const p = W(...P[k - 1]), q = W(...P[k]), n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 7), at = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (let i = 0; i < n; i++) { const A = at(i / n), B = at((i + 1) / n), y0 = gr(...A), y1 = gr(...B), { l, f } = runFrame(A, B), a = (u, y, d = 0) => f(u, y + y0 + (y1 - y0) * u / l, d), c = (u, y, d = 0) => f(l - u, y + y1 + (y0 - y1) * u / l, -d); for (const g of [a, c]) lavaFace(b, g, 0, l, -.5, h, .25, { course: .6, size: 1.7 }); bar(b, a, 0, l, h - .02, h + .14, -.32, .32, 0x9d978b); for (const [g, u] of [[a, l], [c, l]]) addQuad(b, g(u, -.5, .25), g(u, -.5, -.25), g(u, h, -.25), g(u, h, .25), LAVA); } }
// Slim canopies over the south path and the stair from the north plaza, glass lift box, light well, deck.
const canopy = (x0, z0, x1, z1, w, h, hex) => { const p = W(x0, z0), q = W(x1, z1), { l, f } = runFrame(p, q), y = Math.max(gr(...p), gr(...q)) + h, bk = (u, v, d = 0) => f(l - u, v, -d); bar(b, f, 0, l, y, y + .22, -w / 2, w / 2, hex); panel(b, bk, 0, l, y, y + .22, w / 2, hex); for (let i = 0; i < 4; i++) for (const s of BOTH) { const c = f(.6 + i * (l - 1.2) / 3, 0, s * (w / 2 - .35)); addPolyFrustum(b, { cx: c[0], cz: c[2], y0: gr(c[0], c[2]) - .3, y1: y, r0: .08, r1: .08, sides: 6, hex: frame, capTop: false }); } };
canopy(1.5, 49, 14, 41.8, 3.4, 2.9, 0xcfccc2); canopy(-9.2, -45.5, -4, -38, 2.6, 2.7, 0xd6d4cb);
{ const c = W(-33.5, 4.5), y = gr(...c); addBox(b, c[0] - 1.2, c[0] + 1.2, y - .9, y + 2.6, c[1] - 4.2, c[1] + 4.2, 0x74908b); addBox(b, c[0] - 1.4, c[0] + 1.4, y + 2.6, y + 2.8, c[1] - 4.4, c[1] + 4.4, 0xb9c4be, 0, { bottom: true }); for (let i = 0; i <= 6; i++) for (const s of BOTH) addBox(b, c[0] + s * 1.24 - .04, c[0] + s * 1.24 + .04, y - .5, y + 2.6, c[1] - 4.2 + i * 1.4 - .05, c[1] - 4.2 + i * 1.4 + .05, frame); }
{ const { l, f } = runFrame(W(26.5, 34.5), W(43, 23.7)); for (let i = 0; i < 7; i++) { const u0 = i * l / 7 + .04, u1 = (i + 1) * l / 7 - .04, y = Math.max(...[[u0, 0], [u1, 0], [u0, 3], [u1, 3]].map(([u, d]) => { const p = f(u, 0, d); return gr(p[0], p[2]); })) + .1, hex = jitter(b, 0x7a5c4a, .08); bar(b, f, u0, u1, y - 1, y, 0, 3, hex); } }
await finishModel(b, id, { quantum: .002, fine: 1 });
