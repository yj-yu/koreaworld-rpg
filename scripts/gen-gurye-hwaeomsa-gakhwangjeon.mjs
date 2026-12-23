// Gakhwangjeon Hall, Hwaeomsa, Gurye (National Treasure). Seven by five bays on
// both storeys, two-step brackets, double eaves and a hipped-gable roof.
// Published plan: lower columns 26.7 x 18.2 m and 4.2 m high, upper columns
// 24.2 x 15.9 m with heads 10.4 m above the floor, stone base 30.9 x 22.5 x 1 m,
// ridge 24 m, gables 12.5 m wide. The paint has almost gone: bare grey-brown timber.
import { BOTH, addBox, addStrut, column, finishModel, jitter, panel, shade, startModel, stoneBase, tiledRoof } from './lib/honam-kit.mjs';
import { beam, board, closeEaves, cluster, eaves, leaves, post, sides, skirtRoof, stairs } from './lib/storeyed-hall.mjs';

const b = startModel(702), id = 'gurye-hwaeomsa-gakhwangjeon';
const G = 1.5, F = 2.5;                          // real ground, floor
const wood = 0x716250, dark = 0x5c4a3b, old = 0x6f7360, wall = 0xc4b698;
const bracketHue = { arm: 0x7c6b56, tongue: 0x6d6a55, tip: 0xa3947a };
const eave = { hex: 0x6f6150, fly: 0x665747, tip: 0xa99a80, step: .85, r: .085 };

// Stone base: panels between posts under a projecting cap, over a foundation course.
addBox(b, -15.2, 15.2, 0, 1.4, -11, 11, 0x7d776c, 0, { top: false });
stoneBase(b, -15.3, 15.3, 1.38, F, -11.1, 11.1, { course: .9, block: 1.55, cap: .2, lip: .14, hex: 0x9d978a });
for (const { name, f } of sides(15.3, 11.1)) {
  if (name === 'front') stairs(b, f, { u: 0, w: 4, y0: G, y1: F, n: 6, tread: .32 });
  if (name === 'back') stairs(b, f, { u: 0, w: 3.2, y0: G, y1: F, n: 6, tread: .32 });
  if (name === 'left') stairs(b, f, { u: 6.9, w: 2.2, y0: G, y1: F, n: 6, tread: .32 });
  if (name === 'right') stairs(b, f, { u: -6.9, w: 2.2, y0: G, y1: F, n: 6, tread: .32 });
}

// Column lines. The end bays shrink on the upper storey, the inner bays line up.
const lines = (U, end, n) => { const m = 2 * (U - end) / (n - 2); return [-U, ...Array.from({ length: n - 1 }, (_, i) => -U + end + i * m), U]; };
const low = { X: 13.35, Z: 9.1, y0: F, y1: 6.7, end: 2.9, r: .34 }, up = { X: 12.1, Z: 7.95, y0: 9.9, y1: 12.9, end: 1.65, r: .31 };

for (const s of [low, up]) {
  const lower = s === low, H = s.y1;
  for (const { name, long, U, f } of sides(s.X, s.Z)) {
    const xs = lines(U, long ? s.end : s.end - (lower ? 0 : -.1), long ? 7 : 5), n = xs.length - 1;
    for (const x of xs.slice(0, n)) {              // each corner belongs to one side
      const [cx, , cz] = f(x, 0, 0);
      if (lower) column(b, cx, cz, F, H, s.r, { hex: jitter(b, wood, .1), footH: .2, sides: 8 });
      else post(b, cx, cz, s.y0 - .1, H, s.r, jitter(b, wood, .1));
    }
    // Head beam, lintel plate and bracket zone with plaster between clusters.
    beam(b, f, -U, U, H - .46, H, -.1, .15, wood);
    if (lower) for (let i = 0; i < n; i++) for (const k of BOTH) {
      const e = k < 0 ? xs[i] + s.r : xs[i + 1] - s.r;
      panel(b, f, Math.min(e, e - k * .7), Math.max(e, e - k * .7), H - .42, H - .05, .158, old);
    }
    beam(b, f, -U - .34, U + .34, H, H + .23, -.1, .3, dark, true);
    panel(b, f, -U, U, H + .23, H + (lower ? 2.27 : 1.82), .02, wall);
    const sets = [];
    for (let i = 0; i <= n; i++) {
      sets.push(xs[i]);
      const between = i === n ? 0 : i === 0 || i === n - 1 ? (lower ? 1 : 0) : 2;
      for (let k = 1; k <= between; k++) sets.push(xs[i] + (xs[i + 1] - xs[i]) * k / (between + 1));
    }
    for (const u of sets) cluster(b, f, u, H + .23, 1.12, { ...bracketHue, fine: lower });
    beam(b, f, -U - .8, U + .8, H + 1.16, H + 1.38, .54, .76, wood);
    // Openings: doors all along the front, latticed light windows upstairs.
    for (let i = 0; i < n; i++) {
      const a = xs[i] + s.r - .04, c = xs[i + 1] - s.r + .04, endBay = i === 0 || i === n - 1, mid = i === (n - 1) / 2;
      if (!lower) {
        panel(b, f, a, c, s.y0 - .1, s.y0 + .85, 0, shade(dark, 1.15));
        beam(b, f, a, c, s.y0 + .8, s.y0 + .95, 0, .1, wood, true);
        leaves(b, f, a, c, s.y0 + .95, H - .46, { n: endBay ? 1 : name === 'front' ? 3 : 2, solid: 0, grid: true, frame: dark, lath: 0x55463a, lit: name === 'front' && !endBay && i % 2 === 1, bars: 5, cell: .27 });
        continue;
      }
      const door = name === 'front' || (name === 'back' ? mid : i === (name === 'left' ? n - 1 : 0));
      if (door) {
        leaves(b, f, a + .06, c - .06, F + .2, 5.35, { n: endBay && long ? 2 : long ? 4 : 2, solid: .27, frame: wood, lath: 0x59483a, lit: name === 'front' && i % 2 === 1 });
        beam(b, f, a, c, F, F + .2, -.05, .14, dark, true);
        beam(b, f, a, c, 5.35, 5.52, -.05, .12, dark, true);
        leaves(b, f, a + .06, c - .06, 5.52, H - .46, { n: endBay ? 1 : 2, solid: 0, grid: true, frame: wood, lath: 0x59483a, bars: endBay ? 8 : 6, cell: .25 });
      } else {
        // Plastered wall framed in timber, with a small latticed window.
        panel(b, f, a, c, F, H - .4, -.02, jitter(b, wall, .05));
        for (const y of [F, F + 1.15, 5.35]) beam(b, f, a, c, y, y + .19, -.02, .1, wood, true);
        const m = (a + c) / 2, w = (c - a) * .27;
        leaves(b, f, m - w, m + w, F + 1.34, 5.35, { n: 2, solid: 0, frame: wood, lath: 0x59483a, bars: 5 });
      }
    }
    if (lower && name === 'front') for (const x of xs) {
      beam(b, f, x - .19, x + .19, F + .75, F + 3.55, s.r - .02, s.r + .05, 0x2f2a26);
      panel(b, f, x - .14, x + .14, F + .85, F + 3.45, s.r + .056, 0x3a352f);
    }
    if (!lower && name === 'front') board(b, f, 0, 4, H - .5, H + 1.33, .5, { field: 0x2a2623, rim: 0x6c5a47, lean: .42 });
  }
}

skirtRoof(b, { Xi: up.X, Zi: up.Z, run: 3.95, top: 9.85, eave: 7.62, lift: .5, pitch: .86, seg: 2, inset: 1.95, wallAt: 2.7, soffit: 0x5b4738, rafters: eave });
const X = 14.75, Z = 10.6, roof = tiledRoof(b, { X, Z, eave: 13.8, ridge: 19.45, gx: 12, zg: 6.25, lift: .62, sag: .34, pitch: .88, seg: 3, ridgeH: .75, ridgeW: .48, rollR: .12, gable: 0x6d5444 });
for (const { f, U, long } of sides(X, Z)) {
  const at = (u, k, y) => f(u, (long ? roof.high(u, Z - k) : roof.high(X - k, u)) + y, -k);
  eaves(b, at, U, { inset: 2.1, ...eave, step: 1.3, flat: true });
  closeEaves(b, at, U, 2.2, 2.65, .16, 0x5b4738);
}
// Hip rafters under the corners of both roofs.
for (const s of BOTH) for (const k of BOTH) {
  addStrut(b, [s * 13.5, 8.05, k * 9.25], [s * 15.85, 7.82, k * 11.7], .13, dark);
  addStrut(b, [s * 12.2, 14.2, k * 8.05], [s * 14.6, 14.12, k * 10.45], .13, dark);
}
await finishModel(b, id, { skirt: { boxes: [[-15.3, 15.3, -11.1, 11.1]], depth: 6, hex: 0x8f887c }, slack: .02 });
