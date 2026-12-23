// Yangyang International Airport terminal: the arched central hall between the two side concourses drawn by public/airports.
// Model axes: +Z is the landside forecourt (south-west), +X runs south-east along the building. Height 0 is the pavement.
// The hall fills the 52 m bay that public/airports/layout.js leaves open. Heights, facade rhythm and roof section are estimates.
import { C, Kit, glazing, hash, isMain, letters, mul } from './gen-yangyang-naksansa-uisangdae.mjs';

const WHITE = [.66, .68, .69], PANEL = [.5, .53, .55], STEEL = [.36, .39, .41], DARK = [.1, .115, .125], CONC = [.4, .39, .37], ROOF = [.52, .56, .59];

if (isMain(import.meta.url)) {
  const k = new Kit(2002), HX = 26, ZF = 21, ZB = -19.6, R0 = -25, R1 = 29.4;
  const quad = (a, b, c, d, col, o) => k.face([a, b, c, d], col, o);
  const panels = (x0, x1, y0, y1, z, nx, ny, col = PANEL) => { quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], mul(col, .5)); const w = (x1 - x0) / nx, h = (y1 - y0) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const c = k.v(col, .06); quad([x0 + i * w + .03, y0 + j * h + .03, z + .03], [x0 + (i + 1) * w - .03, y0 + j * h + .03, z + .03], [x0 + (i + 1) * w - .03, y0 + (j + 1) * h - .03, z + .03], [x0 + i * w + .03, y0 + (j + 1) * h - .03, z + .03], [mul(c, .88), mul(c, .88), c, c]); } };
  // Arched standing-seam roof with skylight strips
  const N = 16, roofY = z => { const t = (z - R0) / (R1 - R0); return 11.7 + 5.9 * Math.sin(Math.PI * Math.min(1, t * .86 + .06)) ** .9 + .8 * t; };
  const RZ = Array.from({ length: N + 1 }, (_, i) => R0 + (R1 - R0) * i / N), W = HX + 1.2, nR = 44, rw = W * 2 / nR;
  for (let i = 0; i < nR; i++) {
    const x = -W + i * rw, sky = i % 9 === 4, c = k.v(ROOF, .05);
    for (let j = 0; j < N; j++) {
      const a = RZ[j], b = RZ[j + 1], ya = roofY(a), yb = roofY(b), g = sky && j > 3 && j < 13;
      quad([x + .12, yb, b], [x + rw, yb, b], [x + rw, ya, a], [x + .12, ya, a], g ? mul(DARK, 1.2) : c, { glow: g });
      quad([x + .04, yb + .13, b], [x + .12, yb, b], [x + .12, ya, a], [x + .04, ya + .13, a], mul(c, 1.35)); quad([x, yb, b], [x + .04, yb + .13, b], [x + .04, ya + .13, a], [x, ya, a], mul(c, .75));
    }
  }
  for (let j = 0; j < N; j++) {
    const a = RZ[j], b = RZ[j + 1], ya = roofY(a), yb = roofY(b);
    for (let i = 0; i < 16; i++) { const x = -W + i * W / 8, e = x + W / 8; if (b > ZF - 1 || a < ZB + 1 || i === 0 || i === 15) quad([x, ya - .55, a], [e, ya - .55, a], [e, yb - .55, b], [x, yb - .55, b], mul(WHITE, i % 2 ? .62 : .54), { n: [0, -1, 0] }); }
    for (const s of [-1, 1]) { const x = s * W, q = [[x, ya - .6, a], [x, yb - .6, b], [x, yb + .14, b], [x, ya + .14, a]]; k.face(s < 0 ? q : q.reverse(), WHITE); }
  }
  for (const [z, d] of [[R1, .22], [R0, -.22]]) { k.box(-W, W, roofY(z) - .7, roofY(z) + .14, Math.min(z, z + d), Math.max(z, z + d), WHITE, { lo: .8, skip: '' }); k.box(-W, W, roofY(z) - .78, roofY(z) - .7, Math.min(z, z + d) - .05, Math.max(z, z + d) + .05, STEEL, { skip: 't' }); }
  // Landside glass front: fins, transom band, two entrances
  const FH = roofY(ZF) - .56;
  k.box(-HX, HX, -1.2, .45, ZF - .3, ZF + .14, CONC, { lo: .8, skip: 'b' }); glazing(k, -HX + .4, HX - .4, .45, FH, ZF - .12, 28, 8, { frame: WHITE, depth: .16, lit: .8, seed: 3 });
  for (let i = 0; i <= 8; i++) { const x = -HX + HX * i / 4; k.box(x - .14, x + .14, .3, FH, ZF, ZF + .95, WHITE, { lo: .85, skip: 'btn' }); for (const y of [3, 8.6, 12.2]) k.box(x - .3, x + .3, y, y + .12, ZF + .2, ZF + .4, STEEL, { skip: 'n' }); }
  k.box(-HX, HX, 5.3, 5.95, ZF, ZF + .4, PANEL, { lo: .8, skip: 'n' });
  for (const x of [-14.5, 14.5]) {
    k.box(x - 4.2, x + 4.2, 0, 3.7, ZF, ZF + 3, DARK, { skip: 'bn' });
    k.at(x, 0, ZF + 3.02, 0, () => { glazing(k, -4, 4, .05, 2.75, 0, 6, 1, { frame: STEEL, depth: .1, seed: x }); for (const u of [-1.45, 1.21]) k.box(u, u + .24, 1, 1.5, .1, .16, STEEL, { skip: 'n' }); k.box(-4.2, 4.2, 2.8, 3.6, .02, .1, [.05, .16, .24], { skip: 'n' }); for (let i = 0; i < 5; i++) k.box(-1.6 + i * .7, -1.2 + i * .7, 3.05, 3.35, .1, .12, C.white, { glow: true, skip: 'nbtew' }); });
    for (const s of [-1, 1]) k.at(x + s * 4.2, 0, ZF + 1.5, s * Math.PI / 2, () => glazing(k, -1.4, 1.4, .1, 3.5, .02, 2, 2, { frame: STEEL, depth: .08, seed: x + s }));
    k.box(x - 6.2, x + 6.2, 3.75, 4.08, ZF, ZF + 8, WHITE, { lo: .8, skip: '' }); k.box(x - 6.24, x + 6.24, 3.84, 3.96, ZF + 7.9, ZF + 8.05, [.05, .16, .24], { skip: 'n' });
    for (const s of [-1, 1]) k.beam([x + s * 5.4, 4.05, ZF + 7.2], [x + s * 5.4, 7.4, ZF + .4], .08, .08, STEEL, { end: false, top: true }); for (let i = 0; i < 4; i++) k.box(x - 5.1 + i * 3.2, x - 4.5 + i * 3.2, 3.7, 3.76, ZF + 4.6, ZF + 5.6, C.white, { glow: true, skip: 'tnsew' });
  }
  // Tree columns carry the front eave
  for (let i = 0; i < 6; i++) { const x = -HX + HX * (i + .5) / 3, z = 26.7; k.box(x - .5, x + .5, -.8, .5, z - .5, z + .5, CONC, { skip: 'b' }); k.post(x, z, [[.45, .25, .85], [6.9, .22]], 12, WHITE); k.post(x, z, [[6.8, .34], [7.2, .34]], 10, STEEL, { cap: true }); for (const s of [-1, 1]) for (const q of [ZF + 1.6, R1 - .7]) k.beam([x, 7, z], [x + s * 2.9, roofY(q) - .5, q], .18, .18, WHITE, { end: false, top: true }); }
  // Place name in plain strokes
  k.box(-12.6, 12.6, FH - 4.4, FH - 1.5, ZF + .98, ZF + 1.12, WHITE, { skip: '' }); letters(k, '양양국제공항', 0, FH - 4.05, ZF + 1.16, 2.2, [.03, .13, .26], { glow: false, w: .13 }); k.box(-12.6, 12.6, FH - 4.62, FH - 4.48, ZF + 1, ZF + 1.2, C.white, { glow: true, skip: 'n' });
  // Gable walls rise above the side concourses
  for (const s of [-1, 1]) k.at(s * HX, 0, 0, s * Math.PI / 2, () => { const n = 14; for (let i = 0; i < n; i++) { const a = ZB + (ZF - ZB) * i / n, b = ZB + (ZF - ZB) * (i + 1) / n, [p, q] = s < 0 ? [a, b] : [-b, -a], [yp, yq] = s < 0 ? [a, b] : [b, a]; quad([p, 0, 0], [q, 0, 0], [q, roofY(yq) - .5, 0], [p, roofY(yp) - .5, 0], k.v(PANEL, .05)); if (i > 1 && i < n - 2) glazing(k, p + .15, q - .15, 12.6, Math.min(roofY(yp), roofY(yq)) - 1, .03, 1, 2, { frame: WHITE, depth: .1, lit: .7, seed: i + s * 20 }); } });
  // Airside: service level, glazed departure level, brise-soleil and high clerestory
  k.at(0, 0, ZB, Math.PI, () => {
    const T = roofY(ZB) - .56; k.box(-HX, HX, -1.2, .3, -.3, .1, CONC, { skip: 'b' }); panels(-HX, HX, .3, 4.1, 0, 26, 2, mul(PANEL, .9));
    glazing(k, -HX + .3, HX - .3, 4.7, T, 0, 26, 5, { frame: WHITE, depth: .15, lit: .75, seed: 21 }); k.box(-HX, HX, 4.1, 4.7, 0, .5, WHITE, { lo: .8, skip: 'n' });
    for (let i = 0; i <= 8; i++) { const x = -HX + HX * i / 4; k.box(x - .2, x + .2, 0, T, .1, .8, WHITE, { lo: .8, skip: 'btn' }); } for (const y of [7.4, 9.6]) for (let j = 0; j < 3; j++) k.box(-HX, HX, y, y + .06, .3 + j * .28, .46 + j * .28, PANEL, { skip: 'ew' });
    for (const x of [-19.5, -6.5, 6.5, 19.5]) { k.box(x - 2.2, x + 2.2, 0, 3.4, .02, .12, mul(STEEL, .8), { skip: 'nb' }); for (let j = 1; j < 7; j++) k.box(x - 2.1, x + 2.1, j * .48, j * .48 + .05, .12, .15, DARK, { skip: 'nbtew' }); k.box(x - 2.6, x + 2.6, 3.6, 3.8, 0, 1.7, STEEL, { skip: 'n' }); k.box(x - .35, x + .35, 3.52, 3.6, .8, 1.1, C.white, { glow: true, skip: 't' }); for (const s of [-1, 1]) k.box(x + s * 2.6 - .1, x + s * 2.6 + .1, 0, 1, 1.4, 1.6, [.65, .42, .05], { skip: 'b' }); }
    for (const x of [-13, 0, 13]) { k.box(x - .55, x + .55, 0, 2.2, .04, .12, [.3, .34, .36], { skip: 'nb' }); k.box(x - .2, x + .2, 2.5, 2.7, .04, .3, C.white, { glow: true, skip: 'n' }); }
  });
  // Rooftop vents behind the crown
  for (let i = 0; i < 6; i++) { const x = -21 + i * 8.4, z = -15 + 2 * hash(i, 1), y = roofY(z); k.box(x - .8, x + .8, y - .4, y + .75, z - .6, z + .6, [.45, .47, .47], { lo: .7, skip: 'b' }); for (let j = 0; j < 3; j++) k.box(x - .7, x + .7, y + .1 + j * .2, y + .18 + j * .2, z + .6, z + .64, DARK, { skip: 'nbtew' }); }
  for (let i = 0; i < 9; i++) k.post(-24 + i * 6, 29.1, [[0, .09], [.85, .09]], 8, STEEL, { cap: true });
  for (const x of [-4.4, 0, 4.4]) { k.box(x - 1.3, x + 1.3, .38, .48, 23.4, 23.9, C.wood, { skip: '' }); for (const s of [-1, 1]) k.box(x + s - .05, x + s + .05, 0, .38, 23.45, 23.85, STEEL, { skip: 'bt' }); }
  console.log(k.count()); await k.save('airport-yangyang-terminal');
}
