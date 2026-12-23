// Chonnam National University Hospital, Building 1, Hak-dong, Gwangju: the 1979
// ward tower on a wide clinic podium beside Jebong-ro. The outline, bearing and
// 49 m height are the building record in public/korea at 35.1419 N, 126.9216 E.
// The Encyclopedia of Korean Culture gives eleven storeys; a hospital
// architecture survey calls it a tower on a podium with double-corridor wards.
// Cladding, window rhythm, entrance and roof plant are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1979, [.6, .52, .36]), id = 'hospital-cnuh-gwangju', G = 4.1;   // pavement by the entrance
const ivory = 0xb2ada0, ivoryD = 0x969085, brown = 0x74604f, white = 0xc6c6bf, base = 0x77726a, glass = 0x465c67, frame = 0x5b646a, sash = 0x525f66, roof = 0x7b7b75, blind = 0xb3ad9c, blue = 0x2f5470;
const X0 = -26.4, X1 = 25.6, Z0 = -27.8, Z1 = 29.3, ZL = 32.1, XL = -3.8, FP = 4.4, FT = 3.6;
const P = G + 3 * FP, T = P + 8 * FT, TZ0 = -13.2, TZ1 = 6.6;                       // podium roof, tower roof, tower depth

// Ribbon windows set back behind spandrels and piers, panes with mixed blinds.
function ribbon(f, u0, u1, y0, n, fh, bays, { rec = .32, sill = .95, head = 2.75, group = 3, hex = ivory, lit = .2, pier = .55, end = 1.1, courses = 2 } = {}) {
  const a = u0 + end, c = u1 - end, w = (c - a) / bays, top = y0 + n * fh;
  for (let j = 0; j < n; j++) {
    const y = y0 + j * fh, s = y + sill, h = y + head, lo = j ? y - fh + head : y;
    for (let i = 0; i < bays; i++) {
      const on = b.rng() < lit, p = a + i * w, drop = b.rng() < .55 ? s + (h - s) * (.35 + b.rng() * .5) : 0, k = drop || (s + h) / 2, g = on ? shade(0xc7b78f, .8 + b.rng() * .3) : jitter(b, glass, .25);
      panel(b, f, p + .04, p + w - .04, s, k - .03, -rec, g, on ? GLOW : 0); panel(b, f, p + .04, p + w - .04, k + .03, h, -rec, drop ? jitter(b, blind, .1) : g, on ? GLOW : 0);
    }
    panel(b, f, a, c, s, h, -rec - .06, sash);   // sash colour in the gaps; from far away the small panes are left out
    bar(b, f, a, c, lo, s, -rec, 0, jitter(b, hex, .03));
    bar(b, f, a, c, s - .1, s, -rec, .09, white);
    for (let k = 1; k <= courses; k++) panel(b, f, a, c, lo + (s - lo) * k / (courses + 1), lo + (s - lo) * k / (courses + 1) + .035, .012, ivoryD);
  }
  bar(b, f, a, c, top - fh + head, top, -rec, 0, hex);
  for (let i = 1; i < bays; i++) if (i % group === 0) bar(b, f, a + i * w - pier / 2, a + i * w + pier / 2, y0, top, -rec, .05, shade(hex, .96));
  for (const [p, q] of [[u0, a], [c, u1]]) { bar(b, f, p, q, y0, top, -rec, .05, shade(hex, 1.03)); for (let y = y0 + fh; y < top; y += fh) panel(b, f, p, q, y - .03, y + .03, .062, ivoryD); }
}
// Solid end wall with a glazed stair strip.
function endWall(f, U, y0, y1, fh, strip = 1.5, hex = ivory) {
  for (const s of BOTH) panel(b, f, Math.min(s * U, s * strip), Math.max(s * U, s * strip), y0, y1, .05, hex);
  for (let y = y0 + fh; y < y1 - .1; y += fh) for (const s of BOTH) panel(b, f, Math.min(s * U, s * strip), Math.max(s * U, s * strip), y - .035, y + .035, .066, ivoryD);
  for (const s of BOTH) for (const u of [U * .42, U * .72]) panel(b, f, s * u - .025, s * u + .025, y0, y1, .064, ivoryD);
  for (let y = y0; y < y1 - .1; y += fh) { const on = b.rng() < .45; panel(b, f, -strip, strip, y + .5, y + fh, -.3, on ? shade(0xc7b78f, .85) : jitter(b, glass, .2), on ? GLOW : 0); bar(b, f, -strip, strip, y, y + .5, -.3, -.05, brown); panel(b, f, -.04, .04, y + .5, y + fh, -.25, frame); }
  for (const s of BOTH) bar(b, f, s * strip - .12, s * strip + .12, y0, y1, -.3, .16, white);
}
const flat = (x0, x1, z0, z1, y, hex, k = 0) => addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex, k);
// Parapet with a coping and an inner face, on four sides of a roof.
function parapet(x0, x1, z0, z1, y, h, hex = ivory) {
  for (const [a, c, d, e] of [[x0, x1, z1 - .3, z1 + .06], [x0, x1, z0 - .06, z0 + .3], [x0 - .06, x0 + .3, z0, z1], [x1 - .3, x1 + .06, z0, z1]]) { addBox(b, a, c, y - .02, y + h, d, e, hex); addBox(b, a - .06, c + .06, y + h, y + h + .12, d - .06, e + .06, white); }
}

// Podium: three clinic storeys over the whole outline, buried where the ground rises behind.
const CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2, PU = (X1 - X0) / 2, PV = (Z1 - Z0) / 2;
addBox(b, X0 + .04, X1 - .04, 0, G + .35, Z0 + .04, Z1 - .04, base);
addBox(b, X0 + .04, XL - .04, 0, G + .35, Z1 - .1, ZL - .04, base);
ribbon(wallFrame('left', -X0, 0, CZ), -PV, PV, G, 3, FP, 24, { head: 3, lit: .2 });
ribbon(wallFrame('right', X1, 0, CZ), -PV, PV, G, 3, FP, 24, { head: 3, lit: .2 });
ribbon(wallFrame('back', -Z0, CX), -PU, PU, G, 3, FP, 21, { head: 3, lit: .2 });
const LW = (XL - X0) / 2, LX = (XL + X0) / 2, lf = wallFrame('front', ZL, LX);       // west block stands 2.8 m forward
ribbon(lf, -LW, LW, G, 3, FP, 12, { head: 3.1, lit: .32, group: 4, hex: ivory });
for (const [side, x] of [['left', -X0], ['right', XL]]) { const f = wallFrame(side, x, 0, (Z1 + ZL) / 2), v = (ZL - Z1) / 2; panel(b, f, -v, v, G, P, .03, ivory); for (let y = G + FP; y < P - .1; y += FP) panel(b, f, -v, v, y - .03, y + .03, .045, ivoryD); }
// Entrance side: glazed hall below, two office floors above.
const EW = (X1 - XL) / 2, EX = (X1 + XL) / 2, ef = wallFrame('front', Z1, EX);
ribbon(ef, -EW, EW, G + FP, 2, FP, 18, { head: 3.1, lit: .32, group: 6 });
for (const s of BOTH) bar(b, ef, s * EW - (s > 0 ? .9 : 0), s * EW + (s < 0 ? .9 : 0), G, G + FP, -.6, .05, ivory);
curtainWall(b, ef, -EW + .9, EW - .9, G + .1, G + FP - .7, { cols: 16, rows: 2, glass, frame, lit: .6, d: -.5, bar: .07, depth: .12 });
bar(b, ef, -EW, EW, G + FP - .7, G + FP, -.6, .06, white);
for (let i = 1; i < 6; i++) { const u = -EW + i * 2 * EW / 6; bar(b, ef, u - .35, u + .35, G, G + FP - .7, -.5, .1, brown); }
for (const c of [-2.5, 2.5]) { // sliding doors
  bar(b, ef, c - 1.9, c + 1.9, G + .05, G + 3, -.42, -.12, frame);
  for (const s of BOTH) { panel(b, ef, c + (s < 0 ? -1.75 : .05), c + (s < 0 ? -.05 : 1.75), G + .1, G + 2.65, -.1, 0x8d9ea2, GLOW); bar(b, ef, c + s * .16 - .03, c + s * .16 + .03, G + .8, G + 1.7, -.1, -.03, HUE.steel); }
  panel(b, ef, c - 1.7, c + 1.7, G + 1.35, G + 1.42, -.085, 0xb9bdb8);
}
// Entrance canopy on four columns with the hospital name.
{ const f = wallFrame('front', Z1, EX), W = 9, D = 3.4, y = G + 3.55;
  addBox(b, EX - W, EX + W, y, y + .95, Z1 + .06, Z1 + D, white, 0, { bottom: true });
  addBox(b, EX - W - .12, EX + W + .12, y + .95, y + 1.08, Z1, Z1 + D + .12, HUE.steel, 0, { bottom: true });
  panel(b, f, -W, W, y + .06, y + .16, D + .012, blue);
  signText(b, f, '전남대학교병원', 0, y + .24, .62, { d: D + .03, hex: blue, gap: .22 });
  for (const u of [-7.4, -2.6, 2.6, 7.4]) { addPolyFrustum(b, { cx: EX + u, cz: Z1 + D - .55, y0: G - .4, y1: y, r0: .26, r1: .26, sides: 12, hex: 0x9a9a95 }); addPolyFrustum(b, { cx: EX + u, cz: Z1 + D - .55, y0: G - .4, y1: G + .5, r0: .36, r1: .34, sides: 12, hex: base }); }
  for (const u of [-6, -2, 2, 6]) addBox(b, EX + u - .9, EX + u + .9, y - .04, y + .01, Z1 + 1.3, Z1 + 1.6, 0xeadfc4, GLOW, { bottom: true, top: false }); }
// Forecourt slab level with the hall, stepping down with the street to the west.
paving(b, XL, X1 + .3, Z1, Z1 + 3.3, G + .02, { size: 1.1, hex: 0x8f8b83 });
addBox(b, XL, X1 + .3, 0, G - .01, Z1, Z1 + 3.3, base);
for (let i = 0; i < 9; i++) addBox(b, XL - (i + 1) * .34, XL - i * .34, 0, G - (i + 1) * .16, ZL, Z1 + 3.32 + .9, shade(HUE.granite, i % 2 ? 1.04 : .95));
handrail(b, [[XL - 3, G - 1.3, ZL + 1.02], [XL, G + .04, ZL + 1.02]], { step: 1.1, r: .022 });
for (let i = 0; i < 9; i++) { const x = XL + 1.2 + i * 3.4; addPolyFrustum(b, { cx: x, cz: Z1 + 3.05, y0: G, y1: G + .85, r0: .08, r1: .08, sides: 8, hex: 0x55595a }); addPolyFrustum(b, { cx: x, cz: Z1 + 3.05, y0: G + .66, y1: G + .74, r0: .085, r1: .085, sides: 8, hex: 0xb5a04a }); }
for (const x of [XL + 2, X1 - 3.2]) { addBox(b, x - 1, x + 1, G + .38, G + .46, Z1 + .7, Z1 + 1.15, HUE.woodPale, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * .8 - .04, x + s * .8 + .04, G, G + .38, Z1 + .72, Z1 + 1.13, frame); }
// Planter with clipped shrubs under the west block.
addBox(b, X0 + .5, XL - 4.2, 0, G - 1.45, ZL, ZL + 1.2, 0x8a857b); flat(X0 + .65, XL - 4.35, ZL, ZL + 1.05, G - 1.43, 0x5d4d3c);
for (let i = 0; i < 10; i++) { const u = -LW + 1.9 + i * 1.8; bar(b, lf, u - .6, u + .6, G - .72, G - .1, -.02, .06, frame); panel(b, lf, u - .52, u + .52, G - .66, G - .16, .07, i % 4 ? glass : 0xb9a67c, i % 4 ? 0 : GLOW); }
for (let i = 0; i < 11; i++) addBlob(b, { x: X0 + 1.5 + i * 1.55, y: G - 1.2, z: ZL + .55, rx: .85, ry: .5, rz: .5, midHex: i % 3 ? 0x4c5a3c : 0x5e5a3e, jit: .3, seed: 5 + i * 7 });

// Podium roof, seen from the tower: parapets, vents, skylights, walkway.
flat(X0, X1, Z0, Z1, P, roof); flat(X0, XL, Z1, ZL, P, roof);
for (const [a, c, d, e] of [[X0, X1, Z0 - .06, Z0 + .3], [X0 - .06, X0 + .3, Z0, ZL], [X1 - .3, X1 + .06, Z0, Z1], [XL, X1, Z1 - .3, Z1 + .06], [X0, XL, ZL - .3, ZL + .06], [XL - .3, XL + .06, Z1, ZL]]) { addBox(b, a, c, P - .02, P + 1.05, d, e, ivory); addBox(b, a - .05, c + .05, P + 1.05, P + 1.17, d - .05, e + .05, white); }
for (const [x, z] of [[-16, 20], [-6, 20], [8, 19], [17, 19]]) { addBox(b, x - 2.2, x + 2.2, P, P + .5, z - 1.4, z + 1.4, white); addQuad(b, [x - 2, P + .52, z + 1.3], [x + 2, P + .52, z + 1.3], [x + 2, P + .95, z], [x - 2, P + .95, z], 0x66808a, GLOW); addQuad(b, [x + 2, P + .52, z - 1.3], [x - 2, P + .52, z - 1.3], [x - 2, P + .95, z], [x + 2, P + .95, z], 0x7b939b); }
function plant(x, z, y, w = 2.6, d = 2, h = 1.9) { addBox(b, x - w / 2, x + w / 2, y + .2, y + h, z - d / 2, z + d / 2, 0x9ba09f); for (let k = 0; k < 4; k++) for (const [f, l] of [[wallFrame('front', d / 2, x, z), w], [wallFrame('left', w / 2, x, z), d]]) panel(b, f, -l * .42, l * .42, y + .45 + k * .3, y + .57 + k * .3, .015, 0x5c6365); addPolyFrustum(b, { cx: x, cz: z, y0: y + h, y1: y + h + .3, r0: d * .36, r1: d * .36, sides: 12, hex: 0x656c6e }); }
for (const x of [-20, -16, -12, 8, 12, 16]) plant(x, -21, P);
addBox(b, -8, 4, P + .7, P + 1.4, -21.6, -20.6, 0xa5a8a5, 0, { bottom: true }); addBox(b, -2.6, -1.6, P + .7, P + 1.4, -20.6, TZ0, 0xa5a8a5, 0, { bottom: true });

// Ward tower: eight floors of ribbon windows between solid ends.
const TX0 = X0 + .5, TX1 = X1 - .5, TU = (TX1 - TX0) / 2, TX = (TX0 + TX1) / 2, TC = (TZ0 + TZ1) / 2, TV = (TZ1 - TZ0) / 2, tf = wallFrame('front', TZ1, TX), tb = wallFrame('back', -TZ0, TX);
ribbon(tf, -TU, -4.2, P, 8, FT, 18, { sill: .9, head: 2.6, lit: .3 });
ribbon(tf, 4.2, TU, P, 8, FT, 18, { sill: .9, head: 2.6, lit: .3 });
ribbon(tb, -TU, TU, P, 8, FT, 39, { sill: .9, head: 2.6, lit: .25 });
endWall(wallFrame('right', TX1, 0, TC), TV, P, T, FT); endWall(wallFrame('left', -TX0, 0, TC), TV, P, T, FT);
// Lift shaft: a brown tiled spine rising above the roof line.
bar(b, tf, -4.2, 4.2, P, T + 5.4, -.35, 1.5, brown);
for (let y = P + 1.2; y < T + 5; y += 1.2) panel(b, tf, -4.2, 4.2, y, y + .03, 1.512, 0x67503f);
for (const u of [-2.1, 0, 2.1]) { bar(b, tf, u - .42, u + .42, P + 1.1, T - .3, 1.5, 1.62, 0x5a4638); for (let j = 0; j < 8; j++) panel(b, tf, u - .3, u + .3, P + j * FT + 1.2, P + j * FT + 2.7, 1.64, j % 3 === 1 ? 0xc0ad82 : glass, j % 3 === 1 ? GLOW : 0); }
flat(TX0, TX1, TZ0, TZ1, T, roof); parapet(TX0, TX1, TZ0, TZ1, T, 1.15);
bar(b, tf, -TU, TU, T - .12, T + .3, 0, .22, white); bar(b, tb, -TU, TU, T - .12, T + .3, 0, .22, white);
// Machine room, water tanks and the roof name sign facing the street.
{ const y1 = T + 5.4, z0 = -8.6, z1 = TZ1 - .35;
  addBox(b, TX - 4.2, TX + 4.2, T, y1, z0, z1, ivory); addBox(b, TX - 4.5, TX + 4.5, y1, y1 + .25, z0 - .3, TZ1 + 1.75, white, 0, { bottom: true });
  addBox(b, TX - 11, TX - 4.2, T, T + 3.3, z0 + 1, 2, ivoryD); addBox(b, TX - 11.2, TX - 4.2, T + 3.3, T + 3.5, z0 + .8, 2.2, white);
  const wl = wallFrame('front', 2, TX - 7.6); for (const u of [-1.7, 0, 1.7]) panel(b, wl, u - .55, u + .55, T + 1.2, T + 2.4, .02, glass);
  for (const x of [8, 12.4]) { addPolyFrustum(b, { cx: TX + x, cz: -4, y0: T + .5, y1: T + 3.1, r0: 1.7, r1: 1.7, sides: 16, hex: 0x7c94a0 }); addPolyFrustum(b, { cx: TX + x, cz: -4, y0: T + 3.1, y1: T + 3.55, r0: 1.7, r1: .4, sides: 16, hex: 0x8aa0aa }); addBox(b, TX + x - 1.6, TX + x + 1.6, T, T + .5, -5.6, -2.4, 0x85837d); }
  for (const x of [-22, -18.5, 18]) plant(TX + x, -5, T, 2.8, 2.2, 2.1);
  addStrut(b, [TX, y1, -4], [TX, y1 + 3.3, -4], .06, HUE.steel);
  const F = wallFrame('front', TZ1 - .4, TX), u0 = -23.4, u1 = -5.4;
  for (let i = 0; i <= 7; i++) { const u = u0 + .3 + i * (u1 - u0 - .6) / 7; addStrut(b, F(u, T + 1, -.12), F(u, T + 3.9, -.12), .06, frame); addStrut(b, F(u, T + .1, -1.7), F(u, T + 3.4, -.12), .05, frame); }
  for (const y of [T + 1.55, T + 3.7]) addStrut(b, F(u0, y, -.12), F(u1, y, -.12), .05, frame);
  signText(b, F, '전남대학교병원', (u0 + u1) / 2, T + 1.65, 1.95, { d: .06, hex: 0x3f7ba3, bucket: GLOW, w: .15, gap: .32 });
}
await finishModel(b, id, { quantum: .002, fine: 1 });
