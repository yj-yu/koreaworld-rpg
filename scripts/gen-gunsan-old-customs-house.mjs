// Former Gunsan Customs House main building (1908). The Encyclopedia of Korean
// Culture gives a symmetrical red brick front, granite at the entrance and the
// gables, a gently curved entrance arch, a slate and copper roof, a chimney and
// a projecting rear porch. Dimensions, window count and turret detail are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, handrail, panel, paving, shade, startModel, steps, stoneBase, finishModel, wallFrame } from './lib/honam-kit.mjs';
import { archHole, archOpening, brickWall, corbels, slateFace } from './lib/brick-heritage-kit.mjs';

const b = startModel(1908), id = 'gunsan-old-customs-house';
const BRICK = 0x84503f, STONE = 0xb3aca0, SLATE = 0x474c55, COPPER = 0x5c746c, WHITE = 0xd6d0c2;
const X = 11, Z = 5.2, G = 1.5, F = 2.1, E = 6.5, R = 10.3, OUT = .55, RX = 5.6;

stoneBase(b, -X - .12, X + .12, 0, F + .1, -Z - .12, Z + .12, { course: .52, block: 1.1, hex: STONE });
addBox(b, -X + .3, X - .3, F, E, -Z + .3, Z - .3, 0x4a332b);
const win = { trim: STONE, wall: BRICK, vert: 1, horiz: 3, sash: WHITE, rise: .28, pane: 0x5d7078 };
const wall = (f, u0, u1, centres, { w = 1.05, h = 2.45, y = 3.1 } = {}) => {
  brickWall(b, f, u0, u1, F + .1, E - .3, { hex: BRICK, row: .24, run: 1.1, holes: centres.map(u => archHole(u, y, w, h)) });
  for (const u of centres) archOpening(b, f, u, y, w, h, win);
  bar(b, f, u0, u1, 2.86, 2.94, 0, .05, STONE);
  corbels(b, f, u0, u1, E - .42, { hex: shade(BRICK, .92), capHex: STONE, step: .4, out: .13 });
};
const quoins = (f, u) => { for (let i = 0; i < 8; i++) { const w = i % 2 ? .34 : .56; bar(b, f, u - w / 2, u + w / 2, F + .1 + i * .47, F + .1 + i * .47 + .455, 0, .06, shade(STONE, .94 + (i * 7 % 5) * .03)); } };
const front = wallFrame('front', Z), back = wallFrame('back', Z);
for (const s of BOTH) {
  wall(front, s < 0 ? -X : 3.4, s < 0 ? -3.4 : X, [4.75, 7.05, 9.35].map(u => s * u));
  wall(wallFrame(s < 0 ? 'left' : 'right', X), -Z, Z, [-3.2, 0, 3.2]);
  wall(back, s < 0 ? -X : 1.9, s < 0 ? -1.9 : X, [3.2, 5.0, 7.6, 9.3].map(u => s * u));
  for (const f of [front, back]) quoins(f, s * (X - .24));
  for (const f of [wallFrame('left', X), wallFrame('right', X)]) quoins(f, s * (Z - .24));
}
brickWall(b, back, -1.9, 1.9, F + .1, E - .3, { hex: BRICK, row: .24, run: 1.1 });

// Hipped slate roof with copper hips and ridge.
const ex = X + OUT, ez = Z + OUT;
for (const s of BOTH) {
  slateFace(b, [-s * ex, E, s * ez], [s * ex, E, s * ez], [s * RX, R, 0], [-s * RX, R, 0], { rows: 15, tile: .62, hex: SLATE });
  slateFace(b, [s * ex, E, s * ez], [s * ex, E, -s * ez], [s * RX, R, 0], [s * RX, R, 0], { rows: 15, tile: .62, hex: SLATE });
  for (const k of BOTH) addStrut(b, [s * ex, E + .06, k * ez], [s * RX, R + .05, 0], .11, COPPER);
  addBox(b, s < 0 ? -ex : -ex, ex, E - .16, E + .03, s * ez - .07, s * ez + .07, WHITE, 0, { bottom: true });
  addBox(b, s * ex - .07, s * ex + .07, E - .16, E + .03, -ez, ez, WHITE, 0, { bottom: true });
  // Boarded eaves.
  addQuad(b, [-ex, E - .1, s * ez], [ex, E - .1, s * ez], [X, E - .08, s * Z], [-X, E - .08, s * Z], 0x9f988a);
  addQuad(b, [s * ex, E - .1, -ez], [s * ex, E - .1, ez], [s * X, E - .08, Z], [s * X, E - .08, -Z], 0x9f988a);
  // Downpipes.
  for (const k of BOTH) addStrut(b, [s * (X - .75), G, k * (Z + .14)], [s * (X - .75), E - .1, k * (Z + .14)], .055, 0x4d5450);
}
addBox(b, -RX, RX, R - .06, R + .17, -.13, .13, COPPER);

// Entrance block: brick gable with granite coping, behind a granite porch.
const gz = Z + .7, gw = 3.4, gEave = 6.75, gTop = 9.75, gable = u => gTop - Math.abs(u) / gw * (gTop - gEave);
const gf = wallFrame('front', gz);
stoneBase(b, -gw - .1, gw + .1, 0, F + .1, Z - .3, gz + .1, { course: .52, block: 1.1, hex: STONE });
brickWall(b, gf, -gw, gw, F + .1, gTop - .05, { hex: BRICK, row: .24, run: 1.1, top: gable, holes: [archHole(0, F, 1.7, 3.1), archHole(-2.55, 3.1, .7, 2.1), archHole(2.55, 3.1, .7, 2.1), archHole(0, 7.1, 1.1, 1.15)] });
archOpening(b, gf, 0, F, 1.7, 3.1, { ...win, rise: .5, door: 0x5b3a29, sill: false, pane: 0xd9b777 });
for (const s of BOTH) archOpening(b, gf, s * 2.55, 3.1, .7, 2.1, { ...win, band: .16, vert: 0 });
archOpening(b, gf, 0, 7.1, 1.1, 1.15, { ...win, rise: .55, horiz: 1 });
bar(b, gf, -gw, gw, 6.42, 6.62, 0, .12, STONE);
for (const s of BOTH) {
  const side = wallFrame(s < 0 ? 'left' : 'right', gw, 0, (Z + gz) / 2);
  brickWall(b, side, -(gz - Z) / 2, (gz - Z) / 2, F + .1, gEave, { hex: BRICK, row: .24 });
  // Coping stones step up the gable, over a kneeler.
  for (let i = 0; i < 7; i++) {
    const a = s * gw * (1 - i / 7) * 1.05, c = s * gw * (1 - (i + 1) / 7) * 1.05, h = u => gable(u / 1.05) + .02;
    const q = [[a, h(a), gz + .13], [c, h(c), gz + .13], [c, h(c) + .27, gz + .13], [a, h(a) + .27, gz + .13]], w = q.map(p => [p[0], p[1], gz - .25]);
    const tone = shade(STONE, .95 + (i % 3) * .05);
    addQuad(b, ...q, tone); addQuad(b, q[3], q[2], w[2], w[3], tone); addQuad(b, w[0], w[1], q[1], q[0], shade(STONE, .7));
  }
  addBox(b, s * gw - .32, s * gw + .32, gEave - .3, gEave + .2, gz - .28, gz + .2, STONE, 0, { bottom: true });
  // Slate of the entrance gable running back into the main roof.
  slateFace(b, [s * (gw + .15), gEave - .02, gz - .1], [s * (gw + .15), gEave - .02, 3.6], [0, gTop + .1, .3], [0, gTop + .1, gz - .1], { rows: 9, tile: .6, hex: SLATE });
}
addStrut(b, [0, gTop + .16, .4], [0, gTop + .16, gz - .1], .1, COPPER);
addBox(b, -.2, .2, gTop + .1, gTop + .62, gz - .22, gz + .16, STONE);
addPolyFrustum(b, { cx: 0, cz: gz - .03, y0: gTop + .62, y1: gTop + 1.02, r0: .2, r1: 0, sides: 8, hex: STONE });

// Porch: rusticated granite piers and one low, wide arch.
const pz = gz + 2.1, pw = 2.35, spring = 4.35, rise = .75, topY = 5.7;
stoneBase(b, -pw - .25, pw + .25, 0, F, gz - .1, pz + .25, { course: .52, block: .9, hex: STONE });
steps(b, { u: 0, w: 3, edge: pz + .25, y0: G, y1: F, n: 3, hex: STONE, base: .9 });
const archFace = (f, half, wide) => {
  const n = 12, at = i => [-half + 2 * half * i / n, spring + rise * Math.sin(Math.PI * i / n) ** .8];
  for (const s of BOTH) for (let i = 0; i < 5; i++) {
    const a = s * half, c = s * wide;
    bar(b, f, Math.min(a, c), Math.max(a, c), F + i * (spring - F) / 5 + .015, F + (i + 1) * (spring - F) / 5 - .015, -.5, .045 * (i % 2), shade(STONE, .93 + (i % 3) * .06));
  }
  for (let i = 0; i < n; i++) {
    const p = at(i), q = at(i + 1), k = u => u * 1.03;
    addQuad(b, f(p[0], p[1], .03), f(q[0], q[1], .03), f(k(q[0]), topY - .3, .03), f(k(p[0]), topY - .3, .03), shade(STONE, .92 + (i * 5 % 4) * .05));
    addQuad(b, f(p[0], p[1], -.5), f(q[0], q[1], -.5), f(q[0], q[1], .03), f(p[0], p[1], .03), shade(STONE, .7));
  }
  for (const s of BOTH) panel(b, f, Math.min(s * half, s * wide), Math.max(s * half, s * wide), spring, topY - .3, .03, STONE);
  bar(b, f, -.17, .17, spring + rise - .06, topY - .2, 0, .14, shade(STONE, 1.08));
  for (const s of BOTH) bar(b, f, Math.min(s * (half - .06), s * (wide + .08)), Math.max(s * (half - .06), s * (wide + .08)), spring - .18, spring, -.52, .1, shade(STONE, 1.06));
};
archFace(wallFrame('front', pz), pw - .6, pw);
for (const s of BOTH) archFace(wallFrame(s < 0 ? 'left' : 'right', pw, 0, (gz + pz) / 2), (pz - gz) / 2 - .5, (pz - gz) / 2 - .01);
addBox(b, -pw - .22, pw + .22, topY - .3, topY - .08, gz, pz + .22, shade(STONE, 1.05), 0, { bottom: true });
addBox(b, -pw - .06, pw + .06, topY - .08, topY + .42, gz, pz + .06, shade(STONE, .95));
addBox(b, -pw - .16, pw + .16, topY + .42, topY + .56, gz, pz + .16, shade(STONE, 1.05), 0, { bottom: true });
for (const s of BOTH) addBox(b, s * pw - .26, s * pw + .26, topY - .08, topY + .74, pz - .4, pz + .14, STONE);
addBox(b, -.11, .11, 4.75, 5.05, gz + 1, gz + 1.22, 0xffdda0, GLOW, { bottom: true });

// Three pointed roof turrets: slate base, louvred lantern, flared copper spire.
const turret = (x, z, y0, w, y1, y2, top) => {
  addBox(b, x - w, x + w, y0, y1, z - w, z + w, shade(SLATE, .85));
  for (const f of ['front', 'back', 'left', 'right'].map(n => wallFrame(n, w, x, z))) {
    slateFace(b, f(-w, y0, .14), f(w, y0, .14), f(w, y1, 0), f(-w, y1, 0), { rows: 4, tile: .4, hex: SLATE });
    bar(b, f, -w - .1, w + .1, y1 - .06, y1 + .08, -.1, .1, COPPER);
    brickWall(b, f, -w, w, y1 + .08, y2, { hex: WHITE, row: .5, run: 9, amount: .03, holes: [archHole(0, y1 + .25, w * 1.05, y2 - y1 - .45)] });
    archOpening(b, f, 0, y1 + .25, w * 1.05, y2 - y1 - .45, { wall: WHITE, trim: WHITE, louvre: true, pane: 0x25282a, sash: 0x6f7a72, band: .08, proud: .05, depth: .14, seg: 6, key: false, blockwork: false });
    for (const s of BOTH) bar(b, f, s * (w - .07) - .07, s * (w - .07) + .07, y1, y2, 0, .06, WHITE);
    bar(b, f, -w - .16, w + .16, y2 - .05, y2 + .1, -.1, .16, WHITE);
    // Bell-cast spire, seamed copper.
    const levels = [[y2 + .1, w + .24], [y2 + .42, w * .72], [y2 + (top - y2) * .55, w * .34], [top - .55, .03]];
    for (let k = 1; k < 4; k++) for (let i = 0; i < 4; i++) {
      const [ya, ra] = levels[k - 1], [yb, rb] = levels[k], u = (r, j) => -r + 2 * r * j / 4;
      addQuad(b, f(u(ra, i), ya, ra - w), f(u(ra, i + 1), ya, ra - w), f(u(rb, i + 1), yb, rb - w), f(u(rb, i), yb, rb - w), shade(COPPER, .84 + ((i + k) % 3) * .1));
    }
  }
  addStrut(b, [x, top - .7, z], [x, top, z], .03, 0x3b4642);
  addPolyFrustum(b, { cx: x, cz: z, y0: top - .42, y1: top - .28, r0: .1, r1: .05, sides: 6, hex: COPPER });
};
for (const s of BOTH) turret(s * 6.6, 1.9, 8.2, .66, 9.35, 10.5, 12.85);
turret(0, -.6, 9.4, .8, 10.75, 11.85, 14.1);

// Fireplace chimney behind the ridge, and the low rear porch.
addBox(b, 2.3, 3.2, 8, 11.5, -2.3, -1.6, BRICK);
for (const n of ['front', 'back']) brickWall(b, wallFrame(n, .36, 2.75, -1.95), -.46, .46, 8, 11.5, { hex: BRICK, row: .2, run: .4 });
addBox(b, 2.18, 3.32, 11.3, 11.56, -2.42, -1.48, STONE, 0, { bottom: true });
for (const x of [2.55, 2.95]) addPolyFrustum(b, { cx: x, cz: -1.95, y0: 11.56, y1: 11.95, r0: .15, r1: .12, sides: 8, hex: 0x8d5b42 });
stoneBase(b, -1.9, 1.9, 0, F, -Z - 2, -Z + .1, { course: .52, block: .9, hex: STONE });
steps(b, { u: 0, w: 2, edge: -Z - 2, y0: G, y1: F, n: 3, dir: 'z-', hex: STONE, base: .9 });
for (const s of BOTH) {
  bar(b, wallFrame('back', Z + 1.6), s * 1.6 - .13, s * 1.6 + .13, F, 5, -.26, 0, WHITE);
  slateFace(b, [s * 2.05, 4.95, -Z - 2.05], [s * 2.05, 4.95, -Z], [0, 6.15, -Z], [0, 6.15, -Z - 2.05], { rows: 5, tile: .5, hex: SLATE });
  addBox(b, s * 1.6 - .1, s * 1.6 + .1, 4.75, 5, -Z - 1.9, -Z, WHITE, 0, { bottom: true });
}
bar(b, wallFrame('back', Z + 1.9), -1.75, 1.75, 4.7, 5, -.2, 0, WHITE);
addTri(b, [1.95, 5, -Z - 1.9], [-1.95, 5, -Z - 1.9], [0, 6.08, -Z - 1.9], WHITE);
const dr = wallFrame('back', Z + .02);
for (const s of BOTH) bar(b, dr, Math.min(0, s * .62) + .02, Math.max(0, s * .62) - .02, F, 4.4, 0, .06, 0x5b3a29);
panel(b, dr, -.62, .62, 4.46, 4.7, .03, 0x5d7078, GLOW);

paving(b, -3, 3, pz + 1.3, 12.6, G + .02, { size: .75, hex: 0x99938a });
await finishModel(b, id);
