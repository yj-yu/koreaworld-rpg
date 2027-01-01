// Jeonbuk National University Hospital, main building, Geumam-dong, Jeonju:
// two tall ward slabs set one behind the other and joined by a core, over a wide
// podium with a clinic wing, a glazed atrium, a sunken garden court and a long
// entrance canopy. The mapped outlines (public/korea round 35.8470 N, 127.1412 E,
// 33 m and 11 m high) give bearing and main walls; aerial views give the slabs,
// the eastern wing, the atrium, the roof colours and the canopy.
// A hospital architecture survey dates it to 1987. Storey heights, lower heights,
// entrance details, signs and small roof plant are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, bar, curtainWall, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1987, [.6, .54, .4]), id = 'hospital-jbuh-jeonju', E = 8.5, G = E + 1.6;     // pivot ground, entrance floor
const wall = 0xb4aca0, wallD = 0x958d82, stone = 0x8a7f74, stoneD = 0x6e655c, white = 0xc9c9c3, glass = 0x3f5561, frame = 0x4f585d, navy = 0x454c58, moss = 0x4f7f68, dust = 0x7a7064, blind = 0xb0ada2, teal = 0x2f5f66, pale = 0xa3a9ae;
const F1 = 4.2, F2 = 3.7, L0 = G - F1, P = G + 2 * F1, NW = 6, T = P + NW * F2;               // lower floor, podium roof, ward roof
const warm = () => shade(0xc4b691, .8 + b.rng() * .3);

// Wall from p to q, outside on the right-hand side seen from above with z down.
const run = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d]]; };
const cap = (f, l, y, h = 1.15, a = 0, hex = wall) => { bar(b, f, a, l, y - .03, y + h, -.3, .12, hex); addQuad(b, f(l, y, -.3), f(a, y, -.3), f(a, y + h, -.3), f(l, y + h, -.3), hex); bar(b, f, a - .05, l + .05, y + h, y + h + .13, -.36, .2, white); addQuad(b, f(l, y + h, -.36), f(a, y + h, -.36), f(a, y + h + .13, -.36), f(l, y + h + .13, -.36), white); };
const base = (f, l, y1, hex = stoneD) => { bar(b, f, 0, l, 0, y1, -.4, .12, hex); for (let y = y1 - .7; y > .3; y -= .7) panel(b, f, 0, l, y, y + .025, .132, shade(hex, .75)); };
const flat = (x0, x1, z0, z1, y, hex, k = 0) => addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex, k);
function plant(x, z, y, w = 2.6, d = 2, h = 1.9) { addBox(b, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, 0x9ba09f); for (let k = 0; k < 3; k++) for (const [f, l] of [[wallFrame('front', d / 2, x, z), w], [wallFrame('left', w / 2, x, z), d]]) panel(b, f, -l * .42, l * .42, y + .5 + k * .38, y + .66 + k * .38, .015, 0x5c6365); addPolyFrustum(b, { cx: x, cz: z, y0: y + h, y1: y + h + .3, r0: d * .36, r1: d * .36, sides: 12, hex: 0x656c6e }); }

// Egg-crate front: deep floor bands and fins with a window in every cell.
function crate(f, u0, u1, y0, n, fh, { cell = 3.1, lit = .22, fin = .34, deep = .5, sill = 1, hex = wall } = {}) {
  const m = Math.max(1, Math.round((u1 - u0) / cell)), w = (u1 - u0) / m;
  for (let j = 0; j < n; j++) {
    const y = y0 + j * fh; panel(b, f, u0, u1, y + sill, y + fh - .45, -deep, jitter(b, glass, .12));
    for (let i = 0; i < m; i++) { const r = b.rng(), p = u0 + i * w + fin / 2 + .1, q = p + w - fin - .2; if (r < lit) panel(b, f, p, r < lit * .5 ? (p + q) / 2 - .04 : q, y + sill + .05, y + fh - .5, .02 - deep, warm(), GLOW); else if (r > .62) panel(b, f, p, q, y + sill + .05 + (fh - sill - .5) * (r - .3), y + fh - .5, .02 - deep, jitter(b, blind, .1)); }
    bar(b, f, u0, u1, y ? y - .45 : y, y + sill, -deep, 0, jitter(b, hex, .03));
  }
  bar(b, f, u0, u1, y0 + n * fh - .45, y0 + n * fh, -deep, 0, hex);
  for (let i = 0; i <= m; i++) { const u = Math.min(u1 - fin / 2, Math.max(u0 + fin / 2, u0 + i * w)); bar(b, f, u - fin / 2, u + fin / 2, y0, y0 + n * fh, -deep, .14, shade(hex, i % 2 ? 1.03 : .98)); }
}
// Bare concrete end of a ward slab with a stair slit.
function blank(f, l, y0, y1, fh) { panel(b, f, 0, l, y0, y1, 0, 0x7d776f); for (let y = y0 + fh; y < y1 - .1; y += fh) panel(b, f, 0, l, y - .03, y + .03, .014, 0x68635c); const m = l * .55; panel(b, f, m - .9, m + .9, y0 + 1, y1 - 1, .02, glass); for (let y = y0 + fh; y < y1 - 1; y += fh) panel(b, f, m - .9, m + .9, y - .5, y + .4, .035, wallD); }
const rim = (x0, x1, z0, z1, y, h = 1, hex = wall) => { for (const [a, c, d, e] of [[x0, x1, z1 - .3, z1 + .1], [x0, x1, z0 - .1, z0 + .3], [x0 - .1, x0 + .3, z0, z1], [x1 - .3, x1 + .1, z0, z1]]) addBox(b, a, c, y - .03, y + h, d, e, hex); };

// Podium: everything below the wards, buried where the ground falls to the north-east.
const X0 = -51.2, X1 = 45, Z0 = -30, Z1 = 34;
addBox(b, X0 + .6, X1 - .6, 0, P - .1, Z0 + .6, Z1 - .6, stoneD);
{ let l, f;
  [l, f] = run(X1, Z1, X1, Z0); base(f, l, L0 - F1); crate(f, 0, l, L0 - F1, 5, F1, { cell: 5.2, lit: .15 });
  [l, f] = run(X1, Z0, X0, Z0); base(f, l, L0 - F1); crate(f, 0, l, L0 - F1, 4, F1, { cell: 5.4, lit: .15 });
  [l, f] = run(X0, Z0, X0, Z1); base(f, l, L0); crate(f, 0, l, L0, 3, F1, { cell: 5.4, lit: .2 }); }
flat(X0, X1, Z0, Z1, P, navy); rim(X0, X1, Z0, Z1, P, .9);
// East wing one floor higher, dark roof, white ducts and a green patch.
addBox(b, 28, X1, P, P + F1, -28, Z1, wall); flat(28.3, X1 - .3, -27.7, Z1 - .3, P + F1 + .02, navy); rim(28, X1, -28, Z1, P + F1, .7);
flat(35, 44, 2, 15, P + F1 + .04, 0x35635c); for (const [x, z, w, d] of [[33, 5, 5, 1.2], [32, 9, 1.2, 7], [34, 13, 5, 1.2], [30.6, 28, 1.6, 8], [37, -12, 4, 1.4]]) addBox(b, x - w / 2, x + w / 2, P + F1, P + F1 + 1.3, z - d / 2, z + d / 2, white);
addBox(b, 31, 38, P + F1, P + F1 + 3.4, -7, 1, wallD); flat(31.2, 37.8, -6.8, .8, P + F1 + 3.42, 0x5c5f60);
// North-east roof: green waterproofing round a raised dark plant deck with white tanks.
flat(1, 27.6, -29.6, -6.6, P + .03, moss); addBox(b, 6, 25.4, P, P + 5, -26.5, -10.5, wallD); flat(6.4, 25, -26.1, -10.9, P + 5.02, navy); rim(6, 25.4, -26.5, -10.5, P + 5, .8, white);
for (let i = 0; i < 5; i++) { addPolyFrustum(b, { cx: 10 + i * 3, cz: -14, y0: P + 5, y1: P + 7, r0: 1.05, r1: 1.05, sides: 10, hex: white }); }
addBox(b, 6.4, 25, P + 5, P + 6.6, -20.4, -20, 0x2c3138);
flat(1, 14, -6.4, -1, P + .05, moss);

// Two ward slabs and the core between them.
const slab = (x0, x1, z0, z1, skip) => {
  let l, f; addBox(b, x0 + .55, x1 - .02, P, T - .02, z0 + .55, z1 - .55, stoneD);
  [l, f] = run(x0, z1, x1, z1); crate(f, 0, l, P, NW, F2, { cell: 2.9 }); cap(f, l, T);
  [l, f] = run(x1, z1, x1, z0); blank(f, l, P, T, F2); cap(f, l, T);
  [l, f] = run(x1, z0, x0, z0); crate(f, 0, l, P, NW, F2, { cell: 2.9, lit: .16 }); cap(f, l, T);
  [l, f] = run(x0, z0, x0, z1); blank(f, l, P, T, F2); cap(f, l, T); flat(x0, x1, z0, z1, T, navy); };
const CZ0 = -6, CZ1 = 11;
slab(-39.5, 0, -26.5, -3.4); slab(-14, 25, 11, Z1);
{ const H = T + 3.6; addBox(b, -15.5, 0, P, H, CZ0 - 6, CZ1 + .2, wall); addBox(b, -15.8, .3, H, H + .3, CZ0 - 6.2, CZ1 + .4, pale); flat(-15.8, .3, CZ0 - 6.2, CZ1 + .4, H + .32, pale);
  for (const s of ['left', 'right']) { const f = wallFrame(s, s === 'left' ? 15.5 : 0, 0, 3.6); for (let j = 0; j < NW; j++) for (const u of [-3.4, 0, 3.4]) panel(b, f, u - 1.1, u + 1.1, P + j * F2 + 1, P + j * F2 + 2.7, .03, b.rng() < .3 ? warm() : glass, b.rng() < .3 ? GLOW : 0); } }
// Roof patches, plant and lift rooms as they lie on the dark roofs.
flat(-29, -15.6, -14, -4, T + .03, 0x3f6d5c); addPolyFrustum(b, { cx: -25, cz: -9, y0: T, y1: T + .3, r0: 3.4, r1: 3.2, sides: 16, hex: dust });
addBox(b, -39, -32.5, T, T + 2.8, -13, -7.6, wallD); flat(-39.2, -32.3, -13.2, -7.4, T + 2.82, 0x7fa287); addBox(b, 17, 23.4, T, T + 2.8, 16.4, 21, wallD); flat(16.8, 23.6, 16.2, 21.2, T + 2.82, 0x7fa287);
for (const [x, z] of [[-34, -21], [-30.6, -22.4], [-21, -21], [-9, -20], [4, 22], [7, 23.4], [5, 19.6]]) plant(x, z, T, 2.4, 1.8, 1.5);
for (let i = 0; i < 4; i++) addBox(b, 15 + i * 2, 15.8 + i * 2, T + .3, T + .9, 24, 31, white);
{ const y = T + .1, f = wallFrame('front', Z1 + .1, 5.5); bar(b, f, -11, 11, y, y + 2.6, -.2, .06, wall); signText(b, f, '전북대학교병원', 0, y + .5, 1.7, { d: .1, hex: 0x2f7078, bucket: GLOW, w: .15, gap: .32 }); }

// West terrace beside the back slab, white covered way, and the glazed atrium.
addBox(b, X0, -39.5, P, P + F2 * 2, Z0 + .1, -4, wall); flat(X0 + .3, -39.8, Z0 + .4, -4.3, P + F2 * 2 + .02, 0x57563f); rim(X0, -39.5, Z0 + .1, -4, P + F2 * 2, .7); flat(X0 + .5, -46, Z0 + .6, -20, P + F2 * 2 + .04, moss);
addBox(b, X0, -45.8, P, P + 3.4, -4, 27, white); flat(X0 - .15, -45.6, -4.1, 27.2, P + 3.43, 0xd6d4cc); addBox(b, X0 + .2, -40.5, P + 3.4, P + 6.2, -3.8, 4, white);
{ const x0 = -64, x1 = X0, z0 = Z0, z1 = 19, y = P + 2, r = 3.2; // roof of dark glass squares
  addBox(b, x0 + .5, x1, 0, L0 - 1.5, z0 + .3, z1 - .3, stoneD);
  for (const [side, d] of [['front', z1], ['back', -z0]]) { const f = wallFrame(side, d, (x0 + x1) / 2), w = (x1 - x0) / 2; curtainWall(b, f, -w, w, L0 - 1.5, y - .5, { cols: 5, rows: 5, glass, frame: white, lit: .3, bar: .14, depth: .12 }); bar(b, f, -w, w, y - .5, y + .2, -.3, .15, white); if (side === 'front') { bar(b, f, -2.6, 2.6, L0 - 1.5, L0 + 1.6, 0, 1.2, white); panel(b, f, -2.1, 2.1, L0 - 1.4, L0 + 1.2, 1.22, 0x8b9ca0, GLOW); } }
  const f = wallFrame('left', -x0, 0, (z0 + z1) / 2), w = (z1 - z0) / 2; panel(b, f, -w, w, 0, y, 0, wallD);
  const m = 4, n = 15; for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = x0 + i * (x1 - x0) / m, c = a + (x1 - x0) / m, d = z0 + j * (z1 - z0) / n, e = d + (z1 - z0) / n; flat(a, c, d, e, y, jitter(b, 0x2f4540, .2)); }
  for (let i = 0; i <= m; i++) { const a = x0 + i * (x1 - x0) / m; addBox(b, a - .1, a + .1, y, y + .16, z0, z1, 0x9ba39f); } for (let j = 0; j <= n; j++) { const d = z0 + j * (z1 - z0) / n; addBox(b, x0, x1, y, y + .16, d - .1, d + .1, 0x9ba39f); } }

// Clinic wing in front of the back slab: two dusty flat roofs, the inner one a floor higher.
const CX = -13.2, CZ = 54, CM = 28;
addBox(b, X0 + .6, CX - .02, 0, P - .1, Z1 - 1, CZ - .6, stoneD);
{ let l, f; [l, f] = run(X0, Z1, X0, CZ); base(f, l, L0); crate(f, 0, l, L0, 3, F1, { cell: 4 });
  [l, f] = run(X0, CZ, CX, CZ); base(f, l, L0); crate(f, 0, l, L0, 3, F1, { cell: 3.1, lit: .3 }); [l, f] = run(CX, CZ, CX, Z1); base(f, l, G); crate(f, 0, l, G, 2, F1, { cell: 3.4 });
  bar(b, wallFrame('front', CZ, -24), -3.2, 3.2, L0 + 2.9, L0 + 3.4, 0, 2.4, white); panel(b, wallFrame('front', CZ, -24), -2.2, 2.2, L0 + .1, L0 + 2.6, .2, 0x8b9ca0, GLOW); signText(b, wallFrame('front', CZ, -24), '외래진료', 0, L0 + 3.5, .7, { d: 1.6, hex: teal, w: .13, gap: .3 }); }
flat(X0, CX, Z1 - .3, CZ, P + .02, dust); flat(-45.8, -14.1, CM, Z1, P + .02, dust); rim(X0, CX, CM, CZ, P, .8);
addBox(b, -45.6, -14.1, P, P + F1, -3.4, CM, wall); flat(-45.4, -14.3, -3.2, CM - .2, P + F1 + .02, dust); rim(-45.6, -14.1, -3.4, CM, P + F1, .6);
crate(wallFrame('front', CM + .5, -29.85), -15.7, 15.7, P, 1, F1, { cell: 3.9, lit: .3 });
addBox(b, -39, -20, P + F1, P + F1 + 3.2, -3.4, 5, wallD); crate(wallFrame('front', 5.5, -29.5), -9.5, 9.5, P + F1, 1, 3.2, { cell: 3.2, sill: .8 }); flat(-39, -20, -3.2, 5, P + F1 + 3.22, 0x34424d);
for (const [x, z, w, d, h, c] of [[-31, 36, 8, 6, 2.6, 0x34424d], [-37, 41, 6, 7, 2.2, 0x8a4a3a], [-37, 47, 5, 3, 1.8, 0x9a9da0], [-26, 34, 4, 2, 1.6, white], [-18, 26.4, 5, 2.6, 2.4, 0x34424d]]) { addBox(b, x - w / 2, x + w / 2, P, P + h, z - d / 2, z + d / 2, wallD); flat(x - w / 2, x + w / 2, z - d / 2, z + d / 2, P + h + .02, c); }
for (const [x, z] of [[-25, 40], [-22, 42.4], [-27, 44.6]]) plant(x, z, P, 3, 2.2, 1.6);
for (const z of [12, 15.4, 19]) plant(-42, z, P + F1, 2, 2, 1.4);

// Garden court between the wards and the entrance hall, slatted beds on a green deck.
addBox(b, CX, 13, 0, G + F1, Z1 - 1, 45, wallD); flat(CX, 13, Z1, 45, G + F1 + .02, moss);
for (let i = 0; i < 9; i++) addBox(b, -11 + i * 2.5, -9.1 + i * 2.5, G + F1, G + F1 + .45, Z1 + 2, 42.5, i % 2 ? 0x54402f : 0x5d4a35);
// Emergency and imaging wing with a pale metal roof east of the court.
{ const x0 = 13, x1 = 47, z0 = Z1, z1 = 56, y = G + 2 * F1 - 1; addBox(b, x0 + .5, x1 - .5, 0, y, z0, z1 - .6, stoneD);
  let l, f; [l, f] = run(x0, z1, x1, z1); base(f, l, G); crate(f, 0, l, G, 2, F1 - .5, { cell: 2.9, lit: .3 }); [l, f] = run(x1, z1, x1, z0); base(f, l, G); crate(f, 0, l, G, 2, F1 - .5, { cell: 3.8 }); [l, f] = run(x0, z0, x0, z1); base(f, l, G); crate(f, 11, l, G, 2, F1 - .5, { cell: 3.7 });
  flat(x0 - .3, x1 + .3, z0, z1 + .3, y + .3, pale); bar(b, wallFrame('front', z1 + .3, 30), -17.3, 17.3, y - .1, y + .3, -.4, 0, white); bar(b, wallFrame('right', x1 + .3, 0, 45), -11.3, 11, y - .1, y + .3, -.4, 0, white); bar(b, wallFrame('left', .3 - x0, 0, 45), -11, 11.3, y - .1, y + .3, -.4, 0, white);
  for (let i = 1; i < 12; i++) { const x = x0 + i * (x1 - x0) / 12; addBox(b, x - .04, x + .04, y + .3, y + .38, z0, z1 + .3, 0x8f959a); }
  addBox(b, 33, 43, 0, G + .02, z1, z1 + 3.8, 0x85817a); for (let i = 0; i < 4; i++) addBox(b, 33, 43, 0, G - (i + 1) * .17, z1 + 3.8 + i * .36, z1 + 3.8 + (i + 1) * .36, shade(HUE.granite, i % 2 ? 1.04 : .95));
  const e = wallFrame('front', z1, 38); bar(b, e, -4.5, 4.5, G + 3.2, G + 4.3, 0, 3.4, white); panel(b, e, -3.4, 3.4, G + .05, G + 2.9, .2, 0x8b9ca0, GLOW); for (const u of [-4, 4]) addPolyFrustum(b, { cx: 38 + u, cz: z1 + 3, y0: G - 2, y1: G + 3.2, r0: .2, r1: .2, sides: 8, hex: white }); signText(b, e, '응급의료센터', 0, G + 3.42, .66, { d: 3.43, hex: 0xa8392e, bucket: GLOW, w: .14, gap: .26 }); }
// Entrance hall and the long canopy to the street.
{ const f = wallFrame('front', 49, 0), y = G + 4.6; addBox(b, CX + .1, 12.9, 0, G, 45, 48.9, stoneD); addBox(b, CX + .1, 12.9, y, y + 1.2, 45, 49.4, 0x9d968a); flat(CX, 13, 44.8, 49.4, y + 1.22, 0x8f897e);
  curtainWall(b, f, -13, 12.8, G, y, { cols: 14, rows: 2, glass, frame, lit: .6, bar: .07, depth: .12 }); for (const c of [-3.4, 3.4]) { bar(b, f, c - 1.9, c + 1.9, G + .04, G + 2.95, .1, .4, frame); for (const s of BOTH) panel(b, f, c + (s < 0 ? -1.75 : .05), c + (s < 0 ? -.05 : 1.75), G + .1, G + 2.6, .42, 0x8b9ca0, GLOW); }
  // The canopy roof falls gently with the drive below it.
  const x0 = -5.5, x1 = 6.5, z0 = 49.5, z1 = 73, t = z => G + 4.1 - (z - z0) * .11, k = .95, top = 0xaaa396;
  const strip = (a, c, d, e, up, hex) => addQuad(b, [a, t(e) + up, e], [c, t(e) + up, e], [c, t(d) + up, d], [a, t(d) + up, d], hex);
  strip(x0, x1, z0, z1, k, top); addQuad(b, [x0, t(z0), z0], [x1, t(z0), z0], [x1, t(z1), z1], [x0, t(z1), z1], shade(top, .8)); addQuad(b, [x0, t(z1), z1], [x1, t(z1), z1], [x1, t(z1) + k, z1], [x0, t(z1) + k, z1], top);
  addQuad(b, [x1, t(z1), z1], [x1, t(z0), z0], [x1, t(z0) + k, z0], [x1, t(z1) + k, z1], top); addQuad(b, [x0, t(z0), z0], [x0, t(z1), z1], [x0, t(z1) + k, z1], [x0, t(z0) + k, z0], top);
  strip(x0 + 1.2, x1 - 1.2, z0 + .5, z1 - .8, k + .03, 0xbab8af); for (let i = 0; i < 6; i++) strip(x0 + 1.15 + i * 1.92, x0 + 1.25 + i * 1.92, z0 + .5, z1 - .8, k + .06, 0x8f8a80); for (let i = 0; i < 9; i++) strip(x0 + 1.2, x1 - 1.2, 50.2 + i * 2.7, 50.32 + i * 2.7, k + .06, 0x8f8a80);
  for (const z of [55, 63, 71]) for (const x of [x0 + 1, x1 - 1]) addBox(b, x - .45, x + .45, 0, t(z) + .1, z - .45, z + .45, 0x9d968a);
  for (const z of [53, 59, 67]) for (const x of [-2, 3]) addQuad(b, [x - .7, t(z) - .03, z - .15], [x + .7, t(z) - .03, z - .15], [x + .7, t(z + .3) - .03, z + .15], [x - .7, t(z + .3) - .03, z + .15], 0xeadfc4, GLOW);
  signText(b, wallFrame('front', z1, .5), '전북대학교병원', 0, t(z1) + .16, .62, { d: .03, hex: teal, gap: .24 });
  paving(b, -13, 13, 49, 52.6, G + .02, { size: 1.8, hex: 0x8f8b84 }); addBox(b, -13, 13, 0, G - .01, 49, 52.6, stoneD); for (let i = 0; i < 6; i++) addBox(b, -8, 8, 0, G - (i + 1) * .17, 52.6 + i * .36, 52.6 + (i + 1) * .36, shade(HUE.granite, i % 2 ? 1.04 : .95)); }
for (let i = 0; i < 9; i++) addBlob(b, { x: -48 + i * 3.6 + (i > 5 ? 6 : 0), y: Math.max(1, E - 3 + i * .22), z: CZ + 1.4, rx: 1.5, ry: .8, rz: .7, midHex: i % 2 ? 0x4c5a3c : 0x5e5a3e, jit: .3, seed: 3 + i * 5 });
await finishModel(b, id, { quantum: .004, fine: 1 });
