// Yangdong Market, Gwangju, on its real plan: the large market hall with a green
// waterproofed roof garden deck, three halls with blue metal roofs and white roof
// lights, white arcades over the lanes between them and the pink canopy along the
// neighbouring block. World axes, x east, z south. Published: the largest
// traditional market of the region, most of the skate traded in Korea, a street of
// chicken shops. Heights, facades and stall layout are estimated and the signs
// carry plain trade words.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1910, [.74, .6, .4]), id = 'gwangju-yangdong-market', G = 4.5;
const steel = 0x9aa1a2, dark = 0x454a4d, white = 0xc4c7c4, green = 0x4b7c62, greenLo = 0x568a6c, blue = 0x4b6d92, wallA = 0xa89c8c, wallB = 0x9b9c96, glass = 0x465c65;
const DEM = { x0: -100, z0: -85, s: 10, rows: [[-3.24,-3.33,-3.21,-3.34,-4.1,-4.58,-4.28,-3.58,-3.24,-3.02,-2.45,-1.69,-1.03,-0.38,0.36,0.71,0.38,-0.37,-1.09], [-3.3,-3.38,-3.27,-3.38,-4.07,-4.47,-4.25,-3.62,-2.97,-2.37,-1.71,-1.06,-0.43,0.33,0.7,0.75,0.7,0.35,-0.44], [-3.86,-3.86,-3.9,-3.88,-3.8,-3.85,-3.78,-3.11,-2.35,-1.75,-1.11,-0.4,0.25,0.67,0.72,0.67,0.71,0.64,0.29], [-4.38,-4.35,-4.4,-4.23,-3.58,-3.13,-3.02,-2.62,-1.84,-1.06,-0.38,0.23,0.67,0.7,0.67,0.67,0.67,0.67,0.71], [-4.42,-4.33,-4.43,-4.3,-3.66,-2.82,-2.47,-2.51,-1.77,-0.43,0.41,0.67,0.67,0.67,0.67,0.67,0.67,0.67,0.71], [-3.89,-4.3,-4.45,-4.24,-3.65,-2.87,-2.31,-2.09,-1.4,-0.33,0.48,0.75,0.62,0.65,0.67,0.67,0.67,0.67,0.67], [-3.43,-3.99,-4.38,-4.28,-3.66,-2.89,-2.29,-1.66,-0.91,-0.11,0.48,0.76,0.71,0.72,0.73,0.73,0.73,0.67,0.67], [-3.33,-3.48,-3.96,-4.33,-3.75,-2.89,-2.29,-1.66,-0.6,0.48,0.74,0.77,0.77,0.77,0.77,0.77,0.77,0.67,0.67], [-2.96,-3.23,-3.62,-3.9,-3.61,-2.91,-2.29,-1.75,-0.64,0.3,0.39,0.21,0.27,0.27,0.27,0.27,0.27,0.44,0.7], [-2.48,-3.09,-3.34,-3.37,-3.43,-3.03,-2.27,-1.62,-0.89,-0.28,-0.21,-0.31,-0.27,-0.31,-0.27,-0.32,-0.43,-0.13,0.54], [-2.33,-2.49,-2.96,-3.36,-3.5,-3.01,-2.27,-1.57,-0.9,-0.35,-0.26,-0.35,-0.33,-0.35,-0.25,-0.35,-0.92,-0.88,-0.02], [-2.3,-2.13,-2.58,-3.11,-3.22,-2.84,-2.33,-1.58,-0.96,-0.63,-0.54,-0.64,-0.64,-0.64,-0.54,-0.68,-1.15,-1.38,-0.77], [-2.33,-2.29,-2.36,-2.37,-2.35,-2.39,-2.21,-1.58,-1.2,-1.22,-1.22,-1.22,-1.22,-1.22,-1.22,-1.25,-1.32,-1.4,-1.25], [-2.37,-2.43,-2.16,-1.73,-1.64,-1.77,-1.76,-1.49,-1.38,-1.4,-1.38,-1.37,-1.37,-1.42,-1.42,-1.37,-1.34,-1.34,-1.39], [-2.34,-2.26,-1.7,-1.11,-1.08,-1.08,-1.02,-1.08,-1.19,-1.3,-1.33,-1.33,-1.33,-1.27,-1.27,-1.33,-1.4,-1.32,-1.1], [-2.26,-1.76,-0.98,-0.45,-0.44,-0.46,-0.36,-0.38,-0.72,-1.26,-1.35,-1.33,-1.34,-1.36,-1.34,-1.34,-1.4,-1.13,-0.48], [-1.86,-1.12,-0.29,0.28,0.33,-0.05,-0.3,-0.19,-0.63,-1.35,-1.44,-1.33,-1.38,-1.51,-1.28,-0.92,-0.95,-0.59,0.19], [-0.88,-0.33,0.27,0.73,0.81,0.35,-0.13,-0.23,-0.64,-1.13,-1.22,-1.19,-1.2,-1.18,-0.65,-0.17,-0.12,0.08,0.63], [0.44,0.57,0.6,0.73,0.67,0.64,0.39,-0.1,-0.43,-0.43,-0.52,-0.65,-0.57,-0.01,0.49,0.57,0.57,0.57,0.7]] };
const ground = (x, z) => {
  const R = DEM.rows, u = Math.min(R[0].length - 1.001, Math.max(0, (x - DEM.x0) / DEM.s)), v = Math.min(R.length - 1.001, Math.max(0, (z - DEM.z0) / DEM.s)), i = Math.floor(u), j = Math.floor(v), a = u - i, c = v - j;
  return G + (R[j][i] * (1 - a) + R[j][i + 1] * a) * (1 - c) + (R[j + 1][i] * (1 - a) + R[j + 1][i + 1] * a) * c;
};
const area = p => p.reduce((a, v, i) => { const w = p[(i + 1) % p.length]; return a + v[0] * w[1] - w[0] * v[1]; }, 0);
function flat(p, y, hex, k = 0) {
  const q = area(p) < 0 ? p : [...p].reverse(), at = v => [v[0], typeof y === 'function' ? y(...v) : y, v[1]];
  if (q.length === 4) return addQuad(b, ...q.map(at), hex, k);
  for (let i = 1; i < q.length - 1; i++) addTri(b, at(q[0]), at(q[i]), at(q[i + 1]), hex, k);
}
const along = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l;
  return { l, f: (u, y, d = 0) => [p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d] };
};
// Closed walls round a plan; the callback gets each side seen from outside.
const sides = (p, fn) => { const q = area(p) < 0 ? p : [...p].reverse(); q.forEach((v, i) => { const e = along(v, q[(i + 1) % q.length]); fn(e.f, e.l, i); }); };
const block = (p, y0, y1, hex, top) => { sides(p, (f, l) => panel(b, f, 0, l, y0, y1, 0, hex)); flat(p, y1, top); };

// Goods, w wide and dep deep, on a counter at height y. f runs along the row.
const P = (f, u, y, q) => f(u, y, q);
const crate = (f, u, y, w, dep, hex) => { bar(b, f, u - w / 2, u + w / 2, y, y + .15, -dep, 0, hex); };
const goods = {
  skate(f, u, y, w, dep) { // whole skate laid on ice
    crate(f, u, y, w, dep, 0x7f9299); addQuad(b, P(f, u - w / 2 + .03, y + .16, -.03), P(f, u + w / 2 - .03, y + .16, -.03), P(f, u + w / 2 - .03, y + .3, -dep), P(f, u - w / 2 + .03, y + .3, -dep), 0xb9c5c7);
    for (let i = 0; i < 2; i++) { const x = u + (i - .5) * w * .46, r = w * .23, e = (a, q, up) => P(f, x + a * r, y + .19 + (q + .5) * .15 + up, -dep * (.5 + q * .42)), c = jitter(b, i ? 0x8e6d62 : 0x7c6460, .12), top = e(0, .1, .055);
      for (const [p, q] of [[e(0, -1.05, 0), e(1, .1, .01)], [e(1, .1, .01), e(.2, .8, .02)], [e(-.2, .8, .02), e(-1, .1, .01)], [e(-1, .1, .01), e(0, -1.05, 0)]]) addQuad(b, p, q, top, top, c);
      addQuad(b, e(-.09, .75, .05), e(.09, .75, .05), e(.03, 1.18, .04), e(-.03, 1.18, .04), shade(c, 1)); }
  },
  fish(f, u, y, w, dep) { // rows of dried croaker
    crate(f, u, y, w, dep, 0xa58a5f);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const x = u - w / 2 + .1 + i * (w - .2) / 5, z = -.16 - k * .27, y1 = y + .18 + k * .08, c = jitter(b, 0xb39a5f, .14); addQuad(b, P(f, x - .045, y1, z + .13), P(f, x + .045, y1, z + .13), P(f, x + .035, y1 + .06, z - .1), P(f, x - .035, y1 + .06, z - .1), c); addQuad(b, P(f, x - .02, y1 + .05, z - .09), P(f, x + .02, y1 + .05, z - .09), P(f, x + .06, y1 + .08, z - .15), P(f, x - .06, y1 + .08, z - .15), shade(0x8d7748, 1)); }
  },
  chicken(f, u, y, w, dep) { // tray of fried chicken
    bar(b, f, u - w / 2, u + w / 2, y, y + .1, -dep, 0, 0xa9adab);
    for (let k = 0; k < 11; k++) { const x = u + (b.rng() - .5) * w * .72, q = -dep * (.2 + b.rng() * .6), h = y + .1 + (k > 6 ? .11 : 0), p = P(f, x, 0, q); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: h, y1: h + .15, r0: .12, r1: .06, sides: 6, hex: jitter(b, 0x9c6733, .2) }); }
  },
  green(f, u, y, w, dep) { // cabbages, radishes and chillies
    crate(f, u, y, w, dep, 0x4f7061); const kind = b.rng();
    for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { const p = P(f, u + (i - 1.5) * w / 4.3, 0, -dep * (.27 + k * .45)), y1 = y + .13 + k * .05; addPolyFrustum(b, { cx: p[0], cz: p[2], y0: y1, y1: y1 + (kind < .5 ? .17 : .12), r0: .125, r1: .08, sides: 6, hex: jitter(b, kind < .35 ? 0x7f9455 : kind < .6 ? 0xc3c0a6 : kind < .8 ? 0x96382a : 0xb7742f, .12) }); }
  },
  sacks(f, u, y, w, dep) { // open sacks of grain and dried chilli
    for (let i = 0; i < 2; i++) { const p = P(f, u + (i - .5) * w * .5, 0, -dep * .5); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: y, y1: y + .3, r0: w * .19, r1: w * .23, sides: 8, hex: jitter(b, 0xb5a98b, .08) }); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: y + .3, y1: y + .39, r0: w * .19, r1: .03, sides: 8, hex: jitter(b, [0x8b3a28, 0xc2b27e, 0x6d5136, 0x9b8f58][Math.floor(b.rng() * 4)], .1) }); }
  },
};
const kinds = ['skate', 'fish', 'chicken', 'green', 'sacks'], word = { skate: '홍어', fish: '건어물', chicken: '닭집', green: '채소', sacks: '곡물' };
const signs = [0x587a86, 0xa9743f, 0x5f7d58, 0x9a5241, 0xb09a5c, 0x4f6a86, 0x8b6c86, 0x5d8078], awn = [0x5a7268, 0x8d5c4c, 0x5c6e82, 0x94805a];
let no = 0;
// A run of shops: lit openings, sign boxes, awnings; every rich-th bay has goods out and lettering.
function shops(f, u0, u1, { rich = 4, first = 0 } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / 6.4)), w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + .2, c = a + w - .4, m = (a + c) / 2, v = f(m, 0, 1), g = ground(v[0], v[2]) + .1, k = no++, full = rich && i % rich === first, sign = signs[(k * 3) % 8];
    if (g > G + 8) continue;
    const open = full || k % 3 !== 1;
    panel(b, f, a, c, g, g + 2.75, .03, open ? shade(0x9d8c6c, .7 + b.rng() * .35) : 0x79828a, open ? GLOW : 0);
    if (!open) for (const y of [.9, 1.8]) panel(b, f, a, c, g + y, g + y + .07, .045, 0x5c656a);
    else if (!full) { panel(b, f, a, c, g, g + .8, .05, 0x6d6256); panel(b, f, m - .06, m + .06, g, g + 2.75, .06, dark); }
    full ? bar(b, f, a, c, g + 2.95, g + 3.75, 0, .22, sign, GLOW) : panel(b, f, a, c, g + 2.95, g + 3.75, .12, sign);
    const A = awn[k % 4]; addQuad(b, f(a, g + 2.4, 1.5), f(c, g + 2.4, 1.5), f(c, g + 2.95, .05), f(a, g + 2.95, .05), A); if (full) addQuad(b, f(a, g + 2.94, .05), f(c, g + 2.94, .05), f(c, g + 2.39, 1.5), f(a, g + 2.39, 1.5), shade(A, .7)); panel(b, f, a, c, g + 2.15, g + 2.4, 1.5, k % 2 ? 0xc6bfae : shade(A, 1.15));
    if (!full) continue;
    const kind = kinds[Math.floor(k / 2) % 5]; signText(b, f, word[kind], m, g + 3.1, .48, { d: .235, bucket: GLOW, gap: .3 });
    for (let q = 0; q < 2; q++) goods[kind]((u, y, d) => f(u, y, d + 1.25), a + (q + .5) * w * .92 / 2, g + .6, w * .3, .62);
    bar(b, f, a + .05, c - .05, g, g + .6, .5, 1.22, [0x79858a, 0x6d6256][k % 2]);
  }
}
// Upper storeys: window bands with sills.
function upper(f, l, y0, y1, floors, lit = .16) {
  const n = Math.max(1, Math.round(l / 6.4)), h = (y1 - y0) / floors;
  for (let j = 0; j < floors; j++) panel(b, f, .3, l - .3, y0 + j * h + .7, y0 + j * h + .9, .08, 0xb0afa7);
  for (let j = 0; j < floors; j++) for (let i = 0; i < n; i++) {
    const a = (i + .1) * l / n, c = (i + .9) * l / n, on = b.rng() < lit; panel(b, f, a, c, y0 + j * h + .9, y0 + j * h + h - .5, .03, on ? 0x9d8d6a : jitter(b, glass, .15), on ? GLOW : 0);
    panel(b, f, (a + c) / 2 - .05, (a + c) / 2 + .05, y0 + j * h + .9, y0 + j * h + h - .5, .05, 0xb9b8b0);
  }
}

// 1. Main hall with the green roof.
const H = [[-54.8, -36], [-31.6, -73], [3.4, -47.6], [62.4, 8.6], [36, 39.4]], RT = G + 12.4;
sides(H, (f, l, i) => {
  panel(b, f, 0, l, 0, RT, 0, i % 2 ? wallA : wallB); bar(b, f, 0, l, RT - .5, RT + 1.1, -.35, .12, white);
  shops(f, .4, l - .2, { rich: i === 0 ? 5 : l > 75 ? 6 : 0, first: 1 }); upper(f, l, G + 4.6, RT - .5, 2);
  const g = along([f(l, 0, -.35)[0], f(l, 0, -.35)[2]], [f(0, 0, -.35)[0], f(0, 0, -.35)[2]]); panel(b, g.f, 0, l, RT, RT + 1.1, 0, 0xaeb3ae);
});
flat(H, RT, green);
{
  const q = (p, y = .05, hex = greenLo) => flat(p, RT + y, hex);
  q([[-26, -58], [-12, -49], [-9, -41], [-22, -43]]); q([[0, -44], [12, -36], [8, -26], [-8, -22]]); q([[14, 2], [28, -14], [52, 8], [36, 28]]); q([[-10, -5], [8, -20], [16, -8], [2, 8]]);
  // Brown roof walks.
  for (const [p, e] of [[[-24, -44], [-9, -39]], [[-9, -39], [9, -24]], [[-9, -20], [9, -24]], [[9, -24], [24, -12]], [[-9, -20], [-5, -6]], [[-5, -6], [32, 32]], [[24, -12], [50, 15]], [[24, -12], [13, 9]]]) { const { l, f } = along(p, e); const v = (u, d) => { const c = f(u, 0, d); return [c[0], c[2]]; }; q([v(0, .6), v(l, .6), v(l, -.6), v(0, -.6)], .1, 0x8a6f58); }
  // Roof houses, light courts (dark glass) and the long blue annex.
  const house = (p, h, wall, top) => { block(p, RT, RT + h, wall, top); sides(p, (f, l) => { for (let k = 0; k < Math.round(l / 6); k++) panel(b, f, k * 6 + .9, Math.min(l - .4, k * 6 + 5), RT + .9, RT + 2.1, .04, jitter(b, glass, .1)); panel(b, f, 0, l, RT + h - .3, RT + h, .04, white); }); };
  house([[-45.5, -42.2], [-26.5, -67], [-21.6, -56], [-36, -36]], 3.6, wallB, 0x70777a); house([[-32.7, -33.5], [-27, -39.2], [-20.5, -31], [-26.2, -25.9]], 3, wallB, 0x5a5f61);
  house([[-38.4, -23.7], [-30.3, -30.3], [-22, -19.6], [-29.5, -12.3]], 3, wallA, green); house([[15.5, 13], [23, 3.3], [30.3, 9.8], [23, 20.4]], 3.2, wallB, green);
  house([[33.6, 37.6], [54, 9.8], [59.7, 14.7], [38.5, 37.6]].map(([x, z]) => [x - 1.2, z - 1.6]), 3.2, 0x8f9aa3, blue);
  house([[-24.6, -8.2], [-21, -15.4], [-11.8, -6.4], [-15.8, -2]], 2.8, white, 0x9a9f9e); house([[25.4, -4.9], [29.5, -8.2], [33.5, -4.1], [28.6, -.8]], 2.6, white, 0xc9cbc8);
  for (const p of [[[-5.7, -13], [6.5, -22], [13, -18], [.8, -2.5]], [[9.8, -33.5], [18, -36], [27, -26], [18, -21]]]) { sides(p, (f, l) => panel(b, f, 0, l, RT, RT + .5, 0, white)); flat(p, RT + .5, 0x2d383c); }
  flat([[-4, 6.5], [0, 1.6], [13.9, 12.3], [9.8, 17.2]], RT + 2.6, 0xa7acab); sides([[-4, 6.5], [0, 1.6], [13.9, 12.3], [9.8, 17.2]], (f, l) => { panel(b, f, 0, l, RT + 2.3, RT + 2.6, 0, white); addBox(b, f(0, 0)[0] - .1, f(0, 0)[0] + .1, RT, RT + 2.4, f(0, 0)[2] - .1, f(0, 0)[2] + .1, steel); });
  for (const [x, z, c] of [[-2, -28, 0xa0764a], [44, 6, 0x5c7c8c], [30, 22, 0xa08a52], [-14, -36, 0x5c7c8c]]) addPolyFrustum(b, { cx: x, cz: z, y0: RT, y1: RT + 2, r0: 1, r1: 1, sides: 7, hex: c });
}

// 2. Three halls under blue metal roofs, each with a low ridge and rows of white roof lights.
const halls = [[[-52.7, -18], [-18.8, 10.2], [-48.3, 44.5], [-72.5, 24.5]], [[-13.9, 11.4], [1.6, 25.4], [-27.3, 60.9], [-42.8, 48.3]], [[9, 33.5], [29, 51.5], [-4, 88], [-22, 73]]];
halls.forEach((p, h) => {
  const E = G + 7, C = G + 9.4, P = (u, v) => [0, 1].map(k => (p[0][k] * (1 - u) + p[1][k] * u) * (1 - v) + (p[3][k] * (1 - u) + p[2][k] * u) * v), Y = u => E + (C - E) * (1 - Math.abs(2 * u - 1)), n = 5;
  sides(p, (f, l, i) => { panel(b, f, 0, l, 0, E, 0, [wallB, wallA][(i + h) % 2]); shops(f, .3, l - .1, { rich: h === 0 && i === 3 || h === 2 && i === 1 ? 3 : 0, first: 1 }); upper(f, l, G + 3.9, E + .1, 1); bar(b, f, -.3, l + .3, E - .25, E + .1, 0, .5, 0x71879a); });
  for (const [v, s] of [[0, 1], [1, -1]]) { const a = P(0, v), c = P(1, v), m = P(.5, v), t = [[a[0], E, a[1]], [c[0], E, c[1]], [m[0], C, m[1]]]; addTri(b, ...(s > 0 ? [t[1], t[0], t[2]] : t), 0x8e999d); }
  for (const [u0, u1] of [[0, .5], [.5, 1]]) for (let j = 0; j < n; j++) { const v0 = j / n, v1 = (j + 1) / n, q = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]].map(([u, v]) => { const c = P(u, v); return [c[0], Y(u), c[1]]; }); addQuad(b, ...q, jitter(b, blue, .07)); }
  for (const u of [.24, .5, .76]) for (let j = 0; j < 4; j++) {
    const v = (j + .3 + (u === .5 ? .35 : 0)) / 4.2, big = u === .5 ? 1.7 : 1.2, y = Y(u), q = [[u - .06, v + .045 * big], [u + .06, v + .045 * big], [u + .06, v - .03 * big], [u - .06, v - .03 * big]].map(c => P(...c));
    sides(q, (f, l) => panel(b, f, 0, l, y - .5, y + .9, 0, 0xb5babb)); flat(q, y + .9, u === .5 ? 0x628099 : 0xd0d3d0);
  }
  const { l, f } = along(P(.5, 0), P(.5, 1)); bar(b, f, 0, l, C - .05, C + .15, -.2, .2, 0x3f5b7a);
});

// 3. White arcades over the lanes: arched ribs on slim posts, pale sheets, lamps and cloth banners.
function arcade(p, q, w, { rise = 2, hex = 0xc9ccc8, posts = true, lift = 7.4, lamps = true } = {}) {
  const { l, f } = along(p, q), n = Math.round(l / 6), y = u => { const v = f(u, 0, 0); return ground(v[0], v[2]) + lift; }, S = [[-1, 0], [-.55, .72], [0, 1], [.55, .72], [1, 0]], ribs = lamps;
  for (let i = 0; i <= n; i++) {
    const u = i * l / n, Y = y(u), at = ([a, h]) => f(u, Y + h * rise, a * w / 2);
    if (ribs && i % 2 === 0) for (let k = 0; k < 4; k++) addStrut(b, at([S[k][0], S[k][1] - .05]), at([S[k + 1][0], S[k + 1][1] - .05]), .07, steel);
    if (ribs && i % 2 === 0) addStrut(b, at(S[0]), at(S[4]), .06, steel);
    if (posts && i % (lamps ? 2 : 3) === 0) for (const s of BOTH) { const v = f(u, 0, s * w / 2), g = ground(v[0], v[2]); addBox(b, v[0] - .13, v[0] + .13, Math.max(0, g - .4), Y, v[2] - .13, v[2] + .13, 0x8c9496); }
    if (i === n) break;
    const e = (i + 1) * l / n, Z = y(e);
    for (let k = 0; k < 4; k++) {
      const [a, c] = [S[k], S[k + 1]], t = [f(u, Y + c[1] * rise, c[0] * w / 2), f(e, Z + c[1] * rise, c[0] * w / 2), f(e, Z + a[1] * rise, a[0] * w / 2), f(u, Y + a[1] * rise, a[0] * w / 2)].reverse(), lit = k % 3 && i % 3 === 1;
      addQuad(b, ...t, jitter(b, hex, .025)); addQuad(b, ...t.map(v => [v[0], v[1] - .04, v[2]]).reverse(), lit ? 0xb7b8ac : shade(hex, .85), lit ? GLOW : 0);
    }
    if (lamps && i % 3 === 0) { const v = f((u + e) / 2, 0, 0), T = (Y + Z) / 2; addPolyFrustum(b, { cx: v[0], cz: v[2], y0: T - .7, y1: T - .35, r0: .4, r1: .12, sides: 4, hex: 0xffe7b4, bucket: GLOW, capBot: true }); }
    if (lamps && i % 3 === 1) for (const s of BOTH) { const T = Y - 1.3, a = f(u + 2, 0, s * w * .24), c = [[a[0] - .55, a[2]], [a[0] + .55, a[2]]], g = along(...c).f, h = [0x8a5145, 0x4f6f78, 0xa58446][i % 3 + (s > 0 ? 0 : 1)]; panel(b, g, 0, 1.1, T, T + 1.3, 0, h); panel(b, along(c[1], c[0]).f, 0, 1.1, T, T + 1.3, 0, h);  }
  }
}
// Paved lane, laid over the ground under each arcade.
function lane(p, q, w) { const { l, f } = along(p, q), n = Math.round(l / 6); for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) flat([[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]].map(([a, c]) => { const v = f(a * l / n, 0, (c - 1) * w / 2); return [v[0], v[2]]; }), (x, z) => ground(x, z) + .1, jitter(b, 0x85807a, .07)); }
const L1 = [[-54.3, -26.5], [-91, 47]], L2 = [[-75.5, 32.5], [-4, 93]], L3 = [[1.5, 92.6], [42.6, 46.6]];
for (const [[p, q], w] of [[L1, 7.4], [L2, 9], [L3, 9.4]]) { arcade(p, q, w); lane(p, q, w - .4); }
arcade([-91, -19.6], [-60.4, -43.6], 5.4, { rise: 1, lift: 5.4, lamps: false }); arcade([-58.6, -45.6], [-34.6, -73.6], 4.6, { rise: 1, lift: 5.2, lamps: false, hex: 0xaeb2ae });
arcade([-13, -74.4], [74.4, -.6], 4, { rise: .9, lift: 4.6, lamps: false, hex: 0xb98aa4 });

// 4. Gates at the mouths of the two main arcades: tiled piers and a lit name board on both faces.
function gate(at, dir, w) {
  const d = Math.hypot(...dir), nx = dir[0] / d, nz = dir[1] / d, g = ground(...at), f = (u, y, o = 0) => [at[0] + nz * u + nx * o, y, at[1] - nx * u + nz * o], r = (u, y, o = 0) => f(-u, y, -o);
  for (const s of BOTH) for (const [t, k] of [[f, s], [r, -s]]) { bar(b, t, k * w / 2 - .6, k * w / 2 + .6, 0, g + 8, 0, .55, 0x857a6e); for (let j = 0; j < 7; j++) panel(b, t, k * w / 2 - .57, k * w / 2 + .57, g + .8 + j, g + 1.77 + j, .57, jitter(b, j === 6 ? 0x5a7074 : 0x8a7f72, .08)); bar(b, t, k * w / 2 - .68, k * w / 2 + .68, 0, g + .75, 0, .66, 0x86817a); bar(b, t, k * w / 2 - .14, k * w / 2 + .14, g + 3, g + 3.8, .55, .75, 0xe6cf9c, GLOW); }
  for (const t of [f, r]) {
    bar(b, t, -w / 2 + .6, w / 2 - .6, g + 5.6, g + 7.6, 0, .35, 0x3c6470, GLOW); for (const y of [5.5, 7.55]) bar(b, t, -w / 2 + .6, w / 2 - .6, g + y, g + y + .14, 0, .45, 0xb9bdb8);
    signText(b, t, '양동전통시장', 0, g + 6.05, 1.02, { d: .37, bucket: GLOW });
    addTri(b, t(-w / 2 - .8, g + 8, .5), t(w / 2 + .8, g + 8, .5), t(0, g + 10.1, .5), 0xa9b1b0); for (const s of BOTH) addStrut(b, t(s * (w / 2 + .9), g + 8, .6), t(0, g + 10.2, .6), .11, 0x74868a); addStrut(b, t(-w / 2 - .9, g + 8, .6), t(w / 2 + .9, g + 8, .6), .1, 0x74868a);
  }
  for (const [t, s] of [[f, 1], [f, -1]]) { const q = [t(s * (w / 2 + 1), g + 8, .75), t(0, g + 10.35, .75), t(0, g + 10.35, -.75), t(s * (w / 2 + 1), g + 8, -.75)]; addQuad(b, ...(s > 0 ? q : q.reverse()), 0x6f8385); }
}
gate([-53.6, -28], [.45, -.89], 8.4); gate([43.4, 45.7], [.67, -.75], 10.4);
await finishModel(b, id, { quantum: .004, fine: 1 });
