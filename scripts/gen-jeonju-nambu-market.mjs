// Jeonju Nambu Market as it is seen from the air: a grid of arcades over the lanes between
// low market blocks. The lane from the north gate lies under a long blue ribbed gable roof,
// the others under cream vaults with blue flat roofs on both sides, and dark hipped lanterns
// stand on the crossings. The north gate follows a published photo: a white board with five
// colour stripes, green lattice panels with yellow fans above it, clothes racks and striped
// awnings below, green light under the roof. World axes, x east, z south. Mapped market blocks
// stay. Heights, shops, goods and the plain boards at the other mouths are estimates.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2011, [.74, .6, .4]), id = 'jeonju-nambu-market', G = 5.4;
const blue = 0x5d82ab, blueLo = 0x4a6c98, cream = 0xc6bba2, dark = 0x3f434c, steel = 0x7a7f80, teal = 0x3f8f7c, tealLit = 0x6fae98, post = 0x8d8574, soffit = 0x9aa3a0;
// Lanes in stretches of about 7 m: ground at each station and the free width to the mapped
// blocks (l, r), in metres from the pivot. Where the map leaves a narrow gap the roof lies
// over the low block beside it. w: widest reach of the roof to the two sides.
const LANES = [
  { a: [-3.6,-11.7], b: [7.7,27.3], g: [-0.17,0,0,-0.15,-0.54,-0.92,-1.15], l: [6.3,6.2,6.1,6.1,6,5.9], r: [7.3,6.2,6.1,6,5.9,5.9] },
  { a: [-50,47.8], b: [3.9,33], g: [-2.82,-2.72,-2.6,-2.48,-2.36,-2.22,-1.96,-1.58,-1.26], l: [4.5,4.7,4.9,5.1,5.3,5.4,5.6,5.8], r: [5.3,5.2,5.1,5,4.9,4.8,4.7,4.6] },
  { a: [13,28.9], b: [52.7,17], g: [-1.41,-1.79,-2,-1.96,-1.74,-1.33,-0.94], l: [0.5,0.5,0.5,0.5,0.5,0.5], r: [0.5,0.5,0.5,0.5,0.5,0.5] },
  { a: [8.4,37.4], b: [16.3,70.6], g: [-1.43,-1.68,-1.98,-2.24,-2.41,-2.67], l: [2.8,3.1,3.4,3.7,4.1], r: [3.7,3.5,3.2,3,2.8] },
  { a: [19.4,79.8], b: [27,106.2], g: [-3.06,-3.43,-3.77,-4.19,-4.62], l: [3.7,3.8,3.8,3.8], r: [3.3,3.4,3.5,3.6] },
  { a: [-62.7,11], b: [-55.6,42], g: [-2,-2.02,-2.11,-2.18,-2.32,-2.55], l: [0.5,0.5,0.5,0.5,0.5], r: [0.5,0.5,0.5,1.6,1.2] },
  { a: [-50.6,51.6], b: [-45,70], g: [-2.91,-3,-3.05,-3.29], l: [0.5,0.5,0.5], r: [0.5,0.5,0.5] },
  { a: [23,76.8], b: [66.3,64], g: [-2.78,-2.58,-2.31,-1.81,-1.23,-0.69,-0.21], l: [4.5,4.5,4.5,4.4,4.4,4.4], r: [4,3.9,3.9,3.8,3.8,3.6] },
  { a: [58.4,22.5], b: [69.7,58], g: [-0.6,-0.44,-0.3,-0.21,-0.12,-0.03], l: [9,9,9,6.4,6.5], r: [4.6,4.8,5,5.2,5.3] },
  { a: [72.8,66.5], b: [81.8,98], g: [-0.08,-0.22,-0.34,-0.58,-0.91,-1.24], l: [0.5,0.5,0.5,0.5,4.6], r: [0.5,0.5,0.5,0.5,0.5] },
  { a: [75.5,61.7], b: [100,54], g: [0,-0.1,-0.34,-0.73,-0.95], l: [1.4,1.5,1.6,1.7], r: [3.5,3.5,3.4,3.4] },
];
const reach = [[6, 6], [4.8, 4.8], [4.4, 4.5], [4.2, 4.4], [4, 4.2], [4.2, 3.4], [4.2, 3.3], [4.2, 4.4], [5, 4.8], [4, 4.2], [4.2, 3.2]];
const along = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l; return { l, f: (u, y, d = 0) => [p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d] }; };
const coll = [], solid = (pts, h) => coll.push({ pts: pts.map(v => [+v[0].toFixed(2), +v[2].toFixed(2)]), h: +(h - G).toFixed(2) });

// Clothes on a rail: a row of hanging coats, seen from both sides.
function rack(f, u0, u1, y, d) {
  const n = Math.round((u1 - u0) / .16), w = (u1 - u0) / n, hues = [0x3c4350, 0x5b4038, 0x6d6f73, 0x74505a, 0x8a7f6c, 0x40565e, 0x2f3338, 0x7a3a34];
  for (const u of [u0, u1]) addStrut(b, f(u, y, d), f(u, y + 1.5, d), .025, steel); addStrut(b, f(u0, y + 1.48, d), f(u1, y + 1.48, d), .02, steel);
  for (let i = 0; i < n; i++) { const a = u0 + i * w + .015, c = a + w * .8, h = y + .28 + b.rng() * .3, hex = jitter(b, hues[Math.floor(b.rng() * 8)], .15); addQuad(b, f(a, h, d + .24), f(c, h, d + .24), f(c, y + 1.42, d + .06), f(a, y + 1.42, d + .06), hex); if (i % 2) addQuad(b, f(c, h, d - .24), f(c, h, d + .24), f(c, y + 1.4, d + .06), f(c, y + 1.4, d - .06), shade(hex, .8)); }
}
function awning(f, u0, u1, y, d0, d1, c0, c1) { const n = Math.round((u1 - u0) / .5), w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const a = u0 + i * w, c = a + w, hex = i % 2 ? c0 : c1; addQuad(b, f(a, y - .5, d1), f(c, y - .5, d1), f(c, y, d0), f(a, y, d0), hex); panel(b, f, a, c, y - .72, y - .5, d1, shade(hex, .85)); } addQuad(b, f(u0, y - .02, d0), f(u1, y - .02, d0), f(u1, y - .53, d1), f(u0, y - .53, d1), shade(c0, .7)); }
const WORDS = [['의류', 9, 0x35607a], ['잡화', 3, 0x8a6a35], ['국밥', 4, 0x8d4a3a], ['채소', 1, 0x4f7048], ['건어물', 2, 0x4d6a78], ['반찬', 3, 0x9a7b3c], ['과일', 0, 0xa8543a], ['그릇', 3, 0x5d6470]];
let no = 0;
// One shop at the wall line, its counter towards the lane; t(v, y, d) faces the lane.
function shop(t, s, base, deep, y1, wide) {
  const [name, kind, hex] = WORDS[no++ % 8], rich = no % 2 === 1, a0 = .25, a1 = s - .25;
  panel(b, t, a0, a1, base - .5, base + 2.7, .02, rich ? 0xa9977a : [0x8d8574, 0x6f7a7c][no % 4 >> 1], no % 4 !== 2 ? GLOW : 0);
  panel(b, t, 0, s, base + 2.7, y1, .05, 0xa39b8a); for (const c of [0, s]) bar(b, t, c - .14, c + .14, base - .5, y1, 0, .16, 0x8b8070);
  bar(b, t, a0, a1, base + 2.85, base + 3.6, .05, .24, hex, rich ? GLOW : 0);
  if (rich) signText(b, t, name, s / 2, base + 3, .46, { d: .26, bucket: GLOW, gap: .4 });
  if (wide) awning(t, a0, a1, base + 2.78, .1, 1.35, [0x3f6f68, 0x8a4c40, 0x44607f][no % 3], 0xb9b19c);
  if (kind === 9) { rack(t, a0 + .2, a1 - .2, base, deep - .3); } else {
    bar(b, t, a0 + .15, a1 - .15, base - .5, base + .7, .4, deep, [0x86704f, 0x79858a, 0x6d6256][no % 3]);
    const n = rich ? 6 : 4, w = (a1 - a0 - .3) / n; for (let i = 0; i < n; i++) { const u = a0 + .15 + (i + .5) * w, h = [[0xb9681f, 0x923b2c, 0xb89a55], [0x7f9455, 0x8d3a2b, 0xb8b496], [0x8d989d, 0xa58a5f, 0x6f7f86], [0x5e7488, 0xc9b98f, 0x9a5241], [0x9b6a52, 0x2f3234, 0xb7a98c]][kind][i % 3];
      if (rich) { const p = t(u, 0, (.4 + deep) / 2); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: base + .7, y1: base + 1.02, r0: w * .48, r1: w * .2, sides: 6, hex: jitter(b, h, .12) }); }
      else addQuad(b, t(u - w * .46, base + .74, deep - .05), t(u + w * .46, base + .74, deep - .05), t(u + w * .46, base + 1.05, .5), t(u - w * .46, base + 1.05, .5), jitter(b, h, .15)); }
  }
  solid([t(a0, 0, 0), t(a1, 0, 0), t(a1, 0, deep), t(a0, 0, deep)], base + 1);
}

LANES.forEach((o, j) => {
  const { f, l } = along(o.a, o.b), n = o.l.length, s = l / n, main = j === 0, R = 2.15, lift = main ? 5.6 : 5.3;
  const E = o.g.map((_, i) => { let t = 0, c = 0; for (let k = -2; k <= 2; k++) if (o.g[i + k] !== undefined) { t += o.g[i + k]; c++; } return G + lift + Math.max(t / c, o.g[i] - .3); });
  for (let i = 0; i < n; i++) {
    const u = i * s, e = u + s, Y = E[i], Z = E[i + 1], g = G + o.g[i], base = Math.max(g, G + o.g[i + 1]) + .04;
    const free = [o.l[i], o.r[i]], out = BOTH.map((q, k) => free[k] < 1.8 ? reach[j][k] : Math.min(reach[j][k], free[k] - .04));
    BOTH.forEach((q, k) => {
      const quad = (pts, hex, bucket) => addQuad(b, ...(q > 0 ? pts : pts.reverse()), hex, bucket), x1 = q * out[k], H = main ? 2.5 : 0;
      if (main) { // ribbed blue gable, green light panels and rafters under it
        for (let v = 0; v < 2; v++) { const p = v / 2, r = (v + 1) / 2, y = t => H * (1 - t); quad([f(u, Y + y(r), x1 * r), f(e, Z + y(r), x1 * r), f(e, Z + y(p), x1 * p), f(u, Y + y(p), x1 * p)], jitter(b, v ? blue : 0x6a8fb6, .06));
          quad([f(u, Y + y(p) - .14, x1 * p), f(e, Z + y(p) - .14, x1 * p), f(e, Z + y(r) - .14, x1 * r), f(u, Y + y(r) - .14, x1 * r)], v ? soffit : tealLit, v ? 0 : GLOW); }
        for (const p of [.25, .5, .75]) { const y = H * (1 - p), h = .1; quad([f(u, Y + y, x1 * p + q * .09), f(e, Z + y, x1 * p + q * .09), f(e, Z + y + h, x1 * p), f(u, Y + y + h, x1 * p)], 0x86a5c4); }
        for (const v of [u + .1, u + s / 2]) { const t = (v - u) / s, y = Y + (Z - Y) * t; addStrut(b, f(v, y + H - .25, 0), f(v, y - .15, x1), .08, 0x59605f); if (v < u + 1) addStrut(b, f(v, y - .2, 0), f(v, y - .2, x1), .06, 0x59605f); }
        quad([f(u, Y - .5, x1), f(e, Z - .5, x1), f(e, Z + .02, x1), f(u, Y + .02, x1)], 0x7e98b4);
      } else {
        const x0 = q * (R - .1), deep = k ^ (j % 2) ? blue : blueLo;
        quad([f(u, Y + .1, x1), f(e, Z + .1, x1), f(e, Z + .4, x0), f(u, Y + .4, x0)], jitter(b, deep, .07));
        quad([f(u, Y - .3, x0), f(e, Z - .3, x0), f(e, Z - .3, x1), f(u, Y - .3, x1)], soffit);
        quad([f(e, Z - .3, x0), f(u, Y - .3, x0), f(u, Y + .64, x0), f(e, Z + .64, x0)], 0xb3ab96); quad([f(u, Y - .3, x1), f(e, Z - .3, x1), f(e, Z + .1, x1), f(u, Y + .1, x1)], 0x7e98b4);
      }
      if (main || i % 2 === 0) { const p = f(u + .12, 0, q * Math.min(3.1, out[k] - .15)); addBox(b, p[0] - .12, p[0] + .12, g - .5, Y - .1, p[2] - .12, p[2] + .12, post, 0, { top: false }); if (main) addStrut(b, [p[0], Y - 1.1, p[2]], f(u + .12, Y - .2, q * 1.6), .05, steel); }
      // Shops stand against the block where the lane is wide enough.
      if (free[k] < 4.6 || free[k] > 7.5 || !main && i % 2) return;
      const t = (v, y, d) => f(q > 0 ? e - v : u + v, y, q * (Math.min(free[k], out[k] + .6) - .1 - d));
      shop(t, s, base, Math.min(1.6, free[k] - 3.25), main ? Y - .35 : base + 3.7, main);
    });
    if (main) continue;
    const S = 5, A = Array.from({ length: S + 1 }, (_, k) => { const a = Math.PI * k / S; return [-Math.cos(a), Math.sin(a)]; }), P = (q, v, y, r) => f(v, y + .4 + q[1] * r * .72, q[0] * r);
    for (let k = 0; k < S; k++) { addQuad(b, P(A[k + 1], u, Y, R + .05), P(A[k + 1], e, Z, R - .05), P(A[k], e, Z, R - .05), P(A[k], u, Y, R + .05), jitter(b, k === 0 || k === 4 ? shade(cream, .86) : cream, .05)); }
    for (let k = 0; k < 3; k++) { const v = [[-.92, .3], [-.5, .84], [.5, .84], [.92, .3]]; addQuad(b, P(v[k], u, Y, R - .1), P(v[k], e, Z, R - .1), P(v[k + 1], e, Z, R - .1), P(v[k + 1], u, Y, R - .1), jitter(b, 0xd0c7b0, .03), k === 1 && i % 2 ? GLOW : 0); }
    addStrut(b, f(u + .1, Y - .1, -R), f(u + .1, Y - .1, R), .05, steel);
    if (i % 3 === 1) { const y = Y - .85, x = (u + e) / 2; for (const [t, m] of [[(v, h, d) => f(x + d, h, -v), 1], [(v, h, d) => f(x - d, h, v), 0]]) panel(b, t, -.9, .9, y, y + .5, .03, [0x4d7f94, 0xa9803c, 0x8a4c40][(i + j) % 3], m ? GLOW : 0); }
  }
});

// Lanterns on the crossings: glazed band under a dark hipped roof with a short ridge.
const TURN = Math.atan2(11.8, 40.9);
for (const [x, z, g, w] of [[8.2, 32.4, -1.2, 4.9], [-52.8, 47, -2.8, 4.7], [57, 18.6, -.8, 4.8], [18.4, 75.2, -2.6, 4.8], [71.2, 62.4, 0, 4.8]]) {
  const c = Math.cos(TURN), s = Math.sin(TURN), y0 = G + g + 5, y1 = y0 + 2.6, y2 = y1 + 2.2;
  const Q = (a, y, d) => [x + a * c + d * s, y, z - a * s + d * c];
  for (let k = 0; k < 4; k++) { // side k, u along it, o outwards
    const F = (u, y, o) => [() => Q(u, y, o), () => Q(o, y, -u), () => Q(-u, y, -o), () => Q(-o, y, u)][k]();
    panel(b, F, -w, w, y0 + 1.5, y1, w - .25, 0x59687a); for (let i = 0; i <= 4; i++) panel(b, F, -w + .1 + i * (2 * w - .3) / 4, -w + .2 + i * (2 * w - .3) / 4, y0 + 1.5, y1, w - .23, 0x9aa1a6);
    for (let i = 0; i < 2; i++) { const p = i / 2, q = (i + 1) / 2, W = t => (w + .35) * (1 - t) + .8 * t, H = t => y1 + (y2 - y1) * t; addQuad(b, F(-W(p), H(p), W(p)), F(W(p), H(p), W(p)), F(W(q), H(q), W(q)), F(-W(q), H(q), W(q)), jitter(b, i ? 0x4a4e58 : dark, .06)); }
    for (const m of BOTH) addStrut(b, F(m * (w + .35), y1 + .04, w + .35), F(m * .8, y2 + .04, .8), .08, 0x757b84); addStrut(b, F(0, y1 + .05, w + .35), F(0, y2 + .04, .8), .05, 0x676c75);
    addQuad(b, F(w, y1 - .02, w), F(-w, y1 - .02, w), F(-.8, y2 - .25, .8), F(.8, y2 - .25, .8), 0xb9c0ba, k % 2 ? GLOW : 0);
  }
  addQuad(b, Q(-.8, y2, .8), Q(.8, y2, .8), Q(.8, y2, -.8), Q(-.8, y2, -.8), 0x5a5f69);
  for (const m of BOTH) for (const n of BOTH) { const p = Q(m * (w - .3), 0, n * (w - .3)); addBox(b, p[0] - .15, p[0] + .15, G + g - .8, y0 + 2, p[2] - .15, p[2] + .15, post, 0, { top: false }); }
}

// North gate, from the photo.
{
  const { f: A } = along(LANES[0].a, LANES[0].b), y = G - .2, F = (u, h, d = 0) => A(-d - .25, y + h, u * 1), f = (u, h, d) => F(u, h, d);
  const back = (u, h, d = 0) => A(d + .15, y + h, -u);
  for (const s of BOTH) { bar(b, f, s * 4.2 - .2, s * 4.2 + .2, -.6, 9.2, -.4, 0, 0xa39c8c); bar(b, f, s * 4.75 - .06, s * 4.75 + .06, -.6, 9, -.4, -.2, 0x8d9394); for (const h of [4.9, 7]) bar(b, f, s > 0 ? 4.4 : -4.75, s > 0 ? 4.75 : -4.4, h, h + .1, -.35, -.22, 0x8d9394); panel(b, f, s * 4.2 - .17, s * 4.2 + .17, 1.6, 3.6, .02, s > 0 ? 0x2f6f62 : 0x35607a); solid([f(s * 4.2 - .2, 0, 0), f(s * 4.2 + .2, 0, 0), f(s * 4.2 + .2, 0, -.4), f(s * 4.2 - .2, 0, -.4)], y + 5); }
  bar(b, f, -4.3, 4.3, 4.45, 6.35, -.1, .22, 0xd8d6cd, GLOW); bar(b, f, -4.4, 4.4, 6.35, 6.6, -.3, .12, 0x8b8272); panel(b, back, -4.3, 4.3, 4.45, 6.6, 0, 0xa8a497);
  for (const s of BOTH) [0x34538f, 0xb03a2e, 0xc79a33, 0x2f3338].forEach((h, i) => panel(b, f, s * (4.18 - i * .16) - .08, s * (4.18 - i * .16) + .08, 4.5, 6.3, .235, h));
  signText(b, f, '전주남부시장', 0, 5.2, .92, { d: .24, hex: 0x37322e, w: .15, gap: .1 }); signText(b, f, '북문', 0, 4.68, .32, { d: .24, hex: 0x37322e, w: .06 }); signText(b, back, '남부시장', 0, 5.1, .9, { d: .02, hex: 0x37322e, w: .13 });
  for (const s of BOTH) { // lattice panel with a fan
    const c = s * 2.1, w = 1.92, h0 = 6.75, h1 = 8.9; panel(b, f, c - w, c + w, h0, h1, -.05, teal, GLOW); panel(b, back, -c - w, -c + w, h0, h1, 0, teal); for (const [a, q, e, r] of [[-w, -w + .1, h0, h1], [w - .1, w, h0, h1], [-w, w, h0, h0 + .1], [-w, w, h1 - .1, h1]]) bar(b, f, c + a, c + q, e, r, -.05, .1, 0x7a5a48);
    for (let i = 1; i < 10; i++) panel(b, f, c - w + i * w / 5 - .02, c - w + i * w / 5 + .02, h0 + (i % 2 ? .1 : .5), h1 - (i % 3 ? .1 : .5), .01, 0xc9cfc6); for (let i = 1; i < 6; i++) panel(b, f, c - w + (i % 2 ? .1 : .6), c + w - (i % 2 ? .1 : .6), h0 + i * .36 - .02, h0 + i * .36 + .02, .015, 0xc9cfc6);
    const P = (r, a) => f(c + Math.cos(a) * r, h0 + .42 + Math.sin(a) * r, .05); for (let i = 0; i < 9; i++) { const a = Math.PI * i / 9 + .02, e = Math.PI * (i + 1) / 9 - .02; addQuad(b, P(1.32, a), P(1.32, e), P(.8, e), P(.8, a), jitter(b, 0xc99a24, .06)); if (i) addTri(b, P(.12, a), P(.8, a - .02), P(.8, a + .02), 0x5a4632); }
  }
  // Awnings and racks before the shops beside the mouth.
  rack(f, -6.7, -4.6, .05, .6); rack(f, 4.6, 6.4, .05, .6); 
}
// Plain boards at the other mouths.
for (const [j, end, text] of [[4, 1, '남부시장'], [10, 1, '남부시장'], [5, 0, '남부시장'], [9, 1, '청년몰']]) {
  const o = LANES[j], { f: A, l } = along(o.a, o.b), g = G + (end ? o.g.at(-1) : o.g[0]), f = end ? (u, y, d = 0) => A(l + d, g + y, -u) : (u, y, d = 0) => A(-d, g + y, u);
  bar(b, f, -2.1, 2.1, 4.3, 5.4, .02, .22, 0xd8d6cd, GLOW); signText(b, f, text, 0, 4.5, .68, { d: .235, hex: 0x37322e, w: .1 }); bar(b, f, -2.1, 2.1, 5.4, 5.55, 0, .3, 0x34538f);
}
{ const p = LANES[4].b; addBox(b, p[0] - .4, p[0] + .4, 0, G - 5.1, p[1] - .4, p[1] + .4, post); }
if (process.env.COLL) (await import('node:fs')).writeFileSync(process.env.COLL, JSON.stringify(coll));
await finishModel(b, id, { quantum: .004, fine: 1, indoors: 14 });
