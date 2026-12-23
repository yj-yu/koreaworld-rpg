// Jeju Special Self-Governing Province office, Yeon-dong. The front looks north
// to the main street: a long lower front range with a green-roofed car porch, a
// taller middle block with solar tables between two lower stair wings, and the
// tallest range with a roof garden on the south. Plan and the 18.5 m and 21.8 m
// heights come from the mapped outlines, roofs and the porch from the aerial
// picture. Fins, basalt base, storeys and sign are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

// +z is north here (the entry is turned round); ground at the pivot is y = 5.5.
const b = startModel(1980, [.62, .54, .4]), id = 'civic-jeju-office', G = 5.5, E = G - 1.9;
const stone = 0xc3c0b6, stoneD = 0x5a5a5c, pale = 0xd0cdc4, white = 0xd6d4cc, alu = 0x9aa1a3, dark = 0x363d42, glass = 0x47606c, basalt = 0x59595c, green = 0x3f8560, greenD = 0x4a6a5e, cream = 0xb9b2a4, soil = 0x605a40;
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
function block(u0, u1, v0, v1, lo, top, rows, { roof = green, bay = 1.9, sides = 15, sill = .38, lit = .2, fin = 1, hex = stone, ph = .9 } = {}) {
  const o = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
  o.forEach((p, i) => { if (!(sides >> i & 1)) return; const f = wall(p, o[(i + 1) % 4]), n = Math.max(2, Math.round((f.L - 2.4) / bay)); panel(b, f, 0, f.L, 0, top - .9, -.02, hex); storeys(f, 1.2, f.L - 1.2, lo, top - 1, rows, n, { sill, lit, fin, finHex: pale, hex }); });
  flat(u0, u1, v0, v1, top, roof); parapet(o, top, ph, { hex: white, t: .45, out: .5 });
}
const NT = G + 12.4, WT = G + 13.6, CT = G + 18.5, ST = G + 21.8;
// South range (tallest), its roof garden inside a white kerb.
block(-20.3, 28.1, -24.5, -10.8, G + 1.8, ST, 5, { roof: 0x6e6a62, bay: 2.55, lit: .24 }); flat(-18.4, 26.2, -23, -12.4, ST + .1, soil);
for (let i = 0; i < 9; i++) flat(-16 + i * 4.8, -13.4 + i * 4.8, -21.4 + i % 3 * 2, -17.6 + i % 3 * 2, ST + .14, [0x55603c, 0x6f6646, 0x47543a][i % 3]); flat(-18, 26, -16.2, -15.2, ST + .16, 0x99938a);
for (let i = 0; i < 7; i++) addBlob(b, { x: -15 + i * 6.4, y: ST + .5, z: -19.6 + i % 2 * 5, rx: 1.3, ry: .8, rz: 1.1, hex: [0x4c5f3a, 0x5b6a41, 0x6a6440][i % 3], sub: 0, seed: i });
// Middle block with solar tables behind a kerb, plant at the ends.
block(-16.6, 25.4, -10.8, 12.4, G + 9, CT, 2, { roof: greenD, sides: 1, bay: 2.4 }); block(-16.6, 25.4, -10.8, 12.4, G, CT, 4, { roof: greenD, sides: 10, bay: 2.6, ph: .9 });
for (const [p, q] of [[[-14.4, 10.4], [23.2, 10.4]], [[23.2, 10.4], [23.2, -8]], [[23.2, -8], [-14.4, -8]], [[-14.4, -8], [-14.4, 10.4]]]) bar(b, wall(p, q), 0, wall(p, q).L, CT, CT + .6, -.35, 0, white);
solar(-13.4, 22.2, -7.2, 9.6, CT, 6, { cols: 9, tilt: .55 }); addBox(b, -16, -14.8, CT, CT + 2.2, -4, 4, alu); addBox(b, 23.8, 24.9, CT, CT + 2.2, -4, 4, alu);
// Lower stair wings, east and west.
block(25.4, 35.4, -9.6, 11, G - .6, WT, 4, { sides: 7, bay: 2.5, fin: 2 }); block(-24.7, -16.6, -10.8, 9.6, G + .4, WT, 4, { sides: 13, bay: 2.5, fin: 2 });
for (const [u, v] of [[30.4, 8.6], [-20.7, 7]]) addBox(b, u - 2.4, u + 2.4, WT, WT + 2.4, v - 2, v + 1, stone);
// Front range: finned upper floors over a basalt ground floor, round roof beds.
const V = 22.4, f = wall([-23.6, V], [30.4, V]), U = u => u + 23.6, L1 = E + 4;
block(-23.6, 30.4, 12.4, V, L1, NT, 3, { roof: cream, bay: 1.62, sides: 1, sill: .34, lit: .26 }); block(-23.6, 30.4, 12.4, V, L1, NT, 3, { roof: cream, bay: 2.4, sides: 10 });
stoneBase(b, -23.75, -9.4, 0, L1 - .1, V - .4, V + .16, { course: 1.1, block: 2.1, hex: basalt, cap: .3 }); stoneBase(b, 14.2, 30.55, 0, L1 - .1, V - .4, V + .16, { course: 1.1, block: 2.1, hex: basalt, cap: .3 });
for (const [a, n] of [[-22.6, 6], [15.2, 7]]) for (let i = 0; i < n; i++) { const u = U(a + i * 2.15); panel(b, f, u, u + 1.6, E + 1.1, L1 - .75, .2, dark); pane(f, u + .08, u + .76, E + 1.2, L1 - .85, .24, .35); pane(f, u + .84, u + 1.52, E + 1.2, L1 - .85, .24, .35); }
for (const [s, u0] of [[2, 30.4], [8, -23.6]]) panel(b, s === 2 ? wall([u0, V], [u0, 12.4]) : wall([u0, 12.4], [u0, V]), 0, 10, 0, L1, .05, basalt);
[[-16, 3.1], [-7.6, 2.5], [2.6, 4], [12, 2.6], [20.6, 3.8]].forEach(([u, r], i) => { addPolyFrustum(b, { cx: u, cz: 17.2, y0: NT, y1: NT + .35, r0: r, r1: r, sides: 18, hex: 0xa39a8a }); addPolyFrustum(b, { cx: u, cz: 17.2, y0: NT, y1: NT + .38, r0: r * .82, r1: r * .82, sides: 18, hex: cream }); addPolyFrustum(b, { cx: u, cz: 17.2, y0: NT, y1: NT + (i % 2 ? .4 : .7), r0: r * .45, r1: r * .4, sides: 12, hex: i % 2 ? 0xc6c0b4 : soil }); });
// Entrance hall glass, car porch with a green roof, broad steps.
panel(b, f, U(-9.4), U(14.2), 0, L1, -.1, dark); for (let i = 0; i < 12; i++) { const u = U(-9.2) + i * 1.95, door = i > 3 && i < 8; pane(f, u + .05, u + 1.9, E + .05, E + 2.6, .02, door ? 1 : .5); pane(f, u + .05, u + 1.9, E + 2.7, L1 - .15, .02, .5); if (door) bar(b, f, u + .94, u + 1.01, E, E + 2.6, .03, .1, dark); }
{ const y = E + 4.5, z0 = V, z1 = 33.4; addBox(b, -5.8, 10.6, y, y + .95, z0, z1, white, 0, { bottom: true }); flat(-5.3, 10.1, z0 + .5, z1 - .5, y + .97, green); addBox(b, -5, 9.8, y - .12, y - .04, z0 + 1, z1 - 1, 0x9b988f, 0, { bottom: true });
  for (const u of [-4.7, .2, 4.6, 9.5]) for (const v of [32, 25.6]) { if (v < 30 && Math.abs(u - 2.4) < 4) continue; addBox(b, u - .5, u + .5, 0, E + .8, v - .5, v + .5, basalt); addBox(b, u - .36, u + .36, E + .8, y, v - .36, v + .36, pale); }
  for (let i = 0; i < 3; i++) for (const v of [26, 30.4]) addBox(b, -2 + i * 4.4 - .5, -2 + i * 4.4 + .5, y - .18, y - .13, v - .2, v + .2, 0xf2e6c8, GLOW, { bottom: true });
  const s = wall([-5.8, z1 + .02], [10.6, z1 + .02]); signText(b, s, '제주특별자치도청', 8.2, y + .12, .92, { d: .05, hex: 0x3a4b52, gap: .16 });
  addBox(b, -9.4, 14.2, 0, E, V - .3, V + 3.6, 0x8b867d); steps(b, { u: 2.4, w: 18, edge: V + 3.6, y0: E - .8, y1: E, n: 4, tread: .36, hex: 0x99948b, base: 0 });
  addBox(b, -7.6, 12.4, 0, E - .82, V + 3.4, 35.4, 0x6f6d69);
  for (const w of [-1, 1]) { const a = w < 0 ? -21.6 : 15.6, c = w < 0 ? -10.6 : 28; addBox(b, a, c, 0, E - .1, V + .3, V + 2.6, basalt); flat(a + .25, c - .25, V + .5, V + 2.4, E - .07, soil); for (let i = 0; i < 6; i++) addBlob(b, { x: a + 1.2 + i * (c - a - 2.4) / 5, y: E + .25, z: V + 1.45, rx: 1.05, ry: .55 + i % 2 * .25, rz: .75, hex: [0x48603a, 0x566b41, 0x3f5636][i % 3], sub: 0, seed: i * 5 + w }); } }
// Three bare flagpoles on the west side of the porch.
for (let i = 0; i < 3; i++) { const u = 15.4 + i * 2; addPolyFrustum(b, { cx: u, cz: 31, y0: 0, y1: E - .2, r0: .5, r1: .5, sides: 8, hex: 0x8b867d }); addPolyFrustum(b, { cx: u, cz: 31, y0: E - .2, y1: E + 11, r0: .09, r1: .05, sides: 6, hex: 0xbcc0c0 }); }
// South door under a small canopy.
{ const s = wall([28.1, -24.5], [-20.3, -24.5]); panel(b, s, 0, 48.4, 0, G + 1.7, .06, basalt); panel(b, s, 21, 27.4, G - 1, G + 1.75, .1, dark); for (let i = 0; i < 4; i++) pane(s, 21.1 + i * 1.57, 22.6 + i * 1.57, G - .9, G + 1.65, .13, .8); bar(b, s, 20, 28.4, G + 1.75, G + 2.15, 0, 3, white); for (const u of [20.6, 27.8]) addStrut(b, s(u, G - 1.5, 2.6), s(u, G + 1.8, 2.6), .11, alu); }
await finishModel(b, id, { quantum: .002, fine: 1.4 });
