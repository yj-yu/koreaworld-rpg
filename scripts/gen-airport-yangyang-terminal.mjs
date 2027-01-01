// Yangyang International Airport terminal: the arched central hall between the two side concourses drawn by public/airports.
// Model axes: +Z is the landside forecourt (south-west), +X runs south-east along the building. Height 0 is the pavement.
// The hall fills the 52 m bay that public/airports/layout.js leaves open. The elevated departure road, eave and lettered screen follow photographs. Heights and roof section are estimates.
import { C, Kit, glazing, hash, isMain, letters, mul } from './gen-yangyang-naksansa-uisangdae.mjs';

const WHITE = [.66, .68, .69], PANEL = [.5, .53, .55], STEEL = [.36, .39, .41], DARK = [.1, .115, .125], CONC = [.4, .39, .37], ROOF = [.52, .56, .59];

if (isMain(import.meta.url)) {
  const k = new Kit(2002), HX = 26, ZF = 21, ZB = -19.6, R0 = -25, R1 = 29.4;
  const quad = (a, b, c, d, col, o) => k.face([a, b, c, d], col, o);
  const panels = (x0, x1, y0, y1, z, nx, ny, col = PANEL) => { quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], mul(col, .5)); const w = (x1 - x0) / nx, h = (y1 - y0) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const c = k.v(col, .06); quad([x0 + i * w + .03, y0 + j * h + .03, z + .03], [x0 + (i + 1) * w - .03, y0 + j * h + .03, z + .03], [x0 + (i + 1) * w - .03, y0 + (j + 1) * h - .03, z + .03], [x0 + i * w + .03, y0 + (j + 1) * h - .03, z + .03], [mul(c, .88), mul(c, .88), c, c]); } };
  // Arched standing-seam roof with skylight strips
  const N = 12, roofY = z => { const t = (z - R0) / (R1 - R0); return 9.9 + 7 * Math.sin(Math.PI * Math.min(.99, t * .9 + .09)) ** .9; };
  const RZ = Array.from({ length: N + 1 }, (_, i) => R0 + (R1 - R0) * i / N), W = HX + 1.2, nR = 30, rw = W * 2 / nR;
  for (let i = 0; i < nR; i++) {
    const x = -W + i * rw, sky = i % 6 === 3, c = k.v(ROOF, .05);
    for (let j = 0; j < N; j++) {
      const a = RZ[j], b = RZ[j + 1], ya = roofY(a), yb = roofY(b), g = sky && j > 3 && j < 9;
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
  k.tube([[-W, roofY(R1) - .35, R1 + .15], [W, roofY(R1) - .35, R1 + .15]], .55, 8, [.6, .62, .64]);
  // Landside front: panelled ground floor below, glazed departure level above, two entrances
  const FH = roofY(ZF) - .56;
  k.box(-HX, HX, -1.2, .45, ZF - .3, ZF + .14, CONC, { lo: .8, skip: 'b' }); quad([-HX, .45, ZF - .12], [HX, .45, ZF - .12], [HX, 5.3, ZF - .12], [-HX, 5.3, ZF - .12], WHITE);
  for (let i = 0; i < 8; i++) { const x = -22.75 + i * 6.5; if (Math.abs(Math.abs(x) - 14.5) > 4.4) glazing(k, x - 2.6, x + 2.6, 1.3, 3.9, ZF - .06, 4, 1, { frame: STEEL, depth: .09, lit: .8, seed: i }); }
  glazing(k, -HX + .4, HX - .4, 6.1, FH, ZF - .12, 18, 3, { frame: WHITE, depth: .16, lit: .8, seed: 3 });
  for (let i = 0; i <= 8; i++) { const x = -HX + HX * i / 4; k.box(x - .3, x + .3, 6, FH, ZF, ZF + .6, WHITE, { lo: .85, skip: 'btn' }); }
  // Louvred soffit bands under the eave
  for (let i = 0; i < 5; i++) { const z = 23.2 + i * 1.3, y = roofY(z) - .85; k.box(-HX, HX, y, y + .16, z, z + .7, STEEL, { skip: 'ewt' }); }
  for (const x of [-14.5, 14.5]) {
    k.box(x - 4.2, x + 4.2, 0, 3.7, ZF, ZF + 3, DARK, { skip: 'bn' });
    k.at(x, 0, ZF + 3.02, 0, () => { glazing(k, -4, 4, .05, 2.75, 0, 6, 1, { frame: STEEL, depth: .1, seed: x }); for (const u of [-1.45, 1.21]) k.box(u, u + .24, 1, 1.5, .1, .16, STEEL, { skip: 'n' }); k.box(-4.2, 4.2, 2.8, 3.6, .02, .1, [.05, .16, .24], { skip: 'n' }); for (let i = 0; i < 5; i++) k.box(-1.6 + i * .7, -1.2 + i * .7, 3.05, 3.35, .1, .12, C.white, { glow: true, skip: 'nbtew' }); });
    for (const s of [-1, 1]) k.at(x + s * 4.2, 0, ZF + 1.5, s * Math.PI / 2, () => glazing(k, -1.4, 1.4, .1, 3.5, .02, 2, 2, { frame: STEEL, depth: .08, seed: x + s }));
  }
  // Elevated departure road in front of the whole hall and on towards the north-west
  const DY = 6, DK = [.52, .51, .48], X0 = -76, X1 = 33, Z0 = 29.4, Z1 = 42.4;
  const deck = (a, b, z0, z1, skip) => { k.box(a, b, DY - .45, DY, z0, z1, mul(DK, .55), { skip }); };
  deck(-HX, HX, ZF + .1, Z0, 'n'); deck(X0, X1, Z0, Z1 - .6, 's');
  quad([X0, DY + .01, Z1 - .8], [X1, DY + .01, Z1 - .8], [X1, DY + .01, 31.4], [X0, DY + .01, 31.4], [.085, .087, .09]);
  for (let x = X0 + 2; x < X1 - 3; x += 6) quad([x, DY + .02, 36.3], [x + 3, DY + .02, 36.3], [x + 3, DY + .02, 36.15], [x, DY + .02, 36.15], C.white);
  k.box(-HX, HX, DY, DY + .18, ZF + .1, 31.2, mul(DK, 1.05), { skip: 'bn' });
  // Edge beam with a rounded lip, parapet and tubular rail, as seen from the car park
  k.box(X0, X1, DY - 1.5, DY + .1, Z1 - .6, Z1, DK, { lo: .82, skip: '' }); k.box(X0, X1, DY + .1, DY + .75, Z1 - .75, Z1 + .25, mul(DK, 1.12), { lo: .8, skip: '' });
  k.box(X0, X1, DY - 1.4, DY - .45, Z0, Z0 + .5, mul(DK, .8), { skip: 't' });
  for (const y of [1.02, 1.36]) k.tube([[X0, DY + y, Z1 - .1], [X1, DY + y, Z1 - .1]], .075, 5, [.56, .57, .57]);
  for (let x = X0 + .6; x < X1; x += 3) k.box(x - .06, x + .06, DY + .75, DY + 1.45, Z1 - .28, Z1 + .02, [.56, .57, .57], { skip: 'bt' });
  for (let i = 0; i < 9; i++) { const x = -71 + i * 12.6, edge = Math.abs(x) < HX + 4; for (const z of [Z0 + .1, Z1 - .5]) k.post(x, z, [[-1, .62], [.02, .62, .7], [DY - 1.4, .62]], 10, mul(DK, 1.12)); k.box(x - .5, x + .5, DY - 1.2, DY - .45, Z0 + .3, Z1 - .5, mul(DK, .75), { skip: 'tns' }); if (edge) k.post(x, 25.2, [[-1, .5], [.02, .5, .7], [DY - .45, .5]], 10, mul(DK, 1.12)); }
  for (const x of [-20, -8, 8, 20]) k.box(x - .7, x + .7, DY - .53, DY - .46, 26.6, 27.1, C.white, { glow: true, skip: 'tnsew' });
  // Place name in plain strokes on a lattice screen above the eave
  const SY = roofY(R1) + .35, SX0 = -20, SX1 = 4, SZ = R1 - .6;
  for (const y of [0, 3.2]) k.box(SX0, SX1, SY + y, SY + y + .12, SZ - .12, SZ, [.55, .54, .5], { skip: '' });
  for (let i = 0; i <= 12; i++) { const x = lerpX(i / 12); k.box(x - .05, x + .05, SY - .5, SY + 3.2, SZ - .1, SZ - .02, [.55, .54, .5], { skip: 'tb' }); if (i < 12) for (const q of [0, 1]) k.beam([lerpX((i + q) / 12), SY + .1, SZ - .08], [lerpX((i + 1 - q) / 12), SY + 3.2, SZ - .08], .05, .05, [.5, .49, .45], { end: false }); if (i % 3 === 0) k.beam([x, SY + 3.1, SZ - .1], [x, roofY(SZ - 3) + .1, SZ - 3], .09, .09, STEEL, { end: false }); }
  function lerpX(t) { return SX0 + (SX1 - SX0) * t; }
  letters(k, '양양국제공항', (SX0 + SX1) / 2, SY + .4, SZ + .12, 2.75, [.03, .1, .42], { glow: false, w: .17 }); k.box(SX0, SX1, SY - .16, SY - .06, SZ + .1, SZ + .3, C.white, { glow: true, skip: 'n' });
  // Gable walls rise above the side concourses
  for (const s of [-1, 1]) k.at(s * HX, 0, 0, s * Math.PI / 2, () => { const n = 14; for (let i = 0; i < n; i++) { const a = ZB + (ZF - ZB) * i / n, b = ZB + (ZF - ZB) * (i + 1) / n, [p, q] = s < 0 ? [a, b] : [-b, -a], [yp, yq] = s < 0 ? [a, b] : [b, a]; quad([p, 0, 0], [q, 0, 0], [q, roofY(yq) - .5, 0], [p, roofY(yp) - .5, 0], k.v(PANEL, .05)); if (i > 1 && i < n - 2) if (Math.min(roofY(yp), roofY(yq)) > 13.4) glazing(k, p + .15, q - .15, 11.2, Math.min(roofY(yp), roofY(yq)) - 1, .03, 1, 2, { frame: WHITE, depth: .1, lit: .7, seed: i + s * 20 }); } });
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
  for (const x of [-4.4, 0, 4.4]) { k.box(x - 1.3, x + 1.3, .38, .48, 23.4, 23.9, C.wood, { skip: '' }); for (const s of [-1, 1]) k.box(x + s - .05, x + s + .05, 0, .38, 23.45, 23.85, STEEL, { skip: 'bt' }); }
  console.log(k.count()); await k.save('airport-yangyang-terminal');
}
