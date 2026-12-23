// Gyeongju KTX station (opened 2010): elevated tracks through a 341 x 81 m shed on the
// mapped plan (OpenStreetMap, ODbL). The curved roof follows a traditional tiled roof
// (encykorea E0081098). Heights, bays, porches and platform levels are estimated; the
// platforms follow the game's track heights and leave every track clear.
import { addBox, addPaljakRoof, addPolyFrustum, addStrut, surface, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { block, both, kit, rib } from './parts.mjs';

export const ANGLE = 36.21 * Math.PI / 180;
const U = 170, V = 46, WALL = 42, E0 = 17, RISE = 11;
const roofY = (v, u = 0) => E0 + RISE * Math.pow(1 - Math.min(1, Math.abs(v) / V), 1.35) + 1.7 * Math.pow(Math.abs(u) / U, 6) + .8 * Math.pow(Math.abs(v) / V, 10);

export function build() {
  const W = kit({ matte: { rough: .7, metal: .08 }, glass: { rough: .2, metal: .3 }, emissive: [1, .88, .66], seed: 19 }), L = both(W, { ry: -ANGLE }), { b, d } = L;
  const WHITE = 0xd0d0cb, STEEL = 0xbfc3c2, STONE = 0xb3ada0, ROOF = [0x6c7377, 0x737a7e];
  // Roof skin in two swept halves with a glazed ridge lantern.
  for (const s of [-1, 1]) {
    surface(b, (u, v) => { const x = (s > 0 ? 1 : -1) * (-U + 2 * U * u), z = s * (V - (V - 3.2) * v); return [x, roofY(z, x), z]; }, 34, 9, u => ROOF[Math.round(u * 34) % 2]);
    surface(b, (u, v) => { const x = (s > 0 ? -1 : 1) * (-U + 2 * U * u), z = s * (V - .3 - (V - 3.5) * v); return [x, roofY(z, x) - .75, z]; }, 17, 6, 0xc4c3bb);
    for (let i = 0; i < 34; i++) { const x0 = -U + i * 10, x1 = x0 + 10, y0 = roofY(V, x0), y1 = roofY(V, x1); b.pushQuad(0, [x0, y0 - .8, s * V], [x1, y1 - .8, s * V], [x1, y1 + .1, s * V], [x0, y0 + .1, s * V], 0xc9cac5, [0, 0, s]); b.pushQuad(0, [x0, y0 - .8, s * V], [x1, y1 - .8, s * V], [x1, y1 - .75, s * (V - .4)], [x0, y0 - .75, s * (V - .4)], 0xb0b1ac, [0, -1, 0]); }
    // standing seams, like lines of convex tiles
    for (let i = 1; i < 68; i++) { const x = -U + i * 5, vs = [V, 30, 15, 3.2]; for (let k = 0; k < 3; k++) rib(d, [x, roofY(vs[k], x), s * vs[k]], [x, roofY(vs[k + 1], x), s * vs[k + 1]], .16, .2, [1, 0], 0x878e91); }
  }
  const yr = roofY(3.2) - .3;
  for (const s of [-1, 1]) { for (let i = 0; i < 17; i++) { const x = -160 + i * 20 - 10, y = roofY(3.2, x + 10) - .1; if (Math.abs(x + 10) > 150) continue; b.pushQuad(GLASS, [x, yr, s * 3], [x + 20, yr, s * 3], [x + 20, yr + 1.7, s * 3], [x, yr + 1.7, s * 3], 0x667880, [0, 0, s]); addBox(d, x - .12, x + .12, yr, yr + 1.7, s * 3, s * 3.12, WHITE); } }
  addBox(b, -151, 151, yr + 1.7, yr + 2.1, -3.7, 3.7, 0x5c6367, 0, { bottom: true });
  for (const s of [-1, 1]) b.pushQuad(0, [s * 150, yr, -3], [s * 150, yr, 3], [s * 150, yr + 1.7, 3], [s * 150, yr + 1.7, -3], 0x667880, [s, 0, 0]);
  for (const s of [-1, 1]) { const x0 = s * 150, x1 = s * U; b.pushQuad(0, [x0, roofY(3.2, 150) + .02, -3.2], [x0, roofY(3.2, 150) + .02, 3.2], [x1, roofY(3.2, U) + .02, 3.2], [x1, roofY(3.2, U) + .02, -3.2], ROOF[0], [0, 1, 0]); }
  // Gable ends: edge beam, verge boards, glazing above the tracks.
  for (const s of [-1, 1]) {
    const vs = Array.from({ length: 17 }, (_, i) => -V + i * V / 8), x = s * U;
    for (let i = 0; i < 16; i++) {
      const [p, q] = [vs[i], vs[i + 1]], a = roofY(p, U), e = roofY(q, U);
      b.pushQuad(0, [x, a - 1.1, p], [x, e - 1.1, q], [x, e + .25, q], [x, a + .25, p], 0xc9cac5, [s, 0, 0]);
      if (Math.abs(p + q) / 2 < 27) { b.pushQuad(GLASS, [x - s * .6, 20.6, p], [x - s * .6, 20.6, q], [x - s * .6, e - .9, q], [x - s * .6, a - .9, p], 0x70838a, [s, 0, 0]); addBox(d, x - s * .7, x - s * .4, 20.6, a - .8, p - .1, p + .1, STEEL); }
    }
    addBox(b, x - s * .9, x - s * .3, 20.1, 20.6, -28.8, 28.8, STEEL, 0, { bottom: true });
  }
  // Frames every 20 m: wall columns, forked platform columns, rafters.
  for (let i = 0; i <= 16; i++) {
    const x = -160 + i * 20;
    for (const s of [-1, 1]) {
      addBox(b, x - .45, x + .45, -5, roofY(WALL, x) - .8, s * (WALL - .5), s * (WALL + .45), WHITE);
      addStrut(b, [x, 13.4, s * WALL], [x, roofY(34, x) - .9, s * 34], .16, STEEL);
      const vs = [WALL, 30, 17, 4]; for (let k = 0; k < 3; k++) for (const q of [-.16, .16]) d.pushQuad(0, [x + q, roofY(vs[k], x) - .78, s * vs[k]], [x + q, roofY(vs[k + 1], x) - .78, s * vs[k + 1]], [x + q, roofY(vs[k + 1], x) - 1.5, s * vs[k + 1]], [x + q, roofY(vs[k], x) - 1.5, s * vs[k]], STEEL, [q, 0, 0]);
    }
    addStrut(d, [x, roofY(4, x) - 1, -4], [x, roofY(4, x) - 1, 4], .2, STEEL);
    for (const [v, y] of [[-19.3, 8.9], [15.8, 12.6]]) { tube(b, [[x, y, v], [x, y + 5, v]], .32, WHITE, { sides: 8 }); for (const k of [-1, 1]) addStrut(b, [x, y + 4.9, v], [x + k * 3.4, roofY(v, x) - .8, v + k * 2.4], .17, WHITE); if (i < 16) addStrut(d, [x + 3.4, roofY(v, x) - 1, v + 2.4], [x + 16.6, roofY(v, x) - 1, v - 2.4], .12, STEEL); }
  }
  // Two island platforms between the track pairs, on walls and piers.
  for (const [v0, v1, y] of [[-31.9, -6.6, 8.9], [10.7, 20.9, 12.6]]) {
    addBox(b, -U + 4, U - 4, y - 1.5, y, v0, v1, 0xa9a69d, 0, { bottom: true });
    for (const [v, s] of [[v0, 1], [v1, -1]]) { addBox(b, -U + 4, U - 4, y, y + .012, v + s * .75, v + s * 1.15, 0xc9a943); addBox(d, -U + 4, U - 4, y - .3, y + .01, v - s * .08, v, 0xc4c2ba); }
    for (let i = 0; i <= 16; i++) if (Math.abs(i - 8) > 3) block(b, -160 + i * 20, -5, (v0 + v1) / 2, 1.6, y + 3.5, Math.min(8, v1 - v0 - 3), 0xa5a29a);
    for (const x of [-95, -45, 45, 95]) { const c = (v0 + v1) / 2, k = x < 0 ? 1 : -1; addBox(b, x - 6, x + 6, y, y + 1.05, c - 2.3, c - 2.2, 0x86979d, GLASS); addBox(b, x - 6, x + 6, y, y + 1.05, c + 2.2, c + 2.3, 0x86979d, GLASS); block(d, x + k * 6, y, c, .1, 1.05, 4.5, STEEL); block(b, x - k * 9, y, c, 3, 2.9, 3.2, 0xb9bcba); }
    for (const x of [-120, -70, -20, 20, 70, 120]) { for (const s of [-1, 1]) { const z = (v0 + v1) / 2 + s * (v1 - v0) * .22; block(d, x, y + .38, z, 3, .09, .5, 0x8c7455); for (const k of [-1.2, 1.2]) block(d, x + k, y, z, .1, .38, .4, 0x73797b); } block(d, x + 6, y + 3, (v0 + v1) / 2, 3.2, .55, .18, 0x3a4c5e); }
    for (let i = 0; i < 16; i++) for (const s of [-1, 1]) { const x = -150 + i * 20, z = (v0 + v1) / 2 + s * 4; addBox(i % 2 ? d : b, x - 4, x + 4, y + 5.6, y + 5.68, z - .1, z + .1, 0xd9d3c0, GLOW, { bottom: true }); }
  }
  // Long side walls: glazed concourse under the tracks in the middle, open piers beyond.
  for (const s of [-1, 1]) {
    const F = both(L, { z: s * WALL, ry: s > 0 ? 0 : Math.PI });
    addBox(F.b, -U + 9, U - 9, 7.4, 8.8, -.3, .75, 0xcac9c3, 0, { bottom: true });
    addBox(F.b, -U + 9, U - 9, 15.7, 16.4, -.3, .6, 0xcac9c3, 0, { bottom: true });
    for (let i = 0; i < 16; i++) {
      const x0 = -160 + i * 20 + .45, x1 = x0 + 19.1, hall = i >= 4 && i < 12, gate = i === 7 || i === 8;
      // upper screen: glass above, metal louvres below
      F.b.pushQuad(GLASS, [x0, 11.2, 0], [x1, 11.2, 0], [x1, 15.7, 0], [x0, 15.7, 0], i % 2 ? 0x73878e : 0x6b7f87, [0, 0, 1]);
      F.b.pushQuad(0, [x0, 8.8, .05], [x1, 8.8, .05], [x1, 11.2, .05], [x0, 11.2, .05], 0xaeb2b0, [0, 0, 1]);
      for (let k = 1; k < 5; k++) { const x = x0 + 19.1 * k / 5; addBox(F.b, x - .1, x + .1, 8.8, 15.7, 0, .3, STEEL); }
      for (const y of [9.4, 10, 10.6]) F.d.pushQuad(0, [x0, y, .06], [x1, y, .06], [x1, y + .16, .2], [x0, y + .16, .2], 0xc9ccca);
      addBox(F.b, x0, x1, 11.1, 11.32, 0, .3, STEEL); F.d.pushQuad(0, [x0, 13.4, .05], [x1, 13.4, .05], [x1, 13.52, .05], [x0, 13.52, .05], STEEL, [0, 0, 1]);
      if (!hall) { addBox(F.b, x0, x1, -5, 1.1, -.2, .3, STONE); continue; }
      if (!gate) addBox(F.b, x0, x1, -5, .75, -.2, .35, STONE);
      for (let k = 0; k < 5; k++) {
        const a = x0 + 19.1 * k / 5, e = x0 + 19.1 * (k + 1) / 5, lit = (i * 5 + k) % 3 !== 0, y0 = gate ? .1 : .75;
        F.b.pushQuad(lit ? GLOW : GLASS, [a, y0, 0], [e, y0, 0], [e, 5.6, 0], [a, 5.6, 0], lit ? 0x8f9ea0 : 0x5f737b, [0, 0, 1]);
        F.b.pushQuad(0, [a, 5.6, .06], [e, 5.6, .06], [e, 7.4, .06], [a, 7.4, .06], 0xb7b2a5, [0, 0, 1]);
        addBox(F.b, a - .09, a + .09, y0, 7.4, 0, .28, 0x868d8f);
        F.d.pushQuad(0, [(a + e) / 2 - .06, y0, .08], [(a + e) / 2 + .06, y0, .08], [(a + e) / 2 + .06, 5.5, .08], [(a + e) / 2 - .06, 5.5, .08], 0x868d8f, [0, 0, 1]); F.d.pushQuad(0, [a, 2.7, .1], [e, 2.7, .1], [e, 2.82, .1], [a, 2.82, .1], 0x868d8f, [0, 0, 1]);
      }
      addBox(F.b, x0, x1, 5.5, 5.72, 0, .32, 0x868d8f);
    }
    // Tiled entrance porch on stone columns, larger on the south-west plaza side.
    const w = s > 0 ? 27 : 17, z = s > 0 ? 10 : 7.8, e = s > 0 ? 9.6 : 7.4, P = both(F, { z }), n = s > 0 ? 8 : 6;
    addPaljakRoof(P.b, { eaveX: w, eaveZ: e, ridgeX: w - 6.5, eaveH: 8.9, ridgeH: 13.2, topH: 13.9, eaveLift: .9, xSegs: 12, zSegs: 4, addGlow: false, tileHexA: 0x5b6166, tileHexB: 0x5d6368, gableHex: 0xc6c0b3 });
    P.b.pushQuad(0, [-w + .2, 8.65, -e + .2], [w - .2, 8.65, -e + .2], [w - .2, 8.65, e - .2], [-w + .2, 8.65, e - .2], 0xa28c73, [0, -1, 0]);
    addBox(P.b, -w + 2.2, w - 2.2, 7.5, 8.2, e - 2.6, e - 1.9, 0xc4bfb2, 0, { bottom: true });
    for (let i = 0; i < n; i++) {
      const x = -(w - 2.8) + i * 2 * (w - 2.8) / (n - 1);
      block(P.b, x, -4, e - 2.25, 1.5, 4.5, 1.5, 0xa9a396); addPolyFrustum(P.b, { cx: x, cz: e - 2.25, y0: .5, y1: 7.5, r0: .5, r1: .42, sides: 12, hex: 0xc6c1b4, capTop: false });
      block(P.b, x, 7.15, e - 2.25, 1.5, .35, 1.2, 0xb9b3a5); block(P.d, x, 8.2, e - 2.25, .5, .4, 2.6, 0x8b6f55); block(P.d, x, 7.95, e - 2.25, 2.4, .25, .5, 0x8b6f55);
      addStrut(P.d, [x, 8.35, e - 2.25], [x, 8.35, -e + 2], .16, 0x8b6f55);
      if (i < n - 1) addBox(P.b, x + (w - 2.8) / (n - 1) - .7, x + (w - 2.8) / (n - 1) + .7, 8.52, 8.6, -.7, .7, 0xd9d3c0, GLOW, { bottom: true });
    }
    addBox(P.b, -w + 1, w - 1, -5, .1, -e, e + .4, 0xaaa69b); for (let i = 1; i < 12; i++) addBox(P.d, -w + 1 + i * (2 * w - 2) / 12 - .03, -w + 1 + i * (2 * w - 2) / 12 + .03, .1, .112, -e, e + .4, 0x8b877d);
    addBox(P.b, -5.5, 5.5, 8.95, 10.35, e - .5, e - .2, 0x33475a, 0, { bottom: true }); // blank name board
  }
  return W;
}
