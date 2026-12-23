// Long market building at the inner corner of Jukbyeon harbour, Uljin. Plan 86 x 18.5 m, bearing and 7 m height:
// OpenStreetMap footprint (ODbL), made 2 m narrower and moved 2 m toward the yard because the mapped street runs along
// its north side. Flat green roof, white coping, awning along the yard side and roof tanks: aerial imagery (viewed only).
// That it is the harbour's fish hall is inferred from its shape and place.
// Estimated: two storeys, bays, shutters, windows, crates, tanks, drying racks, lettering, wall colours.
import { createLeveled, addBox, addPolyFrustum, addStrut, ribbon, lathe, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, win, rail, south, north, east, west, plate, write, lamp, hash, mix } from './common.mjs';

const W = 0xcfccc2, W2 = 0xbfbcb1, BAND = 0x5d7f90, CON = 0x9a988f, FLOOR = 0x82827c, ST = 0x6d797e, G = 0x48616d, GREEN = 0x37713e, GREEN2 = 0x447d49, SHUT = 0x9fa9ac;
export const FRAME = { ry: .5521 };
const X0 = -42.6, X1 = 42.6, Z = 8.3, H1 = 3.7, H = 6.9, N = 16, BW = (X1 - X0) / N, OPEN = new Set([1, 2, 5, 6, 9, 12]);

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .8 }, emissive: [.95, .95, .86], seed: 16 }), { b, d } = L;
  place(L, FRAME, () => {
    plate(b, X0 - .1, X1 + .1, -3, .1, -Z - .1, Z + .1, CON, false);
    plate(b, X0, X1, -3, .04, Z, Z + 1.6, 0xa3a198, false);
    const fs = south(X0, X1, Z), fn = north(X0, X1, -Z), fe = east(-Z, Z, X1), fw = west(-Z, Z, X0);
    // Upper floor walls in slightly different panels, darker by the ground.
    for (const [e, s] of [[fs, 0], [fn, 1]]) for (let k = 0; k < N; k++) {
      const a = k * BW, tone = mix(W, W2, hash(k, s, 3) * .6);
      e.quad(b, a, a + BW, H1, H, 0, tone); e.quad(b, a + BW - .2, a + BW + .2 * (k < N - 1), .1, H, .05, W2);
      if (s) { e.quad(b, a, a + BW, .1, H1, 0, tone); e.quad(b, a, a + BW, .1, .7, .015, 0x9c9789); if (k % 3 !== 1) win(L, e, a + 1.5, 1.4, 2.2, 1.3, { bars: [1, 0] }); else { e.quad(b, a + 1.7, a + 2.9, .1, 2.3, .03, 0x6d7a80); e.quad(d, a + 1.8, a + 2.8, 1.2, 2.1, .05, G, GLASS); } }
      win(L, e, a + 1, H1 + 1.05, BW - 2, 1.35, { bars: [2, 0], glow: hash(k, s, 5) > .8 });
      if (hash(k, s, 8) > .62) { const x = X0 + a + .8, z = s ? -Z - .3 : Z + .3; addBox(d, s ? -x - .4 : x - .4, s ? -x + .4 : x + .4, H1 + .3, H1 + .85, z - .22, z + .22, 0xc4c5c0); }
    }
    for (const e of [fs, fn]) { e.bar(b, 0, e.len, H1 - .12, H1 + .16, 0, .1, BAND); for (let k = 0; k <= N; k += 4) { const s = Math.min(e.len - .15, Math.max(.15, k * BW + .3)); ribbon(d, [e.p(s, .2, .14), e.p(s, H, .14)], .1, SHUT, { across: [e.dx, 0, e.dz] }); } }
    // Yard side ground floor: open sale bays, half or fully closed shutters, shop glass.
    for (let k = 0; k < N; k++) {
      const a = k * BW + .28, c = (k + 1) * BW - .28, open = OPEN.has(k), shop = k > 12;
      fs.quad(b, a, c, 3.2, H1 - .12, -.02, 0x8b969a);
      if (open) { // a room 9 m deep behind the bay
        const x0 = X0 + k * BW, x1 = x0 + BW; b.pushQuad(0, [x0, .12, Z], [x1, .12, Z], [x1, .12, -.8], [x0, .12, -.8], FLOOR, [0, 1, 0]); b.pushQuad(0, [x0, .12, -.8], [x1, .12, -.8], [x1, H1, -.8], [x0, H1, -.8], 0xb4b2a8, [0, 0, 1]);
        for (const [x, n, s] of [[x0, 1, !OPEN.has(k - 1)], [x1, -1, !OPEN.has(k + 1)]]) if (s) b.pushQuad(0, [x, .12, -.8], [x, .12, Z], [x, H1, Z], [x, H1, -.8], 0xa9a79d, [n, 0, 0]);
        b.pushQuad(0, [x0, H1 - .02, -.8], [x1, H1 - .02, -.8], [x1, H1 - .02, Z], [x0, H1 - .02, Z], 0x9a9a92, [0, -1, 0]); addBox(b, x0 + BW / 2 - .7, x0 + BW / 2 + .7, 3.1, 3.2, 3, 3.2, 0xc9cbbd, GLOW);
        b.pushQuad(0, [x0 + .4, .13, 5.6], [x1 - .4, .13, 5.6], [x1 - .4, .13, 5.72], [x0 + .4, .13, 5.72], 0xb59b45, [0, 1, 0]);
      } else if (shop) { fs.quad(b, a, c, .1, .6, 0, 0x8f8b80); fs.quad(b, a, c, .6, 3.2, -.05, k === 14 ? 0x73756b : G, k === 14 ? GLOW : GLASS); for (let i = 0; i <= 4; i++) { const s = a + (c - a) * i / 4; fs.quad(i % 2 ? d : b, s - .05, s + .05, .1, 3.2, .03, 0xc3c7c6); } fs.quad(b, a, c, 2.45, 2.53, .03, 0xc3c7c6); }
      else { fs.quad(b, a, c, .1, 3.2, -.05, SHUT); for (let y = .35; y < 3.2; y += .26) fs.quad(d, a, c, y, y + .04, -.035, 0x828d91); fs.quad(d, a + 2, a + 2.4, .5, .62, -.02, 0x3f4649); }
    }
    // Continuous white awning on brackets with stained edge.
    addBox(b, X0 + .3, X1 - .3, H1 + .1, H1 + .28, Z, Z + 1.55, 0xd2d0c8, 0, { bottom: true }); fs.quad(d, .3, fs.len - .3, H1 + .02, H1 + .1, 1.5, 0x9d9a90);
    for (let k = 0; k <= N; k++) { const x = Math.min(X1 - .4, Math.max(X0 + .4, X0 + k * BW)); addStrut(b, [x, 2.95, Z + .05], [x, H1 + .1, Z + 1.35], .05, ST); }
    // End walls: stair window on the east, name on the west.
    for (const [e, k] of [[fe, 0], [fw, 1]]) { e.quad(b, 0, e.len, .1, H, 0, k ? W : W2); e.quad(b, 0, e.len, .1, .7, .015, 0x9c9789); e.bar(b, 0, e.len, H1 - .12, H1 + .16, 0, .1, BAND); }
    for (const s of [1.6, 6, 10.4]) { win(L, fe, s, H1 + 1.05, 2.4, 1.35, { bars: [1, 0] }); win(L, fe, s, 1.2, 2.4, 1.4, { bars: [1, 0] }); } fe.quad(b, 13.7, 15.1, .1, 2.4, .03, 0x6d7a80);
    write(b, fw, '죽변항', { s: 5.4, y: 4.55, size: 1.6, o: .04, hex: BAND, w: .07 }); for (const s of [2, 9.6]) { fw.quad(b, s, s + 4.6, .1, 3.2, .03, SHUT); for (let y = .4; y < 3.2; y += .28) fw.quad(d, s, s + 4.6, y, y + .04, .045, 0x828d91); }
    // Flat green roof with worn patches, white coping, joints.
    b.pushQuad(0, [X0 + .3, H + .1, -Z + .3], [X1 - .3, H + .1, -Z + .3], [X1 - .3, H + .1, Z - .3], [X0 + .3, H + .1, Z - .3], GREEN, [0, 1, 0]);
    for (const [x0, x1, z0, z1, hex, o] of [[-42, -33, -8, 8, GREEN2, .012], [4, 42, -8, 8, 0x3c7843, .012], [-21.5, -15.5, -2.6, 5, 0x7fae80, .024], [12, 22, -7.4, -3, 0x4a8250, .024], [27, 31, 1, 6, 0x4a8250, .024]]) b.pushQuad(0, [x0, H + .1 + o, z0], [x1, H + .1 + o, z0], [x1, H + .1 + o, z1], [x0, H + .1 + o, z1], hex, [0, 1, 0]);
    for (const e of [fs, fn, fe, fw]) { e.bar(b, 0, e.len, H, H + .75, -.28, .06, W); e.quad(b, .28, e.len - .28, H + .1, H + .75, -.28, 0x5c8d60); e.quad(b, 0, e.len, H + .55, H + .75, .08, 0xdad8d0); }
    addBox(b, -33.1, -32.9, H, H + .45, -Z + .3, Z - .3, 0xbcbab0); addBox(b, 3.9, 4.1, H, H + .45, -Z + .3, Z - .3, 0xbcbab0);
    // Stair head, water tanks, vents.
    addBox(b, -3.5, .8, H, H + 2.7, -7.6, -3.6, W); addBox(b, -3.8, 1.1, H + 2.7, H + 2.9, -7.9, -3.3, 0xbcbab0); b.pushQuad(0, [-1.8, H + .1, -3.58], [-.8, H + .1, -3.58], [-.8, H + 2.15, -3.58], [-1.8, H + 2.15, -3.58], 0x6d7a80, [0, 0, 1]);
    lathe(b, -4.8, -1.6, [[1.05, H + .1], [1.1, H + 1.5], [.7, H + 1.95], [.02, H + 2.05]], 0x3f6d9c, { sides: 14 }); lathe(b, -5.6, .9, [[.9, H + .1], [.95, H + 1.2], [.55, H + 1.6], [.02, H + 1.7]], 0xcfd0cb, { sides: 14 });
    for (const [x, z] of [[-27, -5], [-12, 5.5], [10, 4], [18, 5.6], [33, -5.5], [38, 3]]) { addBox(b, x - .5, x + .5, H, H + .75, z - .4, z + .4, 0xb4b8b6); addPolyFrustum(d, { cx: x, cz: z, y0: H + .75, y1: H + 1.05, r0: .22, r1: .22, sides: 7, hex: 0x8d9699 }); }
    // Catch and gear in the open bays: crates, tubs, live tanks.
    const COL = [0x3a6f96, 0xb99a3b, 0x9d4a35, 0xc4c6c1, 0x3f7a68]; let q = 0;
    for (const k of OPEN) { const x0 = X0 + k * BW;
      for (let i = 0; i < 5; i++) { const x = x0 + .5 + i * .95, n = 1 + Math.floor(hash(k, i) * 3), z = 4.4 + hash(i, k) * .4; for (let j = 0; j < n; j++) addBox(j ? d : b, x, x + .85, .13 + j * .3, .4 + j * .3, z - .3, z + .3, COL[q++ * 7 % 5], 0, { bottom: false }); }
      if (k % 3 === 2) { plate(b, x0 + .8, x0 + 4, .13, 1, .2, 1.8, 0x5a7f93); b.pushQuad(0, [x0 + .9, 1.01, .3], [x0 + 3.9, 1.01, .3], [x0 + 3.9, 1.01, 1.7], [x0 + .9, 1.01, 1.7], 0x6e9292, [0, 1, 0]); } else for (let i = 0; i < 3; i++) addPolyFrustum(b, { cx: x0 + 1.2 + i * 1.3, cz: 2, y0: .13, y1: .62, r0: .42, r1: .55, sides: 9, hex: 0x9b3f2e, capTop: false }); }
    // Kerb line: racks with split squid, net heaps, floats, lamps under the awning.
    for (const x of [-27.6, -11.5]) { for (const p of [0, 4.6]) for (const s of [-.35, .35]) addStrut(b, [x + p, -.3, Z + .9 + s], [x + p, 1.85, Z + .9], .04, 0x7d654e); for (const y of [1.15, 1.8]) addStrut(b, [x - .2, y, Z + .9], [x + 4.8, y, Z + .9], .035, 0x7d654e); for (let k = 0; k < 14; k++) { const p = x + .2 + k * .32; b.pushTri(0, [p, 1.8, Z + .9], [p + .25, 1.8, Z + .9], [p + .12, 1.25, Z + .93], 0xc9b6a0, [0, 0, 1]); (k % 2 ? d : b).pushTri(0, [p, 1.14, Z + .9], [p + .25, 1.14, Z + .9], [p + .12, .62, Z + .93], 0xbfa992, [0, 0, 1]); } }
    for (const [x, r, h] of [[1.5, .7, .7], [2.9, .66, .5]]) { addPolyFrustum(b, { cx: x, cz: Z + .85, y0: -.2, y1: h * .6, r0: r, r1: r * .85, sides: 9, hex: 0x3f6a5c }); addPolyFrustum(b, { cx: x, cz: Z + .85, y0: h * .6, y1: h, r0: r * .85, r1: r * .35, sides: 9, hex: 0x4a7867 }); }
    for (let k = 1; k < N; k += 3) lamp(b, X0 + (k + .5) * BW, H1 + .02, Z + .9, 0xc3c5b8, .17);
    rail(L, [[-2.9, H + 2.9, -7.5], [.5, H + 2.9, -7.5]], { h: .5, hex: ST });
  });
  return L;
}
