// Sinji Myeongsasimni beach, Sinji-do, Wando: the low beach house and boardwalk
// between the shore road and 3.8 km of pale sand. One light wave roof covers a
// lifeguard room, showers and toilets, with an open passage from the road to
// the sea. Plan, roof form and sizes are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(3802), id = 'beach-wando-sinji';
const G = 1.5, P = G + .5;                      // pivot ground, plaza and floor level
const lime = 0xc4c0b4, timber = 0x8d7357, dark = 0x3d454a, zinc = 0x8b979c, sandHex = 0xb5a68a, slate = 0x3d6274, steel = 0x858d90, reed = 0x9c8a63, stone = 0xa09a8e;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });

// Plaza of sand-coloured slabs, a boardwalk and two broad steps to the sand.
slab(-23, 23, 0, P - .02, -8, 8, shade(stone, .72)); slab(-16.5, 16.5, 0, P - .02, -17, -8, shade(stone, .72));
paving(b, -23, 23, -8, 8, P, { size: 2, hex: sandHex, bed: false }); paving(b, -16.5, 16.5, -17, -8, P, { size: 2, hex: shade(sandHex, .9), bed: false });
slab(-2.6, 2.6, 0, P - .16, -17.5, -17, stone);
slab(-25, 25, 0, P - .1, 8, 12.4, 0x4d4438);
for (let i = 0; i < 10; i++) for (let k = 0; k < 5; k++) { const z = 8 + i * .44, x = -25 + k * 10; addQuad(b, [x + .012, P + .03, z + .428], [x + 9.988, P + .03, z + .428], [x + 9.988, P + .03, z + .012], [x + .012, P + .03, z + .012], jitter(b, 0x85745f, .1)); }
bar(b, wallFrame('front', 12.4), -25, 25, P - .24, P + .03, 0, .05, 0x6f604f); bar(b, wallFrame('front', -8), -25, -23, P - .3, P + .03, 0, .02, 0x6f604f);
for (let i = 0; i < 3; i++) slab(-25 + i * .5, 25 - i * .5, 0, P - .2 - i * .2, 12.4 + i * .5, 12.95 + i * .5, jitter(b, 0x7b6b57, .1));
for (let x = -24; x <= 24; x += 4) slab(x - .1, x + .1, 0, P - .25, 12.42, 12.52, 0x5c5042);

// Wave roof: thin zinc sheet with standing seams and a boarded soffit.
const RX = 17.2, RZ0 = -18, RZ1 = -4.2, wave = x => P + 3.55 + .42 * Math.sin((x + 3) * .3) + .012 * x;
{ const n = 28, w = 2 * RX / n, lift = z => .3 * (z - RZ0) / (RZ1 - RZ0);
  for (let i = 0; i < n; i++) { const x = -RX + i * w, e = x + w, y0 = wave(x), y1 = wave(e), hex = jitter(b, zinc, .05);
    addQuad(b, [x, y0 + .22 + lift(RZ1), RZ1], [e, y1 + .22 + lift(RZ1), RZ1], [e, y1 + .22, RZ0], [x, y0 + .22, RZ0], hex);
    addQuad(b, [x, y0, RZ0], [e, y1, RZ0], [e, y1 + .3, RZ1], [x, y0 + .3, RZ1], jitter(b, timber, .1));
    addQuad(b, [x, y0 + .3, RZ1], [e, y1 + .3, RZ1], [e, y1 + .52, RZ1], [x, y0 + .52, RZ1], 0xb9bcb9); addQuad(b, [e, y1, RZ0], [x, y0, RZ0], [x, y0 + .22, RZ0], [e, y1 + .22, RZ0], 0xa9adab);
    addQuad(b, [x - .02, y0 + .232 + lift(RZ1), RZ1], [x + .02, y0 + .232 + lift(RZ1), RZ1], [x + .02, y0 + .232, RZ0], [x - .02, y0 + .232, RZ0], shade(zinc, 1.15)); }
  for (const s of BOTH) { const x = s * RX, y = wave(x), q = [[x, y, RZ0], [x, y + .3, RZ1], [x, y + .52, RZ1], [x, y + .22, RZ0]]; addQuad(b, ...(s > 0 ? [q[1], q[0], q[3], q[2]] : q), 0xb1b5b2); }
  for (let i = 0; i < 9; i++) { const x = -16 + i * 4; if (x) { addPolyFrustum(b, { cx: x, cz: -5.1, y0: P, y1: wave(x) + .3, r0: .1, r1: .1, sides: 8, hex: timber }); addPolyFrustum(b, { cx: x, cz: -5.1, y0: P, y1: P + .22, r0: .13, r1: .13, sides: 8, hex: dark }); } addQuad(b, [x - .06, wave(x) - .02, -16.5], [x + .06, wave(x) - .02, -16.5], [x + .06, wave(x) + .26, -5], [x - .06, wave(x) + .26, -5], shade(timber, .7)); }
}
// Three rooms under the roof. Frames give front (sea) and back (road) walls.
const room = (x0, x1) => { const c = (x0 + x1) / 2, U = (x1 - x0) / 2, F = wallFrame('front', 4, c, -12.4), B = wallFrame('back', 4, c, -12.4);
  addBox(b, x0 + .04, x1 - .04, P, Math.min(wave(x0), wave(x1), wave(c)) + .1, -16.36, -8.44, shade(lime, .85));
  const top = (f, u, s) => wave(c + s * u) + (s > 0 ? .2 : .03);
  for (const [f, s] of [[F, 1], [B, -1]]) for (let i = 0, n = 6; i < n; i++) { const a = -U + i * 2 * U / n, e = a + 2 * U / n; addQuad(b, f(a, P, 0), f(e, P, 0), f(e, top(f, e, s), 0), f(a, top(f, a, s), 0), jitter(b, lime, .03)); }
  for (const [side, x, s] of [['right', x1, 1], ['left', x0, -1]]) { const f = wallFrame(side, U, c, -12.4), n = 16; for (let i = 0; i < n; i++) { const a = -4 + i * 8 / n; panel(b, f, a + .015, a + 8 / n - .015, P + .15, wave(x) + .02 + .22 * (s > 0 ? 1 - i / n : i / n), .02, jitter(b, timber, .12)); } panel(b, f, -4, 4, P, wave(x), 0, shade(timber, .5)); }
  for (const f of [F, B]) bar(b, f, -U, U, P, P + .3, 0, .05, 0x7b7d7a);
  return { F, B, U }; };
const shutter = (f, u0, u1, y0, y1) => { panel(b, f, u0, u1, y0, y1, .02, 0x6d777b); for (let y = y0 + .02, i = 0; y < y1 - .1; y += .17, i++) bar(b, f, u0 + .05, u1 - .05, y, y + .145, .02, .05, jitter(b, 0x9ba4a5, .04)); bar(b, f, u0 - .06, u1 + .06, y1, y1 + .3, 0, .22, 0x778186); for (const u of [u0 - .06, u1]) bar(b, f, u, u + .06, y0, y1, 0, .1, 0x667075); };
const door = (f, u, hex, lit) => { bar(b, f, u - .55, u + .55, P, P + 2.2, 0, .06, 0x5b656a); panel(b, f, u - .46, u + .46, P + .06, P + 2.1, .07, hex); panel(b, f, u + .2, u + .36, P + 1.2, P + 1.85, .08, lit ? 0xcfd2be : 0x4c5b63, lit ? GLOW : 0); bar(b, f, u - .4, u - .36, P + .9, P + 1.25, .07, .13, steel); };
const plate = (f, u, text, size = .34) => { const w = text.length * size * 1.05 + .4; bar(b, f, u - w / 2, u + w / 2, P + 2.62, P + 3.14, 0, .09, slate); signText(b, f, text, u, P + 2.7, size, { d: .1, hex: 0xe0ded3 }); };
{ const { F, B, U } = room(-15.5, -3.2);                                    // showers and changing rooms
  for (const [u, t] of [[-3.7, '여자샤워장'], [3.7, '남자샤워장']]) { shutter(F, u - 1.5, u + 1.5, P, P + 2.2); plate(F, u, t); }
  for (let k = 0; k < 3; k++) bar(b, F, -1.4, 1.4, P + .42 + k * .09, P + .47 + k * .09, .1, .16, timber); slab(-10.75, -7.95, P, P + .42, -8.35, -7.95, 0x8b8a84); slab(-10.8, -7.9, P + .42, P + .48, -8.38, -7.9, timber);
  for (let i = 0; i < 6; i++) { const u = -U + 1.2 + i * 1.98; bar(b, B, u - .6, u + .6, P + 2.1, P + 2.65, -.02, .04, 0x6c777b); panel(b, B, u - .53, u + .53, P + 2.16, P + 2.59, .045, i === 2 ? 0xcbd0c4 : 0x4d6470, i === 2 ? GLOW : 0); for (let k = 0; k < 3; k++) panel(b, B, u - .53, u + .53, P + 2.24 + k * .12, P + 2.29 + k * .12, .06, 0x8a9599); } }
{ const { F, B, U } = room(3.2, 9.4);                                       // lifeguard and first aid room
  bar(b, F, -2.7, 1.1, P + .85, P + 2.25, 0, .07, 0x59646a); for (let i = 0; i < 3; i++) { panel(b, F, -2.62 + i * 1.23, -1.47 + i * 1.23, P + .93, P + 2.17, .075, jitter(b, 0x50707e, .12)); for (let k = 0; k < 6; k++) panel(b, F, -2.6 + i * 1.23, -1.49 + i * 1.23, P + 1.62 + k * .09, P + 1.68 + k * .09, .085, 0xb9b7ab); }
  bar(b, F, -2.8, 1.2, P + .78, P + .85, 0, .16, 0xaaa89e); door(F, 2, 0xa8b0ac, true); plate(F, -.4, '종합상황실', .36); door(B, 1.6, 0x9ba39f); signText(b, B, '관리실', -1, P + 1.5, .4, { d: .03, hex: slate }); }
{ const { F, B, U } = room(10.4, 15.5);                                     // toilets
  for (const [u, t, c] of [[-1.3, '여자', 0x9a5a4e], [1.3, '남자', 0x49687a]]) { door(F, u, c, true); signText(b, F, t, u - .12, P + 1.35, .22, { d: .085, hex: 0xe2dfd4 }); } plate(F, 0, '화장실');
  for (let i = 0; i < 3; i++) { const u = -1.6 + i * 1.6; bar(b, B, u - .5, u + .5, P + 2.1, P + 2.6, -.02, .04, 0x6c777b); panel(b, B, u - .43, u + .43, P + 2.16, P + 2.54, .045, i ? 0x4d6470 : 0xcbd0c4, i ? 0 : GLOW); } }
// Name over the open passage, on both sides, with lamps in the soffit.
for (const [f, s] of [[wallFrame('front', 0, 0, -8.6), 1], [wallFrame('back', 0, 0, -16.2), -1]]) { for (const u of [-3.1, 3.1]) bar(b, f, u - .07, u + .07, P, wave(s * u) + .1, -.07, .07, dark); bar(b, f, -3.1, 3.1, P + 2.55, P + 3.2, -.06, .06, slate); signText(b, f, '신지명사십리해수욕장', 0, P + 2.66, .43, { d: .08, hex: 0xe4e0d2 }); }
for (const x of [-12, -8, -4, 0, 4, 8, 12]) slab(x - .5, x + .5, wave(x) + .1, wave(x) + .2, -7, -6.85, 0xe9dcb4, GLOW);

// Four letter blocks at the head of the boardwalk.
{ const text = '명사십리', z = 6.7; slab(-4.6, 4.6, P, P + .3, z - .75, z + .75, 0x8c877c); slab(-4.7, 4.7, P + .3, P + .36, z - .85, z + .85, 0xaaa597);
  for (let i = 0; i < 4; i++) { const c = -3.3 + i * 2.2, y = P + .36 + (i % 2) * .16; if (i % 2) slab(c - .8, c + .8, P + .36, y, z - .3, z + .3, slate); slab(c - .95, c + .95, y, y + 1.9, z - .38, z + .38, jitter(b, 0xc9c6ba, .04));
    for (const [f, u, j] of [[wallFrame('front', z + .38), c, i], [wallFrame('back', -z + .38), -c, 3 - i]]) { bar(b, f, u - .95, u + .95, y, y + .1, 0, .015, slate); signText(b, f, text[j], u, y + .3, 1.36, { d: .03, hex: [0x3d6274, 0x8c5b48, 0x3d6274, 0x4f6e5c][j], w: .13 }); } }
}
// Timber parasols with reed tops, bound for the winter, and slatted benches.
for (const [x, z] of [[-20.6, 3.6], [-16, 5.2], [-11.4, 3.6], [11.4, 3.6], [16, 5.2], [20.6, 3.6]]) {
  addPolyFrustum(b, { cx: x, cz: z, y0: P, y1: P + 2.9, r0: .11, r1: .08, sides: 8, hex: timber });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, c = (i + 1) / 12 * 6.2832, m = (a + c) / 2, R = 1.75, p = (r, t, y) => [x + r * Math.cos(t), y, z + r * Math.sin(t)]; const hex = jitter(b, reed, .16);
    addQuad(b, p(R, c, P + 2.2), p(R, a, P + 2.2), p(.85, a, P + 2.68), p(.85, c, P + 2.68), hex); addTri(b, p(.95, c, P + 2.7), p(.95, a, P + 2.7), [x, P + 3.2, z], jitter(b, reed, .16)); addTri(b, p(R, a, P + 2.2), p(R, c, P + 2.2), [x, P + 2.72, z], 0x5d5038); addTri(b, p(R, c, P + 2.2), p(R, a, P + 2.2), p(R + .02, m, P + 1.98), hex); }
  for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785; addStrut(b, [x, P + 1.65, z], [x + 1.3 * Math.cos(a), P + 2.33, z + 1.3 * Math.sin(a)], .035, timber); }
  for (const s of BOTH) { for (let k = 0; k < 3; k++) slab(x - 1.1, x + 1.1, P + .4, P + .46, z + s * .62 + k * .15 - .22, z + s * .62 + k * .15 - .09, jitter(b, 0x8a755c, .1)); for (const u of [-.8, .8]) slab(x + u - .06, x + u + .06, P, P + .4, z + s * .62 - .16, z + s * .62 + .16, 0x7f7d76); }
}
// Foot wash for the barefoot walk along the wet sand.
{ const x = -20, z = -3.6; slab(x - 2.2, x + 2.2, P, P + .08, z - 1, z + 1.1, 0x77756e); slab(x - 2.2, x + 2.2, P, P + 1.05, z - 1.2, z - .95, 0xb0aa9b); slab(x - 2.3, x + 2.3, P + 1.05, P + 1.13, z - 1.26, z - .89, 0x8f897c);
  const f = wallFrame('front', 0, x, z - .95); for (const u of [-1.6, -.55, .55, 1.6]) { addStrut(b, f(u, P + .55, 0), f(u, P + .5, .2), .025, steel); addStrut(b, f(u, P + .55, .02), f(u, P + .64, .02), .035, steel); } signText(b, f, '발 씻는 곳', 0, P + .74, .2, { d: .01, hex: slate }); slab(x - 2, x + 2, P + .08, P + .34, z + .45, z + .8, 0xa39d8f); }
// Lookout hut of the lifeguards on stilts at the edge of the sand, boarded up.
{ const x = 20.8, z = 15.6, h = 3.7, y = G - .4; for (const s of BOTH) for (const t of BOTH) addStrut(b, [x + s * 1.35, .4, z + t * 1.35], [x + s * 1.05, h, z + t * 1.05], .08, 0xb9b8b0);
  for (const s of BOTH) { addStrut(b, [x - 1.25 * s, y + .3, z + 1.25], [x + 1.08 * s, h - .1, z + 1.08], .035, 0xb9b8b0); addStrut(b, [x + 1.25, y + .3, z - 1.25 * s], [x + 1.08, h - .1, z + 1.08 * s], .035, 0xb9b8b0); }
  slab(x - 1.6, x + 1.6, h, h + .14, z - 1.5, z + 1.9, timber); slab(x - 1.05, x + 1.05, h + .14, h + 2.2, z - 1.05, z + 1, 0xc2c0b6);
  for (const [side, d] of [['front', 1.025], ['right', 1.05], ['left', 1.05], ['back', 1.025]]) { const f = wallFrame(side, d, x, z - .025); bar(b, f, -.85, .85, h + 1.05, h + 1.85, 0, .05, 0x56707c); for (let k = 0; k < 4; k++) panel(b, f, -.8, .8, h + 1.09 + k * .19, h + 1.26 + k * .19, .055, jitter(b, 0x8f8068, .1)); panel(b, f, -1, 1, h + .3, h + .62, .01, 0xa3533f); }
  signText(b, wallFrame('front', 1, x, z), '안전요원', 0, h + .345, .23, { d: .03, hex: 0xe5e1d5 });
  for (const s of BOTH) addQuad(b, ...(s > 0 ? [[x, h + 2.65, z + 1.7], [x + 1.5, h + 2.15, z + 1.7], [x + 1.5, h + 2.15, z - 1.4], [x, h + 2.65, z - 1.4]] : [[x - 1.5, h + 2.15, z + 1.7], [x, h + 2.65, z + 1.7], [x, h + 2.65, z - 1.4], [x - 1.5, h + 2.15, z - 1.4]]), 0x4a6c7c);
  addTri(b, [x - 1.5, h + 2.15, z + 1.7], [x + 1.5, h + 2.15, z + 1.7], [x, h + 2.65, z + 1.7], 0xb9b7ad); addTri(b, [x + 1.5, h + 2.15, z - 1.4], [x - 1.5, h + 2.15, z - 1.4], [x, h + 2.65, z - 1.4], 0xb9b7ad); addQuad(b, [x - 1.5, h + 2.14, z - 1.4], [x + 1.5, h + 2.14, z - 1.4], [x + 1.5, h + 2.14, z + 1.7], [x - 1.5, h + 2.14, z + 1.7], 0x8a8479);
  handrail(b, [[x - 1.55, h + .14, z + 1], [x - 1.55, h + .14, z + 1.85], [x + 1.55, h + .14, z + 1.85], [x + 1.55, h + .14, z + 1]], { h: .95, step: 1.6, rails: 2, hex: steel });
  for (let k = 0; k < 11; k++) { const t = k / 10; slab(x - .4, x + .4, y - .1 + t * (h - y), y - .04 + t * (h - y), z - 3.6 + t * 2, z - 3.4 + t * 2, timber); } for (const s of BOTH) addStrut(b, [x + s * .42, y - .2, z - 3.6], [x + s * .42, h + .05, z - 1.5], .04, 0xb9b8b0); }
// Bare flag poles, planters with winter beach grass, and lamps.
for (const x of [-9, -8, -7]) { addPolyFrustum(b, { cx: x, cz: 6.9, y0: P, y1: P + 6.6, r0: .06, r1: .035, sides: 6, hex: 0xaab0b0 }); addPolyFrustum(b, { cx: x, cz: 6.9, y0: P, y1: P + .3, r0: .17, r1: .14, sides: 8, hex: 0x8c877c }); }
for (const [x0, x1] of [[-22.6, -17.4], [17.4, 22.6]]) { const z0 = -7.6, z1 = -6.4; slab(x0, x1, P, P + .42, z0, z1, 0x9c968a); addQuad(b, [x0 + .12, P + .425, z1 - .12], [x1 - .12, P + .425, z1 - .12], [x1 - .12, P + .425, z0 + .12], [x0 + .12, P + .425, z0 + .12], 0x7b6b52);
  for (let i = 0; i < 90; i++) { const x = x0 + .3 + b.rng() * (x1 - x0 - .6), z = z0 + .25 + b.rng() * .7, a = b.rng() * 3.14, h = .35 + b.rng() * .55, l = (b.rng() - .5) * .5, c = .05 * Math.cos(a), s = .05 * Math.sin(a), hex = jitter(b, 0x9b8757, .2); addTri(b, [x - c, P + .42, z - s], [x + c, P + .42, z + s], [x + l, P + .42 + h, z + l * .5], hex); addTri(b, [x + c, P + .42, z + s], [x - c, P + .42, z - s], [x + l, P + .42 + h, z + l * .5], hex); } }
for (const x of [-22.4, -13.6, 13.6, 22.4]) { const z = 7.5; addPolyFrustum(b, { cx: x, cz: z, y0: P, y1: P + 3.9, r0: .08, r1: .055, sides: 8, hex: dark }); addPolyFrustum(b, { cx: x, cz: z, y0: P + 3.9, y1: P + 4.25, r0: .13, r1: .16, sides: 8, hex: 0xe6dab6, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: P + 4.25, y1: P + 4.36, r0: .27, r1: .1, sides: 8, hex: dark }); }

await finishModel(b, id, { fine: .8 });
