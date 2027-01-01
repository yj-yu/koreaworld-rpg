// Jeju National University Hospital, Ara-dong, Jeju (2009). Rows of long
// parallel blocks step up the slope, turned 16 degrees off the map axes: the
// white lobby and clinic range at the north, a helipad block beside it, two ward
// rows behind garden courts, and a low court building at the south end. Five
// storeys over three basements and the entrance at the first basement level are
// published by the designer; the rows, roofs and courts follow the aerial
// picture. Storey heights, cladding, windows and signs are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2009, [.6, .54, .4]), id = 'hospital-jeju-univ', G = 10.5, E = G - 4.6;   // ground at the pivot, entrance floor
const stone = 0xc2c1bb, stoneD = 0x66666a, pale = 0xcfcec9, white = 0xd6d7d4, alu = 0x9aa3a7, dark = 0x343c42, glass = 0x47626f, basalt = 0x55565a, gravel = 0x857d70, grey = 0x82847f, sea = 0x4f8792, soil = 0x6f6b49, sand = 0xa4936c;
const mix = (a, c, t) => a + (c - a) * t, q4 = (p, q, r, s, hex, k = 0) => addQuad(b, p, q, r, s, hex, k), pick = a => a[Math.floor(b.rng() * a.length)];
// Wall between two [x, z] points; it faces +Z when it runs towards +X.
const wall = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), c = (q[0] - p[0]) / L, s = (q[1] - p[1]) / L, f = (u, y, d = 0) => [p[0] + c * u - s * d, y, p[1] + s * u + c * d]; f.L = L; return f; };
const flat = (x0, x1, z0, z1, y, hex) => q4([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex);
const pane = (f, u0, u1, y0, y1, d, lit = .2, hex = glass) => { const on = b.rng() < lit; panel(b, f, u0, u1, y0, y1, d, on ? shade(0x80918f, .85 + b.rng() * .25) : jitter(b, hex, .15), on ? GLOW : 0); };
// Storeys of windows in a cladding: glass bands (gap 0) or single openings.
function storeys(f, u0, u1, y0, y1, rows, cols, { hex = stone, sill = .36, gap = 0, lit = .18, tint = glass, fin = 0, finHex = hex, skip = () => false } = {}) {
  const h = (y1 - y0) / rows, w = (u1 - u0) / cols; panel(b, f, u0, u1, y0, y1, 0, hex);
  for (let j = 0; j < rows; j++) { let run = 0;
    if (!gap) panel(b, f, u0 + .06, u1 - .06, y0 + (j + sill) * h, y0 + (j + .96) * h, .03, shade(tint, 1.05));   // seen from afar
    for (let i = 0; i < cols; i++) { if (skip(i, j)) { run = 0; continue; } if (gap) { pane(f, u0 + (i + gap) * w, u0 + (i + 1 - gap) * w, y0 + (j + sill) * h, y0 + (j + .94) * h, .04, lit, tint); continue; }
      if (i % 3 === 0) run = Math.min(3, cols - i); if (run) { pane(f, u0 + i * w + .06, u0 + (i + 1) * w - .06, y0 + (j + sill) * h, y0 + (j + .96) * h, .08, lit, tint); } } }
  if (fin) for (let i = 0; i <= cols; i += fin) { const u = u0 + i * w; q4(f(u - .22, y0, .45), f(u + .22, y0, .45), f(u + .22, y1, .45), f(u - .22, y1, .45), finHex); q4(f(u + .22, y0, .45), f(u + .22, y0, 0), f(u + .22, y1, 0), f(u + .22, y1, .45), shade(finHex, .85)); q4(f(u - .22, y0, 0), f(u - .22, y0, .45), f(u - .22, y1, .45), f(u - .22, y1, 0), shade(finHex, .85)); }
}
// Parapet: outer band, top and inner face along a closed outline.
function parapet(pts, y, h, { hex = stone, t = .5, out = .15 } = {}) { pts.forEach((p, i) => { const f = wall(p, pts[(i + 1) % pts.length]), L = f.L; panel(b, f, -out, L + out, y - 1.1, y + h, out, hex); if (out > .2) q4(f(-out, y - 1.1, 0), f(L + out, y - 1.1, 0), f(L + out, y - 1.1, out), f(-out, y - 1.1, out), shade(hex, .8)); q4(f(-out, y + h, out), f(L + out, y + h, out), f(L - t, y + h, -t), f(t, y + h, -t), shade(hex, 1.08)); q4(f(L - t, y, -t), f(t, y, -t), f(t, y + h, -t), f(L - t, y + h, -t), shade(hex, .75)); }); }
// Tilted solar rows on a roof: long along x.
const solar = (x0, x1, z0, z1, y, n = 1, { tilt = .9, cols = 4 } = {}) => { const d = (z1 - z0) / n; for (let k = 0; k < n; k++) { const a = z0 + k * d + .25, c = a + d - .7; for (let i = 0; i < cols; i++) { const u = mix(x0, x1, i / cols), v = mix(x0, x1, (i + 1) / cols) - .12; q4([u, y + .5, c], [v, y + .5, c], [v, y + .5 + tilt, a], [u, y + .5 + tilt, a], jitter(b, 0x2b3645, .13)); } q4([x1, y, a], [x0, y, a], [x0, y + .5 + tilt, a], [x1, y + .5 + tilt, a], 0x6d7478); } };
const disc = (cx, cz, r, y0, y1, hex, n = 24, r1 = r) => addPolyFrustum(b, { cx, cz, y0, y1, r0: r, r1, sides: n, hex });
// A block: u0..u1, v0..v1, window storeys from lo to top, basalt base to the ground, parapet.
function block(u0, u1, v0, v1, lo, top, rows, { roof = grey, bay = 3, sides = 15, sill = .4, lit = .2, fin = 0, rim = white, hex = stone, ph = 1 } = {}) {
  const o = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
  o.forEach((p, i) => { if (!(sides >> i & 1)) return; const f = wall(p, o[(i + 1) % 4]), n = Math.max(2, Math.round(f.L / bay)); storeys(f, 0, f.L, lo, top - .9, rows, n, { sill, lit, fin, finHex: pale, hex }); panel(b, f, 0, f.L, 0, lo + .1, .05, basalt); for (const u of [0, f.L - 1.1]) panel(b, f, u, u + 1.1, lo, top - .9, .12, hex); });
  flat(u0, u1, v0, v1, top, roof); parapet(o, top, ph, { hex: rim, t: .7, out: .12 });
}
const units = (list, y, h = 1.6) => list.forEach(([u, v, w, d], i) => addBox(b, u - w / 2, u + w / 2, y, y + h + i % 2 * .5, v - d / 2, v + d / 2, i % 2 ? 0x9da2a1 : 0xb0b1ac));

// ---- North range: lobby behind tall glass, clinics either side.
const T1 = G + 10.6, f1 = wall([-52.6, 70.4], [53.4, 70.4]), at = u => u + 52.6;
block(-52.6, 53.4, 52, 70.4, E, T1, 4, { sides: 14, roof: white, fin: 3 });
storeys(f1, 0, at(-36), E, T1 - .9, 4, 6, { sill: .4, fin: 3, finHex: pale }); storeys(f1, at(9), 106, E, T1 - .9, 4, 15, { sill: .4, fin: 3, finHex: pale }); panel(b, f1, 0, 106, 0, E + .1, .05, basalt);
for (let i = 0; i < 20; i++) for (let j = 0; j < 4; j++) { const w = 45 / 20, u = at(-36) + i * w, y = E + j * 3.55, door = !j && i > 5 && i < 12; pane(f1, u + .06, u + w - .06, y + .05, y + 3.5, -1.2, door ? 1 : .4); } panel(b, f1, at(-36), at(9), E, T1 - .6, -1.3, dark);
for (let i = 0; i <= 10; i++) { const u = at(-36) + i * 4.5; bar(b, f1, u - .25, u + .25, 0, T1 - .6, -1.3, .5, pale); } for (const y of [3.55, 7.1, 10.65]) bar(b, f1, at(-36), at(9), E + y - .2, E + y + .1, -1.2, -.8, alu); bar(b, f1, at(-36.5), at(9.5), T1 - 1.4, T1 + 1, -1.3, .7, white);
signText(b, f1, '제주대학교병원', at(-13.5), T1 - 1.1, 1.8, { d: .74, hex: 0x2f5d74, gap: .15 });
flat(-39.5, 8.5, 52.8, 69.6, T1 + .05, 0x6f737a); for (let i = 1; i < 8; i++) flat(-39.5 + i * 6 - .06, -39.5 + i * 6 + .06, 52.8, 69.6, T1 + .08, 0x5d6167);
flat(9.6, 32, 55.4, 65.6, T1 + .06, 0x4a4f52); for (let i = 0; i < 16; i++) { const u = 10 + i * 1.4; addBox(b, u, u + .3, T1 + .1, T1 + .9, 55.4, 65.6, white); } units([[42, 61, 7, 5], [-46, 61, 5, 6]], T1);
{ // canopy over the drive, on slim posts, with its paved floor
  const y = E + 4.6; addBox(b, -26, -8.6, y, y + .5, 70.4, 85.2, white, 0, { bottom: true }); flat(-25.6, -9, 78.4, 84.8, y + .53, 0xb8a874); addBox(b, -25.7, -8.9, y - .16, y - .05, 71, 84.6, 0x8b8b85, 0, { bottom: true });
  for (const u of [-25, -17.3, -9.6]) for (const v of [84.2, 77]) addPolyFrustum(b, { cx: u, cz: v, y0: 0, y1: y, r0: .28, r1: .28, sides: 8, hex: alu, capTop: false }); for (let i = 0; i < 4; i++) addBox(b, -23.6 + i * 4, -22.4 + i * 4, y - .22, y - .17, 74, 74.4, 0xf2e6c6, GLOW, { bottom: true });
  addBox(b, -38, 10, 0, E + .02, 70, 77, 0x8d8a83); for (let i = 0; i < 8; i++) flat(-37.9 + i * 6, -32.1 + i * 6, 70.6, 76.8, E + .05, jitter(b, 0x9c9890, .07));
  bar(b, f1, at(-23), at(-11), E + 2.75, E + 3.15, -1.2, .5, dark); for (let i = 0; i < 7; i++) bar(b, f1, at(-22.5) + i * 1.85, at(-22.4) + i * 1.85, E, E + 2.75, -1.2, -1, dark); }
// Glazed atrium roof running back from the lobby.
{ const y = G + 6.4; for (const [p, q] of [[[-15, 36], [8, 36]], [[8, 36], [8, 52]], [[-15, 52], [-15, 36]]]) { const f = wall(q, p); storeys(f, 0, f.L, G - 3, y, 3, 8, { sill: .12, lit: .3, hex: alu }); panel(b, f, 0, f.L, 0, G - 2.9, .06, basalt); }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const u = -15 + i * 2.875, v = v => mix(36, 52, v / 4), h = v => y + .3 + v * .7; q4([u + .06, h(j + 1), v(j + 1)], [u + 2.81, h(j + 1), v(j + 1)], [u + 2.81, h(j), v(j) + .12], [u + .06, h(j), v(j) + .12], jitter(b, 0x5f8a93, .12), (i * 3 + j) % 9 === 0 ? GLOW : 0); } flat(-15, 8, 36, 52, y + .1, white); }

// ---- Helipad block and its slim stair tower.
const TA = G + 12.4; block(25, 53, 70.4, 113.8, G - 6.4, TA, 5, { roof: 0x8a877f, fin: 3 });
addBox(b, 25.6, 52.6, TA + .9, TA + 1.5, 78, 107.4, 0x3f82b4, 0, { bottom: true }); addBox(b, 27, 51, TA, TA + .9, 80, 105.4, alu); addBox(b, 39, 54.6, TA + .9, TA + 1.48, 104.6, 107.4, 0x3f82b4, 0, { bottom: true });
{ const y = TA + 1.54, L = (u0, u1, v0, v1) => flat(u0, u1, v0, v1, y, 0xe6e8e6), c = [38.4, 92]; for (const s of BOTH) { L(c[0] - 7.6, c[0] + 7.6, c[1] + s * 7.4 - .2, c[1] + s * 7.4 + .2); L(c[0] + s * 7.4 - .2, c[0] + s * 7.4 + .2, c[1] - 7.6, c[1] + 7.6); } L(c[0] - 4.4, c[0] + 4.4, c[1] - 1.5, c[1] + 1.5); for (const s of BOTH) L(c[0] - 1.5, c[0] + 1.5, c[1] + s * 2.95 - 1.45, c[1] + s * 2.95 + 1.45); L(47.6, 48.1, 84, 100); L(49, 49.5, 84, 100); }
for (let i = 0; i < 9; i++) for (const u of [25, 53]) { const s = u > 40 ? 1 : -1; if (i < 8) addStrut(b, [u + s * .5, TA + .9, 78 + i * 3.7], [u + s * 1.6, TA + 1.1, 78 + i * 3.7], .08, alu); }
block(17, 27, 114, 124.5, G - 8, G + 15, 5, { bay: 5, rim: pale, roof: grey, sill: .5 }); block(17.6, 25, 72, 114, G - 6.4, G - 2.6, 1, { bay: 3, sides: 15, roof: grey, sill: .3 });
{ const f = wall([25, 114], [53, 114]); bar(b, f, 4, 24, G - 3.1, G - 2.6, 0, 4, white); }

// ---- Middle row: west clinic row, long ward row east, connecting corridors.
block(39, 54, 26, 43.2, G - 3, G + 3.6, 2, { roof: 0x4f9472 }); block(25.5, 38.6, 26, 52, G - 3.2, G + 6.2, 2, { roof: gravel, sides: 10 }); units([[32, 42, 7, 5], [33, 32, 4, 4]], G + 6.2);
block(0, 60, 8.6, 25.4, G - 2.4, G + 14.8, 4, { roof: gravel, fin: 4 }); units([[8, 18, 9, 8], [55, 13, 6, 6]], G + 14.8, 2.4);
const TW = G + 22.7; block(-55.6, 22.4, -13, 4.6, G + .6, TW, 5, { roof: white, fin: 3, lit: .28, ph: 1.4 });
flat(-28, 9.4, -7.4, -2, TW + .05, 0x565b5c); for (let i = 0; i <= 6; i++) addBox(b, -28 + i * 6.1, -27.6 + i * 6.1, TW, TW + 1.1, -7.6, -1.8, white); units([[5, -4.7, 5, 4], [-7, -4.7, 5, 4], [-19, -4.7, 5, 4]], TW, 1.8); flat(-57, -39, -9, 0, TW + .3, sea); addBox(b, -57.4, -38.6, TW - .9, TW + .28, -9.4, .4, white, 0, { bottom: true });
for (const [v0, v1, s] of [[4.6, 9, 1], [-18.6, -13, 4]]) { block(-47, 6.6, v0, v1, G + .6, G + 15, 4, { sides: s | 2 | 8, roof: grey, fin: 4 }); }
// ---- South row: solar roof ward, grey roof block, glass court between.
block(12.8, 59.2, -35.4, -17.6, G + 3.2, TW, 5, { roof: 0x8f9494, fin: 3, lit: .28, ph: 1.4 }); solar(17.5, 51, -27, -20, TW, 2, { cols: 8, tilt: 1 }); solar(15, 58, -34.4, -27.8, TW, 2, { cols: 10, tilt: 1 }); units([[55.6, -21, 5, 5]], TW, 2.2);
block(-31.8, 9, -56, -36.4, G + 3.2, G + 17.8, 4, { roof: grey, fin: 4 }); block(-52.4, -31.8, -56, -46, G + 4, G + 13.4, 3, { roof: grey, fin: 4 }); block(-54.4, -37.8, -46, -35, G + 3.6, G + 9.4, 2, { roof: gravel }); units([[-20, -46, 8, 5], [-44, -51, 5, 4]], G + 17.8 - 0, 1.8);
block(27, 54, -17.6, 8.6, G, G + 6.2, 2, { sides: 2, roof: grey }); block(-1, 12.8, -36.4, -18.6, G + .6, G + 6, 2, { sides: 8, roof: gravel }); flat(27, 54, -17.6, 8.6, G + 6.25, grey);
addBox(b, -22, 58.6, TW - 5.4, TW - 4.4, -36.6, -35.4, white, 0, { bottom: true });
{ const y = G + 9; block(10, 27, -52.4, -37, G + 2, y, 2, { sides: 12, roof: alu, sill: .15 }); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) flat(10.5 + i * 2.7, 13 + i * 2.7, -51.6 + j * 3.6, -48.2 + j * 3.6, y + .3, jitter(b, 0x54818c, .14)); }
block(27, 34, -56.4, -35.4, G + 2, G + 10.6, 3, { sides: 2, roof: white }); block(34, 55, -55, -37, G + 4.4, G + 8, 1, { sides: 2, roof: 0x7b745c }); block(26, 54.4, -74, -55, G + 5.2, G + 12, 2, { roof: 0x7a5346, sill: .4 }); block(20, 26, -74, -56, G + 3, G + 8, 1, { sides: 10, roof: white });
// Low court building at the south end.
{ const T = G + 13.6; block(18, 33, -105.6, -75, G + 6.6, T, 2, { roof: white, sill: .35 }); block(33, 53.4, -83, -75, G + 6.6, T, 2, { sides: 7, roof: white, sill: .35 }); block(33, 48.4, -106, -98, G + 6.6, T, 2, { sides: 7, roof: white, sill: .35 }); flat(33, 52, -98, -83, G + 7.4, soil); for (let i = 0; i < 6; i++) addBox(b, 35 + i * 2.6, 36.4 + i * 2.6, T - 1.4, T - .9, -98, -83, white, 0, { bottom: true }); panel(b, wall([52, -83], [52, -98]), 0, 15, 0, G + 7.4, 0, basalt); }
// Garden courts between the rows, held by low basalt walls.
for (const [u0, u1, v0, v1, y, hex] of [[-34, -15.6, 12, 34, G - .6, sand], [-47, -34, 14, 34, G - .8, soil], [-15, 0, 26, 35.4, G - 1.2, soil], [-34, -8, -34, -20, G + 2.6, sand]]) { addBox(b, u0, u1, 0, y, v0, v1, basalt); flat(u0 + .5, u1 - .5, v0 + .5, v1 - .5, y + .03, hex); for (let i = 1; i < 4; i++) flat(u0 + .5, u1 - .5, mix(v0, v1, i / 4) - .5, mix(v0, v1, i / 4) + .5, y + .05, 0x8d8a83); }
await finishModel(b, id, { quantum: .004, fine: 2 });
