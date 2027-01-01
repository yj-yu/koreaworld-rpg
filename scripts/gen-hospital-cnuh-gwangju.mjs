// Chonnam National University Hospital, Building 1, Hak-dong, Gwangju: a long
// ward slab along the forecourt, a lower and deeper clinic block parallel to it
// and a low court between them, with a long drop-off canopy in front. Plan,
// bearing, roof levels, roof garden and canopy follow the mapped outline
// (public/korea at 35.1419 N, 126.9216 E, 49 m high) and aerial views.
// The Encyclopedia of Korean Culture gives eleven storeys. Lower heights,
// cladding, window rhythm, entrance and signs are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1979, [.6, .52, .36]), id = 'hospital-cnuh-gwangju', E = 5, G = 5.6;   // pivot ground, hall floor
const ivory = 0xb2ada0, ivoryD = 0x969085, brown = 0x74604f, white = 0xc6c6bf, base = 0x77726a, glass = 0x465c67, frame = 0x5b646a, sash = 0x525f66, roof = 0x8f9593, blind = 0xb3ad9c, blue = 0x2f5470, soil = 0x75614c;
// Ground above the pivot, along the forecourt side (east to west).
const GX = [[-40, 3.1], [-32, 3.6], [-24, 3.7], [-16, 3.2], [-8, 2.1], [0, .6], [8, -.6], [16, -1.6], [24, -2.5], [32, -3], [40, -3]];
const ground = x => { for (let i = 1; i < GX.length; i++) if (x <= GX[i][0]) { const [a, p] = GX[i - 1], [c, q] = GX[i]; return E + p + (q - p) * (x - a) / (c - a); } return E - 3; };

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

function plant(x, z, y, w = 2.6, d = 2, h = 1.9) { addBox(b, x - w / 2, x + w / 2, y + .2, y + h, z - d / 2, z + d / 2, 0x9ba09f); for (let k = 0; k < 4; k++) for (const [f, l] of [[wallFrame('front', d / 2, x, z), w], [wallFrame('left', w / 2, x, z), d]]) panel(b, f, -l * .42, l * .42, y + .45 + k * .3, y + .57 + k * .3, .015, 0x5c6365); addPolyFrustum(b, { cx: x, cz: z, y0: y + h, y1: y + h + .3, r0: d * .36, r1: d * .36, sides: 12, hex: 0x656c6e }); }
// Ward slab: eleven storeys, 60 m long, its long side to the forecourt.
const FT = 3.75, NF = 11, T = G + NF * FT, X0 = -28.6, X1 = 31, Z0 = 12.6, Z1 = 25.8, U = (X1 - X0) / 2, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2, V = (Z1 - Z0) / 2;
const nf = wallFrame('front', Z1, CX), nb = wallFrame('back', -Z0, CX), nw = wallFrame('right', X1, 0, CZ), ne = wallFrame('left', -X0, 0, CZ);
addBox(b, X0 + .04, X1 - .04, 0, G + .1, Z0 + .04, Z1 - .04, base);
for (let i = 0; i < 9; i++) { const u = 5.5 + i * 2.6 , y = G - 1.25; if (y > ground(CX + u) + .3) { bar(b, nf, u - .9, u + .9, y - .55, y + .7, -.02, .06, frame); panel(b, nf, u - .8, u + .8, y - .45, y + .6, .07, i % 3 ? glass : 0xb9a67c, i % 3 ? 0 : GLOW); } }
ribbon(nf, -U, -8 - CX, G, 1, FT, 7, { head: 2.8, lit: .4, group: 7 }); ribbon(nf, 10 - CX, U, G, 1, FT, 7, { head: 2.8, lit: .4, group: 7 });
ribbon(nf, -U, U, G + FT, NF - 1, FT, 24, { sill: .95, head: 2.65, lit: .28, group: 4, courses: 1 });
ribbon(nb, -U, U, G + 2 * FT, NF - 2, FT, 20, { sill: .95, head: 2.65, lit: .28, group: 4, courses: 0 });
panel(b, nb, -U, U, G, G + 2 * FT, 0, ivory);
endWall(nw, V, G, T, FT); endWall(ne, V, G, T, FT);
// Glazed entrance hall in the middle of the front.
{ const f = wallFrame('front', Z1, 1);
  curtainWall(b, f, -9, 9, G + .1, G + FT - .5, { cols: 12, rows: 2, glass, frame, lit: .6, d: -.4, bar: .07, depth: .12 });
  bar(b, f, -9, 9, G + FT - .5, G + FT, -.5, .06, white); bar(b, f, -9, 9, G, G + .1, -.5, .02, base);
  for (const c of [-2.6, 2.6]) { bar(b, f, c - 1.9, c + 1.9, G + .05, G + 2.9, -.35, -.05, frame); for (const s of BOTH) panel(b, f, c + (s < 0 ? -1.75 : .05), c + (s < 0 ? -.05 : 1.75), G + .1, G + 2.6, -.03, 0x8d9ea2, GLOW); } }
// Lift shafts and service towers on the court side.
for (const [x0, x1, z, h] of [[-20, -12, 9.8, T + 3], [2.5, 9, 10.2, T - 1]]) { addBox(b, x0, x1, G, h, z, Z0 + .3, ivoryD); const f = wallFrame('back', -z, (x0 + x1) / 2), w = (x1 - x0) / 2; for (let y = G + FT * 2; y < h - 1; y += FT) panel(b, f, -w * .6, w * .6, y + 1, y + 2.2, .02, glass); addBox(b, x0 - .1, x1 + .1, h, h + .2, z - .1, Z0 + .3, white); }
// Roof garden with round beds on the western two thirds, plant and a machine room to the east.
flat(X0, X1, Z0, Z1, T, roof); parapet(X0, X1, Z0, Z1, T, 1.15, white);
addBox(b, X0, X1, T - .5, T + .1, Z1 - .02, Z1 + .16, white);
flat(-9.5, X1 - .4, Z0 + .4, Z1 - 1.4, T + .05, soil); flat(-9.5, X1 - .4, Z1 - 1.4, Z1 - .4, T + .06, 0xb9b8b0);
for (const [x, z, r, c] of [[10, 20.6, 3.4, 0x5b6340], [-2, 18.6, 3, 0x59603f], [23.5, 16.6, 1.7, 0x7d5d42]]) {
  addPolyFrustum(b, { cx: x, cz: z, y0: T, y1: T + .22, r0: r + .3, r1: r + .3, sides: 18, hex: 0x93826a }); addPolyFrustum(b, { cx: x, cz: z, y0: T + .2, y1: T + .34, r0: r, r1: r * .96, sides: 18, hex: c });
  for (let i = 0; i < 6; i++) { const a = i * 2.4, q = r * .25 * Math.sqrt(i) + .3; addBlob(b, { x: x + Math.cos(a) * q, y: T + .5, z: z + Math.sin(a) * q, rx: .7, ry: .45, rz: .7, midHex: i % 3 ? 0x55603d : 0x6b5c3e, jit: .3, seed: 5 + i * 7 }); } }
for (const x of [-11.2, -13.8, -16.4]) for (const z of [16.2, 19.2]) plant(x, z, T, 2.2, 2.4, 2);
addBox(b, X0 + .4, -19, T, T + 4.3, Z0 + .5, Z1 - 3.4, ivory); addBox(b, X0 + .2, -18.8, T + 4.3, T + 4.55, Z0 + .3, Z1 - 3.2, white); addBox(b, -19, -17.6, T, T + 2.6, Z0 + 2, Z1 - 1, 0x9a6a5a);
panel(b, wallFrame('front', Z1 - 3.4, -23.6), -3, 3, T + 1.4, T + 2.6, .02, glass);
addStrut(b, [-24, T + 4.5, 17], [-24, 54.8, 17], .06, HUE.steel);
{ const F = wallFrame('front', Z1 - .3, 0), u0 = 2, u1 = 22; // name on the roof edge towards the forecourt
  for (let i = 0; i <= 6; i++) { const u = u0 + .3 + i * (u1 - u0 - .6) / 6; addStrut(b, F(u, T + 1, -.12), F(u, T + 3.9, -.12), .06, frame); addStrut(b, F(u, T + .1, -1.7), F(u, T + 3.4, -.12), .05, frame); }
  for (const y of [T + 1.55, T + 3.7]) addStrut(b, F(u0, y, -.12), F(u1, y, -.12), .05, frame);
  signText(b, F, '전남대학교병원', (u0 + u1) / 2, T + 1.65, 2.05, { d: .06, hex: 0x3f7ba3, bucket: GLOW, w: .15, gap: .36 }); }

// Low link over the court, and the annex under the slab's western end.
const P = G + 2 * 4.2, ZS = -6.6, SX = -26.6;
addBox(b, SX, 23.6, 0, P, ZS - .2, Z0 + .2, ivory); flat(SX, 24, ZS, Z0, P + .02, 0x6d706c);
ribbon(wallFrame('right', 24, 0, 2.5), -9, 5, G, 2, 4.2, 5, { head: 3, lit: .3, courses: 1 });
for (const x of [-20, -12, -4, 4]) { addBox(b, x - 2.4, x + 2.4, P, P + .5, .6, 4.4, white); addQuad(b, [x - 2.2, P + .52, 4.2], [x + 2.2, P + .52, 4.2], [x + 2.2, P + 1.1, 2.5], [x - 2.2, P + 1.1, 2.5], 0x66808a, GLOW); addQuad(b, [x + 2.2, P + .52, .8], [x - 2.2, P + .52, .8], [x - 2.2, P + 1.1, 2.5], [x + 2.2, P + 1.1, 2.5], 0x7b939b); }
addBox(b, 11, 27.6, 0, P + 4, 6.6, Z0 + .2, ivoryD); addQuad(b, [10.8, P + 4.05, 9.6], [27.8, P + 4.05, 9.6], [27.8, P + 4.9, Z0], [10.8, P + 4.9, Z0], 0x7f8587); addQuad(b, [10.8, P + 3.2, 6.4], [27.8, P + 3.2, 6.4], [27.8, P + 4.05, 9.6], [10.8, P + 4.05, 9.6], 0xa29a90);
{ const f = wallFrame('right', 27.6, 0, 9.6); for (let j = 0; j < 3; j++) { panel(b, f, -2.3, 2.3, G + j * 4 + 1, G + j * 4 + 2.7, .03, glass); panel(b, f, -.05, .05, G + j * 4 + 1, G + j * 4 + 2.7, .05, frame); } }

// Clinic block: parallel to the slab, three roof levels, and a head block to the street.
const F2 = 4, H1 = G + 5 * F2, H2 = G + 7 * F2, HW = G + 5 * F2 + 1.2, SZ = -34.6, SX1 = 9.8, HX = 25.2;
addBox(b, SX + .04, HX - .04, 0, G + .1, SZ + .04, ZS - .04, base);
{ const c = (SX + SX1) / 2, w = (SX1 - SX) / 2, s = wallFrame('back', -SZ, c), n = wallFrame('front', ZS, c);
  ribbon(s, -w, w, G, 5, F2, 14, { head: 2.9, lit: .25, group: 2, courses: 1 }); ribbon(n, -w, w, P, 3, (H1 - P) / 3, 14, { head: 2.8, lit: .3, group: 2, courses: 0 });
  panel(b, wallFrame('left', -SX, 0, (SZ + ZS) / 2), -14, 14, G, H1, 0, ivory);
  addBox(b, SX, SX1, H1 - .3, H1, SZ, ZS, 0xa4abaa);
  for (const [a, d, z0, z1] of [[SX, SX1, SZ, SZ + .3], [SX, SX1, ZS - .3, ZS], [SX, SX + .3, SZ, ZS]]) addBox(b, a, d, H1 - .05, H1 + .8, z0, z1, white);
  for (let i = 1; i < 6; i++) { const x = SX + i * (SX1 - SX) / 6; addBox(b, x - .04, x + .04, H1, H1 + .06, SZ + .3, ZS - .3, 0x8c9392); }
  // Raised middle strip.
  const z0 = -26.4, z1 = -16.4, x1 = 7.8, cc = (SX + x1) / 2, ww = (x1 - SX) / 2;
  addBox(b, SX, x1, H1, H2, z0, z1, ivoryD);
  for (const f of [wallFrame('front', z1, cc), wallFrame('back', -z0, cc)]) for (let j = 0; j < 2; j++) for (let i = 0; i < 11; i++) { const u = -ww + 1.2 + i * (2 * ww - 2.4) / 11, on = b.rng() < .3; panel(b, f, u + .15, u + (2 * ww - 2.4) / 11 - .15, H1 + j * F2 + 1, H1 + j * F2 + 2.8, .03, on ? 0xc0ad82 : jitter(b, glass, .2), on ? GLOW : 0); }
  panel(b, wallFrame('right', x1, 0, -21.4), -1, 1, H1 + 1, H2 - 1, .03, glass);
  flat(SX, x1, z0, z1, H2 + .02, 0xa9afad); for (const [a, d, p, q] of [[SX, x1, z0, z0 + .3], [SX, x1, z1 - .3, z1], [SX, SX + .3, z0, z1], [x1 - .3, x1, z0, z1]]) addBox(b, a, d, H2 - .02, H2 + .7, p, q, white);
  for (const x of [-1.5, -3.5]) addPolyFrustum(b, { cx: x, cz: -21, y0: H2, y1: H2 + .7, r0: .35, r1: .35, sides: 8, hex: 0x6e7678 }); }
{ const c = (SX1 + HX) / 2, w = (HX - SX1) / 2, f = wallFrame('right', HX, 0, (SZ + ZS + 2) / 2), v = (ZS + 2 - SZ) / 2, z1 = ZS + 2;
  addBox(b, SX1, HX - .4, G, HW, SZ + .4, z1 - .4, ivory);
  ribbon(f, -v, v, G, 5, F2, 11, { head: 2.9, lit: .3, group: 11, courses: 1 }); ribbon(wallFrame('back', -SZ, c), -w, w, G, 5, F2, 5, { head: 2.9, lit: .3, group: 5, courses: 1 }); ribbon(wallFrame('front', z1, c), -w, w, P, 3, (H1 - P) / 3, 5, { head: 2.8, lit: .3, group: 5, courses: 0 });
  panel(b, wallFrame('left', -SX1, 0, z1 - 1), -1, 1, P, HW, 0, ivory);
  addBox(b, SX1, HX, H1, HW, SZ, z1, white); flat(SX1 + .3, HX - .3, SZ + .3, z1 - .3, HW + .02, 0x9ca4a5);
  for (const [a, d, p, q] of [[SX1, HX, SZ, SZ + .3], [SX1, HX, z1 - .3, z1], [HX - .3, HX, SZ, z1], [SX1, SX1 + .3, SZ, -16]]) addBox(b, a, d, HW - .02, HW + .8, p, q, white);
  addBox(b, SX1, 16.4, HW, HW + 4.2, -16, -6.8, ivoryD); addBox(b, SX1 - .15, 16.6, HW + 4.2, HW + 4.45, -16.2, -6.6, 0xc4c3b8);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) plant(12.2 + i * 2.1, -30.6 + k * 3.4, HW, 1.6, 2.4, 1.5); plant(19.5, -21, HW, 3, 2.4, 2.2);
  signText(b, wallFrame('right', HX, 0, (SZ + z1) / 2), '전남대학교병원', 0, H1 - .9, 1.5, { d: .1, hex: blue, gap: .3 }); }

// Drop-off canopy: a long flat roof that steps down with the street, linked to the hall.
{ const run = [[-16, -4], [-4, 8], [8, 19], [19, 30]], z0 = 36.6, z1 = 41;
  run.forEach(([a, c], i) => { const g = Math.max(ground(a), ground(c)), y = g + 3.1;
    addBox(b, a, c, y, y + .45, z0, z1, 0xb4b9ba, 0, { bottom: true }); flat(a + .3, c - .3, z0 + .3, z1 - .3, y + .47, 0x7e8a90);
    for (const x of [a + 1.2, c - 1.2]) for (const z of [z0 + .7, z1 - .7]) addPolyFrustum(b, { cx: x, cz: z, y0: Math.max(0, ground(x) - 1), y1: y, r0: .14, r1: .14, sides: 8, hex: 0x9a9d9d });
    for (const x of [a + 3.5, c - 3.5]) addBox(b, x - .7, x + .7, y - .03, y + .01, 38.6, 38.9, 0xeadfc4, GLOW, { bottom: true, top: false });
    if (i === 1) { addBox(b, -2.6, 4.6, y + .5, y + .95, Z1, z0 + .6, 0xb4b9ba, 0, { bottom: true }); for (const x of [-2, 4]) addPolyFrustum(b, { cx: x, cz: 31, y0: 0, y1: y + .5, r0: .16, r1: .16, sides: 8, hex: 0x9a9d9d }); signText(b, wallFrame('front', z1, 2), '전남대학교병원', 0, y + .52, .95, { d: .02, hex: blue, gap: .22 }); } });
  // Level paved landing at the doors, with a ramped pavement each side.
  paving(b, -4, 7, Z1, 31.6, G + .02, { size: 1.6, hex: 0x8f8b83 }); addBox(b, -4, 7, 0, G - .01, Z1, 31.6, base);
  for (let i = 0; i < 6; i++) addBox(b, 7 + i * .34, 7 + (i + 1) * .34, 0, G - (i + 1) * .16, Z1, 31.6, shade(HUE.granite, i % 2 ? 1.04 : .95)); }
await finishModel(b, id, { quantum: .002, fine: 1 });
