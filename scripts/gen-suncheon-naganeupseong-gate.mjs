// Ssangcheongnu, the south gate of Naganeupseong (Historic Site). The Academy
// of Korean Studies records a wall 3 to 5 m high, two-storey east and south
// gate towers with hipped-gable roofs, a square barbican of large stones, and
// flat parapets with gun loops at the gates only. Plan sizes, bay widths and
// the barbican opening are fitted to the satellite view: a 16 m roof, a barbican
// 12 m wide set to the left of the gate and open to the right. Ground is y = 1.5
// at the pivot and rises about 5 cm a metre towards the village.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addQuad, addTri, bar, brackets, column, finishModel, jitter, paintedBeam, panel, shade, startModel, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(302), id = 'suncheon-naganeupseong-gate';
const G = 1.5, W = 5.4, stone = 0x958c7d, wood = 0x7a4433, old = 0x4f7263, plank = 0x5f4231;
const R = (lo, hi) => lo + (hi - lo) * b.rng();

// Fitted fieldstone: uneven courses of split stones, each slightly domed.
function masonry(f, u0, u1, y0, y1, size = .56) {
  const block = (u, y, w, h) => {
    const j = () => R(.006, .02 + Math.min(w, h) * .09);
    const p = [f(u + j(), y + j(), 0), f(u + w - j(), y + j(), 0), f(u + w - j(), y + h - j(), 0), f(u + j(), y + h - j(), 0)];
    const m = f(u + w * R(.25, .75), y + h * R(.3, .75), R(.012, .042));
    const hex = shade([stone, stone, stone, 0x7c7468, 0xa3967f, 0x8c8a82][Math.floor(b.rng() * 6)], R(.82, 1.13));
    for (let k = 0; k < 4; k++) addTri(b, p[k], p[(k + 1) % 4], m, hex);
  };
  for (let y = y0; y < y1 - .05;) {
    let h = R(size * .62, size * 1.3) * (1 - .3 * (y - y0) / (y1 - y0));
    if (y1 - y - h < size * .5) h = y1 - y;
    for (let u = u0; u < u1 - .05;) {
      let w = R(size * .7, size * 2.2);
      if (u1 - u - w < size * .7) w = u1 - u;
      if (h > size * .75 && b.rng() < .2) { const c = h * R(.4, .6); block(u, y, w, c); block(u, y + c, w, h - c); } else block(u, y, w, h);
      u += w;
    }
    y += h;
  }
}
// A wall block: dark core, stone faces on the listed sides, earth and slab top.
function wall(x0, x1, z0, z1, faces, size) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, c = .05;
  addBox(b, x0 + c, x1 - c, 0, W - .02, z0 + c, z1 - c, 0x4d483f);
  for (const s of faces) { const z = s === 'front' || s === 'back'; masonry(wallFrame(s, z ? hz : hx, cx, cz), z ? -hx : -hz, z ? hx : hz, 1.2, W, size); }
  addQuad(b, [x0, W, z1], [x1, W, z1], [x1, W, z0], [x0, W, z0], 0x857d6a);
}
// Flat parapet with a sloping gun loop between two level ones.
function parapet(f, u0, u1, y = W) {
  const n = Math.max(1, Math.round((u1 - u0) / 2.5)), w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + (i ? .16 : 0), c = u0 + (i + 1) * w - (i < n - 1 ? .16 : 0);
    bar(b, f, a, c, y, y + 1.02, -.62, 0, 0x5b554a);
    masonry(f, a, c, y, y + 1.02, .62);
    addQuad(b, f(c, y, -.63), f(a, y, -.63), f(a, y + 1.02, -.63), f(c, y + 1.02, -.63), jitter(b, stone, .06));
    bar(b, f, a - .04, c + .04, y + 1.02, y + 1.14, -.72, .1, jitter(b, 0xa39a89, .06));
    for (const k of [.22, .5, .78]) panel(b, f, a + (c - a) * k - .1, a + (c - a) * k + .1, y + .36 - (k === .5 ? .08 : 0), y + .62, .1, 0x26231f);
  }
}
const Z0 = -8, Z1 = -3.4, gap = 5.2, end = 18, arm = 10, tip = 2.2;   // main wall band, half opening, wall ends, barbican
wall(-end, -gap, Z0, Z1, ['front', 'back', 'left', 'right'], .95);
wall(gap, end, Z0, Z1, ['front', 'back', 'left', 'right'], .95);
wall(-arm, -arm + 3.4, Z1, 6.4, ['left', 'right'], 1.05);
wall(-arm, tip, 6.4, 10.4, ['front', 'left', 'back', 'right'], 1.05);
wall(tip - 1.7, tip, 2.6, 6.4, ['front', 'left', 'back', 'right'], 1.05);
parapet(wallFrame('front', 10.4), -arm, tip);
parapet(wallFrame('left', arm), Z1, 10.4);
parapet(wallFrame('right', tip), -10.4 + .7, -2.6);
parapet(wallFrame('front', Z1), -end, -arm);
parapet(wallFrame('front', Z1), gap, end);
// Stairs to the wall walk on the village side.
for (const s of BOTH) for (let i = 0; i < 13; i++) {
  const x = s * (7.1 + i * .36), y = G + (i + 1) * .3;
  addBox(b, Math.min(x, x + s * .38), Math.max(x, x + s * .38), 0, y - .16, -9.62, Z0 + .04, 0x57524a);
  addBox(b, Math.min(x, x + s * .38), Math.max(x, x + s * .38), y - .16, y, -9.72, Z0 + .04, jitter(b, 0xa0978a, .1));
  masonry(wallFrame('back', 9.66), Math.min(-x, -x - s * .36), Math.max(-x, -x - s * .36), 1.3, y - .16, 1.3);
}
for (const s of BOTH) addBox(b, Math.min(s * 11.78, s * 13.4), Math.max(s * 11.78, s * 13.4), 0, W - .02, -9.62, Z0 + .04, 0x57524a);
for (const s of BOTH) addBox(b, Math.min(s * 11.78, s * 13.4), Math.max(s * 11.78, s * 13.4), W - .14, W + .01, -9.72, Z0 + .04, 0xa0978a);
for (const s of BOTH) masonry(wallFrame('back', 9.66), Math.min(-s * 11.78, -s * 13.4), Math.max(-s * 11.78, -s * 13.4), 1.3, W, .6);
// Worn slab path through the gate.
for (let i = 0; i < 13; i++) for (const k of BOTH) {
  const x = k * .74 + R(-.08, .08), z = -9.4 + i * 1.02 + R(-.1, .1);
  addBox(b, x - R(.6, .7), x + R(.6, .7), G - .3 - z * .053, G + .045 - z * .053, z - .43, z + .43, jitter(b, 0x9c9384, .1));
}

// Two-storey gate tower standing in the open passage.
const cz = -5.7, xs = [-4.65, -1.95, 1.95, 4.65], zs = [-2.75, 0, 2.75], g = G + .3, F = 5.42, H = 7.5;
for (const x of xs) for (const z of zs) {
  column(b, x, cz + z, g, F - .3, .23, { hex: wood, footH: .34, sides: 8 });
  if (z || Math.abs(x) > 3) column(b, x, cz + z, F + .04, H, .18, { hex: wood, foot: wood, footH: .04, sides: 8 });
}
for (const [side, U, dist, bays] of [['front', 4.65, 2.75, 3], ['back', 4.65, 2.75, 3], ['left', 2.75, 4.65, 2], ['right', 2.75, 4.65, 2]]) {
  const f = wallFrame(side, dist, 0, cz);
  bar(b, f, -U - .3, U + .3, F - .62, F - .24, -.16, .16, 0x643626);          // floor beam
  bar(b, f, -U - .72, U + .72, F - .22, F + .04, -.5, .68, jitter(b, plank, .05));   // gallery edge
  for (let u = -U - .45; u <= U + .5; u += .8) bar(b, f, u - .08, u + .08, F - .4, F - .2, 0, .58, old);
  // Gallery railing with cranked posts and pierced panels.
  const r = U + .6, n = Math.round(2 * r / .95);
  bar(b, f, -r, r, F + .02, F + .11, .5, .6, wood);
  bar(b, f, -r, r, F + .42, F + .49, .5, .58, wood);
  bar(b, f, -r - .05, r + .05, F + .78, F + .87, .54, .66, 0x8a4c38);
  for (let i = 0; i <= n; i++) { const u = -r + i * 2 * r / n; bar(b, f, u - .035, u + .035, F + .08, F + .8, .5, .6, wood); }
  for (let i = 0; i < n; i++) { const u = -r + (i + .5) * 2 * r / n; bar(b, f, u - .36, u + .36, F + .13, F + .4, .52, .55, old); panel(b, f, u - .2, u + .2, F + .2, F + .32, .56, 0x2c2a24); }
  paintedBeam(b, f, U + .12, H - .38, .32, { bays, d: .14, hex: old, motif: [0x8e3c2b, 0xc09a55, 0x2f5a66] });
  bar(b, f, -U - .3, U + .3, H - .05, H + .08, -.16, .2, 0x663a2a);
  brackets(b, f, U, H + .08, .52, { sets: bays * 2 - 1, levels: 1, reach: .42, size: .2, colors: [old, wood], tip: 0xc2a268, back: 0x6c3b2b });
  // Lower storey: boarded side bays; the middle of the long sides stays open.
  if (side === 'left' || side === 'right') continue;
  for (const s of BOTH) {
    const a = Math.min(s * 2.18, s * 4.42), c = Math.max(s * 2.18, s * 4.42);
    panel(b, f, a, c, G + .2, F - .62, -.03, 0x2f221a);
    addQuad(b, f(c, G + .2, -.035), f(a, G + .2, -.035), f(a, F - .62, -.035), f(c, F - .62, -.035), 0x553a2b);
    for (let k = 0; k < 6; k++) panel(b, f, a + k * .373 + .012, a + (k + 1) * .373 - .012, G + .2, F - .62, -.005, jitter(b, plank, .14));
    for (const y of [G + .12, G + 1.45, F - 1.1]) bar(b, f, a, c, y, y + .15, -.04, .06, 0x4c3225);
  }
  bar(b, f, -1.75, 1.75, F - 1.02, F - .82, -.1, .1, 0x643626);
  for (let k = 0; k < 9; k++) panel(b, f, -1.72 + k * .382, -1.345 + k * .382, F - .82, F - .62, 0, jitter(b, plank, .1));
}
// Floor boards, ceiling and lanterns.
for (let i = 0; i < 11; i++) addBox(b, -5.3 + i * .964, -4.35 + i * .964, F - .02, F + .05, cz - 3.35, cz + 3.35, jitter(b, 0x7d5d44, .12), 0, { bottom: true });
addBox(b, -4.8, 4.8, H + .42, H + .5, cz - 2.9, cz + 2.9, 0x5b4131, 0, { bottom: true });
for (const x of xs) addBox(b, x - .13, x + .13, H - .3, H + .05, cz - 2.75, cz + 2.75, 0x6a3c2b, 0, { bottom: true });
for (const z of zs) addBox(b, -4.9, 4.9, F - .5, F - .24, cz + z - .13, cz + z + .13, 0x5c3527, 0, { bottom: true });
for (const s of BOTH) { addBox(b, s * 2.85 - .13, s * 2.85 + .13, H - .62, H - .3, cz - .13, cz + .13, 0xe7c98e, GLOW, { bottom: true }); addBox(b, s * 1.2 - .1, s * 1.2 + .1, F - .86, F - .56, cz - .1, cz + .1, 0xe7c98e, GLOW, { bottom: true }); }
// Plank gate leaves, swung open on the middle row, with iron straps and studs.
for (const s of BOTH) {
  const f = wallFrame(s < 0 ? 'right' : 'left', -1.7, 0, cz + .95), lo = G + .4, hi = F - 1.05;
  for (const d of [.05, -.05]) for (let k = 0; k < 5; k++) { const u = -.95 + k * .37; if (d > 0) panel(b, f, u, u + .355, lo, hi, d, jitter(b, plank, .12)); else addQuad(b, f(u + .355, lo, d), f(u, lo, d), f(u, hi, d), f(u + .355, hi, d), jitter(b, plank, .12)); }
  for (const u of [-.96, .9]) panel(b, wallFrame(u < 0 ? 'back' : 'front', .93, s * -1.7 * -1, cz + .95), -.05, .05, lo, hi, 0, 0x4c3225);
  for (const y of [G + .5, G + 1.4, G + 2.3]) { bar(b, f, -.93, .88, y, y + .13, .05, .075, 0x34332f); for (let k = 0; k < 3; k++) bar(b, f, -.8 + k * .7, -.7 + k * .7, y + .03, y + .1, .07, .1, 0x55534c); }
}
// Name board.
const f = wallFrame('front', 2.75, 0, cz);
bar(b, f, -.95, .95, H - .02, H + .7, .72, .84, 0x35524a); panel(b, f, -.8, .8, H + .1, H + .58, .855, 0x25211d); signText(b, f, '쌍청루', 0, H + .17, .34, { d: .87, hex: 0xe3dcc6, gap: .2 });
tiledRoof(b, { X: 7.7, Z: 5.35, cz, eave: 7.76, ridge: 9.95, gx: 5, zg: 2.2, lift: .6, sag: .32, pitch: .72, seg: 4, rollR: .1, ridgeH: .46, ridgeW: .36, thick: .12, tile: 0x4a5153, roll: 0x626a6b, gable: 0x7b4a38, rafters: { step: .8, r: .085, hex: old, inset: 2.65, flying: false, tip: 0xc7b48f } });
await finishModel(b, id, { slack: .02 });
