// Entrance of Uchi Park zoo, Gwangju (677 Uchi-ro). The zoo moved here in 1992
// and is known for its elephant mother and daughter. No survey or drawing of
// the gate was found: this is an estimated city zoo entrance, a leaf-shaped
// canopy on branching timber columns between a ticket lodge and an information
// lodge, with elephants and giraffes cut from steel plate.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, stoneBase, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1992, [.64, .52, .34]), id = 'zoo-gwangju-uchi', G = 1.5;
const wood = 0x93795c, woodDark = 0x64503d, roofC = 0x626d66, frame = 0x474e4c, glass = 0x47595c, stone = 0x908a7e, cream = 0xc2b9a4, steel = 0x69594a, grey = 0x72746f;

// Forecourt slab down below the falling ground, paving, drain and kerb.
addBox(b, -21, 21, 0, G - .02, -7.5, 11, 0x7b776f); paving(b, -21, 21, -7.4, 10.9, G + .012, { size: 1.55, hex: 0x99938a, bed: false });
for (const x of [-6.2, 6.2]) addBox(b, x - .12, x + .12, G, G + .022, -7.4, 10.9, 0x5d5a54);
for (let i = 0; i < 16; i++) addBox(b, -6 + i * .75, -5.3 + i * .75, G, G + .025, 5.2, 5.6, 0xa58a45);

// Leaf canopy: a shallow saddle, high over the way in, low over the lodges.
const CX = 18, NX = 28, NZ = 6, ZB = -5.4;
const zf = x => 7.6 - 3.4 * (Math.abs(x) / CX) ** 2, zb = x => ZB + 1.6 * (Math.abs(x) / CX) ** 2;
const high = (x, t) => G + 6.9 - 2.5 * (x / CX) ** 2 + .5 * Math.cos(x / CX * Math.PI * 2) + .75 * t * t - .5 * t;
const at = (x, t, up = 0) => [x, high(x, t) + up, zb(x) + (zf(x) - zb(x)) * t];
for (let i = 0; i < NX; i++) {
  const p = -CX + i * 2 * CX / NX, q = p + 2 * CX / NX, hex = shade(roofC, i % 2 ? .94 : 1.04);
  for (let k = 0; k < NZ; k++) { const s = k / NZ, t = (k + 1) / NZ; addQuad(b, at(p, t, .3), at(q, t, .3), at(q, s, .3), at(p, s, .3), hex); addQuad(b, at(p, s), at(q, s), at(q, t), at(p, t), shade(wood, k % 2 ? .82 : .92)); }
  addQuad(b, at(p, 1), at(q, 1), at(q, 1, .3), at(p, 1, .3), cream); addQuad(b, at(q, 0), at(p, 0), at(p, 0, .3), at(q, 0, .3), cream);
  // Raised seams and soffit ribs.
  for (let k = 0; k < 3; k++) { const s = k / 3, t = (k + 1) / 3, c = p + .02; addQuad(b, at(c + .05, t, .37), at(c + .05, s, .37), at(c, s, .3), at(c, t, .3), 0x515b55); addQuad(b, at(c + .05, s, .37), at(c + .05, t, .37), at(c + .1, t, .3), at(c + .1, s, .3), 0x727d76); }
  if (i % 2 === 0) for (let k = 0; k < 4; k++) addStrut(b, at(p + .6, .02 + k * .24, -.09), at(p + .6, .02 + (k + 1) * .24, -.09), .09, woodDark);
}
for (const s of BOTH) for (let k = 0; k < NZ; k++) { const x = s * CX, v = [at(x, k / NZ), at(x, (k + 1) / NZ), at(x, (k + 1) / NZ, .3), at(x, k / NZ, .3)]; addQuad(b, ...(s < 0 ? v : v.reverse()), cream); }

// Branching columns: timber trunk on a granite foot, four boughs, twigs.
for (const x of [-15.6, -5.9, 5.9, 15.6]) for (const [z, t] of [[4.2, .78], [-3.4, .16]]) {
  const y = G + 2.7, X = Math.abs(x) > 9; if (X && z < 0) continue;
  addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + .55, r0: .52, r1: .42, sides: 10, hex: stone });
  addPolyFrustum(b, { cx: x, cz: z, y0: G + .5, y1: y, r0: .3, r1: .24, sides: 10, hex: wood, capTop: false });
  for (const y2 of [G + .62, y - .16]) addPolyFrustum(b, { cx: x, cz: z, y0: y2, y1: y2 + .12, r0: .32, r1: .32, sides: 10, hex: frame });
  for (const [dx, dt] of [[-2.1, -.13], [2.1, -.13], [-1.7, .16], [1.7, .16]]) {
    const e = at(Math.max(-CX + .4, Math.min(CX - .4, x + dx)), t + dt, -.14), m = [x + (e[0] - x) * .55, y + (e[1] - y) * .5, z + (e[2] - z) * .55];
    addStrut(b, [x, y - .1, z], m, .15, wood); addStrut(b, m, e, .11, wood); addStrut(b, m, at(Math.max(-CX + .4, Math.min(CX - .4, x + dx * .35)), t + dt * 1.6, -.14), .08, shade(wood, .9));
  }
}

// Lodges: stone foot, boarded walls, timber windows, ticket hatches.
for (const s of BOTH) {
  const c = s * 11.2, U = 3.7, V = 2.9, z0 = -.7, y1 = G + 3.3;
  stoneBase(b, c - U, c + U, G - .3, G + 1, z0 - V, z0 + V, { course: .3, block: .7, hex: stone, cap: .1, lip: .07 });
  addBox(b, c - U + .05, c + U - .05, G + 1, y1, z0 - V + .05, z0 + V - .05, woodDark);
  addBox(b, c - U - .5, c + U + .5, y1, y1 + .22, z0 - V - .5, z0 + V + .7, cream, 0, { bottom: true }); addBox(b, c - U - .42, c + U + .42, y1 + .22, y1 + .27, z0 - V - .42, z0 + V + .62, roofC);
  for (const [side, W, D] of [['front', U, V], ['back', U, V], ['left', V, U], ['right', V, U]]) {
    const f = wallFrame(side, D, c, z0), n = Math.round(W * 2 / .3);
    for (let i = 0; i < n; i++) panel(b, f, -W + i * 2 * W / n + .012, -W + (i + 1) * 2 * W / n - .012, G + 1, y1, .012, jitter(b, wood, .13));
    const open = side === 'front' ? [[-2.35, .95], [0, .95], [2.35, .95]] : side === 'back' ? [[-1.6, .8]] : [[.2, 1.1]];
    for (const [u, w] of open) {
      const lo = G + 1.12, hi = G + 2.55; bar(b, f, u - w, u + w, lo - .08, hi + .1, .01, .1, frame);
      for (const k of BOTH) panel(b, f, u + (k < 0 ? -w + .08 : .03), u + (k < 0 ? -.03 : w - .08), lo, hi, .105, k < 0 ? shade(0x8a9c98, 1) : glass, k < 0 ? GLOW : 0);
      if (side === 'front') { bar(b, f, u - w - .05, u + w + .05, G + 1.0, G + 1.08, .02, .42, cream); bar(b, f, u - .22, u + .22, lo + .05, lo + .32, .1, .13, 0xb9bdb6); }
    }
    if (side === 'back') { bar(b, f, 1.1, 2.1, G, G + 2.35, .06, .14, frame); panel(b, f, 1.2, 2, G + .1, G + 2.25, .145, woodDark); bar(b, f, 1.86, 1.92, G + 1, G + 1.2, .145, .2, cream); }
    if (side === 'front') { bar(b, f, -3.4, 3.4, G + 2.7, G + 3.22, .02, .1, s < 0 ? 0x4d5f45 : 0x4a5b66); signText(b, f, s < 0 ? '매표소' : '종합안내소', 0, G + 2.77, .38, { d: .115, hex: 0xeee6d2, bucket: GLOW, gap: .4 }); }
  }
}

// Way in: five lanes between timber rails and a middle keeper's booth.
const F0 = wallFrame('front', 0);
for (let i = 0; i <= 6; i++) { const x = -4.95 + i * 1.65; if (i === 3) continue;
  addBox(b, x - .12, x + .12, G, G + 1.02, -1.5, 1.3, grey); addBox(b, x - .15, x + .15, G + 1.02, G + 1.08, -1.55, 1.35, 0xa3a59e); addBox(b, x - .08, x + .08, G + .72, G + .86, 1.3, 1.315, 0x7fa08a, GLOW);
  if (i !== 2 && i < 6) for (const y of [.45, .8]) addBox(b, x + .12, x + .72, G + y, G + y + .05, -.2, -.15, 0x9fa29c), addBox(b, x + .93, x + 1.53, G + y, G + y + .05, -.2, -.15, 0x9fa29c); }
addBox(b, -.95, .95, G, G + .95, -1.6, 1.4, stone); addBox(b, -.92, .92, G + .95, G + 2.45, -1.57, 1.37, glass); for (const x of [-.92, 0, .92]) for (const z of [-1.57, 1.37]) addBox(b, x - .05, x + .05, G + .95, G + 2.45, z - .05, z + .05, frame); addBox(b, -1.25, 1.25, G + 2.45, G + 2.62, -1.95, 1.8, cream, 0, { bottom: true });
panel(b, F0, -.8, -.08, G + 1.05, G + 2.3, 1.43, 0x8a9c98, GLOW); signText(b, F0, '입구', -2.9, G + 2.85, .5, { d: .18, hex: 0x35473a, gap: .5 }); signText(b, F0, '출구', 2.9, G + 2.85, .5, { d: .18, hex: 0x6d3a2c, gap: .5 });
for (const x of [-2.9, 2.9]) { bar(b, F0, x - 1.1, x + 1.1, G + 2.72, G + 3.48, .05, .16, cream); for (const k of BOTH) addBox(b, x + k * 1.02 - .04, x + k * 1.02 + .04, G + 1, G + 2.75, -.02, .06, frame); }

// Name on a slatted timber screen above the canopy edge, read from both sides.
const NY = G + 7.98, NZ1 = at(0, 1)[2] - .1;
for (const x of [-5.4, -1.8, 1.8, 5.4]) addBox(b, x - .07, x + .07, high(x, 1) + .1, NY + 2.35, NZ1 - .22, NZ1 - .1, frame);
for (let k = 0; k < 9; k++) addBox(b, -5.75, 5.75, NY + k * .26, NY + .2 + k * .26, NZ1 - .1, NZ1 - .02, jitter(b, woodDark, .1), 0, { bottom: true });
for (const s of BOTH) signText(b, (u, y, d) => [s * u, y, NZ1 - .06 + s * d], '우치동물원', 0, NY + .32, 1.7, { d: s > 0 ? .1 : .2, hex: 0xeadfc4, bucket: s > 0 ? GLOW : 0, w: .15, gap: .3 });

// Animals cut from plate. Points are in units of the shoulder height or head height.
const ELE = [.02, .12, 0, .3, .04, .5, .1, .68, .17, .8, .28, .9, .4, .93, .5, .87, .62, .93, .82, .98, 1.05, .95, 1.25, .85, 1.36, .68, 1.42, .5, 1.46, .3, 1.42, .3, 1.37, .46, 1.34, .4, 1.35, .2, 1.36, 0, 1.16, 0, 1.15, .2, 1.08, .36, .9, .33, .74, .36, .72, .2, .72, 0, .52, 0, .51, .2, .47, .42, .36, .5, .27, .48, .2, .55, .14, .42, .12, .28, .13, .14, .08, .1];
const EAR = [.36, .86, .5, .82, .57, .66, .5, .5, .41, .48, .34, .66], TUSK = [.21, .55, .27, .5, .16, .36, .13, .34];
const GIR = [0, .86, .02, .9, .1, .95, .12, 1, .14, 1, .15, .95, .19, .93, .17, .89, .22, .72, .28, .58, .36, .5, .5, .48, .6, .42, .64, .3, .66, .2, .63, .2, .61, .3, .6, .26, .61, .12, .62, 0, .56, 0, .55, .13, .52, .26, .42, .26, .34, .27, .33, .13, .335, 0, .275, 0, .27, .14, .25, .3, .21, .4, .15, .6, .11, .8, .08, .84, .03, .84];
function plate(pts, { x, y, z, s, flip = 1, t = .16, hex, sides = true }) {
  const v = []; for (let i = 0; i < pts.length; i += 2) v.push(new Vector2(x + flip * pts[i] * s, y + pts[i + 1] * s));
  if (ShapeUtils.isClockWise(v)) v.reverse();
  const P = (p, d) => [p.x, p.y, z + d];
  for (const [i, j, k] of ShapeUtils.triangulateShape(v, [])) { addTri(b, P(v[i], t / 2), P(v[j], t / 2), P(v[k], t / 2), hex); addTri(b, P(v[k], -t / 2), P(v[j], -t / 2), P(v[i], -t / 2), hex); }
  if (sides) v.forEach((p, i) => { const q = v[(i + 1) % v.length]; addQuad(b, P(p, t / 2), P(p, -t / 2), P(q, -t / 2), P(q, t / 2), shade(hex, .75)); });
}
const PZ = 8.2;
for (const s of BOTH) stoneBase(b, s < 0 ? -20.6 : 12.4, s < 0 ? -11.8 : 20.6, G - .3, G + .55, PZ - 1.1, PZ + 1.1, { course: .28, block: .75, hex: stone, cap: .1, lip: .06 });
for (const [x, z, s] of [[-19.9, PZ - .15, 3], [-14.7, PZ + .35, 1.65]]) { const o = { x, y: G + .54, z, s }; plate(ELE, { ...o, t: .2, hex: 0x6f7270 }); plate(EAR, { ...o, t: .3, hex: 0x5b5e5d }); if (s > 2) plate(TUSK, { ...o, t: .28, hex: 0xcfc6b0 }); plate([.255, .755, .285, .755, .285, .785, .255, .785], { ...o, t: .22, hex: 0x26282a, sides: false }); }
for (const [x, z, s, flip] of [[19.6, PZ - .3, 5.4, -1], [16.2, PZ + .35, 3.6, -1]]) { const o = { x, y: G + .54, z, s, flip }; plate(GIR, { ...o, t: .18, hex: 0xa58c66 });
  for (const [u, v, w] of [[.31, .5, .05], [.4, .44, .06], [.5, .43, .05], [.34, .38, .055], [.45, .34, .06], [.555, .36, .05], [.28, .42, .04], [.235, .56, .035], [.21, .65, .03], [.185, .74, .026], [.165, .81, .02], [.29, .24, .02], [.565, .24, .02]]) plate([u - w * .5, v - w * .45, u + w * .4, v - w * .5, u + w * .55, v + w * .2, u, v + w * .55, u - w * .55, v + w * .3], { ...o, t: .2, hex: steel, sides: false });
  plate([.075, .905, .092, .905, .092, .922, .075, .922], { ...o, t: .2, hex: 0x26282a, sides: false }); }
// Low clipped shrubs, straw coloured grass, on both plinth ends.
let seed = 5;
for (const [x, z] of [[-12.4, PZ - .55], [-20.1, PZ + .75], [-16.4, PZ - .6], [12.95, PZ + .5], [13, PZ - .5], [20.1, PZ + .7]]) { addBlob(b, { x, y: G + .74, z, rx: .5, ry: .36, rz: .42, midHex: 0x454f38, jit: .3, seed: seed += 7 }); }

// Fences from the lodges to the slope: stone foot, timber pales of uneven height.
for (const s of BOTH) { const x0 = s < 0 ? -21 : 15, x1 = x0 + 6; addBox(b, x0, x1, 0, G + .5, -3.2, -2.8, stone); for (let i = 0; i < 20; i++) { const x = x0 + .15 + i * .3; addBox(b, x - .08, x + .08, G + .5, G + 2 + (i * 7 % 5) * .12, -3.07, -2.93, jitter(b, wood, .14)); } for (const y of [.9, 1.7]) addBox(b, x0, x1, G + y, G + y + .08, -3.12, -3.07, woodDark); }

// Site map, benches, bins, lamps and rails that lead to the hatches.
{ const x = 8.4, z = 7.4; for (const k of BOTH) addBox(b, x + k * 1.5 - .08, x + k * 1.5 + .08, G, G + 2.5, z - .08, z + .08, woodDark); addBox(b, x - 1.45, x + 1.45, G + .8, G + 2.3, z - .05, z + .05, cream); addBox(b, x - 1.75, x + 1.75, G + 2.5, G + 2.6, z - .35, z + .35, roofC, 0, { bottom: true });
  const f = wallFrame('front', z + .05, 0, 0); panel(b, f, x - 1.35, x + 1.35, G + .9, G + 1.95, .01, 0x76825c); for (const [u, v, w, h, c] of [[-.9, 1.05, .5, .35, 0x6d8792], [-.2, 1.4, .45, .3, 0x9a8156], [.45, 1.05, .6, .4, 0x8f9a70], [-.95, 1.6, .4, .22, 0xa3683f], [.7, 1.6, .4, .22, 0x8a8a80]]) panel(b, f, x + u, x + u + w, G + v, G + v + h, .02, c); panel(b, f, x - 1.3, x + 1.3, G + 1.34, G + 1.39, .025, 0xcabf9f); panel(b, f, x + .3, x + .35, G + .92, G + 1.93, .025, 0xcabf9f); signText(b, f, '안내도', x, G + 2, .24, { d: .01, hex: 0x3b4a3d, gap: .5 }); }
for (const x of [-8.4, -5.4]) { for (let k = 0; k < 4; k++) addBox(b, x - .9, x + .9, G + .43, G + .48, 8.6 + k * .13, 8.71 + k * .13, wood); for (let k = 0; k < 2; k++) addBox(b, x - .9, x + .9, G + .65 + k * .17, G + .78 + k * .17, 8.52, 8.57, wood); for (const s of BOTH) addBox(b, x + s * .7 - .04, x + s * .7 + .04, G, G + .95, 8.5, 9.1, frame); }
for (const [x, hex] of [[-3.7, 0x56705b], [-3.1, 0x5c6c78]]) { addPolyFrustum(b, { cx: x, cz: 8.8, y0: G, y1: G + .85, r0: .24, r1: .26, sides: 10, hex }); addPolyFrustum(b, { cx: x, cz: 8.8, y0: G + .85, y1: G + .95, r0: .28, r1: .16, sides: 10, hex: frame }); }
for (const x of [-9.8, 10.8]) { addPolyFrustum(b, { cx: x, cz: 9.8, y0: G, y1: G + 3.6, r0: .08, r1: .06, sides: 8, hex: frame }); addPolyFrustum(b, { cx: x, cz: 9.8, y0: G + 3.6, y1: G + 3.95, r0: .16, r1: .22, sides: 8, hex: 0xffe9c6, bucket: GLOW, capBot: true }); addPolyFrustum(b, { cx: x, cz: 9.8, y0: G + 3.95, y1: G + 4.08, r0: .3, r1: .08, sides: 8, hex: frame }); }
for (const s of BOTH) for (const x of [9.9, 12.5]) handrail(b, [[s * x, G, 2.5], [s * x, G, 5]], { h: .95, rails: 2, step: 1.25 });
for (const x of [-11, -3.6, 3.6, 11]) { const p = at(x, .55, -.12); addPolyFrustum(b, { cx: x, cz: p[2], y0: p[1] - .16, y1: p[1] + .04, r0: .24, r1: .24, sides: 8, hex: 0xffe9c6, bucket: GLOW, capBot: true, capTop: false }); }
await finishModel(b, id, { fine: 1, quantum: .001 });
