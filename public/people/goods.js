// What people buy in a shop, as things in the hand: packets, bottles, boxes, bread, flowers, the basket and the tray they are
// carried in, and what lies on the counter (card, pager, scanner, cloth). Same recipes as props.js, which adds them to its own.
// No real brand, label or trade dress: plain colours and bands. A cupped hand holds the origin; x is the thin side, y is up.
const { sin, cos, PI, min, max, abs } = Math;
const FOIL = [.32, .25, 0], PLASTIC = [.45, 0, 0], GLOSS = [.12, 0, 0], PAPER = [.85, 0, 0], CLOTH = [.86, 0, 1], CRUST = [.7, 0, 0], METAL = [.28, 1, 0], GLOW = [.4, 0, 6];
const bag = (B, c, w, h, d, crimp = .012) => { // a pillow packet: thick in the middle, flat at both ends
  const p = q => { const u = q[1] / (h / 2), k = max(.10, 1 - abs(u) ** 5); return [q[0] * k + .0015 * sin(q[2] * 130 + q[1] * 60) * k, q[1], q[2] * (1 - .05 * k)]; };
  B.ink(c, FOIL).sheet(20, 12, (u, v) => { const a = 2 * PI * u, y = (v - .5) * h; return p([cos(a) * d / 2, y, sin(a) * w / 2]); }, { round: true });
  B.ink('#f4f1e8', FOIL).box([0, h / 2 - crimp / 2, 0], [.004, crimp, w * .92], .001).box([0, -h / 2 + crimp / 2, 0], [.004, crimp, w * .92], .001);
  B.ink('#f6efda', PAPER); for (const s of [1, -1]) slab(B, [s * d * .47, h * .05, 0], [.004, h * .22, w * .40]);
};
// a plain box of twelve triangles, for slats and small flat parts
const slab = (B, [x, y, z], [w, h, d]) => { for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
  const e = [w / 2, h / 2, d / 2], a = (ax + 1) % 3, b = (ax + 2) % 3, v = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => { const p = [0, 0, 0]; p[ax] = s * e[ax]; p[a] = i * e[a]; p[b] = j * e[b]; return B.put([x + p[0], y + p[1], z + p[2]]); });
  s > 0 ? B.tri(v[0], v[1], v[2], v[1], v[3], v[2]) : B.tri(v[0], v[2], v[1], v[1], v[2], v[3]);
} return B; };
const label = (B, r, y0, y1, c) => B.ink(c, PAPER).lathe([[r, y0], [r, y1]], 20);
const box = (B, c, [x, y, z], band = '#f7f5ef') => B.ink(c, PAPER).box([0, 0, 0], [x, y, z], .003).ink(band, PAPER).box([0, y * .14, 0], [x + .001, y * .22, z + .001], .002);
const loaf = (B, o, [x, y, z], c, n = 14) => B.ink(c, CRUST).sheet(n, 8, (u, v) => { const a = 2 * PI * u, e = PI * v, s = sin(e); return { p: [o[0] + x * s * sin(a), o[1] + y * (-cos(e) > 0 ? -cos(e) : -cos(e) * .55), o[2] + z * s * cos(a)] }; }, { round: true, flip: true });

export const GOODS = {
  'pen-pack': ['cup', (B, c) => {
    B.ink('#faf6e2', PAPER).box([0, 0, 0], [.006, .18, .046], .002);
    B.ink(c || '#285e8b', PLASTIC).box([.006, -.003, 0], [.01, .139, .011], .004)
      .box([.003, .075, 0], [.006, .022, .047], .001);
    B.ink('#303438', GLOSS).box([.012, .037, .006], [.005, .04, .006], .002);
  }],
  'storage-box': ['cup', (B, c) => {
    B.ink('#efe9d2', PLASTIC).box([0, 0, 0], [.124, .143, .114], .008);
    B.ink(c || '#507989', PLASTIC).box([0, .071, 0], [.128, .014, .116], .003);
  }],
  'rice-sack': ['both', (B, c) => bag(B, c || '#ead39b', .278, .384, .11, .012)],
  'apple-bag': ['both', (B, c) => {
    for (const a of [-1, 1]) for (const b of [-1, 1])
      loaf(B, [.044 * a, -.032, .044 * b], [.045, .058, .044], a === b ? c || '#bd3125' : '#d75137', 8);
    loaf(B, [0, .021, 0], [.046, .053, .046], '#c72c24', 8);
    B.ink('#f9e4ba', PAPER).box([0, -.026, 0], [.19, .029, .189], .008);
  }],
  'egg-tray': ['both', B => {
    B.ink('#ceaf89', PAPER).box([0, -.013, 0], [.29, .054, .26], .006);
    B.ink('#e0c8a3', PAPER).box([0, .007, 0], [.3, .02, .27], .004);
    for (const a of [-1, 1]) for (let i = 0; i < 6; i++)
      loaf(B, [(i - 2.5) * .047, .014, a * .104], [.021, .029, .021], '#ca8b56', 7);
    B.ink('#f8efdd', PAPER).box([0, .029, 0], [.296, .026, .16], .003);
  }],
  'snack-bag': ['cup', (B, c) => bag(B, c || '#d8432f', .165, .225, .060)],
  'candy-bag': ['cup', (B, c) => bag(B, c || '#d9569a', .105, .150, .030, .010)],
  'noodle-bag': ['cup', (B, c) => bag(B, c || '#c8321f', .125, .155, .042, .010)],
  'cup-noodle': ['cup', (B, c) => { B.ink('#f6f3ec', PAPER).lathe([[0, -.050], [.034, -.050], [.047, .048]], 22); B.ink(c || '#cf3a24', PAPER).lathe([[.0385, -.030], [.0455, .024]], 22).ink('#f4e6c0', FOIL).lathe([[.049, .047], [.049, .052], [0, .053]], 22); }],
  'rice-bowl': ['cup', (B, c) => { B.ink('#f3f2ee', PLASTIC).lathe([[0, -.022], [.045, -.022], [.064, .018]], 24).ink(c || '#3b78b8', FOIL).lathe([[.067, .018], [.067, .021], [0, .022]], 24); }],
  gimbap: ['cup', (B, c) => { // a triangle in clear film, seaweed round the rice
    const T = [[0, .056], [.052, -.036], [-.052, -.036]], face = (x, k, col) => { B.ink(col, GLOSS); const at = T.map(([z, y]) => B.put([x, y * k, z * k])); x > 0 ? B.tri(at[0], at[1], at[2]) : B.tri(at[0], at[2], at[1]); };
    face(.017, 1, '#20271f'); face(-.017, 1, '#20271f'); for (const x of [.0185, -.0185]) face(x, .66, c || '#e9e4d6'); for (const x of [.0195, -.0195]) face(x, .30, '#f7f4ea');
    B.ink('#1b211b', GLOSS); for (let i = 0; i < 3; i++) { const a = T[i], b = T[(i + 1) % 3], q = [B.put([.017, a[1], a[0]]), B.put([-.017, a[1], a[0]]), B.put([.017, b[1], b[0]]), B.put([-.017, b[1], b[0]])]; B.tri(q[0], q[1], q[2], q[1], q[3], q[2]); }
  }],
  bottle: ['cup', (B, c) => { B.ink('#dce9ee', GLOSS).lathe([[0, -.105], [.029, -.105], [.032, -.099], [.032, .040], [.030, .058], [.013, .092], [.013, .098]], 18); label(B, .0327, -.040, .024, c || '#3d86c6'); B.ink(c || '#3d86c6', PLASTIC).lathe([[.0150, .096], [.0150, .114], [0, .115]], 14); }],
  can: ['cup', (B, c) => { B.ink('#b9bdc0', METAL).lathe([[0, -.061], [.025, -.061], [.0325, -.053], [.0325, .052], [.027, .061], [.026, .058], [0, .058]], 20); label(B, .0329, -.050, .049, c || '#c23a35'); }],
  drink: ['cup', (B, c) => { B.ink(c || '#8a5a2c', GLOSS).lathe([[0, -.050], [.020, -.050], [.0215, -.046], [.0215, .020], [.011, .038], [.011, .043]], 16); label(B, .0219, -.034, .010, '#f0dfae'); B.ink('#c9a24a', METAL).lathe([[.0125, .042], [.0125, .053], [0, .054]], 12); }],
  carton: ['cup', (B, c) => { B.ink('#f7f4ea', PAPER).box([0, -.012, 0], [.062, .096, .062], .003, q => [q[0], q[1], q[2]]).ink(c || '#f0cf57', PAPER).box([0, -.020, 0], [.0628, .040, .0628], .002); B.ink('#f7f4ea', PAPER).box([0, .050, 0], [.062, .030, .062], .002, q => [q[0] * (1 - min(1, max(0, (q[1] + .012) / .024)) * .94), q[1], q[2]]).box([0, .070, 0], [.005, .014, .062], .001); }],
  lunchbox: ['both', (B, c) => { B.ink('#24262a', PLASTIC).box([0, .018, .07], [.225, .036, .165], .008).ink(c || '#c9b48a', PAPER).box([0, .040, .07], [.215, .006, .155], .002).ink('#e9e2cf', PAPER).box([-.045, .0436, .07], [.085, .002, .12], .0005).ink('#a14a2c', PAPER).box([.055, .0436, .10], [.07, .002, .05], .0005); }],
  'ice-bar': ['cup', (B, c) => bag(B, c || '#6db8d8', .062, .160, .026, .010)],
  'med-box': ['cup', (B, c) => box(B, c || '#f3f5f6', [.026, .062, .110], c ? '#f7f5ef' : '#3d8f6a')],
  'flat-pack': ['cup', (B, c) => { B.ink(c || '#dfe7ea', PLASTIC).box([0, 0, 0], [.012, .150, .108], .004).ink('#ffffff', PAPER).box([0, .022, 0], [.0126, .060, .074], .001); }],
  'gift-box': ['both', (B, c) => { B.ink(c || '#8d2430', PAPER).box([0, .050, .10], [.30, .100, .22], .004).ink('#d9b35a', FOIL).box([0, .050, .10], [.302, .101, .024], .002).box([0, .050, .10], [.024, .102, .222], .002); }],
  bun: ['cup', (B, c) => { loaf(B, [0, -.012, 0], [.047, .036, .047], c || '#b9742f'); B.ink('#e2b062', CRUST); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .010 + .0030 * i; B.ball([cos(a) * r, .022 - r * .20, sin(a) * r], [.008, .005, .008], 6); } }],
  croissant: ['cup', (B, c) => B.ink(c || '#bd7a34', CRUST).tube(Array.from({ length: 15 }, (_, i) => { const a = (i / 14 - .5) * 2.5; return [cos(a) * .045 - .035, 0, sin(a) * .062]; }), k => .008 + .021 * sin(PI * k) ** .8 * (1 + .10 * abs(sin(k * 22))), 10)],
  baguette: ['cup', (B, c) => { B.ink('#cda36a', PAPER).tube([[0, -.16, 0], [0, .06, 0]], .034, 12).ink(c || '#b8752f', CRUST).tube(Array.from({ length: 12 }, (_, i) => [0, -.17 + i * .042, .003 * sin(i)]), k => .029 * min(1, 9 * k + .25, 9 * (1 - k) + .25), 10).ink('#e3bd80', CRUST); for (let i = 0; i < 4; i++) B.box([.027, .10 + i * .046, 0], [.004, .008, .030], .001, q => [q[0], q[1] + q[2] * .5, q[2]]); }],
  'loaf-bag': ['cup', (B, c) => { for (const z of [-.030, .030]) loaf(B, [0, .030, z], [.048, .045, .040], c || '#c08039'); B.ink('#ead7b2', CRUST).box([0, -.006, 0], [.088, .074, .125], .008).ink('#8f3b2e', PAPER).box([0, -.010, 0], [.0885, .026, .1255], .002); }],
  'cake-plate': ['cup', (B, c) => { B.ink('#f7f5f0', GLOSS).lathe([[0, -.012], [.050, -.012], [.078, .000], [.076, .002], [0, -.008]], 24); const y = [-.006, .050], P = [[-.034, -.040], [.034, -.040], [0, .050]]; for (const [a, b, col] of [[0, .45, c || '#6b3a24'], [.45, .55, '#f7ead2'], [.55, 1, c || '#6b3a24']]) { const h0 = y[0] + (y[1] - y[0]) * a, h1 = y[0] + (y[1] - y[0]) * b; B.ink(col, CRUST); for (let i = 0; i < 3; i++) { const p = P[i], q = P[(i + 1) % 3], v = [B.put([p[0], h0, p[1]]), B.put([q[0], h0, q[1]]), B.put([p[0], h1, p[1]]), B.put([q[0], h1, q[1]])]; B.tri(v[0], v[2], v[1], v[1], v[2], v[3]); } } B.ink('#fff4e2', CRUST); const t = P.map(p => B.put([p[0], y[1], p[1]])); B.tri(t[0], t[2], t[1]); B.ink('#c8303a', GLOSS).ball([0, .060, -.012], .012, 10); }],
  'cake-box': ['hang', (B, c) => { B.ink('#ece7dc', PAPER).box([0, -.200, 0], [.225, .165, .225], .004).ink(c || '#d98a96', PAPER).box([0, -.200, 0], [.227, .030, .227], .002).ink('#ece7dc', PAPER).tube([[-.06, -.118, 0], [-.045, -.03, 0], [.045, -.03, 0], [.06, -.118, 0]], .006, 7); }],
  'book-shut': ['cup', (B, c) => { B.ink(c || '#2f5d7c', PAPER).box([0, .030, 0], [.024, .210, .145], .002).ink('#f1ecdf', PAPER).box([0, .030, .003], [.019, .204, .145], .001).ink('#f1ecdf', PAPER).box([0, .072, -.004], [.0246, .040, .085], .001); }],
  'flower-stem': ['cup', (B, c) => { B.ink('#e9e4da', PAPER).tube([[0, -.15, 0], [0, .10, .01]], k => .012 + .026 * k, 12); B.ink('#3f7a3c', PAPER).tube([[0, -.18, 0], [0, .19, .012]], .003, 6); B.ink(c || '#c22b3c', CLOTH); for (let i = 0; i < 3; i++) B.lathe([[.004, .180 + i * .004], [.020 - i * .005, .198], [.022 - i * .005, .222 + i * .004]], 12); B.ball([0, .206, 0], [.012, .016, .012], 8); }],
  bouquet: ['cup', (B, c) => {
    B.ink('#e8ddc8', PAPER).sheet(26, 5, (u, v) => { const a = 2 * PI * u, r = .018 + .095 * v ** 1.3 + .008 * v * sin(a * 7); return [cos(a) * r, -.13 + .30 * v, sin(a) * r]; }, { round: true, flip: true }).ink('#c79aa0', CLOTH).lathe([[.026, -.052], [.030, -.040], [.026, -.028]], 14).ink('#4c7f45', PAPER).ball([0, .150, 0], [.092, .036, .092], 14);
    const F = [c || '#e58aa0', '#f6e7d4', '#d9667f', '#f3c9b4']; for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .024 * Math.sqrt(i); B.ink(F[i % 4], CLOTH).ball([cos(a) * r, .204 - r * r * 4, sin(a) * r], [.021, .018, .021], 9); }
  }],
  'flower-pot': ['cup', (B, c) => { B.ink('#b4683f', PAPER).lathe([[0, -.055], [.034, -.055], [.046, .020], [.050, .020], [.050, .034], [.044, .034], [.042, .022], [0, .022]], 20).ink('#4c7f45', PAPER); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .018 + .004 * i; B.ball([cos(a) * r, .055 + .010 * (i % 3), sin(a) * r], [.020, .010, .020], 7); } B.ink(c || '#e6b73a', CLOTH); for (let i = 0; i < 5; i++) { const a = i * 1.26; B.ball([cos(a) * .028, .090, sin(a) * .028], .013, 8); } }],
  // rental skis held upright with the soles together, and a snowboard on its tail: 1.60 m and 1.50 m, held at 0.95 m
  skis: ['cup', (B, c) => {
    const L = 1.60, y0 = -.93, wide = v => .036 + .010 * (2 * abs(v - .5)) ** 2, bend = v => .016 + .055 * max(0, v - .88) ** 1.6 * 16 + .004 * (1 - (2 * v - 1) ** 2);
    for (const s of [1, -1]) {
      for (const [k, col] of [[0, '#22252a'], [1, c || '#c8352c']]) B.ink(col, GLOSS).sheet(4, 16, (u, v) => { const w = wide(v) * (v > .95 ? Math.sqrt(max(0, 1 - ((v - .95) / .05) ** 2)) : 1); return [s * (bend(v) - .006 + k * .011), y0 + L * v, (u - .5) * 2 * w]; }, { flip: (s > 0) === !k });
      B.ink('#eceae4', PAPER).box([s * .0325, y0 + L * .74, 0], [.002, .20, .034], .0005).ink('#2b2e33', PLASTIC).box([s * .045, y0 + L * .55, 0], [.040, .075, .056], .008).box([s * .045, y0 + L * .38, 0], [.044, .095, .056], .008);
    }
  }],
  snowboard: ['cup', (B, c) => {
    const L = 1.50, y0 = -.92, end = .13, wide = v => { const e = min(v, 1 - v) * L; return (.124 + .020 * (2 * abs(v - .5)) ** 2) * (e < end ? Math.sqrt(max(0, 1 - ((end - e) / end) ** 2)) : 1); }, bend = v => .035 * max(0, 2 * abs(v - .5) - .74) ** 1.5 * 9;
    for (const k of [0, 1]) B.ink(k ? c || '#2c8f86' : '#22252a', GLOSS).sheet(6, 22, (u, v) => [bend(v) + k * .011, y0 + L * v, (u - .5) * 2 * wide(v)], { flip: !k });
    B.ink('#eceae4', PAPER).box([.012, y0 + L * .5, 0], [.002, .16, .11], .0005);
    for (const v of [.33, .67]) B.ink('#24262b', PLASTIC).box([.022, y0 + L * v, 0], [.018, .11, .21], .006).box([.075, y0 + L * v, -.075], [.11, .10, .016], .006).ink('#3b3f45', PLASTIC).tube([[.030, y0 + L * v, -.09], [.105, y0 + L * v, -.02], [.030, y0 + L * v, .09]], .010, 6);
  }],
  // ---- carried in. The colour lists what is inside: 'bottle:#3d86c6,snack-bag:#d8432f'
  'shop-basket': ['hang', (B, c, side) => {
    const out = side === 'L' ? .075 : -.075, W = .36, D = .24, y0 = -.41, y1 = -.23, red = '#2f6f8f';
    fill(B, c, (i, n) => [[(i % 3 - 1) * .105, y0 + .105 + .020 * (i & 1), out + (i < 3 ? -.045 : .050)], [0, sin(.8 + i), 0, cos(.8 + i)]], 6);
    B.at([0, 0, out]).ink(red, PLASTIC).box([0, y0, 0], [W * .86, .008, D * .86], .003);
    for (const [x, z, w, d] of [[0, 1, W, .006], [0, -1, W, .006], [1, 0, .006, D], [-1, 0, .006, D]]) for (let r = 0; r < 5; r++) { const y = y0 + .012 + r * .042, k = .86 + .14 * r / 4; slab(B, [x * W / 2 * k, y, z * D / 2 * k], [w * k, r === 4 ? .022 : .017, d * k]); }
    for (const x of [-1, 1]) for (let i = 0; i < 3; i++) slab(B, [x * W / 2 * .93, (y0 + y1) / 2, (i - 1) * .085], [.007, y1 - y0, .010]); for (const z of [-1, 1]) for (let i = 0; i < 5; i++) slab(B, [(i - 2) * .075, (y0 + y1) / 2, z * D / 2 * .93], [.010, y1 - y0, .007]);
    B.at().ink('#1f2326', PLASTIC).tube([[-W / 2 * .98, y1 + .004, out], [-.125, -.045, out * .4], [-.07, -.004, 0], [.07, -.004, 0], [.125, -.045, out * .4], [W / 2 * .98, y1 + .004, out]], .0055, 7);
  }],
  'bread-tray': ['both', (B, c) => { B.ink('#8f7350', PLASTIC).box([0, .010, .10], [.40, .010, .29], .005); for (const [x, z, w, d] of [[0, -.045, .40, .010], [0, .245, .40, .010], [.195, .10, .010, .29], [-.195, .10, .010, .29]]) slab(B, [x, .024, z], [w, .022, d]); B.ink('#f3efe4', PAPER).box([0, .0155, .10], [.36, .002, .25], .0005); fill(B, c, i => [[(i % 3 - 1) * .115, .058, .045 + .115 * (i / 3 | 0)], null], 6, 'cake-box'); }],
  'meal-tray': ['both', (B) => { // a food court tray: a plate, a bowl of soup, chopsticks
    B.ink('#7a4a34', PLASTIC).box([0, .010, .10], [.40, .010, .29], .005); for (const [x, z, w, d] of [[0, -.045, .40, .010], [0, .245, .40, .010], [.195, .10, .010, .29], [-.195, .10, .010, .29]]) slab(B, [x, .024, z], [w, .02, d]);
    B.at([-.065, .016, .11]).ink('#f4f2ec', GLOSS).lathe([[0, 0], [.060, 0], [.100, .014], [.098, .017], [0, .006]], 22); loaf(B, [-.010, .020, -.010], [.062, .018, .046], '#a8662a'); loaf(B, [.050, .018, .045], [.030, .022, .026], '#dfe5c2', 10);
    B.at([.110, .016, .15]).ink('#2b2624', GLOSS).lathe([[0, 0], [.034, 0], [.056, .046], [.053, .046], [.034, .030]], 20).ink('#c98a4a', GLOSS).lathe([[.047, .034], [0, .035]], 16); B.at().ink('#b9bdc0', METAL).box([.115, .018, .03], [.012, .004, .19], .001);
  }],
  // ---- at the till
  card: ['phone', (B, c) => { B.ink(c || '#27507e', GLOSS).box([0, 0, 0], [.054, .086, .0010], .0004).ink('#d6b765', METAL).box([-.004, .018, .0008], [.010, .012, .0006], .0002); }],
  pager: ['cup', (B, c) => { B.ink('#1d2024', PLASTIC).lathe([[0, -.014], [.042, -.014], [.046, -.008], [.046, .006], [.040, .013], [0, .014]], 24).ink(c || [1.5, .12, .06], GLOW); for (let i = 0; i < 8; i++) { const a = i * PI / 4; B.ball([cos(a) * .036, .0135, sin(a) * .036], .0042, 6); } }],
  scanner: ['grip', (B) => { B.ink('#2b2e33', PLASTIC).box([0, -.014, 0], [.028, .105, .034], .008).box([0, .060, .022], [.052, .040, .086], .010).ink([1.6, .08, .05], GLOW).box([0, .060, .066], [.034, .012, .002], .0005); }],
  cloth: ['cup', (B, c) => { B.ink(c || '#d9d3b8', CLOTH).box([0, -.030, .010], [.030, .050, .120], .010, q => [q[0] + .006 * sin(q[2] * 70), q[1] + .005 * sin(q[2] * 90 + q[0] * 80), q[2]]); }],
};
function fill(B, list, place, most, skip) {
  String(list || '').split(',').filter(Boolean).slice(-most).forEach((x, i, all) => { const [id, colour] = x.split(':'), g = GOODS[id]; if (!g || id === skip || g[0] === 'hang') return; const [o, q] = place(i, all.length); B.at(o, q); g[1](B, colour); B.at(); });
}

const pick = (list, name) => { let h = 0; for (let i = 0; i < name.length; i++) h = h * 31 + name.charCodeAt(i) >>> 0; return list[h % list.length]; };
const BRIGHT = ['#d8432f', '#e0a52c', '#3c8a55', '#3872b0', '#8a4c9c', '#d2693a'];
const RULES = [ // what a name on a shelf or a menu looks like: [pattern, shape, colour or null for one of BRIGHT, how it is used up]
  [/^사과 한 봉지$/, 'apple-bag', '#b62a16'], [/^쌀 10kg$/, 'rice-sack', '#e4ce98'], [/^계란 한 판/, 'egg-tray', '#deb574'],
  [/^볼펜$/, 'pen-pack', '#245781'], [/^생활용품 하나$/, 'storage-box', '#507989'],
  [/선물세트/, 'gift-box', '#8d2430'], [/컵라면/, 'cup-noodle', '#cf3a24', 'snack'], [/라면/, 'noodle-bag', null], [/즉석밥/, 'rice-bowl', '#3b78b8'], [/삼각김밥/, 'gimbap', null, 'snack'], [/도시락|샌드위치|팥빙수/, 'lunchbox', null],
  [/바나나 우유/, 'carton', '#f0cf57', 'sip'], [/커피 우유/, 'carton', '#9a6a43', 'sip'], [/^우유 1L$/, 'carton', '#4b8fce'], [/우유$/, 'carton', '#4b8fce', 'sip'], [/얼음컵/, 'cup-iced', null, 'sip'], [/탄산|맥주/, 'can', '#c23a35', 'sip'], [/드링크|비타민 음료/, 'drink', null, 'sip'], [/생수/, 'bottle', '#3d86c6', 'sip'], [/이온|음료|주스/, 'bottle', '#5aa7b8', 'sip'],
  [/아이스크림/, 'ice-bar', null, 'snack'], [/젤리|막대|사탕/, 'candy-bag', null, 'snack'], [/칩|과자|견과/, 'snack-bag', null, 'snack'],
  [/조각 케이크/, 'cake-plate', '#6b3a24'], [/케이크/, 'cake-box', '#d98a96'], [/바게트/, 'baguette', '#b8752f'], [/크루아상/, 'croissant', '#bd7a34', 'snack'], [/식빵|한 봉/, 'loaf-bag', '#c08039'], [/빵/, 'bun', '#b9742f', 'snack'],
  [/화분/, 'flower-pot', '#e6b73a'], [/꽃다발|바구니|한 단/, 'bouquet', null], [/송이/, 'flower-stem', null], [/안내서|책|소설|에세이|시집/, 'book-shut', null],
  [/볼펜/, 'flat-pack', '#407db5'], [/두부 한 모/, 'lunchbox', '#f1ecd7'], [/우산/, 'umbrella-closed', '#2b3a55'], [/핫팩|마스크|파스|밴드|봉투/, 'flat-pack', null], [/비타민/, 'med-box', '#e0862c'], [/약|소화제|진통제|소독/, 'med-box', null],
];
const SOFT = { 'med-box': ['#4f8fb8', '#5aa07a', '#c76a5a', '#7a78b8'], 'flat-pack': ['#dfe7ea', '#f0e2cf', '#d5e6d8'], 'book-shut': ['#2f5d7c', '#8c3b3a', '#46664a', '#c49a45', '#4a4766'], bouquet: ['#e58aa0', '#e8c15a', '#c9a3d8'], 'flower-stem': ['#c22b3c', '#e6b73a', '#d9667f'], lunchbox: ['#c9b48a', '#b7c49a'] };
// { id, colour, use }: the shape of one thing somebody bought. use: 'snack' or 'sip' when it is eaten or drunk from the hand.
export function goodOf(name) {
  for (const [re, id, colour, use] of RULES) if (re.test(name)) return { id, colour: colour || pick(SOFT[id] || BRIGHT, name), use: use || null };
  return { id: 'med-box', colour: pick(BRIGHT, name), use: null };
}
export const wearable = id => GOODS[id]?.[0] || (id === 'umbrella-closed' ? 'hang' : 'cup');
