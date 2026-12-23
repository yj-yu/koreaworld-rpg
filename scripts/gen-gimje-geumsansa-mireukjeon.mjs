// Mireukjeon Hall, Geumsansa, Gimje (National Treasure). Three storeys: five by
// four bays, five by four with narrowed end bays, then three by two. The outer
// column line steps in 1.668 m and 1.604 m (published survey table). Each storey
// has two-step brackets with one cluster between columns, double eaves, and thin
// props under the hip rafters. Ground plan, heights and paint are estimates.
import { BOTH, HUE, addBox, addPolyFrustum, addStrut, column, finishModel, jitter, panel, startModel, stoneBase, tiledRoof } from './lib/honam-kit.mjs';
import { beam, board, closeEaves, cluster, eaves, leaves, post, sides, skirtRoof, stairs } from './lib/storeyed-hall.mjs';

const b = startModel(1635), id = 'gimje-geumsansa-mireukjeon';
const G = 1.5, F = 2.4;                          // real ground, floor
const wood = 0x744c3d, dark = 0x55392e, green = 0x5f7868, ochre = 0xb39a63, wall = 0xc2ad82, blue = 0x55707a;
const bracketHue = { arm: 0x65806b, tongue: 0x8a5a45, tip: 0xbfae86 };
const eave = { hex: 0x64705c, fly: 0x74493a, tip: 0xb9a884, step: .66, r: .075 };

addBox(b, -9.2, 9.2, 0, 1.4, -7.85, 7.85, 0x77726a, 0, { top: false });
stoneBase(b, -9.3, 9.3, 1.38, F, -7.95, 7.95, { course: .36, block: 1.5, cap: .18, lip: .08, hex: 0x99948a });
for (const { name, f } of sides(9.3, 7.95)) if (name === 'front') stairs(b, f, { u: 0, w: 3.6, y0: G, y1: F, n: 5, tread: .32 });

const S1 = 1.668, S2 = 1.604, X = 7.72, Z = 6.37, X3 = X - S1 - S2, Z3 = Z - S1 - S2;
const row = (U, end, n) => [-U, ...Array.from({ length: n - 1 }, (_, i) => -U + end + i * 2 * (U - end) / (n - 2)), U];
const three = U => [-U, -U / 3, U / 3, U];
const storeys = [
  { X, Z, y0: F, y1: 6.35, r: .33, xs: row(X, S1 + S2, 5), zs: row(Z, S1 + S2, 4) },
  { X: X - S1, Z: Z - S1, y0: 9.3, y1: 10.95, r: .3, xs: row(X - S1, S2, 5), zs: row(Z - S1, S2, 4) },
  { X: X3, Z: Z3, y0: 13.6, y1: 15.05, r: .3, xs: three(X3), zs: [-Z3, 0, Z3] },
];
// Weathered wall painting: a framed field with worn halo and robe tones only.
const mural = (f, a, c, y0, y1, d) => {
  const m = (a + c) / 2, w = (c - a) / 2, h = y1 - y0, q = Math.min(w * .62, h * .36), side = (b.rng() - .5) * .3;
  panel(b, f, a, c, y0, y1, d, jitter(b, ochre, .08));
  panel(b, f, a + .1, c - .1, y0 + .1, y1 - .1, d + .008, jitter(b, wall, .08));
  const ring = Array.from({ length: 9 }, (_, k) => f(m + side + Math.cos(k * .7854) * q, y0 + h * .6 + Math.sin(k * .7854) * q, d + .016));
  for (let k = 0; k < 8; k += 2) b.pushQuad(0, f(m + side, y0 + h * .6, d + .016), ring[k], ring[k + 1], ring[k + 2], jitter(b, 0xada582, .05));
  const robe = b.rng() < .5 ? 0xa17e64 : 0x8f937d;
  if (h < 1) return;
  const hue = jitter(b, robe, .06), at = (k, t) => f(m + side + k * q, y0 + .12 + t * h, d + .024);
  for (const [lo, w0, hi, w1] of [[0, .62, .3, .42], [.3, .42, .47, .55], [.47, .55, .57, .16]])
    b.pushQuad(0, at(-w0, lo), at(w0, lo), at(w1, hi), at(-w1, hi), hue);
  const head = [[-.13, .57], [.13, .57], [.21, .64], [.13, .72], [-.13, .72], [-.21, .64]].map(v => at(...v));
  const skin = jitter(b, 0xb99f7c, .04);
  b.pushQuad(0, head[0], head[1], head[2], head[3], skin);
  b.pushQuad(0, head[0], head[3], head[4], head[5], skin);
};

storeys.forEach((s, level) => {
  const H = s.y1, h = level ? .98 : 1.08;
  for (const { name, long, U, f } of sides(s.X, s.Z)) {
    const xs = long ? s.xs : s.zs, n = xs.length - 1;
    for (const x of xs.slice(0, n)) {
      const [cx, , cz] = f(x, 0, 0);
      if (!level) {
        column(b, cx, cz, F, H, s.r, { hex: jitter(b, wood, .08), footH: .22, sides: 10, head: green });
      } else post(b, cx, cz, s.y0 - .15, H, s.r, jitter(b, wood, .08));
    }
    // Painted head beam: worn green field, red and ochre bands at both ends of a bay.
    beam(b, f, -U, U, H - .42, H, -.1, .15, green);
    for (let i = 0; i < n; i++) {
      const a = xs[i] + s.r, c = xs[i + 1] - s.r, w = c - a, e = Math.min(.3, w * .14);
      for (const [u0, u1, hex] of [[a, a + e, wood], [a + e, a + e * 1.4, ochre], [c - e, c, wood], [c - e * 1.4, c - e, ochre]]) panel(b, f, u0, u1, H - .39, H - .03, .158, hex);
      if (w > 1.6) panel(b, f, (a + c) / 2 - e, (a + c) / 2 + e, H - .39, H - .03, .158, blue);
    }
    beam(b, f, -U - .32, U + .32, H, H + .21, -.1, .28, dark, true);
    panel(b, f, -U, U, H + .21, H + [1.72, 1.6, 1.76][level], .02, jitter(b, wall, .04));
    const sets = xs.flatMap((x, i) => i < n && xs[i + 1] - x > 1.7 ? [x, (x + xs[i + 1]) / 2] : [x]);
    for (const u of sets) cluster(b, f, u, H + .21, h, { ...bracketHue, fine: level < 2, reach: .3 });
    // Seated figures are painted between clusters: keep only the faded colour field.
    for (let i = 1; i < sets.length; i++) if (sets[i] - sets[i - 1] > 1.1) {
      const m = (sets[i] + sets[i - 1]) / 2;
      panel(b, f, m - .2, m + .2, H + .3, H + .78, .03, i % 2 ? 0x8b5b47 : 0x6e8577);
    }
    beam(b, f, -U - .75, U + .75, H + .21 + h * .88, H + .21 + h * 1.04, .5, .7, wood);
    for (let i = 0; i < n; i++) {
      const a = xs[i] + s.r - .04, c = xs[i + 1] - s.r + .04, mid = i === (n - 1) / 2, front = name === 'front';
      if (level) {
        const lo = s.y0 + (level === 1 ? .1 : 0), narrow = c - a < 1.3;
        panel(b, f, a, c, lo - .3, lo + .28, 0, jitter(b, dark, .05));
        beam(b, f, a, c, lo + .2, lo + .32, 0, .1, wood, true);
        if (front || level === 1 && name === 'back') leaves(b, f, a, c, lo + .32, H - .42, { n: narrow ? 1 : 2, solid: 0, grid: true, cell: .2, bars: 6, frame: wood, lath: 0x5b4336, lit: front && mid });
        else mural(f, a, c, lo + .32, H - .42, .01);
        continue;
      }
      beam(b, f, a, c, F, F + .2, -.05, .14, dark, true);
      beam(b, f, a, c, 5.2, 5.38, -.05, .12, wood, true);
      if (front || !long && i === (name === 'left' ? n - 1 : 0) || name === 'back' && mid) {
        leaves(b, f, a + .05, c - .05, F + .2, 5.2, { n: front ? 4 : 2, solid: .27, frame: wood, lath: 0x5b4336, lit: front && i !== 0 && i !== n - 1, bars: front ? 5 : 8 });
        panel(b, f, a, c, 5.38, H - .42, .01, jitter(b, wall, .05));
      } else {
        // Plastered wall with timber rail, boarded foot and painted upper field.
        panel(b, f, a, c, F + .2, F + .95, 0, jitter(b, 0x86694f, .06));
        beam(b, f, a, c, F + .9, F + 1.06, -.02, .1, wood, true);
        mural(f, a, c, F + 1.06, 5.2, 0);
        panel(b, f, a, c, 5.38, H - .42, .01, jitter(b, wall, .05));
      }
    }
    // One board per storey, tilted out under the eaves, left unlettered.
    if (name === 'front') board(b, f, 0, [2.9, 2.5, 2.1][level], H - .32, H + [.95, .8, .72][level], .55, { field: 0x2a2725, rim: [0x7a5a45, 0x5f7466, 0x7a5a45][level], lean: .34 });
  }
});

// Roofs. Props stand on stones below and on the hips of the roof beneath above.
const roofs = [{ run: 4.05, top: 9.18, eave: 7.08, s: 1 }, { run: 3.75, top: 13.5, eave: 11.8, s: 2 }];
for (const { run, top, eave: low, s } of roofs) {
  const up = storeys[s];
  skirtRoof(b, { Xi: up.X, Zi: up.Z, run, top, eave: low, lift: .62, pitch: .7, seg: 2, inset: 1.75, wallAt: run - (s === 1 ? S1 : S2), soffit: 0x4f3b30, rafters: eave });
}
const RX = X3 + 2.2, RZ = Z3 + 2.2;
const roof = tiledRoof(b, { X: RX, Z: RZ, eave: 15.65, ridge: 19.55, gx: X3 + .55, zg: 3, lift: .62, sag: .34, pitch: .7, seg: 3, ridgeH: .58, ridgeW: .4, rollR: .1, gable: 0x7a4b3b });
for (const { f, U, long } of sides(RX, RZ)) {
  const at = (u, k, y) => f(u, (long ? roof.high(u, RZ - k) : roof.high(RX - k, u)) + y, -k), inner = Math.min(RZ * .3, 2.2);
  eaves(b, at, U, { inset: 1.6, ...eave, flat: true });
  closeEaves(b, at, U, inner, 2.2, .16, 0x4f3b30);
}
const corner = (x, z, y, x1, z1, y1) => { for (const s of BOTH) for (const k of BOTH) addStrut(b, [s * x, y, k * z], [s * x1, y1, k * z1], .12, dark); };
corner(X + .2, Z + .2, 7.75, X + 2.2, Z + 2.2, 7.42);
corner(X - S1 + .2, Z - S1 + .2, 12.38, X - S1 + 1.95, Z - S1 + 1.95, 12.16);
corner(X3 + .2, Z3 + .2, 16.25, X3 + 2, Z3 + 2, 16);
for (const s of BOTH) for (const k of BOTH) {
  const o = 1.75, foot = X + o;
  addPolyFrustum(b, { cx: s * foot, cz: k * (Z + o), y0: G - .3, y1: G + .75, r0: .22, r1: .17, sides: 8, hex: HUE.granite });
  post(b, s * foot, k * (Z + o), G + .7, 7.4, .1, wood);
  post(b, s * (X - S1 + 1.55), k * (Z - S1 + 1.55), 8.1, 12.15, .085, wood, 6);
  post(b, s * (X3 + 1.5), k * (Z3 + 1.5), 12.5, 16, .08, wood, 6);
}
await finishModel(b, id, { skirt: { boxes: [[-9.3, 9.3, -7.95, 7.95]], depth: 2, hex: 0x8f887c } });
