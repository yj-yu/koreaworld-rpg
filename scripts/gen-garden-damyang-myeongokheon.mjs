// Myeongokheon garden, Damyang: a 3 by 2 bay hipped-gable pavilion with one
// papered room inside an open wooden floor, on stone terraces above a square
// pond with a round island, ringed by old crape myrtles (bare in December).
// Bay counts, the room, the pond with its island and the trees follow the
// encyclopedia; the pavilion outline is the mapped one (10.0 by 7.6 m eaves).
// Heights, joinery, tree places and the pond's place are estimated.
import { BOTH, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, column, finishModel, jitter, latticeDoors, panel, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1619), id = 'garden-damyang-myeongokheon', G = 8.12;
const wood = 0x6b5442, dark = 0x463729, floor = 0x86694d, stone = 0x8c867a, earth = 0x7d6d55, turf = 0x7c7159, bark = 0xa38f76;
// Ground from public elevation tiles, 8 m grid in model axes, metres from the pivot.
const DEM = `6.5 6.5 6.8 7.2 7.2 7.1 6.4 5.3 3.6 5 4.8 4.8 5 5.1 4.7 4.1 3 1.4 3.3 3 2.8 2.7 2.6 2.1 1.3 .3 -1.2 1.6 1.2 .8 .4 0 -.6 -1.4 -2.4 -3.6
-.4 -.8 -1.3 -1.9 -2.3 -3 -3.8 -4.7 -5.7 -1.8 -2.4 -3.2 -3.8 -4.4 -5.1 -5.8 -6.7 -7.6 -2.7 -3.5 -4.3 -5.3 -6.1 -6.6 -7.3 -8.1 -8.9 -3.5 -4.2 -5.1 -6.1 -7 -7.8 -8.3 -8.9 -9.6
-4 -4.7 -5.4 -6.3 -7.4 -8.2 -8.7 -9.2 -9.7 -4.2 -4.9 -5.5 -6.3 -7.2 -8.1 -8.6 -9 -9.5 -4.3 -5 -5.6 -6.4 -7.2 -7.8 -8.3 -8.8 -9.2 -4.4 -5.1 -5.7 -6.5 -7.1 -7.6 -8 -8.4 -8.9`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(7.999, (x + 32) / 8)), q = Math.max(0, Math.min(10.999, (z + 24) / 8)), i = Math.floor(p), j = Math.floor(q), u = p - i, v = q - j, a = (m, n) => DEM[n * 9 + m];
  return G + (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v;
};
const mix = (a, c, t) => a + (c - a) * t;

// Field-stone face on a line from p to q (left to right seen from outside).
function rubble(p, q, y0, y1, n = [0, 1], { size = .6, row = .36, hex = stone, bulge = .05 } = {}) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), rows = Math.max(1, Math.round((y1 - y0) / row)), h = (y1 - y0) / rows;
  const at = (u, y, d) => [mix(p[0], q[0], u / L) + n[0] * d, y, mix(p[1], q[1], u / L) + n[1] * d];
  addQuad(b, at(0, y0, 0), at(L, y0, 0), at(L, y1, 0), at(0, y1, 0), shade(hex, .66));
  for (let j = 0; j < rows; j++) for (let u = -b.rng() * size * .5; u < L - .05;) {
    const w = size * (.65 + b.rng() * .8), a = Math.max(0, u) + .02, c = Math.min(L, u + w) - .02, t = () => (b.rng() - .5) * h * .22;
    if (c - a > .1) addQuad(b, at(a, y0 + j * h + .02 + t() * .3, bulge), at(c, y0 + j * h + .02 + t() * .3, bulge), at(c - .03, y0 + (j + 1) * h - .02 + t() * .3, bulge * .6), at(a + .03, y0 + (j + 1) * h - .02 + t() * .3, bulge * .6), jitter(b, hex, .2));
    u += w;
  }
}
const rock = (x, y, z, r, h = r * .8, hex = stone) => {
  const n = 6, s = b.rng() * 6, R = (k, m, yy) => Array.from({ length: n }, (_, i) => { const a = s + i / n * Math.PI * 2, e = r * m * (.8 + b.rng() * .4); return [x + Math.cos(a) * e, y + yy, z + Math.sin(a) * e]; });
  const A = R(0, 1, -.15), B = R(1, .92, h * .55), T = [x, y + h, z];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, c = jitter(b, hex, .2); addQuad(b, A[j], A[i], B[i], B[j], c); addTri(b, B[j], B[i], T, shade(hex, 1.1)); }
};

// Crape myrtle: many slim, smooth, crooked pale stems that lean out and fork
// into a flat bare crown.
function limb(p, q, r0, r1, hex) { // three-sided tapering stem
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, h = Math.hypot(d[0], d[2]) || 1e-3;
  const u = [-d[2] / h, 0, d[0] / h], v = [u[1] * d[2] / l - u[2] * d[1] / l, u[2] * d[0] / l - u[0] * d[2] / l, u[0] * d[1] / l - u[1] * d[0] / l];
  const R = (o, r) => [0, 1, 2].map(k => { const a = k * Math.PI * 2 / 3; return o.map((c, m) => c + (u[m] * Math.cos(a) + v[m] * Math.sin(a)) * r); });
  const A = R(p, r0), B = R(q, r1);
  for (let k = 0; k < 3; k++) { const j = (k + 1) % 3; addQuad(b, A[j], A[k], B[k], B[j], shade(hex, [1, .84, 1.12][k])); }
}
function myrtle(x, y, z, k = 1, stems = 4) {
  const s0 = b.rng() * 6;
  for (let i = 0; i < stems; i++) {
    let a = s0 + i / stems * Math.PI * 2 + b.rng() * .6;
    const r = (.048 + b.rng() * .024) * k, go = (p, a, out, up) => [p[0] + Math.cos(a) * out * k, p[1] + up * k, p[2] + Math.sin(a) * out * k], c = jitter(b, bark, .2);
    const p = [x + Math.cos(a) * .16, y - .25, z + Math.sin(a) * .16], m = go(p, a, .12 + b.rng() * .3, .95), n = go(m, a + (b.rng() - .5) * 2.4, .25 + b.rng() * .25, .7), t = go(n, a + (b.rng() - .5), .5, .75);
    limb(p, m, r * 1.2, r, c); limb(m, n, r, r * .85, c); limb(n, t, r * .85, r * .62, c);
    for (let j = 0; j < 3; j++) {
      const from = j === 1 ? n : t, e = a + (j - 1) * 1.1 + (b.rng() - .5) * .5, q = go(from, e, .6 + b.rng() * .45, .75 + b.rng() * .4);
      limb(from, q, r * .55, r * .3, shade(bark, .92));
      for (let g = 0; g < 3; g++) {
        const w = go(q, e + (g - 1) * .8, .4 + b.rng() * .45, .45 + b.rng() * .4), d = r * .22;
        addTri(b, [q[0] - d, q[1], q[2] + d], [q[0] + d, q[1], q[2] - d], w, shade(bark, .7)); addTri(b, [q[0] + d, q[1], q[2] - d], [q[0] - d, q[1], q[2] + d], w, shade(bark, .7));
      }
    }
  }
}

// Pavilion on its two stone terraces, cut into the slope.
const cx = 1.95, cz = -.5, T1 = G - .45, T2 = G + .95, F = T2 + .5, H = F + 2.35, X = 3.45, Z = 2.3;
{
  const z1 = 7.2, z2 = cz + Z + 1.15, lo = ground(9, z1) - .6;
  rubble([-7.5, z1], [10, z1], lo, T1, [0, 1]); rubble([10, z1], [10, -3], lo, T1, [1, 0]); rubble([-7.5, z2 - 1.2], [-7.5, z1], lo, T1, [-1, 0]);
  addQuad(b, [-7.5, T1, z1 + .05], [10, T1, z1 + .05], [10, T1, -3], [-7.5, T1, -3], earth);
  for (let i = 0; i < 18; i++) { const x = -7.5 + i * 17.5 / 18; addBox(b, x + .02, x + .95, T1 - .12, T1 + .06 + b.rng() * .05, z1 - .5, z1 + .1, jitter(b, stone, .15)); }
  const x0 = cx - X - 1.3, x1 = cx + X + 1.3;
  rubble([x0, z2], [x1, z2], T1 - .1, T2, [0, 1], { size: .7 }); rubble([x1, z2], [x1, -5.2], T1 - .1, T2, [1, 0]); rubble([x0, -5.2], [x0, z2], T1 - .1, T2, [-1, 0]);
  addQuad(b, [x0, T2, z2 + .05], [x1, T2, z2 + .05], [x1, T2, -5.4], [x0, T2, -5.4], 0x8a7b62);
  for (let i = 0; i < 10; i++) { const x = x0 + i * (x1 - x0) / 10; addBox(b, x + .02, x + (x1 - x0) / 10 - .02, T2 - .16, T2 + .04 + b.rng() * .04, z2 - .45, z2 + .1, jitter(b, 0x989184, .12)); }
  steps(b, { u: cx, w: 1.7, edge: z2 + .1, y0: T1, y1: T2, n: 5, tread: .3, hex: 0x958e80, base: T1 - .1 });
  const g = ground(cx - 5, z1 + 2);
  steps(b, { u: cx - 5, w: 1.6, edge: z1 + .1, y0: g, y1: T1, n: Math.round((T1 - g) / .21), tread: .32, hex: 0x8f897c, base: g - .5 });
  // Low bank behind, holding back the hill.
  rubble([x0 - 2, -5.6], [x1 + 2, -5.6], T2 - 2, ground(cx, -6.6) + .45, [0, 1]);
  addQuad(b, [x0 - 2, ground(cx, -6.6) + .45, -5.6], [x1 + 2, ground(cx, -6.6) + .45, -5.6], [x1 + 2, ground(cx, -6.6) + .3, -6.8], [x0 - 2, ground(cx, -6.6) + .3, -6.8], turf);
}
{
  const xs = [-X, -1.15, 1.15, X], zs = [-Z, 0, Z];
  for (const x of xs) for (const z of zs) if (z || Math.abs(x) > 2) {
    addPolyFrustum(b, { cx: cx + x, cz: cz + z, y0: T2 - .1, y1: T2 + .22, r0: .34, r1: .25, sides: 7, hex: jitter(b, 0x969082, .1) });
    column(b, cx + x, cz + z, T2 + .22, H, .135, { hex: jitter(b, wood, .08), footH: .02, sides: 8 });
  }
  // Raised floor: boards, edge beams, short stumps under it.
  addBox(b, cx - X - .1, cx + X + .1, F - .2, F - .03, cz - Z - .1, cz + Z + .1, dark, 0, { bottom: true });
  const n = 22; for (let i = 0; i < n; i++) { const w = (2 * X + .3) / n, x = cx - X - .15 + i * w; addQuad(b, [x + .008, F, cz + Z + .14], [x + w - .008, F, cz + Z + .14], [x + w - .008, F, cz - Z - .14], [x + .008, F, cz - Z - .14], jitter(b, floor, .12)); }
  // The one-bay room in the middle, papered lattice on all four sides.
  const rx = 1.15, rz = 1.45, top = H - .5;
  for (const [side, D, U] of [['front', rz, rx], ['back', rz, rx], ['left', rx, rz], ['right', rx, rz]]) {
    const f = wallFrame(side, D, cx, cz);
    panel(b, f, -U, U, F, H + .3, 0, 0xc9bda3);
    bar(b, f, -U, U, F, F + .22, 0, .07, wood); bar(b, f, -U, U, top - .28, top - .14, 0, .07, wood);
    for (const s of BOTH) bar(b, f, s * U - .09, s * U + .09, F, H, -.02, .08, wood);
    latticeDoors(b, f, -U + .16, U - .16, F + .22, top - .28, { leaves: side === 'back' ? 1 : 2, solid: .24, vert: 4, horiz: 8, frame: wood, lat: dark, d: .01 });
    for (const k of [-.33, .33]) panel(b, f, k * U * 2 - .04, k * U * 2 + .04, top - .14, H, .02, wood);
  }
  for (const [side, D, U, nn] of [['front', Z, X, 3], ['back', Z, X, 3], ['left', X, Z, 2], ['right', X, Z, 2]]) {
    const f = wallFrame(side, D, cx, cz), bays = nn === 3 ? xs : zs, O = .16;
    bar(b, f, -U - O, U + O, F - .24, F + .02, .05, O, wood);
    bar(b, f, -U - .22, U + .22, H - .26, H, -.09, .09, wood);            // lintel
    bar(b, f, -U - .3, U + .3, H + .1, H + .28, -.09, .11, shade(wood, .9));   // purlin
    for (let i = 0; i < nn; i++) {
      const u0 = bays[i] + .12, u1 = bays[i + 1] - .12;
      // Low plain railing: open at the centre bay in front and behind.
      if (!(nn === 3 && i === 1)) {
        for (const [a, c] of [[.06, .12], [.3, .35], [.46, .53]]) bar(b, f, u0, u1, F + a, F + c, -.035, .035, wood);
        const m = Math.max(3, Math.round((u1 - u0) / .42)); for (let k = 1; k < m; k++) { const u = mix(u0, u1, k / m); bar(b, f, u - .028, u + .028, F, F + .47, -.03, .03, shade(wood, .86)); }
        for (const w of [0, 1]) { const g = (u, y, d) => f(u, y, d); addQuad(b, g(u1, F + .3 * w + .08, -.04), g(u0, F + .3 * w + .08, -.04), g(u0, F + .3 * w + .2, -.04), g(u1, F + .3 * w + .2, -.04), shade(wood, .8)); }
      }
      for (const k of [.33, .67]) { const u = mix(bays[i], bays[i + 1], k); bar(b, f, u - .09, u + .09, H, H + .12, -.07, .1, dark); }
    }
    for (const u of bays) { bar(b, f, u - .11, u + .11, H - .04, H + .2, -.1, .26, wood); bar(b, f, u - .3, u + .3, H - .4, H - .26, -.05, .06, dark); }
  }
  addBox(b, cx - X, cx + X, H + .32, H + .36, cz - Z, cz + Z, 0x55432f, 0, { bottom: true });
  tiledRoof(b, { cx, cz, X: 5, Z: 3.8, gx: 2.85, zg: 1.75, eave: H + .2, ridge: H + 2.45, lift: .5, sag: .3, pitch: .46, seg: 3, rollR: .085, ridgeH: .42, ridgeW: .3, gable: 0x5d4735, rafters: { step: .44, r: .06, hex: wood, tip: 0x9a8468, flying: false, inset: 1.5 } });
  // Name board over the open middle bay.
  const f = wallFrame('front', Z + .1, cx, cz), y = H - .3, S = (u, v, d = 0) => { const p = f(u, y + v, .13 + d + v * .32); return p; };
  addQuad(b, S(-.82, 0), S(.82, 0), S(.82, .56), S(-.82, .56), 0x3a3129);
  addQuad(b, S(-.76, .05, .012), S(.76, .05, .012), S(.76, .51, .012), S(-.76, .51, .012), 0x221f1c);
  for (const v of [0, .52]) addQuad(b, S(-.86, v - .02, .025), S(.86, v - .02, .025), S(.86, v + .05, .025), S(-.86, v + .05, .025), 0x6f5039);
  for (const s of BOTH) addQuad(b, S(s * .83 - .035, -.02, .025), S(s * .83 + .035, -.02, .025), S(s * .83 + .035, .57, .025), S(s * .83 - .035, .57, .025), 0x6f5039);
  signText(b, (u, v, d) => S(u, v, d), '명옥헌', 0, .12, .34, { d: .022, hex: 0xd9d2bf, gap: .32, w: .1 });
  addBox(b, cx - .55, cx + .55, T2, T2 + .24, cz + Z + .3, cz + Z + .72, 0x9a9486); // shoe stone
}

// Lower pond, 27 by 13 to 17 m (smaller than the published 40 by 20 m, to stay
// clear of the mapped lane that ends at its far bank and of the slope): banks of field stone, a round island of natural stone.
const px = -9, pz = 41, tilt = -.16, W = G - 4.15, K = G - 3.45;
const P = (u, v) => [px + u * Math.cos(tilt) + v * Math.sin(tilt), pz - u * Math.sin(tilt) + v * Math.cos(tilt)];
const Q = (u, y, v) => { const p = P(u, v); return [p[0], y, p[1]]; };
const rim = [[-6.4, -14], [6.4, -14], [8.5, 12.6], [-8.5, 12.6]];
const N = 9;
{
  // Water, slightly uneven in tone, with a paler sky side.
  for (let i = 0; i < 6; i++) for (let j = 0; j < N; j++) {
    const w = t => mix(6.6, 8.7, t), v0 = -14 + 26.6 * j / N, v1 = -14 + 26.6 * (j + 1) / N, a = w(j / N), c = w((j + 1) / N), m = k => -1 + k / 3;
    addQuad(b, Q(m(i) * c, W, v1), Q(m(i + 1) * c, W, v1), Q(m(i + 1) * a, W, v0), Q(m(i) * a, W, v0), jitter(b, 0x47564f, .07));
  }
  for (let e = 0; e < 4; e++) {
    const p = rim[e], q = rim[(e + 1) % 4], A = P(...p), B = P(...q), l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = [-(B[1] - A[1]) / l, (B[0] - A[0]) / l];
    rubble(A, B, W - .35, K, n, { size: .62, row: .34, bulge: .06 });
    // Path on the bank, and the bank's outer slope down to the ground.
    const o = e === 0 ? 1.8 : 2.6, parts = Math.round(l / 2.6);
    for (let i = 0; i < parts; i++) {
      const V = (t, d, y) => { const x = mix(A[0], B[0], t), z = mix(A[1], B[1], t); return [x - n[0] * d, y, z - n[1] * d]; };
      const e0 = i ? 0 : -o / l, e1 = i === parts - 1 ? 1 + o / l : 1;
      const t0 = i / parts + e0 * (i ? 0 : 1), t1 = (i + 1) / parts + (i === parts - 1 ? e1 - 1 : 0), f0 = i / parts, f1 = (i + 1) / parts;
      addQuad(b, V(f1, 0, K), V(f0, 0, K), V(t0, o, K), V(t1, o, K), jitter(b, 0x7d7058, .07));
      const foot = t => { const x = V(t, o + 2.6, 0); return [x[0], Math.max(.02, Math.min(K - .12, ground(x[0], x[2]) - .35)), x[2]]; };
      const w0 = i ? t0 : -(o + 2.6) / l, w1 = i === parts - 1 ? 1 + (o + 2.6) / l : t1;
      addQuad(b, V(t1, o, K), V(t0, o, K), foot(w0), foot(w1), jitter(b, turf, .05));
      // Coping stones along the water.
      for (let k = 0; k < 3; k++) { const s0 = mix(f0, f1, k / 3) + .003, s1 = mix(f0, f1, (k + 1) / 3) - .003, y = K + .05 + b.rng() * .07, c = jitter(b, stone, .18); addQuad(b, V(s0, -.1, y), V(s1, -.1, y), V(s1, .42, y - .02), V(s0, .42, y - .02), c); addQuad(b, V(s0, -.1, K - .1), V(s1, -.1, K - .1), V(s1, -.1, y), V(s0, -.1, y), shade(stone, .9)); addQuad(b, V(s1, .42, K - .02), V(s0, .42, K - .02), V(s0, .42, y - .02), V(s1, .42, y - .02), shade(stone, .8)); }
    }
  }
  const [ix, iz] = P(0, 0), n = 16, R = 2.9;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, e = (i + 1) / n * Math.PI * 2, p = (t, r, y) => [ix + Math.cos(t) * r, y, iz + Math.sin(t) * r];
    rock(ix + Math.cos(a) * R, W - .1, iz + Math.sin(a) * R, .48 + b.rng() * .18, .55 + b.rng() * .3);
    addQuad(b, p(e, R, W + .4), p(a, R, W + .4), p(a, 1.5, W + .85), p(e, 1.5, W + .85), jitter(b, turf, .1)); addTri(b, p(e, 1.5, W + .85), p(a, 1.5, W + .85), [ix, W + 1, iz], turf);
  }
  for (const [u, v, r] of [[.9, .6, .6], [-1.2, -.5, .5], [.2, -1.5, .4]]) rock(ix + u, W + .75, iz + v, r, r * 1.1);
  myrtle(ix, W + .95, iz, .95, 4);
  // Fallen leaves drifted against the near bank.
  for (let i = 0; i < 60; i++) { const v = -13.6 + b.rng() ** 2 * 9, u = (b.rng() - .5) * 12.5, s = .07 + b.rng() * .07, a = b.rng() * 3; addTri(b, Q(u, W + .02, v), Q(u + s * Math.cos(a), W + .02, v + s * Math.sin(a)), Q(u + s * Math.cos(a - 1.2), W + .02, v + s * Math.sin(a - 1.2)), jitter(b, 0x8c6640, .3)); }
}
// Myrtles along the banks, and beside the pavilion.
for (const s of BOTH) for (let i = 0; i < 6; i++) { const v = -12.2 + i * 4.65, w = mix(6.4, 8.6, (v + 14) / 28) + 1.25; const [x, z] = P(s * w, v + (b.rng() - .5) * 1.4); myrtle(x, K, z, .95 + b.rng() * .4); }
for (const [x, z] of [P(-4.5, 13.9), P(1, 14), P(5.8, 13.8), P(-4.8, -15)]) myrtle(x, K, z, .95 + b.rng() * .35);
for (const [x, z, k] of [[-5.2, 5.6, 1], [8.6, 5.4, 1.1], [-9.8, 12, 1.15], [3.8, 13.5, 1.05], [-3, 17.5, 1.1]]) myrtle(x, z < 7 ? T1 : ground(x, z), z, k);
// Stepping path from the pond bank up to the terrace.
for (let i = 0; i < 26; i++) { const t = i / 25, x = mix(P(-1, -15.2)[0], cx - 5, t) + Math.sin(t * 5) * .5, z = mix(P(-1, -15.2)[1], 10.6, t), y = Math.max(ground(x, z), i < 1 ? K : 0) + .07, w = .5 + b.rng() * .22; const c = jitter(b, 0x958e80, .14); addQuad(b, [x - w, y, z + .25], [x + w * .9, y, z + .28], [x + w, y, z - .24], [x - w * .85, y, z - .26], c); addQuad(b, [x - w, y - .3, z + .25], [x + w * .9, y - .3, z + .28], [x + w * .9, y, z + .28], [x - w, y, z + .25], shade(stone, .75)); }
// Small stream on the east side, running past the pavilion to the pond.
for (let i = 0; i < 20; i++) { const t = i / 19, x = mix(-9.5, P(-5, -14)[0], t) + Math.sin(i * .9) * .5, z = mix(4, P(-5, -14)[1] - 1, t); for (const s of BOTH) rock(x + s * (.6 + b.rng() * .25), ground(x, z), z + b.rng() * .5, .3 + b.rng() * .2, .32); }
await finishModel(b, id, { quantum: .002, fine: 1 });
