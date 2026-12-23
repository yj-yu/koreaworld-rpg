// Yeongam Pottery Museum, 5 Seohojeong-gil, Gurim village: a former middle
// school site turned over to the red-brown Gurim stoneware. The plan is the
// mapped outline at 34.76059 N, 126.62036 E, which resolves into two octagonal
// halls about 28.5 m across, a hall of 41 m behind them and a low entrance link.
// Heights, brick, roof covering, openings, jar yard and signs are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(588, [.62, .47, .28]), id = 'craft-yeongam-pottery';
const G = 2, F = 2.45;
const brick = 0x7a5747, ochre = 0xa3805c, stone = 0x8f887c, tile = 0x3f444a, dark = 0x352c27, wood = 0x6f4d36, frame = 0x4a4641, glass = 0x47616a, lime = 0xc9c1af;
const mix = (a, c, t) => a + (c - a) * t;
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return { l, f: (u, y, d = 0) => [m[0] + t[0] * u - t[1] * d, y, m[1] + t[1] * u + t[0] * d] }; };
// Brick in long courses with a running joint.
function bricks(f, u0, u1, y0, y1, d = 0, hex = brick, h = .56, w = 2.7) {
  panel(b, f, u0, u1, y0, y1, d, shade(hex, .62)); const n = Math.max(1, Math.round((y1 - y0) / h)), k = (y1 - y0) / n;
  for (let r = 0; r < n; r++) { const m = Math.max(1, Math.round((u1 - u0) / w)), c = (u1 - u0) / m, o = r % 2 ? c / 2 : 0; for (let i = 0; i < m + (o ? 1 : 0); i++) { const a = Math.max(u0, u0 + i * c - o), e = Math.min(u1, u0 + (i + 1) * c - o); if (e - a > .06) panel(b, f, a + .008, e - .008, y0 + r * k + .01, y0 + (r + 1) * k - .01, d + .012, jitter(b, hex, .12)); } }
}
function window_(f, u, w, y0, y1, cols = 2, rows = 2, lit = .5) {
  bar(b, f, u - w / 2 - .14, u + w / 2 + .14, y0 - .16, y0, .012, .2, stone); bar(b, f, u - w / 2 - .14, u + w / 2 + .14, y1, y1 + .26, .012, .16, ochre);
  curtainWall(b, f, u - w / 2, u + w / 2, y0, y1, { cols, rows, glass, frame, lit, d: .03, bar: .06, depth: .06 });
}
// Ribbed tile slope between an eave edge and a top edge.
function slope(A, B, C, D, pitch = 1, seg = 2) {   // A, B eave left to right; C above B, D above A
  const L = (p, q, t) => p.map((v, i) => mix(v, q[i], t)), n = Math.max(1, Math.round(Math.hypot(B[0] - A[0], B[2] - A[2]) / pitch)), sag = t => -.42 * Math.sin(Math.PI * t);
  const at = (s, t) => { const p = L(L(A, B, s), L(D, C, s), t); p[1] += sag(t); return p; }, w = [(B[0] - A[0]), (B[2] - A[2])], l = Math.hypot(...w), e = [w[0] / l, w[1] / l];
  for (let j = 0; j < seg; j++) for (let i = 0; i < n; i += 2) { const s0 = i / n, s1 = Math.min(1, (i + 2) / n); addQuad(b, at(s0, j / seg), at(s1, j / seg), at(s1, (j + 1) / seg), at(s0, (j + 1) / seg), jitter(b, tile, .08)); }
  // Rolls run straight up the slope and stop at the hips.
  const run = Math.hypot((D[0] + C[0] - A[0] - B[0]) / 2, (D[2] + C[2] - A[2] - B[2]) / 2), inX = [-e[1], e[0]], dir = Math.sign(((D[0] + C[0]) - (A[0] + B[0])) * inX[0] + ((D[2] + C[2]) - (A[2] + B[2])) * inX[1]), topL = Math.hypot(C[0] - D[0], C[2] - D[2]);
  for (let i = 0; i < n; i++) {
    const u = (i + .5) / n * l - l / 2, lim = Math.abs(u) <= topL / 2 ? 1 : (l / 2 - Math.abs(u)) / ((l - topL) / 2); if (lim < .06) continue;
    const P = (t, d, h) => [(A[0] + B[0]) / 2 + e[0] * (u + d) + inX[0] * dir * run * t, mix(A[1], D[1], t) + sag(t) + h, (A[2] + B[2]) / 2 + e[1] * (u + d) + inX[1] * dir * run * t], hex = jitter(b, 0x545a61, .1), m = 2 * (lim > 0) - (lim < .6);
    for (let j = 0; j < m; j++) { const t0 = lim * j / m, t1 = lim * (j + 1) / m; addQuad(b, P(t0, -.13, .02), P(t0, 0, .17), P(t1, 0, .17), P(t1, -.13, .02), hex); addQuad(b, P(t0, 0, .17), P(t0, .13, .02), P(t1, .13, .02), P(t1, 0, .17), shade(hex, .86)); }
    addTri(b, P(0, -.1, -.04), P(0, .1, -.04), P(0, 0, .17), HUE.makse);
  }
}
const ridge = (p, q, r = .17) => { for (let i = 0; i < 3; i++) { const v = t => { const o = p.map((a, k) => mix(a, q[k], t)); o[1] -= .42 * Math.sin(Math.PI * t) * (Math.abs(p[1] - q[1]) > .5 ? 1 : 0); return o; }; addStrut(b, v(i / 3), v((i + 1) / 3), r, 0x2f343a); } };

// Octagonal hall: brick walls between corner piers, a frieze of pressed
// pottery patterns, a clerestory, wide eaves and a lantern on the roof.
function octagon(cx, cz, R, skip, sign) {
  const V = (r, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return [cx - r * Math.cos(a), cz + r * Math.sin(a)]; };   // anticlockwise from above, west first
  const H = F + 6.1, E = H + .35, T = H + 4.1, ro = R + 1.15, rt = 3.1, p3 = (p, y) => [p[0], y, p[1]];
  for (let i = 0; i < 8; i++) {
    const p = V(R, i), q = V(R, i + 1), e = edge(p, q), f = e.f, L = e.l / 2;
    panel(b, f, -L, L, 0, F, .1, stone); addQuad(b, f(-L, F, .1), f(L, F, .1), f(L, F, 0), f(-L, F, 0), stone);
    if (!skip.includes(i)) {
      bricks(f, -L, L, F, F + 3.95); bar(b, f, -L, L, F, F + .3, .01, .1, stone);
      if (i === sign) { signText(b, f, '영암도기박물관', -.7, F + 2.35, .8, { d: .06, hex: 0xe2d8bf, gap: .16, w: .12 }); }
      else for (const u of [-L * .5, L * .5]) window_(f, u, 1.7, F + 1, F + 3.1);
    } else if (i === 3 && cx < 0 || i === 0 && cx > 0) bricks(f, -L, L, F, F + 3.95, 0, brick, .5, 2); else panel(b, f, -L, L, F, F + 3.95, 0, brick);
    // Frieze: comb and stamped motifs on ochre plaques.
    bar(b, f, -L, L, F + 3.95, F + 4.1, 0, .1, stone); panel(b, f, -L, L, F + 4.1, F + 4.85, .02, shade(ochre, .7));
    const n = 4; for (let k = 0; k < n; k++) { const u = -L + (k + .5) * 2 * L / n, w = L / n - .04; panel(b, f, u - w, u + w, F + 4.14, F + 4.81, .035, jitter(b, ochre, .08)); if (k % 2) for (let j = 0; j < 2; j++) panel(b, f, u - w * .8, u + w * .8, F + 4.26 + j * .17, F + 4.31 + j * .17, .045, 0x7a5a40); else for (let j = 0; j < 2; j++) { const s = .16 + j * -.07, c = F + 4.475, z = .045 + j * .01; addQuad(b, f(u - s * 1.3, c, z), f(u, c - s * 1.3, z), f(u + s * 1.3, c, z), f(u, c + s * 1.3, z), j ? ochre : 0x7a5a40); } }
    bar(b, f, -L, L, F + 4.85, F + 4.98, 0, .1, stone);
    curtainWall(b, f, -L + .3, L - .3, F + 5, H - .05, { cols: 5, rows: 1, glass, frame, lit: .55, d: .02, bar: .07, depth: .08 }); bar(b, f, -L, L, H - .08, H + .3, 0, .22, wood);
    addPolyFrustum(b, { cx: p[0], cz: p[1], y0: 0, y1: H + .1, r0: .46, r1: .42, sides: 8, hex: shade(brick, .86) }); addPolyFrustum(b, { cx: p[0], cz: p[1], y0: F + 3.95, y1: F + 4.98, r0: .5, r1: .5, sides: 8, hex: stone });
    const A = V(ro, i), B = V(ro, i + 1), C = V(rt, i + 1), D = V(rt, i), g = edge(A, B).f, M = edge(A, B).l / 2;
    slope(p3(A, E), p3(B, E), p3(C, T), p3(D, T)); ridge(p3(A, E + .1), p3(D, T + .1));
    panel(b, g, -M, M, E - .3, E - .02, 0, dark); addQuad(b, p3(A, E - .3), p3(p, E - .15), p3(q, E - .15), p3(B, E - .3), wood);
    const nr = 4; for (let k = 0; k < nr; k++) { const u = (k + .5) / nr, a = [mix(A[0], B[0], u), mix(A[1], B[1], u)], c = [mix(p[0], q[0], u), mix(p[1], q[1], u)]; addStrut(b, p3(a, E - .34), p3(c, E - .22), .09, 0x8a6547); }
    // Lantern.
    const a = V(rt - .15, i), c = V(rt - .15, i + 1), lf = edge(a, c), l = lf.l / 2; panel(b, lf.f, -l, l, T - .25, T + .3, 0, wood); curtainWall(b, lf.f, -l, l, T + .3, T + 1.15, { cols: 2, rows: 1, glass, frame: wood, lit: .8, d: 0, bar: .07, depth: .05 });
    const o = V(rt + .75, i), w = V(rt + .75, i + 1), top = [cx, T + 2.5, cz]; addTri(b, p3(o, T + 1.15), p3(w, T + 1.15), top, jitter(b, tile, .07)); addQuad(b, p3(w, T + 1.15), p3(o, T + 1.15), p3(a, T + 1.17), p3(c, T + 1.17), dark); addStrut(b, p3(o, T + 1.2), top, .09, 0x2f343a);
    for (const s of [.5]) { const m = [mix(o[0], w[0], s), T + 1.19, mix(o[1], w[1], s)]; addStrut(b, m, m.map((v, k) => mix(v, top[k], s === .5 ? .9 : .55)), .05, 0x545a61); }
  }
  jar(cx, T + 2.35, cz, .5, 1.05, 0x5f3f31);
}
// Gurim jar: round shoulder, short neck. k: sides.
function jar(x, y, z, r, h, hex, k = 7, lid = false) {
  const P = [[0, .55], [.22, .86], [.55, 1], [.8, .82], [.9, .55], [1, .62]]; const c = jitter(b, hex, .12);
  for (let i = 1; i < P.length; i++) addPolyFrustum(b, { cx: x, cz: z, y0: y + P[i - 1][0] * h, y1: y + P[i][0] * h, r0: r * P[i - 1][1], r1: r * P[i][1], sides: k, hex: c, capTop: false, capBottom: false });
  if (lid) { addPolyFrustum(b, { cx: x, cz: z, y0: y + h, y1: y + h * 1.13, r0: r * .72, r1: r * .3, sides: k, hex: shade(hex, .85) }); } else addPolyFrustum(b, { cx: x, cz: z, y0: y + h * .93, y1: y + h * .94, r0: r * .56, r1: r * .55, sides: k, hex: 0x211a17 });
}

// Rear hall with a hipped roof behind the two octagons.
{
  const X = 20.4, z0 = -17.6, z1 = -6, H = F + 5.2, cz = (z0 + z1) / 2, Z = (z1 - z0) / 2;
  addBox(b, -X, X, 0, F, z0, z1, stone); addBox(b, -X + .02, X - .02, F, H, z0 + .02, z1 - .02, shade(brick, .7));
  for (const [s, d, h] of [['back', Z, X], ['left', X, Z], ['right', X, Z]]) {
    const f = wallFrame(s, d, 0, cz); bricks(f, -h, h, F, H - .5, 0, brick, .78, 3); bar(b, f, -h, h, H - .5, H, 0, .1, stone); bar(b, f, -h, h, 0, F + .25, 0, .1, stone);
    if (s === 'back') { for (let i = 0; i < 5; i++) window_(f, -16 + i * 8, 2.4, F + 1.2, F + 3.6, 2, 2, .3); } else { window_(f, 0, 2.4, F + 1.2, F + 3.6, 3, 2, .3); }
    if (s === 'left') { bar(b, f, -3.8, -2.6, F, F + 2.3, .02, .14, 0x59513f); }
  }
  const E = H + .12, T = H + 3.4, x = X + .8, a = z0 - .8, c = z1 + .8, g = X - 4.6, p = (u, y, z) => [u, y, z];
  slope(p(x, E, a), p(-x, E, a), p(-g, T, cz), p(g, T, cz), 1.3); slope(p(-x, E, c), p(x, E, c), p(g, T, cz), p(-g, T, cz)); slope(p(-x, E, a), p(-x, E, c), p(-g, T, cz), p(-g, T, cz)); slope(p(x, E, c), p(x, E, a), p(g, T, cz), p(g, T, cz));
  ridge(p(-g, T + .15, cz), p(g, T + .15, cz), .24); for (const s of BOTH) for (const z of [a, c]) ridge(p(s * x, E + .1, z), p(s * g, T + .1, cz));
  for (const s of ['front', 'back', 'left', 'right']) { const side = s === 'left' || s === 'right', f = wallFrame(s, side ? x : Z + .8, 0, cz), h = side ? Z + .8 : x; panel(b, f, -h, h, E - .26, E, 0, dark); addQuad(b, f(-h, E - .26, 0), f(-h, E - .14, -.85), f(h, E - .14, -.85), f(h, E - .26, 0), wood); }
}
octagon(-15.55, 4.55, 14.35, [3, 4, 5], 2); octagon(15.45, 4.15, 14.2, [4, 5, 6, 0], 9);

// Entrance link: timber frame and glass between the halls, with a flat canopy.
{
  const z = 10.3, f = wallFrame('front', z), U = 4.2, H = F + 4.3;
  addBox(b, -5, 5, 0, F, -7, z + 5.2, stone); paving(b, -5, 5, z, z + 5.2, F + .02, { size: 1.25, hex: 0x958e82 });
  curtainWall(b, f, -U, U, F, H, { cols: 8, rows: 1, glass, frame: wood, lit: .5, d: 0, bar: .1, depth: .16 }); bar(b, f, -U, U, F + 2.6, F + 2.78, 0, .2, wood);
  for (const u of [-1.05, 1.05]) { for (const s of BOTH) { panel(b, f, u + (s < 0 ? -.95 : .04), u + (s < 0 ? -.04 : .95), F + .06, F + 2.55, .2, 0x94998a, GLOW); bar(b, f, u + s * .16 - .03, u + s * .16 + .03, F + .8, F + 1.6, .2, .29, 0x8d6b42); } bar(b, f, u - 1.03, u + 1.03, F, F + .07, .15, .24, frame); }
  addQuad(b, [-5.2, H + .72, z + 3.2], [5.2, H + .72, z + 3.2], [5.2, H + .72, -6], [-5.2, H + .72, -6], 0x6d6a64); bar(b, f, -5.2, 5.2, H, H + .72, 0, 3.2, 0x7c5c42); addQuad(b, f(-5.2, H - .005, 0), f(5.2, H - .005, 0), f(5.2, H - .005, 3.2), f(-5.2, H - .005, 3.2), wood); bar(b, f, -5.3, 5.3, H + .72, H + .84, 0, 3.35, 0x3e4347);
  signText(b, f, '도기박물관', 0, H + .12, .5, { d: 3.21, hex: 0xe6dcc4, bucket: GLOW, gap: .4 });
  for (const s of BOTH) { addPolyFrustum(b, { cx: s * 4.3, cz: z + 2.8, y0: F, y1: F + .35, r0: .42, r1: .36, sides: 8, hex: stone }); addPolyFrustum(b, { cx: s * 4.3, cz: z + 2.8, y0: F + .35, y1: H, r0: .24, r1: .22, sides: 10, hex: wood }); }
  steps(b, { u: 0, w: 7, edge: z + 5.2, y0: G - .1, y1: F, n: 2, hex: stone, base: 0 });
  for (const s of BOTH) { addBox(b, s * 3.4 - .5, s * 3.4 + .5, F, F + .3, z + 4, z + 5, 0x7d766b); jar(s * 3.4, F + .3, z + 4.5, .62, 1.45, 0x59392c, 12); }
}
// Jar terrace before the west hall, name stone and a stoneware kiln model.
{
  const y = G + .3; addBox(b, -17.5, -7.5, 0, y, 19.2, 23.2, 0x857c6e); let k = 0;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 7 - j; i++) { const r = .52 - j * .09 + b.rng() * .06; jar(-16.8 + i * 1.36 + (j % 2) * .3, y, 20 + j * 1.15, r, r * (2 + b.rng() * .35), [0x4f342a, 0x5e4031, 0x453631][k++ % 3], 7, true); }
  const x = 10.4, z = 22; addBox(b, x - 2.4, x + 2.4, 0, G + .35, z - .6, z + .6, 0x7d766b); addBox(b, x - 2, x + 2, G + .35, G + 1.75, z - .28, z + .28, 0x9a9386);
  signText(b, wallFrame('front', .28, x, z), '영암도기박물관', 0, G + .82, .44, { d: .014, hex: 0x38332e, gap: .12 });
}
await finishModel(b, id, { quantum: .002, fine: 1 });
