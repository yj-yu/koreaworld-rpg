// Lower station of the Naejangsan cable car, 936 / 1179-11 Naejangsan-ro, Jeongeup.
// An aerial view gives the plan and the roofs: a square boarding hall with one
// blue metal roof plane and a pale west verge, a lower wing to the east with a
// green painted flat roof, and behind the wing a brown terrace with a grey and
// teal canopy. The ropes leave at -Z, towards the ridge of Yeonjabong.
// Storeys, heights, openings, berths, colours of the walls and the cabin are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1980), id = 'cablecar-naejangsan';
const G = 4, F = G + .35, F2 = G + 4.3, WT = G + 5.9;          // pivot ground, floor, boarding deck, wing parapet
const HL = .2, HR = 13.7, Z0 = -6.4, Z1 = 7.2, WL = -12.1, W0 = -3.5, W1 = 6.8, CX = 7, TR = 3.1; // hall, wing, line axis, half track spacing
const WHITE = 0xbfbcb2, BRICK = 0x7d5a4c, RED = 0x92392c, DARK = 0x3a4044, STEEL = 0x8b9295, STONE = 0x8c867c, BLUE = 0x4a6f9c, GREEN = 0x4b7d57, TEAL = 0x3f7f72;
const roofY = z => G + 8.9 + (Z1 - z) * .1;                     // one plane that climbs towards the ropes
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
const HF = wallFrame('front', Z1), HB = wallFrame('back', -Z0), HE = wallFrame('right', HR), HW = wallFrame('left', -HL), WF = wallFrame('front', W1), WB = wallFrame('back', -W0), WE = wallFrame('left', -WL); // HE: west side of the real hall

// Coursed brick: thin raised courses over a darker joint colour.
function brick(f, u0, u1, y0, y1, hex = BRICK, d = .02) {
  panel(b, f, u0, u1, y0, y1, d - .015, shade(hex, .62));
  const n = Math.max(1, Math.round((y1 - y0) / .2)), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const m = Math.max(1, Math.round((u1 - u0) / 3)), w = (u1 - u0) / m, o = i % 2 ? .2 : 0; for (let k = 0; k < m; k++) panel(b, f, u0 + k * w + (k ? o : 0) + .008, u0 + (k + 1) * w + (k < m - 1 ? o : 0) - .008, y0 + i * h + .018, y0 + (i + 1) * h, d, jitter(b, hex, .1)); }
}
const win = (f, u0, u1, y0, y1, cols, rows = 1, lit = .4) => { curtainWall(b, f, u0, u1, y0, y1, { cols, rows, lit, frame: DARK, glass: 0x435a63, d: .03, bar: .06, depth: .1 }); bar(b, f, u0 - .1, u1 + .1, y0 - .12, y0 - .02, .02, .2, WHITE); };

// Buried stone foot, then the two blocks.
addBox(b, HL - .1, HR + .15, 0, F, Z0 - .15, Z1 + .15, STONE); addBox(b, WL - .15, HL, 0, F, W0 - .15, W1 + .15, STONE);
for (const [f, a, c] of [[WF, WL, HL], [WE, W0, W1], [WB, -HL, -WL]]) for (let y = F - .75; y > .8; y -= .75) panel(b, f, a, c, y, y + .04, .16, shade(STONE, .7));
addBox(b, HL, HR, F, F2, Z0, Z1, shade(WHITE, .7)); addBox(b, WL, HL, F, WT - .5, W0, W1, shade(WHITE, .7));
// Boarding hall: brick below, pale panels and glass above.
for (const [f, a, c] of [[HB, -HR, -HL], [HE, -Z1, -Z0], [HW, Z0, W0]]) brick(f, a, c, F, F2 - .3); brick(HF, HL, 1.6, F, F2 - .3); brick(HF, 9.6, HR, F, F2 - .3);
for (const [f, a, c] of [[HF, HL, HR], [HB, -HR, -HL], [HE, -Z1, -Z0], [HW, Z0, W0]]) bar(b, f, a, c, F2 - .3, F2 + .18, 0, .18, WHITE);
panel(b, HF, 1.6, 9.6, F, F2 - .3, .01, 0x4a4541); for (let i = 0; i < 5; i++) { const u = 1.9 + i * 1.5; panel(b, HF, u + .05, u + 1.45, F + .06, F2 - .55, .05, i % 2 ? 0x6c8088 : 0x5e737c, GLOW); bar(b, HF, u - .03, u + .05, F, F2 - .5, .04, .14, DARK); if (i > 0 && i < 4) bar(b, HF, u + (i % 2 ? .2 : 1.25), u + (i % 2 ? .25 : 1.3), F + 1, F + 1.7, .09, .19, 0xb4b6b2); } bar(b, HF, 1.6, 9.6, F2 - .55, F2 - .4, .03, .16, DARK);
curtainWall(b, HF, HL + .3, HR - .3, F2 + .18, G + 6.7, { cols: 11, rows: 2, lit: .5, frame: DARK, glass: 0x435a63, d: .02, bar: .06, depth: .12 });
panel(b, HF, HL, HR, G + 6.7, roofY(Z1), .03, WHITE); bar(b, HF, HL, HR, G + 6.7, G + 6.84, .03, .2, BLUE); for (const u of [HL, HR - .3]) bar(b, HF, u, u + .3, F2 + .1, roofY(Z1), .02, .22, WHITE);
signText(b, HF, '내장산 케이블카', (HL + HR) / 2, G + 7.2, 1.15, { d: .06, hex: 0x2c4a72, bucket: GLOW, w: .13, gap: .2 });
// Side walls of the hall follow the roof plane, with a clerestory.
for (const [x, s] of [[HL, -1], [HR, 1]]) { const n = 8, w = (Z1 - Z0) / n;
  for (let i = 0; i < n; i++) { const z = Z0 + i * w, q = (y0, y1, y2, hex, k, e) => { const v = [[x + s * e, y0, z], [x + s * e, y0, z + w], [x + s * e, y2, z + w], [x + s * e, y1, z]]; addQuad(b, ...(s < 0 ? v : v.reverse()), hex, k); };
    q(F2 + .1, roofY(z), roofY(z + w), WHITE, 0, 0); if (i > 3 || (s > 0 && i > 2)) { const lit = b.rng() < .35, lo = s < 0 ? WT + .5 : F2 + 1; q(lo, roofY(z) - .7, roofY(z + w) - .7, lit ? 0x71858d : 0x435a63, lit ? GLOW : 0, .03); }
    addStrut(b, [x + s * .05, F2 + .1, z], [x + s * .05, roofY(z) - .1, z], .06, DARK); } }
// The blue roof with ribs, a pale verge on the west side and a gutter in front.
{ const za = 8.1, ze = -7.2, xa = HL - .5, xb = HR + .5, n = 14, w = (xb - xa) / n, t = .3;
  for (let i = 0; i < n; i++) { const p = xa + i * w, q = p + w; addQuad(b, [p, roofY(za) + t, za], [q, roofY(za) + t, za], [q, roofY(ze) + t, ze], [p, roofY(ze) + t, ze], jitter(b, BLUE, .04)); if (i) addStrut(b, [p, roofY(za) + t + .02, za], [p, roofY(ze) + t + .02, ze], .035, shade(BLUE, .72)); }
  addQuad(b, [xa, roofY(ze), ze], [xb, roofY(ze), ze], [xb, roofY(za), za], [xa, roofY(za), za], 0x9b968b);
  const y = roofY; for (const [p, q] of [[[xa, za], [xb, za]], [[xb, za], [xb, ze]], [[xb, ze], [xa, ze]], [[xa, ze], [xa, za]]]) addQuad(b, [p[0], y(p[1]), p[1]], [q[0], y(q[1]), q[1]], [q[0], y(q[1]) + t + .04, q[1]], [p[0], y(p[1]) + t + .04, p[1]], WHITE);
  addQuad(b, [xb - .55, y(za) + t + .05, za], [xb + .02, y(za) + t + .05, za], [xb + .02, y(ze) + t + .05, ze], [xb - .55, y(ze) + t + .05, ze], 0xc9ccca); }

// East wing: ticket windows and a shop at street level, offices above, green roof.
for (const [f, a, c] of [[WE, W0, W1], [WB, -HL, -WL]]) brick(f, a, c, F, G + 3.1); brick(WF, WL, -8.6, F, G + 3.1);
for (const [f, a, c] of [[WF, WL, HL], [WE, W0, W1], [WB, -HL, -WL]]) { bar(b, f, a, c, G + 3.1, G + 3.4, 0, .16, WHITE); panel(b, f, a, c, G + 3.4, WT, .02, WHITE); for (let k = 1; k < 3; k++) panel(b, f, a, c, G + 3.4 + k * .83, G + 3.43 + k * .83, .026, shade(WHITE, .72)); bar(b, f, a, c, WT - .14, WT, -.2, .14, STONE); const v = [f(c, WT - .5, -.2), f(a, WT - .5, -.2), f(a, WT, -.2), f(c, WT, -.2)]; addQuad(b, ...v, shade(WHITE, .75)); }
addQuad(b, [WL, WT - .48, W1], [HL, WT - .48, W1], [HL, WT - .48, W0], [WL, WT - .48, W0], GREEN); slab(-3.4, -1, WT - .5, WT + 1, -2.9, -.7, 0xaaa79c); slab(-3.5, -.9, WT + 1, WT + 1.1, -3, -.6, GREEN); for (const x of [-9.6, -7.8]) slab(x - .6, x + .6, WT - .5, WT + .3, .6, 1.5, 0xa9ada8);
win(WF, -11.2, -8.9, G + 3.9, G + 5.2, 3); win(WF, -7.6, -1, G + 3.9, G + 5.2, 7); win(WE, -2.2, 1.2, G + 3.9, G + 5.2, 4); win(WE, 2.4, 5.8, G + 3.9, G + 5.2, 4); win(WE, -1.6, .6, G + 1.3, G + 2.6, 2); win(WE, 3, 5.2, G + 1.3, G + 2.6, 2); for (const u of [1, 4.4, 7.8]) win(WB, u, u + 2.4, G + 3.9, G + 5.2, 3);
panel(b, WF, -8.6, HL, F, G + 3.1, .01, 0x4a4541); brick(WF, -8.5, -3.3, F, F + .85); bar(b, WF, -8.5, -3.3, F + .85, F + .97, .02, .45, 0xa29a8c);
for (let i = 0; i < 3; i++) { const u = -8.2 + i * 1.65; panel(b, WF, u, u + 1.4, F + .97, F + 2, .05, 0x9a9a88, GLOW); bar(b, WF, u + .5, u + .9, F + .97, F + 1.2, .055, .08, DARK); }
bar(b, WF, -8.5, -3.3, F + 2.06, F + 2.72, .03, .16, 0x2f4a43); signText(b, WF, '매표소', -5.9, F + 2.16, .46, { d: .17, hex: 0xe6e0d0, bucket: GLOW, gap: .4 });
bar(b, WF, -2.8, -.3, F, F + 2.05, .02, .12, DARK); for (let k = 0; k < 6; k++) panel(b, WF, -2.7, -.4, F + .05 + k * .33, F + .35 + k * .33, .13 + (k % 2) * .012, 0x838a8b); bar(b, WF, -2.85, -.25, F + 2.06, F + 2.72, .03, .14, 0x4a5f38); signText(b, WF, '매점', -1.55, F + 2.18, .42, { d: .15, hex: 0xe6e0d0, gap: .4 });
slab(WL + 3.2, HL - .1, G + 3.12, G + 3.3, W1, W1 + 1.7, WHITE); slab(HL + 1.2, HL + 9.6, F2 - .3, F2 - .1, Z1, Z1 + 1.9, WHITE);
// Terrace behind the wing with its sloping grey and teal canopy.
{ const x0 = -13.6, x1 = -.3, z0 = -8.6, y = G + 1.6; addBox(b, x0, x1, 0, y, z0, W0 - .16, shade(STONE, .95)); addQuad(b, [x0, y + .02, W0 - .16], [x1, y + .02, W0 - .16], [x1, y + .02, z0], [x0, y + .02, z0], 0x7b5d4f); const R = [[x0 + .1, y, W0 - .3], [x0 + .1, y, z0 + .1], [x1 - .1, y, z0 + .1], [x1 - .1, y, -6.6]]; handrail(b, R, { step: 1.7, r: .026, hex: STEEL });
  const c = (xa, xb, hex) => { const h = z => y + 2.5 + (z + 8.8) * .16; addQuad(b, [xa, h(-5.9), -5.9], [xb, h(-5.9), -5.9], [xb, h(-8.8), -8.8], [xa, h(-8.8), -8.8], hex); addQuad(b, [xa, h(-8.8) - .1, -8.8], [xb, h(-8.8) - .1, -8.8], [xb, h(-5.9) - .1, -5.9], [xa, h(-5.9) - .1, -5.9], 0x9b968b); addQuad(b, [xb, h(-8.8) - .1, -8.8], [xa, h(-8.8) - .1, -8.8], [xa, h(-8.8), -8.8], [xb, h(-8.8), -8.8], STEEL); addQuad(b, [xa, h(-5.9) - .1, -5.9], [xb, h(-5.9) - .1, -5.9], [xb, h(-5.9), -5.9], [xa, h(-5.9), -5.9], STEEL); for (const x of [xa + .15, xb - .15]) for (const z of [-8.5, -6.2]) addBox(b, x - .05, x + .05, y, h(z) - .08, z - .05, z + .05, STEEL); };
  c(-6.2, -.5, 0xa5a9a6); c(-13, -6.3, TEAL); }

// Boarding bay: open to the mountain, two berths, saddle beams and queue rails.
const wall = -1.2, back = wallFrame('back', -wall);
addQuad(b, [HL, F2 + .06, wall], [HR, F2 + .06, wall], [HR, F2 + .06, Z0], [HL, F2 + .06, Z0], 0x87837a); panel(b, back, -HR, -HL, F2, roofY(wall), 0, 0x9d9789);
for (const s of BOTH) { const u = -(CX + s * TR); panel(b, back, u - .9, u + .9, F2 + .06, F2 + 2.3, .03, 0x7d929a, GLOW); bar(b, back, u - 1, u + 1, F2 + 2.3, F2 + 2.45, .02, .12, DARK); }
for (const x of [HL + .3, HR - .3]) { addBox(b, x - .3, x + .3, F2, roofY(Z0), Z0, Z0 + .55, WHITE); const w = x < 5 ? HL + .06 : HR - .06, v = [[w, F2, wall], [w, F2, Z0], [w, roofY(Z0), Z0], [w, roofY(wall), wall]]; addQuad(b, ...(x < 5 ? v.reverse() : v), 0x9d9789); }
const RY = G + 8.75, slope = .235, rope = z => z > -5 ? RY : RY + (-5 - z) * slope;
for (const z of [-2, -5.4]) slab(HL + .3, HR - .3, RY + .45, RY + .8, z - .2, z + .2, DARK);
for (const s of BOTH) { const x = CX + s * TR; slab(x - .5, x + .5, RY + .08, RY + .46, -5.8, -1.4, STEEL);
  for (const e of BOTH) { addStrut(b, [x + e * .28, rope(-1), -1.4], [x + e * .28, rope(-5), -5], .035, 0x2b2e30); addStrut(b, [x + e * .28, rope(-5), -5], [x + e * .28, rope(-19), -19], .035, 0x2b2e30); }
  addStrut(b, [x, rope(-5) - .3, -5], [x, rope(-19) - .3, -19], .022, 0x2b2e30); addBox(b, x - 1.45, x - 1.3, F2 + .06, F2 + .22, -7.4, -1.8, 0xb0893c); addBox(b, x + 1.3, x + 1.45, F2 + .06, F2 + .22, -7.4, -1.8, 0xb0893c); }
for (const [p, q] of [[HL, CX - TR - 1.45], [CX - TR + 1.45, CX + TR - 1.45], [CX + TR + 1.45, HR]]) { slab(p, q, F2 - .3, F2 + .06, -7.5, Z0, 0x9a958a); handrail(b, [[p + .06, F2 + .06, -7.4], [q - .06, F2 + .06, -7.4]], { step: 1.3, r: .024, hex: 0xa07c34 }); }
handrail(b, [[CX, F2 + .06, -5.8], [CX, F2 + .06, -1.8]], { step: 1.4, rails: 2, r: .022, hex: STEEL });

// Reversible cabin: windowed box on a hanger and an eight-wheel carriage.
{ const x = CX - TR, z = -5.5, y = F2 + .1, h = 2.45, wx = 1.15, wz = 1.75, S = [[-wx, wz], [wx, wz], [wx, -wz], [-wx, -wz]];
  slab(x - wx - .04, x + wx + .04, y - .14, y + .02, z - wz - .04, z + wz + .04, DARK); addBox(b, x - wx, x + wx, y, y + h, z - wz, z + wz, RED);
  slab(x - wx - .06, x + wx + .06, y + h, y + h + .16, z - wz - .06, z + wz + .06, 0xb8b4aa);
  for (let i = 0; i < 4; i++) { const p = S[i], q = S[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, g = (u, v, d = 0) => [x + p[0] + ux * u - uz * d, v, z + p[1] + uz * u + ux * d];
    curtainWall(b, g, .12, l - .12, y + 1.02, y + 2.2, { cols: i % 2 ? 4 : 3, rows: 1, lit: .5, frame: DARK, glass: 0x4d646d, d: .02, bar: .05, depth: .04 }); bar(b, g, 0, l, y + .5, y + .62, 0, .05, 0xb8b4aa); if (i % 2) bar(b, g, l / 2 - .02, l / 2 + .02, y + .05, y + 2.2, .02, .05, DARK); }
  for (const s of BOTH) addStrut(b, [x, y + h + .1, z + s * .8], [x, RY - .75, z], .075, STEEL);
  slab(x - .2, x + .2, RY - .85, RY - .6, z - 1.5, z + 1.5, STEEL);
  for (const e of BOTH) for (let i = 0; i < 4; i++) { const w = z - 1.2 + i * .8; slab(x + e * .28 - .05, x + e * .28 + .05, RY - .02, RY + .22, w - .14, w + .14, DARK); addStrut(b, [x, RY - .65, w], [x + e * .28, RY + .1, w], .035, STEEL); } }

// Paved strip along the ticket front, with steps on the falling side, and a map board.
addBox(b, -9.4, 10, 0, F - .04, W1, 10.4, STONE); paving(b, -9.4, 10, Z1, 10.4, F - .02, { size: 1.6, hex: 0x8d877c, bed: false });
steps(b, { u: -1, w: 9, edge: 10.4, y0: G - .55, y1: F, n: 5, tread: .34, base: G - 2, hex: 0x958f85 }); steps(b, { u: 8.7, w: 3, edge: -9.4, y0: G - 1.35, y1: F, n: 9, tread: .32, dir: 'x-', base: 0, hex: 0x958f85 });
handrail(b, [[-9.3, F, 10.3], [-5.8, F, 10.3]], { step: 1.6, r: .026, hex: STEEL }); for (const x of [-7.4, -5.75, -4.1]) handrail(b, [[x, F, 7.4], [x, F, 9]], { step: 2, rails: 2, r: .022, h: 1 });
{ const f = wallFrame('front', 9.7); for (const u of [6.1, 8.3]) addBox(b, u - .06, u + .06, F, F + 2.4, 9.62, 9.74, 0x5b4330); slab(5.9, 8.5, F + 2.4, F + 2.55, 9.4, 9.95, 0x5b4330); bar(b, f, 6.2, 8.2, F + .8, F + 2.2, 0, .06, 0x4d5b43); panel(b, f, 6.35, 8.05, F + .95, F + 1.75, .07, 0xa79f86); signText(b, f, '연자봉', 7.2, F + 1.84, .26, { d: .07, hex: 0xe0dac8, gap: .3 }); }
await finishModel(b, id, { fine: .8 });
