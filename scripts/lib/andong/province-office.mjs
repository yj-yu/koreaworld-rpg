// Gyeongbuk provincial office: main hall with raised centre, two forward wings
// and a tiled cloister that closes the front court.
import { createLeveled, addBox, addPolyFrustum, addStrut, GLOW, GLASS } from '../leveled-kit.mjs';
import { C, place, giwaRoof, outEdges, masonry, steps, tone, strip } from './hanok.mjs';
import { facade } from './facade.mjs';

export const SPEC = { ry: -.111 };
export const MASSES = [
  { x0: -23, x1: 23, z0: -42, z1: -16, eave: 29.5, floors: 7, h: 9.4, over: 3 },
  { x0: -56, x1: -23, z0: -39, z1: -19, eave: 23.4, floors: 5, h: 7, over: 2.4 },
  { x0: 23, x1: 56, z0: -39, z1: -19, eave: 23.4, floors: 5, h: 7, over: 2.4 },
  { x0: -56, x1: -38, z0: -19, z1: 15, eave: 18.6, floors: 4, h: 6.4, over: 2.2, turn: 1 },
  { x0: 38, x1: 56, z0: -19, z1: 15, eave: 18.6, floors: 4, h: 6.4, over: 2.2, turn: 1 },
];
export function provinceOffice() {
  const L = createLeveled({ matte: { rough: .76, metal: 0 }, glass: { rough: .2, metal: .4 }, emissive: [1, .82, .55], seed: 8 });
  const W = 0xc8c2b4, base = 0xa29d93, wood = 0x8a6c50, green = 0x5b7568;
  place(L, SPEC, L => {
    const { b, d } = L;
    // Low granite platform for the whole group.
    outEdges(-58.5, 58.5, -44.5, 31).forEach((e, i) => { masonry(b, e, { y0: -6, y1: .14, course: 2.5, len: 12, hex: base, seed: 20 + i }); });
    b.pushQuad(0, [-58.5, .15, -44.5], [-58.5, .15, 31], [58.5, .15, 31], [58.5, .15, -44.5], 0xb2ada2);
    for (let i = 0; i < 9; i++) d.pushQuad(0, [-37, .16, -13 + i * 4], [-37, .16, -12.7 + i * 4], [37, .16, -12.7 + i * 4], [37, .16, -13 + i * 4], 0x9b958a);
    for (let i = 0; i < 13; i++) d.pushQuad(0, [-36 + i * 6, .165, -14], [-36 + i * 6, .165, 21], [-35.75 + i * 6, .165, 21], [-35.75 + i * 6, .165, -14], 0x9b958a);
    b.pushQuad(0, [-4, .172, -10], [-4, .172, 31], [4, .172, 31], [4, .172, -10], 0xc0bbae);

    MASSES.forEach((m, n) => {
      const { x0, x1, z0, z1, eave, floors, h, over } = m, wallTop = eave - 1.2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const hidden = [[], ['right'], ['left'], ['back'], ['back']][n];
      outEdges(x0, x1, z0, z1).forEach((e, i) => {
        const side = ['front', 'right', 'back', 'left'][i];
        if (hidden.includes(side)) { if (n > 2) return; }
        // Ground floor in darker stone, offices, then a timber toned frieze.
        e.quad(b, 0, e.len, .1, 1.2, .1, base); b.pushQuad(0, e.p(0, 1.2, 0), e.p(0, 1.2, .1), e.p(e.len, 1.2, .1), e.p(e.len, 1.2, 0), base, [0, 1, 0]);
        // Where a lower mass covers this side, only the wall above it is needed.
        const y0 = n === 0 && i % 2 ? 22.3 : 1.2, fl = n === 0 && i % 2 ? 2 : floors;
        const s0 = n === 1 && side === 'front' ? 0 : n === 2 && side === 'front' ? 0 : 0;
        facade(L, e, { s0, y0, y1: wallTop - 1.5, floors: fl, bay: n < 3 ? 3.55 : 3.4, wall: W, pier: n ? .75 : .95, band: 1.25, seed: 31 + n * 7 + i, lit: .1, pierOut: .14 });
        e.quad(b, 0, e.len, wallTop - 1.5, wallTop, .02, 0xb7a58a); e.bar(b, 0, e.len, wallTop - 1.55, wallTop - 1.25, 0, .3, wood); e.bar(b, 0, e.len, wallTop - .35, wallTop, 0, .35, green);
        const k = Math.round(e.len / 3.6); for (let j = 0; j <= k; j++) { const s = e.len * j / k; e.quad(b, Math.max(0, s - .28), Math.min(e.len, s + .28), wallTop - 1.25, wallTop - .35, .1, wood); if (j % 2) e.bar(d, Math.max(0, s - .5), Math.min(e.len, s + .5), wallTop - .75, wallTop - .35, .2, .9, green); }
      });
      const T = m.turn, X = (T ? z1 - z0 : x1 - x0) / 2, Z = (T ? x1 - x0 : z1 - z0) / 2;
      // The forward wings run their ridge back into the main roof.
      place(L, { x: cx, z: cz, ry: T ? Math.PI / 2 : 0 }, L => giwaRoof(L, { X: X + over, Z: Z + over, y: eave, h, g: .46, lift: 1, ridgeLift: .5, wx: X, wz: Z, nu: 6, gap: 1.9, ribW: .26, flat: true, vo: .7, rafters: n ? 3.4 : 3, rafterR: .2, soffit: 0x8f7b62, rafter: 0x6d5540, gable: 0xbcb3a1, ridgeH: .95, ridgeW: .7, ornament: n ? .9 : 1.5 }));
      if (n === 0) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (const q of [-1, 1]) { const t = .1 + i * .06; addBox(d, s * (X + over - t * (Z + over)) - .16, s * (X + over - t * (Z + over)) + .16, eave + 1 - i * .02, eave + 1.75, cz + q * (Z + over) * (1 - t) - .16, cz + q * (Z + over) * (1 - t) + .16, C.tileDark); }
    });

    // Three-storey glazed lobby front with tall round columns under a tiled canopy.
    const lobby = outEdges(-13, 13, -16, -12.6);
    for (const i of [0, 1, 3]) { const e = lobby[i]; e.quad(b, 0, e.len, .15, 9.6, 0, 0x54656d, GLASS); const n = Math.max(1, Math.round(e.len / 2.6)); for (let k = 0; k <= n; k++) e.bar(b, Math.max(0, e.len * k / n - .08), Math.min(e.len, e.len * k / n + .08), .15, 9.6, 0, .12, 0x6f6a62); for (const y of [3.1, 6.3]) e.bar(b, 0, e.len, y, y + .16, 0, .1, 0x6f6a62);
      if (!i) for (let k = 0; k < n; k++) e.quad(b, e.len * k / n + .15, e.len * (k + 1) / n - .15, .3, 3, .01, 0xf1d9a4, GLOW); }
    for (let i = 0; i < 6; i++) { const x = -13.5 + i * 5.4; addPolyFrustum(b, { cx: x, cz: -7.6, y0: .1, y1: .75, r0: .85, r1: .7, sides: 8, hex: C.granite }); addPolyFrustum(b, { cx: x, cz: -7.6, y0: .75, y1: 9.6, r0: .56, r1: .5, sides: 12, hex: 0xb9b2a4, capTop: false }); }
    addBox(b, -14.6, 14.6, 9.55, 10.5, -12.8, -7, wood, 0, { bottom: true });
    place(L, { z: -10 }, L => giwaRoof(L, { X: 16.6, Z: 5.4, y: 10.6, h: 3.4, g: .45, lift: .6, wx: 14.6, wz: 3, nu: 8, gap: 1.1, ribW: .2, flat: true, vo: .5, rafters: 1.6, rafterR: .13, soffit: 0x8f7b62, rafter: 0x6d5540, ridgeH: .6, ridgeW: .5, ornament: .7 }));
    addBox(b, -3.2, 3.2, 8.5, 9.4, -7.02, -6.9, 0x39342e);

    // Front cloister, open on both faces, higher in the middle.
    const run = (x0, x1, y, zc, half) => {
      const n = Math.round((x1 - x0) / 5.2);
      for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const x = x0 + .5 + (x1 - x0 - 1) * i / n, z = zc + s * half; addBox(d, x - .42, x + .42, .1, .6, z - .42, z + .42, C.granite); addPolyFrustum(b, { cx: x, cz: z, y0: .1, y1: y - .7, r0: .3, r1: .27, sides: 6, hex: 0x79584a, capTop: false }); d.pushQuad(0, [x - .7, y - 1.05, z + s * .21], [x + .7, y - 1.05, z + s * .21], [x + .7, y - .7, z + s * .21], [x - .7, y - .7, z + s * .21], green); }
      for (const s of [-1, 1]) addBox(b, x0, x1, y - .75, y - .2, zc + s * half - .2, zc + s * half + .2, wood, 0, { bottom: true });
      place(L, { x: (x0 + x1) / 2, z: zc }, L => giwaRoof(L, { X: (x1 - x0) / 2 + (y > 7 ? 1.6 : .3), Z: half + 1.7, y, h: y > 7 ? 3.1 : 2.6, kind: 'matbae', lift: y > 7 ? .4 : .05, ridgeLift: .1, wx: (x1 - x0) / 2, wz: half, nu: y > 7 ? 4 : 2, gap: 1.1, ribW: .18, flat: true, rafters: 2.3, rafterR: .12, soffit: 0x8f7b62, rafter: 0x6d5540, ridgeH: .5, ridgeW: .4, ornament: y > 7 ? .6 : 0 }));
      for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + .5) / n; if (i % 2) addBox(b, x - .2, x + .2, y - .5, y - .1, zc - .2, zc + .2, 0xf1d9a4, GLOW, { bottom: true, top: false }); }
    };
    run(-50, -11, 6, 26, 2.6); run(11, 50, 6, 26, 2.6); run(-10.6, 10.6, 8.2, 26, 3.4);
    for (const s of [-1, 1]) for (const [z0, z1] of [[15, 28.6]]) { const x = s * 53; for (const z of [18, 23, 28]) for (const q of [-1, 1]) addPolyFrustum(b, { cx: x + q * 2.6, cz: z, y0: -.4, y1: 5.3, r0: .32, r1: .27, sides: 6, hex: 0x79584a }); for (const q of [-1, 1]) addBox(b, x + q * 2.6 - .2, x + q * 2.6 + .2, 5.25, 5.8, z0, z1, wood, 0, { bottom: true });
      place(L, { x, z: (z0 + z1) / 2, ry: Math.PI / 2 }, L => giwaRoof(L, { X: (z1 - z0) / 2 + 1.4, Z: 4.3, y: 6, h: 2.6, kind: 'matbae', lift: .1, ridgeLift: .1, wx: (z1 - z0) / 2, wz: 2.6, nu: 2, gap: 1.1, ribW: .18, flat: true, rafters: 2.3, rafterR: .12, soffit: 0x8f7b62, rafter: 0x6d5540, ridgeH: .5, ridgeW: .4, ornament: .4 })); }
    // Patterned brick flower walls between the outer cloister columns.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = s * (18.5 + i * 7.6), x0 = a - 2.6, x1 = a + 2.6, z = 26; addBox(b, x0, x1, -.4, .7, z - .3, z + .3, base); addBox(b, x0, x1, .7, 2.5, z - .22, z + .22, 0xa9745a); addBox(b, x0 - .12, x1 + .12, 2.5, 2.75, z - .4, z + .4, C.tile);
      for (const f of [-1, 1]) { for (const y of [1.0, 2.1]) d.pushQuad(0, [x0, y, z + f * .235], [x1, y, z + f * .235], [x1, y + .07, z + f * .235], [x0, y + .07, z + f * .235], 0xd0c4ab); for (let k = 0; k < 5; k++) { const x = x0 + .52 + k * 1.04; d.pushQuad(0, [x - .3, 1.58, z + f * .24], [x, 1.3, z + f * .24], [x + .3, 1.58, z + f * .24], [x, 1.86, z + f * .24], 0xd0c4ab); } } }
    steps(b, -9, 9, 31, 32.6, -.5, .15, 3, 0xaaa59a);
  });
  return { L };
}
