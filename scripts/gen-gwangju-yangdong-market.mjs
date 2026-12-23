// Yangdong Market, Gwangju: one covered alley at the street end, with the trades
// the market is known for: skate, dried croaker, fried chicken and produce.
// Published: the largest traditional market of the region, with most of the skate
// traded in Korea and a street of chicken shops, begun as a fair
// by the stream. The gate, roof, bays, storeys and stall layout are a generic
// estimated composition with plain trade names on the shop signs. Real ground is y = 1, the aisle is open.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1910, [.74, .6, .4]), id = 'gwangju-yangdong-market', G = 1;
const A = 3.5, O = 9.05, Z0 = -8.4, Z1 = 5.6, bays = 4, d = (Z1 - Z0) / bays, F2 = 4.3, TOP = 7.35;
const steel = 0x9aa1a2, dark = 0x454a4d, mix = (p, q, t) => p + (q - p) * t;
addBox(b, -O, O, 0, G - .02, Z0, Z1 + 2, 0x6a6864);
paving(b, -A, A, Z0, Z1 + 2, G + .03, { size: 1.2, hex: 0x85807a });
for (const s of BOTH) { addBox(b, s * 2.55 - .06, s * 2.55 + .06, G, G + .045, Z0, Z1 + 1.9, 0xa88a3c); addBox(b, s * 2.95 - .14, s * 2.95 + .14, G, G + .04, Z0, Z1 + 1.9, 0x54575a); }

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
const plan = [['skate', 'green', 'fish', 'sacks'], ['chicken', 'fish', 'sacks', 'green']];
const trades = ['과일', '반찬', '정육', '생선', '채소', '참기름', '한복', '이불'];   // kinds of shop, not real shop names
const signs = [0x587a86, 0xa9743f, 0x5f7d58, 0x9a5241, 0xb09a5c, 0x4f6a86, 0x8b6c86, 0x5d8078], awn = [0x46685c, 0x98503c, 0x4c6684, 0xa07a3c];
for (const s of BOTH) {
  addBox(b, s > 0 ? A + 1.7 : -O, s > 0 ? O : -A - 1.7, G, F2, Z0, Z1, 0x3b3a37);
  addBox(b, s > 0 ? A : -O, s > 0 ? O : -A, F2, TOP, Z0, Z1, s > 0 ? 0xa89c8c : 0x9b9c96, 0, { bottom: true });
  addBox(b, s > 0 ? A : -O - .06, s > 0 ? O + .06 : -A, TOP, TOP + .45, Z0 - .05, Z1, 0x8d8a83);
  const f = wallFrame(s > 0 ? 'left' : 'right', -A), o = wallFrame(s > 0 ? 'right' : 'left', O), U = z => s > 0 ? z : -z;
  for (let i = 0; i <= bays; i++) { const u = U(Z0 + i * d + (i === 0 ? .15 : i === bays ? -.15 : 0)); bar(b, f, u - .15, u + .15, G, TOP, -.05, .1, 0x8f8a80); bar(b, o, -u - .16, -u + .16, G, TOP, 0, .12, 0x918c82); }
  for (let i = 0; i < bays; i++) {
    const m = U(Z0 + (i + .5) * d), w = d - .34, kind = plan[s > 0 ? 1 : 0][3 - i], sign = signs[(i * 2 + (s > 0 ? 1 : 0)) % 8];
    // Lit back wall, stocked shelves and the counter in two steps.
    panel(b, f, m - d / 2, m + d / 2, G, F2 - .02, -1.68, 0xa89e88);
    for (const y of [1.55, 2.1, 2.65]) { bar(b, f, m - w / 2, m + w / 2, G + y - .5, G + y - .46, -1.66, -1.36, 0x776753); for (let k = 0; k < 8; k++) { const x = m - w / 2 + .08 + k * (w - .1) / 8; panel(b, f, x, x + .3, G + y - .46, G + y - .28 + b.rng() * .16, -1.42, jitter(b, [0x9a5240, 0xb7a981, 0x5e7a58, 0xb08440, 0x5f7383][(k * 3 + i) % 5], .15)); } }
    for (const k of BOTH) bar(b, f, m + k * .85 - .5, m + k * .85 + .5, F2 - .3, F2 - .2, -.95, -.8, 0xffefcf, GLOW);
    const back = (u, y, q) => f(u, y, q - .66), N = 3;
    for (let k = 0; k < N; k++) { const x = m - w / 2 + (k + .5) * w / N; goods[kind](f, x, G + .6, w / N - .06, .62); goods[kind === 'chicken' ? 'sacks' : kind](back, x, G + .86, w / N - .06, .52); }
    for (const [y, q] of [[.6, 0], [.86, -.66]]) bar(b, f, m - w / 2, m + w / 2, G, G + y, q - .62, q, [0x79858a, 0x6d6256][i % 2]);
    bar(b, f, m - w / 2, m + w / 2, G + .5, G + .6, -.02, .03, sign);
    if (kind === 'skate' || kind === 'fish') { // strings of dried croaker on a rail
      const q = .28, y = G + 2.72; const p0 = f(m - w / 2 + .1, y, q), p1 = f(m + w / 2 - .1, y, q); addStrut(b, p0, p1, .022, steel);
      for (let k = 0; k < 7; k++) { const x = m - w / 2 + .35 + k * (w - .7) / 6; panel(b, f, x - .012, x + .012, y - .95, y, q, 0x8a7a52); for (let j = 0; j < 5; j++) { const h = y - .12 - j * .18, c = jitter(b, kind === 'skate' ? 0x9c8a62 : 0xb59a58, .14); addQuad(b, f(x - .15, h - .02, q + .02), f(x + .13, h - .045, q + .02), f(x + .15, h + .035, q + .02), f(x - .15, h + .035, q + .02), c); } }
    }
    if (kind === 'chicken') for (const k of BOTH) { // steaming iron cauldrons at the front
      const p = f(m + k * 1.0, 0, .34); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: G + .03, y1: G + .62, r0: .3, r1: .33, sides: 12, hex: 0x7f8587 }); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: G + .62, y1: G + .84, r0: .28, r1: .46, sides: 14, hex: 0x35373a }); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: G + .8, y1: G + .845, r0: .42, r1: .42, sides: 14, hex: 0x99682c });
      for (let j = 0; j < 6; j++) { const a = j * 1.05 + k; addPolyFrustum(b, { cx: p[0] + Math.cos(a) * .24, cz: p[2] + Math.sin(a) * .24, y0: G + .84, y1: G + .93, r0: .1, r1: .05, sides: 5, hex: jitter(b, 0xa8662c, .15) }); }
    }
    // Sign box, plain awning with a scalloped edge, upper windows.
    bar(b, f, m - w / 2, m + w / 2, F2 - .06, F2 + .66, 0, .2, 0x565b5d); panel(b, f, m - w / 2 + .07, m + w / 2 - .07, F2 + .01, F2 + .59, .21, sign, GLOW);
    signText(b, f, trades[(i * 2 + (s > 0 ? 1 : 0)) % 8], m, F2 + .13, .36, { d: .225, bucket: GLOW, gap: .3 });
    const a = awn[(i + (s > 0 ? 0 : 2)) % 4]; addQuad(b, f(m - w / 2, F2 - .5, .85), f(m + w / 2, F2 - .5, .85), f(m + w / 2, F2 - .08, .05), f(m - w / 2, F2 - .08, .05), a); addQuad(b, f(m - w / 2, F2 - .09, .05), f(m + w / 2, F2 - .09, .05), f(m + w / 2, F2 - .51, .85), f(m - w / 2, F2 - .51, .85), shade(a, .7));
    for (let k = 0; k < 9; k++) { const x = m - w / 2 + k * w / 9; addQuad(b, f(x + .03, F2 - .74, .85), f(x + w / 9 - .03, F2 - .74, .85), f(x + w / 9, F2 - .5, .85), f(x, F2 - .5, .85), k % 2 ? 0xc6bfae : a); }
    for (const [g, x] of [[f, m], [o, -m]]) {
      bar(b, g, x - 1.35, x + 1.35, F2 + 1.05, F2 + 2.35, 0, .07, 0xb9b8b0); for (let k = 0; k < 4; k++) { const on = (i + k + (g === f ? 1 : 0)) % 5 === 0; panel(b, g, x - 1.28 + k * .64, x - .7 + k * .64, F2 + 1.12, F2 + 2.28, .08, on ? 0x9d8d6a : jitter(b, 0x3c525b, .15), on ? GLOW : 0); }
      bar(b, g, x - 1.42, x + 1.42, F2 + .93, F2 + 1.05, 0, .16, 0xa7a298);
    }
    // Outer side: shutters, a cooler and mosaic tile bands.
    bar(b, o, -m - w / 2 + .1, -m + w / 2 - .1, G, G + 2.7, 0, .05, [0x748088, 0x8a8478][i % 2]); for (let y = .3; y < 2.7; y += .3) panel(b, o, -m - w / 2 + .1, -m + w / 2 - .1, G + y, G + y + .05, .06, 0x5c656a);
    bar(b, o, -m - w / 2 + .1, -m + w / 2 - .1, G + 2.8, G + 3.15, 0, .3, awn[(i + 1) % 4]);
    bar(b, o, -m + (i % 2 ? .3 : -1.1), -m + (i % 2 ? 1.1 : -.3), F2 - .02, F2 + .6, 0, .36, 0xb4b5af); panel(b, o, -m + (i % 2 ? .4 : -1), -m + (i % 2 ? .9 : -.5), F2 + .05, F2 + .53, .37, 0x50565a);
  }
  // Row ends towards the street and the inner alley.
  for (const side of ['front', 'back']) { const e = wallFrame(side, side === 'front' ? Z1 : -Z0), c = (side === 'front' ? s : -s) * (A + O) / 2, w = O - A;
    panel(b, e, c - w / 2, c + w / 2, G, F2, .01, 0x958f84); for (let j = 0; j < 3; j++) for (let k = 0; k < 7; k++) panel(b, e, c - w / 2 + k * w / 7 + .02, c - w / 2 + (k + 1) * w / 7 - .02, G + j * 1.1 + .02, G + (j + 1) * 1.1 - .02, .03, jitter(b, 0x8f8478, .1));
    bar(b, e, c - 1.75, c + 1.75, F2 + 1.05, F2 + 2.35, 0, .07, 0xb9b8b0); for (let k = 0; k < 4; k++) panel(b, e, c - 1.67 + k * .84, c - .9 + k * .84, F2 + 1.13, F2 + 2.27, .08, k === (s > 0 ? 1 : 3) ? 0x9d8d6a : jitter(b, 0x3c525b, .15), k === (s > 0 ? 1 : 3) ? GLOW : 0);
    if (side === 'front') { // corner shop window facing the street
      bar(b, e, c - 1.9, c + 1.9, G + .5, G + 2.75, .03, .12, dark); for (let k = 0; k < 3; k++) panel(b, e, c - 1.8 + k * 1.22, c - .66 + k * 1.22, G + .62, G + 2.64, .13, [0x9f9170, 0x6f8b8c, 0xa78560][k], GLOW);
      bar(b, e, c - 2.2, c + 2.2, F2 - .3, F2 + .55, 0, .2, 0x565b5d); panel(b, e, c - 2.1, c + 2.1, F2 - .22, F2 + .47, .21, s > 0 ? 0x9a5241 : 0x4f6a86, GLOW); signText(b, e, s > 0 ? '건어물' : '떡방앗간', c + s * .45, F2 - .1, .46, { d: .225, bucket: GLOW, gap: .3 });
      addQuad(b, e(c - 2.2, F2 - .75, .8), e(c + 2.2, F2 - .75, .8), e(c + 2.2, F2 - .32, .05), e(c - 2.2, F2 - .32, .05), awn[s > 0 ? 3 : 0]); addQuad(b, e(c - 2.2, F2 - .33, .05), e(c + 2.2, F2 - .33, .05), e(c + 2.2, F2 - .76, .8), e(c - 2.2, F2 - .76, .8), shade(awn[s > 0 ? 3 : 0], .7)); addQuad(b, e(c - 2.2, F2 - .93, .8), e(c + 2.2, F2 - .93, .8), e(c + 2.2, F2 - .75, .8), e(c - 2.2, F2 - .75, .8), 0xc6bfae);
    } }
  addStrut(b, [s * (O + .08), G, Z0 + .5], [s * (O + .08), TOP, Z0 + .5], .06, 0x7f8486);
  addPolyFrustum(b, { cx: s * 7.2, cz: -4.4, y0: TOP + .4, y1: TOP + 1.5, r0: .62, r1: .6, sides: 12, hex: s > 0 ? 0x5c7c8c : 0xa08a52 });
}

// Pitched arcade roof with a raised, ventilated ridge.
const R = A + .4, E = TOP + .1, K = 1.25, M = 9.15, Zf = Z1 + .8, cells = 10, cz = j => mix(Z0, Zf, j / cells);
for (let j = 0; j < cells; j++) for (const s of BOTH) {
  const z0 = cz(j), z1 = cz(j + 1), q = (x0, y0, x1, y1, hex, k = 0) => { const p = [[s * x0, y0, z1], [s * x1, y1, z1], [s * x1, y1, z0], [s * x0, y0, z0]]; addQuad(b, ...(s > 0 ? p : p.slice().reverse()), hex, k); addQuad(b, ...(s > 0 ? p.slice().reverse() : p).map(v => [v[0], v[1] - .03, v[2]]), shade(hex, .9), k); };
  const lit = j % 3 === 1;
  q(R, E, mix(R, K, .5), mix(E, M, .5), jitter(b, 0xaab5b4, .05)); q(mix(R, K, .5), mix(E, M, .5), K, M, lit ? 0xcfcfc2 : jitter(b, 0xb4bebc, .05), lit ? GLOW : 0);
  q(K + .3, M + .5, 0, M + .95, jitter(b, 0x7f8f90, .06));
}
for (let j = 0; j <= cells; j++) { const z = cz(j), main = j % 2 === 0, r = main ? .07 : .04, c = 0xc0c5c3;
  for (const s of BOTH) { addStrut(b, [s * R, E - .06, z], [s * K, M - .06, z], r, c); addStrut(b, [s * K, M - .06, z], [s * K, M + .52, z], .04, c); addStrut(b, [s * (K + .3), M + .46, z], [0, M + .9, z], .035, c); }
  if (main) { addStrut(b, [-R, E, z], [R, E, z], .055, c); addStrut(b, [-K, M - .06, z], [K, M - .06, z], .04, c); for (const x of [-1.9, 0, 1.9]) addStrut(b, [x, E, z], [x * .66, x ? 8.75 : M - .06, z], .03, c); } }
for (const s of BOTH) for (const [x, y] of [[R, E], [mix(R, K, .5), mix(E, M, .5) + .03], [K, M]]) addStrut(b, [s * x, y, Z0], [s * x, y, Zf], .04, steel);
for (let i = 0; i < 5; i++) { const z = Z0 + 1.6 + i * 2.75; addStrut(b, [0, E, z], [0, E - .7, z], .015, dark); addPolyFrustum(b, { cx: 0, cz: z, y0: E - 1, y1: E - .7, r0: .32, r1: .1, sides: 8, hex: 0x50676a }); addPolyFrustum(b, { cx: 0, cz: z, y0: E - 1.03, y1: E - 1, r0: .25, r1: .25, sides: 8, hex: 0xffe7b4, bucket: GLOW, capBot: true }); }
// Hanging banners across the aisle, plain cloth.
for (const [z, c] of [[-5.6, 0x8a5145], [-1.6, 0x4f6f78], [2.4, 0xa58446]]) for (const s of BOTH) { const x = s * 1.7; for (const q of BOTH) { const p = [[x - .55, 5.6, z], [x + .55, 5.6, z], [x + .55, 6.9, z], [x - .55, 6.9, z]]; addQuad(b, ...(q > 0 ? p : p.reverse()), c); } addStrut(b, [x, 6.9, z], [x, E, z], .015, dark); addStrut(b, [x - .6, 6.9, z], [x + .6, 6.9, z], .02, steel); }

// Street gate: tiled piers, a trussed portal and a lit name sign under a pitched cap.
const gz = Z1 + 1.35, front = wallFrame('front', gz + .5), rear = wallFrame('back', -(gz - .5));
for (const s of BOTH) { const c = s * 4.3, w = .62;
  addBox(b, c - w, c + w, G - .5, 8.1, gz - .5, gz + .5, 0x6e6a63);
  for (const [side, u, dist, x] of [['front', w, .5, c], ['back', w, .5, c], ['left', .5, w, c], ['right', .5, w, c]]) { const g = wallFrame(side, dist, x, gz); for (let j = 0; j < 9; j++) for (let k = 0; k < 2; k++) panel(b, g, -u + k * u + .015, -u + (k + 1) * u - .015, G + .7 + j * .7 + .015, G + 1.4 + j * .7 - .015, .02, jitter(b, j === 8 ? 0x5a7074 : 0x857a6e, .1)); bar(b, g, -u - .05, u + .05, G, G + .7, 0, .08, 0x86817a); }
  addBox(b, c - w - .1, c + w + .1, 8.1, 8.3, gz - .62, gz + .62, 0x9c988f);
  bar(b, wallFrame('front', gz + .5, c), -.12, .12, 3.6, 4.3, .02, .22, 0xe6cf9c, GLOW); }
const H0 = 6.35, H1 = 8.1, S = 3.68;
addBox(b, -S, S, H0, H1, gz - .3, gz + .3, 0x33505a, 0, { bottom: true });
for (const [g, k] of [[front, 0], [rear, 1]]) { panel(b, g, -S + .1, S - .1, H0 + .12, H1 - .12, -.18, k ? 0x4a6870 : 0x3c6470, k ? 0 : GLOW); for (const y of [H0, H1 - .12]) bar(b, g, -S, S, y, y + .12, -.2, -.08, 0xb9bdb8); signText(b, g, '양동전통시장', 0, H0 + .38, .96, { d: -.14, bucket: k ? 0 : GLOW }); }
// Pitched cap with an open truss, like the roof behind it.
for (const z of [gz - .45, gz + .45]) { for (const s of BOTH) { addStrut(b, [s * 4.95, 8.35, z], [0, 10.45, z], .1, 0x74868a); addStrut(b, [s * 2.45, 8.35, z], [s * 2.45, 9.4, z], .05, steel); addStrut(b, [s * 2.45, 9.4, z], [0, 8.35, z], .05, steel); addStrut(b, [s * 3.7, 8.35, z], [s * 2.45, 9.4, z], .04, steel); } addStrut(b, [-4.95, 8.35, z], [4.95, 8.35, z], .08, 0x74868a); addStrut(b, [0, 8.35, z], [0, 10.4, z], .05, steel); }
for (const s of BOTH) { const p = [[s * 5.2, 8.36, gz + .62], [0, 10.6, gz + .62], [0, 10.6, gz - .62], [s * 5.2, 8.36, gz - .62]]; addQuad(b, ...(s > 0 ? p : p.slice().reverse()), 0x6f8385); addQuad(b, ...(s > 0 ? p.slice().reverse() : p).map(v => [v[0], v[1] - .05, v[2]]), 0x55676a); }
addPolyFrustum(b, { cx: 0, cz: gz + .5, y0: 8.75, y1: 9.55, r0: .02, r1: .02, sides: 4, hex: steel });
{ const g = front, n = 12, r = .5, y = 9.15; for (let i = 0; i < n; i += 2) { const q = j => g(Math.cos(j / n * 6.2832) * r, y + Math.sin(j / n * 6.2832) * r, .08); addQuad(b, g(0, y, .08), q(i), q(i + 1), q(i + 2), 0xc9b274, GLOW); } } // plain round lamp

// Street clutter: stacked crates, a handcart, stools and potted greens.
for (const [x, z, n, c] of [[-2.9, 6.1, 3, 0x4f7061], [2.95, 6.0, 2, 0xa07a3c], [-6.3, 6.35, 3, 0x9a5241], [-5.5, 6.4, 2, 0x5b7f93], [7.9, 6.35, 2, 0x4f7061]]) for (let k = 0; k < n; k++) { const f = wallFrame('front', z, x); bar(b, f, -.32, .32, G + .04 + k * .3, G + .3 + k * .3, -.44, 0, jitter(b, c, .08)); bar(b, f, -.26, .26, G + .15 + k * .3, G + .2 + k * .3, 0, .015, shade(c, .6)); if (k === n - 1) for (let i = 0; i < 4; i++) addPolyFrustum(b, { cx: x - .2 + (i % 2) * .4, cz: z - .32 + (i > 1 ? .2 : 0), y0: G + .3 + k * .3, y1: G + .46 + k * .3, r0: .12, r1: .05, sides: 6, hex: jitter(b, c === 0x4f7061 ? 0x7f9455 : 0xb7742f, .1) }); }
{ const x = 6.2, z = 6.75, y = G + .55; addBox(b, x - .75, x + .75, y, y + .08, z - .42, z + .42, 0x5a6d78, 0, { bottom: true }); for (const s of BOTH) { addStrut(b, [x + .7, y, z + s * .36], [x + 1.15, y + .5, z + s * .36], .025, steel); const p = wallFrame('front', z + s * .4, x - .3); addPolyFrustum(b, { cx: x + .5, cz: z + s * .36, y0: G + .03, y1: y, r0: .03, r1: .03, sides: 5, hex: steel }); for (let i = 0; i < 10; i++) { const a = i * .6283, c = a + .6283, q = (v, r) => [x - .3 + Math.cos(v) * r, G + .3 + Math.sin(v) * r, z + s * .47]; addStrut(b, q(a, .25), q(c, .25), .035, dark); } } addStrut(b, [x + 1.15, y + .5, z - .36], [x + 1.15, y + .5, z + .36], .025, steel); for (let i = 0; i < 3; i++) addBox(b, x - .66 + i * .45, x - .26 + i * .45, y + .08, y + .4 + (i % 2) * .12, z - .32, z + .3, [0xb09a6c, 0xa5875b, 0xb7ac90][i]); }
for (const x of [-8.3, -7.5]) { addPolyFrustum(b, { cx: x, cz: 6.3, y0: G, y1: G + .45, r0: .2, r1: .28, sides: 9, hex: 0x7c5140 }); addBlob(b, { x, y: G + .72, z: 6.3, rx: .36, ry: .36, rz: .34, hex: 0x4f6a3b, sub: 1, jit: .12, seed: 4 }); }
await finishModel(b, id, { indoors: 9 });
