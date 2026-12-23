// Gosan-ri Neolithic site, Jeju: the information centre opened in 2016 beside the
// coast road. An aerial picture gives the plan: two taller blocks under green roofs,
// joined by low roofs of pale concrete and green paint, a flight from the roof
// terrace to the road and a plain hall to the south. A photograph gives the side
// towards the site: a two-storey block faced with basalt in wire baskets, the cream
// letters of its name, a dark blue seamed metal block set back on the right, and thin
// concrete canopies with a stone pier. Heights, the road side, the back rooms and the
// plain hall are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { LAVA, lavaFace } from './lib/jeju-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(3628), id = 'ancient-jeju-gosanri-neolithic', G = 2, F = G + .22, LOW = G - 1.5;
const stoneHex = 0x625f59, metal = 0x2c3444, frame = 0x272b30, concrete = 0xb0ada4, green = 0x3f7f5e, cream = 0xe3dcc4;
const deckY = F + 4.35, gabH = F + 8.4, metH = F + 7.3;
const rect = (x0, x1, z0, z1, y, hex) => addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex);

// Basalt in wire baskets: stones close together, baskets marked by upright wires.
function gabion(f, u0, u1, y0, y1, fine) {
  panel(b, f, u0, u1, LOW, y0, .02, 0x57544e); lavaFace(b, f, u0, u1, y0, y1, .06, { hex: stoneHex, course: fine ? .25 : .5, size: fine ? .4 : .85 });
  for (let u = u0 + .45; u < u1; u += .9) panel(b, f, u - .012, u + .012, y0, y1, .085, 0x8b8a84); for (let y = y0 + 1; y < y1; y += 1) panel(b, f, u0, u1, y - .01, y + .01, .086, 0x8b8a84);
}
// Upright seams on dark metal.
function seams(f, u0, u1, y0, y1) { panel(b, f, u0, u1, LOW, y0, .02, 0x7d7b75); const n = Math.round((u1 - u0) / .5), w = (u1 - u0) / n; for (let i = 0; i < n; i++) { panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0, y1, 0, jitter(b, metal, .07)); panel(b, f, u0 + i * w - .03, u0 + i * w + .03, y0, y1, .05, shade(metal, 1.35)); } }
// Window in a deep black box frame, k leaves.
function hole(f, u, w, y0, y1, k = 2, hex = 0x5d7078, lit = 0, d = .3) { bar(b, f, u - w / 2 - .12, u + w / 2 + .12, y1, y1 + .13, 0, d, frame); bar(b, f, u - w / 2 - .12, u + w / 2 + .12, y0 - .13, y0, 0, d, frame); for (const s of BOTH) bar(b, f, u + s * (w / 2 + .06) - .06, u + s * (w / 2 + .06) + .06, y0, y1, 0, d, frame); for (let i = 0; i < k; i++) { panel(b, f, u - w / 2 + i * w / k + .03, u - w / 2 + (i + 1) * w / k - .03, y0, y1, .1, hex, lit); } panel(b, f, u - w / 2, u + w / 2, y0, y1, .09, frame); }
// Flat roof of green waterproof paint or bare concrete inside a thin upstand.
function roofPlate(x0, x1, z0, z1, y, hex, edge, h = .3) { rect(x0, x1, z0, z1, y, hex); addBox(b, x0 - .05, x1 + .05, y - .02, y + h, z1 - .18, z1 + .05, edge); addBox(b, x0 - .05, x1 + .05, y - .02, y + h, z0 - .05, z0 + .18, edge); addBox(b, x0 - .05, x0 + .18, y - .02, y + h, z0, z1, edge); addBox(b, x1 - .18, x1 + .05, y - .02, y + h, z0, z1, edge); }
// Thin canopy or low roof slab with a pale edge.
function slab(x0, x1, z0, z1, hex = 0xbdb8ab, top = concrete) { addBox(b, x0, x1, deckY - .28, deckY, z0, z1, hex, 0, { bottom: true }); rect(x0 + .1, x1 - .1, z0 + .1, z1 - .1, deckY + .012, top); }

// Basalt block.
const A = { x0: -5.4, x1: 5.2, z0: 2, z1: 9.4 };
{
  const f = wallFrame('front', A.z1, -.1), X = 5.3; gabion(f, -X, X, F, gabH, true);
  // Films with sherds and arrowheads cut from coloured paper cover the three windows.
  const film = 0xd9ccb0, art = [0x7c8a5e, 0xa8654a, 0x5f7b8c, 0xc09a4d, 0x8a6f8e];
  hole(f, -2.85, 2.5, F + 1.75, F + 3.15, 2, film, GLOW); hole(f, .45, 2.2, F + .35, F + 3.1, 2, film, GLOW); hole(f, 3.45, 1.8, F + 1.75, F + 3.1, 2, film, GLOW);
  const head = (u, v, s) => { const q = [[0, .6], [.32, -.1], [.12, -.2], [.1, -.5], [-.1, -.5], [-.12, -.2], [-.32, -.1]]; for (let i = 1; i < 6; i++) { const t = [q[0], q[i + 1], q[i]].map(([a, c]) => f(u + a * s, v + c * s, .12)); addTri(b, t[0], t[1], t[2], art[i % 5]); } };
  head(-3.5, F + 2.45, .62); head(-2.2, F + 2.45, .7); head(3, F + 2.4, .6); head(3.95, F + 2.4, .6);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const w = [.62, .58, .45, .2][3 - j] * .62 * 2 / 3, x = .45 + (i - 1) * w, y = F + 1 + j * .38, k = [.2, .45, .58, .62][j] * .62 / 3; panel(b, f, x - w / 2 * .95, x + w / 2 * .95, y, y + .35, .12, art[(i + j * 2) % 5]); void k; }
  // Name in three lines of raised cream letters and a blue strip.
  for (const [t, u, y, s] of [['제주', -3.05, F + 7, .72], ['고산리', -3.25, F + 6.2, .78], ['유적', -3.05, F + 5.35, .74]]) signText(b, f, t, u, y, s, { d: .34, hex: cream, gap: .02, w: .17 });
  bar(b, f, -4.1, -1.6, F + 6.42, F + 6.62, .1, .2, 0x8e9294); bar(b, f, -1.85, .65, F + 6.2, F + 6.66, .08, .24, 0x2f4a78); signText(b, f, '안내센터', -.6, F + 6.28, .3, { d: .26, hex: 0xd9d9d0, gap: .5, w: .12 });
  for (const [s, d, c, h] of [['left', 5.4, 5.7, 3.7], ['right', 5.2, 5.7, 3.7]]) gabion(wallFrame(s, d, 0, c), -h, h, F, gabH, false); gabion(wallFrame('back', -2, 0), -5.2, 5.4, deckY, gabH, false);
  roofPlate(A.x0, A.x1, A.z0, A.z1, gabH - .05, green, 0x5b6063, .3); addBox(b, 1.5, 3.3, gabH, gabH + .9, 3.2, 4.6, 0x9a9c9c);
}
// Dark metal block, set back to the right.
{
  const x0 = 9.6, x1 = 16.4, z0 = -4.4, z1 = 5.4, cx = 13, cz = .5, X = 3.4, Z = 4.9;
  for (const [s, d, h] of [['front', Z, X], ['back', Z, X], ['left', X, Z], ['right', X, Z]]) seams(wallFrame(s, d, cx, cz), -h, h, F, metH);
  const f = wallFrame('front', Z, cx, cz); hole(f, -1.5, 1.25, F + 4.6, F + 6.3, 1, 0x7f949c, GLOW); hole(f, 1.35, 1.25, F + 4.6, F + 6.3, 1, 0x7f949c); hole(f, -1.4, 1.4, F + .9, F + 2.9, 2, 0xb9beb8, GLOW, .12);
  for (const s of ['right', 'back']) { const g = wallFrame(s, s === 'back' ? Z : X, cx, cz); for (const u of s === 'back' ? [-1.5, 1.5] : [-3, 0, 3]) { hole(g, u, 1.3, F + 4.6, F + 6.2, 1, 0x6b8089, u === 0 ? GLOW : 0); hole(g, u, 1.3, F + 1, F + 2.6, 1, 0x6b8089); } }
  roofPlate(x0, x1, z0, z1, metH - .05, green, metal, .28); addBox(b, 10.4, 10.7, metH, metH + .8, 4.4, 4.7, 0xc9cac4);
}
// Porch between the two: canopy, stone pier hung with driftwood, deck and doors.
{
  slab(5.2, 13.4, 4.9, 9.2, 0xbdb8ab, green); slab(5.2, 9.6, .4, 4.9, 0xbdb8ab, green); addBox(b, 5.4, 11.6, deckY - .62, deckY - .28, 6.2, 8.6, metal, 0, { bottom: true });
  for (const s of ['front', 'left', 'right', 'back']) { const w = s === 'front' || s === 'back'; lavaFace(b, wallFrame(s, w ? .42 : .42, 11.3, 8.3), -.42, .42, F - .1, deckY - .62, 0, { hex: stoneHex, course: .5, size: .7 }); }
  addBox(b, 10.86, 11.74, LOW, F, 7.86, 8.74, 0x6d6a64); for (let i = 0; i < 14; i++) { const x = 10.95 + (i % 3) * .36, y = F + .1 + (i / 3 | 0) * .33; addStrut(b, [x - .1, y, 8.78], [x + .22, y + .05, 8.8], .13, jitter(b, 0x7a4a35, .25)); }
  addBox(b, 5.2, 10.8, LOW, F, .4, 9.4, 0x6f6a62); for (let i = 0; i < 12; i++) rect(5.25, 10.75, 1 + i * .7, 1.67 + i * .7, F + .012, jitter(b, 0x7b6a58, .08)); addBox(b, 5.4, 10.6, LOW, F - .11, 9.4, 9.8, 0x7d7871);
  const g = wallFrame('front', 1.2); panel(b, g, 5.2, 9.6, F, deckY - .28, 0, metal); for (let i = 0; i < 3; i++) panel(b, g, 5.7 + i * 1.15, 6.8 + i * 1.15, F + .06, F + 2.5, .05, jitter(b, 0x7f979c, .08), i === 1 ? GLOW : 0); for (const u of [6.75, 7.05]) bar(b, g, u - .02, u + .02, F + .9, F + 1.6, .05, .12, 0xb0b1ad);
  addBox(b, 6, 7.6, F, F + .8, 2.1, 2.6, 0x8c5535); for (let i = 0; i < 3; i++) panel(b, wallFrame('front', 2.6), 6.05, 7.55, F + .1 + i * .24, F + .26 + i * .24, .01, 0x5d3826);
  // Concrete upstands where the slab meets the basalt, and rain pipes.
  addBox(b, 3.6, 5.5, deckY, deckY + 1.25, 9.4, 9.95, 0x9f9f9b); addBox(b, -5.8, -3.7, deckY, deckY + 1.25, 9.4, 9.95, 0x9f9f9b); addBox(b, 3.6, 5.9, deckY - .25, deckY, 9.2, 10.1, 0xbdb8ab, 0, { bottom: true });
  for (const x of [5, -5.1]) addPolyFrustum(b, { cx: x, cz: 9.75, y0: LOW, y1: deckY - .2, r0: .06, r1: .06, sides: 6, hex: 0xb9ab93 });
}
// Low wing on the left: painted canopy with a rail, rooms behind basalt and glass.
{
  slab(-12, -3.6, 5, 10.1, 0xbdb8ab, green); slab(-17.4, -11.6, -3, 6); slab(-11.6, -5.4, 2, 5);
  for (let i = 0; i <= 5; i++) panel(b, wallFrame('front', 9.9), -11.8 + i * 1.18, -11.76 + i * 1.18, deckY, deckY + 1, 0, 0xc4c6c2); for (const h of [.5, 1]) { addStrut(b, [-11.8, deckY + h, 9.9], [-5.6, deckY + h, 9.9], .025, 0xc4c6c2); addStrut(b, [-11.8, deckY + h, 9.9], [-11.8, deckY + h, 5.2], .025, 0xc4c6c2); }
  for (const [s, d, cx, cz, h] of [['front', 2.8, -14.5, 2.4, 2.7], ['left', 2.7, -14.5, 1.2, 4]]) gabion(wallFrame(s, d, cx, cz), -h, h, F, deckY - .28, false);
  const f = wallFrame('front', 5.2); panel(b, f, -11.8, -5.4, F, deckY - .28, -.4, metal); for (let i = 0; i < 5; i++) { panel(b, f, -11.6 + i * 1.22, -10.46 + i * 1.22, F + .1, F + 3.2, -.34, jitter(b, 0x64808a, .1), i % 2 ? 0 : GLOW); }
  for (const x of [-11.4, -7.6]) addPolyFrustum(b, { cx: x, cz: 9.4, y0: LOW, y1: deckY - .28, r0: .13, r1: .13, sides: 8, hex: 0x7d8286 }); addBox(b, -12, -5.4, LOW, F, 4.8, 9.9, 0x7b766d);
}
// Long low roof terrace behind, towards the road, and the flight down to it.
{
  slab(-17.4, 9.6, -3.5, 2); slab(3.5, 9.5, -7.4, -3.5);
  const f = wallFrame('back', 3.2); seams(f, -3.4, 17.1, F, deckY - .28); for (const u of [-1.5, 1.5, 5, 8.5]) hole(f, u, 2, F + 1, F + 2.8, 2, 0x64808a, u === 5 ? GLOW : 0, .12); gabion(wallFrame('back', 7.1, 6.5), -2.8, 2.8, F, deckY - .28, false); hole(wallFrame('back', 7.1, 6.5), 0, 2.4, F + 1, F + 2.8, 2, 0x64808a, GLOW); gabion(wallFrame('left', -3.7, 0, -5.3), -1.8, 1.8, F, deckY - .28, false); gabion(wallFrame('right', 9.3, 0, -5.3), -1.8, 2, F, deckY - .28, false);
  for (const [x0, x1, z] of [[-11.4, 3.3, -3.4], [3.6, 9.4, -7.3]]) { for (const h of [.5, 1.02]) addStrut(b, [x0, deckY + h, z], [x1, deckY + h, z], .028, 0xb9bbb7); const n = Math.round((x1 - x0) / 1.6); for (let i = 0; i <= n; i++) addBox(b, x0 + (x1 - x0) * i / n - .025, x0 + (x1 - x0) * i / n + .025, deckY, deckY + 1.02, z - .025, z + .025, 0xb9bbb7); }
  const n = 17, y1 = deckY, y0 = G + .15, z1 = -3.5, z0 = -11.8; for (let i = 0; i < n; i++) { const y = y1 - (i + 1) * (y1 - y0) / (n + 1), z = z1 + (z0 - z1) * i / n; addBox(b, -14.4, -11.7, y - .5, y, z + (z0 - z1) / n, z, i % 2 ? concrete : 0xa5a299, 0, { bottom: true }); }
  for (const x of [-14.5, -11.6]) { const q = [[x, y1 + .95, z1], [x, y1 - .55, z1], [x, y0 - .7, z0], [x, y0 + .95, z0]]; addQuad(b, ...q, 0xaaa79e); addQuad(b, ...q.reverse(), 0xaaa79e); addStrut(b, [x, y1 + .95, z1], [x, y0 + .95, z0], .07, 0xbdb8ab); } for (const z of [-6.4, -9.2]) addBox(b, -14.3, -11.8, LOW, G + (z < -8 ? 1 : 2.4), z - .15, z + .15, 0x97948c);
}
// Plain hall to the south with a shallow metal roof.
{
  const x0 = -30.8, x1 = -24, z0 = -7.6, z1 = 6.6, cx = -27.4, cz = -.5, X = 3.1, Z = 6.8, H = F + 3.3;
  for (const [s, d, h] of [['front', Z, X], ['back', Z, X], ['left', X, Z], ['right', X, Z]]) { const f = wallFrame(s, d, cx, cz); panel(b, f, -h, h, LOW, F, .02, 0x7d7b75); panel(b, f, -h, h, F, H + .3, 0, 0x8d8a82); if (s === 'right') for (const u of [-4.4, 0, 4.4]) hole(f, u, 2.4, F + .2, F + 2.5, 2, 0x64808a, u ? 0 : GLOW, .1); if (s === 'front') hole(f, 0, 2.2, F + .05, F + 2.3, 2, 0x64808a, 0, .1); }
  for (const s of BOTH) { const e = cx + s * 3.6, q = [[e, H, z1], [e, H, z0], [cx, H + .85, z0], [cx, H + .85, z1]]; addQuad(b, ...(s > 0 ? q : q.reverse()), 0x7d7b82); for (let i = 1; i < 16; i++) { const z = z0 + i * (z1 - z0) / 16, r = [[e, H + .06, z + .03], [e, H + .06, z - .03], [cx, H + .91, z - .03], [cx, H + .91, z + .03]]; addQuad(b, ...(s > 0 ? r : r.reverse()), 0x96949a); } addBox(b, Math.min(e, e - s * .1), Math.max(e, e - s * .1), H - .22, H, z0, z1, 0x5b5a60); }
  for (const z of [z0, z1]) { const t = [[cx - 3.6, H - .05, z], [cx + 3.6, H - .05, z], [cx, H + .82, z]]; addTri(b, ...(z > 0 ? t : [t[1], t[0], t[2]]), 0x75737a); }
}
// Lawn towards the site, dark paving to the porch and low planting along the basalt.
for (let i = 0; i < 5; i++) rect(-12 + i * 3.4, -8.62 + i * 3.4, 9.9, 15.8, G + .05, jitter(b, 0x77734c, .06)); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) rect(5.2 + i * 1.7, 6.86 + i * 1.7, 9.85 + j * 1.5, 11.32 + j * 1.5, G + .06, jitter(b, 0x5f615f, .1));
for (let i = 0; i < 26; i++) { const x = -5.2 + i * .4, h = .25 + b.rng() * .3, c = jitter(b, 0x4b5a35, .2), z = 9.85 + b.rng() * .2; for (let k = 0; k < 2; k++) addTri(b, [x - .22, G, z + k * .12], [x + .22, G, z + k * .12], [x + b.rng() * .2 - .1, G + h, z + .1], c); }
addBox(b, -.5, .5, 0, 1, 5, 6, 0x57524b); // buried footing, marks y = 0
await finishModel(b, id, { fine: .8 });
