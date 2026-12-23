// Main hall of the ecological park at 891 Gachang-ro, Gachang, Daegu (indoor zoo and garden, water park:
// https://www.ktriptips.com/kor/tourspot/2756646). Footprint 73.5 by 30.5 m: OpenStreetMap (ODbL). Aerial
// views (viewed only) show two red curved roofs at the ends, each with a square rooflight, a grey roof
// terrace with a white lift head between them and a lower roof toward the pools; no large glasshouse
// stands on the site. Estimated: height (about 13 m above the entry floor), floors, windows, wall
// colours, canopies. Earlier versions showed an assumed glasshouse. y = 0: entry floor.
import { createLeveled, addBox, addStrut, slab, walls, windowGrid, surface, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, south, north, east, west, rail, plate } from './common.mjs';

export const FRAME = { ry: -.049 };
const HX = 36.75, HZ = 15.25, WALL = 0xd6d1c4, WARM = 0xc2b49e, BASE = 0x9a948a, RED = 0xb4544a, WHITE = 0xe2e1dc, DECK = 0x85827c, FRAMEC = 0x5a5f60;
/** Red roofs: height along z, crest toward the north, sweeping down to the pools. */
const PROF = [[-16.6, 12], [-13, 12.9], [-8.5, 13.2], [-3.5, 12.7], [1.5, 11.5], [6.5, 9.9], [11.5, 8.2], [16.6, 6.7]];
const top = z => { for (let i = 1; i < PROF.length; i++) if (z <= PROF[i][0]) { const [p, q] = [PROF[i - 1], PROF[i]]; return p[1] + (q[1] - p[1]) * (z - p[0]) / (q[0] - p[0]); } return PROF.at(-1)[1]; };

export function glasshouse() {
  const L = createLeveled({ flat: true, matte: { rough: .78, metal: .03 }, glass: { rough: .16, metal: .3 }, emissive: [1, .87, .62], seed: 35 }), { b, d } = L;
  place(L, FRAME, () => {
    // Base in the slope: tall in the north, buried in the south.
    walls([[-HX, -HZ], [HX, -HZ], [HX, HZ], [-HX, HZ]], e => { e.quad(b, 0, e.len, -8, -4.2, 0, BASE); e.bar(b, -.05, e.len + .05, -.18, .02, 0, .12, WHITE); for (let y = -7; y < -4.3; y += 1.2) e.quad(d, 0, e.len, y, y + .05, .012, 0x837d73); });
    const lit = (c, r) => (c * 5 + r * 7) % 6 === 0, W = o => ({ wall: WALL, frame: FRAMEC, pierW: .34, spandrel: .36, lit, ...o });
    for (const [x0, x1, k] of [[-HX, -13.2, -1], [12.6, HX, 1]]) {
      const outX = k < 0 ? x0 : x1, inX = k < 0 ? x1 : x0;
      // North front: a base floor, three window floors, a warm band under the roof.
      const n = north(x0, x1, -HZ); windowGrid(L, n, W({ y0: -4.2, y1: 9.8, rows: 4, cols: 7 })); n.quad(b, 0, n.len, 9.8, top(-HZ) - .3, 0, WARM);
      // South front: glazed hall floor and a window floor.
      const s = south(x0, x1, HZ); s.quad(b, 0, s.len, -4.2, 0, 0, WALL); windowGrid(L, s, W({ y0: 0, y1: 3.6, rows: 1, cols: 6, spandrel: .1, pierW: .16 })); windowGrid(L, s, W({ y0: 3.6, y1: top(HZ) - .35, rows: 1, cols: 7 }));
      // Outer end wall with windows below the sweep, plain inner wall over the terrace.
      const e = k < 0 ? west(-HZ, HZ, outX) : east(-HZ, HZ, outX), zOf = q => k < 0 ? -HZ + q : HZ - q; windowGrid(L, e, W({ y0: -4.2, y1: 6, rows: 3, cols: 9 }));
      const cap = (x, y0, hex, nx) => { for (let i = 1; i < PROF.length; i++) { const a = Math.max(-HZ, PROF[i - 1][0]), c = Math.min(HZ, PROF[i][0]); b.pushQuad(0, [x, y0, a], [x, y0, c], [x, top(c) - .3, c], [x, top(a) - .3, a], hex, [nx, 0, 0]); } };
      cap(outX, 6, WARM, k); cap(inX, 5.5, WALL, -k);
      for (let q = 3; q < e.len - 11; q += 3.4) { const z = zOf(q), y1 = top(k < 0 ? z + 2.2 : z) - 1.2; if (y1 > 8) { e.quad(b, q, q + 2.2, 7, 9, .03, FRAMEC); e.quad(b, q + .08, q + 2.12, 7.08, 8.92, .045, 0x4b6272, GLASS); } }
      // Curved red roof with standing seams, white edge and soffit.
      const X0 = x0 - (k < 0 ? 1.1 : .5), X1 = x1 + (k > 0 ? 1.1 : .5);
      for (let i = 1; i < PROF.length; i++) { const [p, q] = [PROF[i - 1], PROF[i]], u = [0, q[0] - p[0], p[1] - q[1]];
        b.pushQuad(0, [X0, p[1], p[0]], [X1, p[1], p[0]], [X1, q[1], q[0]], [X0, q[1], q[0]], RED, u); b.pushQuad(0, [X0, p[1] - .4, p[0]], [X1, p[1] - .4, p[0]], [X1, q[1] - .4, q[0]], [X0, q[1] - .4, q[0]], 0xbab7ae, u.map(v => -v));
        for (const [x, o] of [[X0, -1], [X1, 1]]) b.pushQuad(0, [x, p[1] - .4, p[0]], [x, q[1] - .4, q[0]], [x, q[1] + .1, q[0]], [x, p[1] + .1, p[0]], WHITE, [o, 0, 0]);
        for (let x = X0 + .6; x < X1; x += 1.15) d.pushQuad(0, [x, p[1] + .03, p[0]], [x + .07, p[1] + .03, p[0]], [x + .07, q[1] + .03, q[0]], [x, q[1] + .03, q[0]], 0x9c443c, u); }
      for (const [z, o] of [[PROF[0], -1], [PROF.at(-1), 1]]) b.pushQuad(0, [X0, z[1] - .4, z[0]], [X1, z[1] - .4, z[0]], [X1, z[1] + .1, z[0]], [X0, z[1] + .1, z[0]], WHITE, [0, 0, o]);
      // Square rooflight box beside the terrace.
      const c = k < 0 ? -18.6 : 21.4, z0 = -10.2, z1 = -.4; walls([[c - 4.9, z0], [c + 4.9, z0], [c + 4.9, z1], [c - 4.9, z1]], w => w.quad(b, 0, w.len, 11, 14, 0, tint(RED, .92)));
      const I = [[c - 3.7, z0 + 1.2], [c + 3.7, z0 + 1.2], [c + 3.7, z1 - 1.2], [c - 3.7, z1 - 1.2]]; slab(b, [[c - 4.9, z0], [c + 4.9, z0], [c + 4.9, z1], [c - 4.9, z1]], 14, tint(RED, 1.08), { holes: [I] }); slab(b, I, 13.85, 0x6f8c8c, { bucket: GLASS });
      for (let i = 1; i < 6; i++) { const x = c - 3.7 + i * 7.4 / 6; b.pushQuad(0, [x - .05, 13.9, I[0][1]], [x + .05, 13.9, I[0][1]], [x + .05, 13.9, I[2][1]], [x - .05, 13.9, I[2][1]], 0xb9bab4, [0, 1, 0]); } for (let i = 1; i < 6; i++) { const z = I[0][1] + i * 7.4 / 6; d.pushQuad(0, [c - 3.7, 13.91, z - .04], [c + 3.7, 13.91, z - .04], [c + 3.7, 13.91, z + .04], [c - 3.7, 13.91, z + .04], 0xb9bab4, [0, 1, 0]); }
    }
    // Middle part: high terrace in the north, lower roof in the south.
    const x0 = -13.2, x1 = 12.6, n = north(x0, x1, -HZ), s = south(x0, x1, HZ), T = 10.4, U = 7.2, zm = .2;
    windowGrid(L, n, W({ y0: -4.2, y1: 9.8, rows: 4, cols: 7, pierW: .2 })); n.quad(b, 0, n.len, 9.8, T + .25, 0, WARM);
    s.quad(b, 0, s.len, -4.2, 0, 0, WALL); windowGrid(L, s, W({ y0: 0, y1: 3.6, rows: 1, cols: 7, spandrel: .04, pierW: .1 })); windowGrid(L, s, W({ y0: 3.6, y1: U, rows: 1, cols: 7, pierW: .14, spandrel: .2 })); s.bar(b, 0, s.len, U, U + .6, 0, .3, WHITE);
    slab(b, [[x0, -HZ], [x1, -HZ], [x1, zm], [x0, zm]], T, DECK); slab(b, [[x0, zm], [x1, zm], [x1, HZ], [x0, HZ]], U, 0x77746e);
    { const m = south(x0, x1, zm); windowGrid(L, m, W({ y0: U, y1: T, rows: 1, cols: 7, spandrel: .12, pierW: .12 })); m.bar(b, 0, m.len, T - .1, T + .5, -.25, .25, WHITE); }
    rail(L, [[x0 + .2, T + .2, -HZ + .15], [x1 - .2, T + .2, -HZ + .15]], { h: 1.1, gap: 2, hex: 0x9aa3a8 }); rail(L, [[x0 + .2, T + .4, zm], [x1 - .2, T + .4, zm]], { h: .9, gap: 2, hex: 0x9aa3a8, mid: 1 });
    for (let x = x0 + 2; x < x1; x += 2.6) d.pushQuad(0, [x, T + .01, -HZ], [x + .05, T + .01, -HZ], [x + .05, T + .01, zm], [x, T + .01, zm], 0x6f6c66, [0, 1, 0]); for (let z = -13; z < 0; z += 2.6) d.pushQuad(0, [x0, T + .01, z], [x1, T + .01, z], [x1, T + .01, z + .05], [x0, T + .01, z + .05], 0x6f6c66, [0, 1, 0]);
    // White lift head, plant box, terrace tables under parasol-free sky, roof lights on the lower part.
    addBox(b, -2.7, 6.2, T, 13.6, -13.2, -6.3, WHITE); plate(b, -3, 6.5, 13.6, 13.8, -13.5, -6, 0xcfd2cc); south(-2.7, 6.2, -6.3).quad(b, 3.4, 5.6, T + .1, T + 2.4, .03, 0x4b6272, GLASS); south(-2.7, 6.2, -6.3).quad(b, 3.2, 5.8, T + 2.5, T + 2.7, .06, 0xe6d6b0, GLOW);
    addBox(b, -1.8, 2.2, T, T + 1.3, -4.6, -1.4, 0xd3d3cd); addBox(d, -1, 1.4, T + 1.3, T + 1.7, -3.9, -2.1, 0x8a8d8a);
    for (const [cx, cz] of [[-10.6, -12.4], [-7, -12.4], [-10.6, -9], [-7, -9], [-10.6, -3.4], [-7, -3.4], [8.8, -12], [8.8, -8.8], [10.8, -4], [7.4, -4]]) { addBox(b, cx - .75, cx + .75, T + .68, T + .76, cz - .4, cz + .4, 0xc9c1b0, 0, { bottom: true }); for (const q of [-1, 1]) { addBox(d, cx + q * .5 - .04, cx + q * .5 + .04, T, T + .68, cz - .3, cz + .3, FRAMEC); addBox(b, cx - .75, cx + .75, T + .38, T + .45, cz + q * .75 - .16, cz + q * .75 + .16, 0x8d7355, 0, { bottom: true }); addBox(d, cx - .6, cx + .6, T, T + .38, cz + q * .75 - .05, cz + q * .75 + .05, FRAMEC); } }
    for (const x of [-8, 0, 7.5]) { addBox(b, x - 1.6, x + 1.6, U, U + .5, 5, 8.2, 0xb5b3aa); b.pushQuad(GLASS, [x - 1.4, U + .52, 5.2], [x - 1.4, U + .52, 8], [x + 1.4, U + .52, 8], [x + 1.4, U + .52, 5.2], 0x6f8c8c, [0, 1, 0]); }
    // White canopies above the north front, awnings and a red canopy at the pool side.
    for (const [a, c] of [[-10.5, -2], [11.8, 20]]) { plate(b, a, c, T + .9, T + 1.15, -HZ - 2.6, -HZ + 1.4, WHITE); for (const x of [a + .3, c - .3]) addStrut(b, [x, T - 1.6, -HZ], [x, T + .9, -HZ - 2.2], .08, FRAMEC); }
    for (const [a, c] of [[-34, -23], [-21, -14.5], [16, 34]]) { b.pushQuad(0, [a, 3.75, HZ], [c, 3.75, HZ], [c, 3.2, HZ + 2.4], [a, 3.2, HZ + 2.4], WHITE, [0, 1, .3]); b.pushQuad(0, [a, 3.7, HZ], [c, 3.7, HZ], [c, 3.15, HZ + 2.4], [a, 3.15, HZ + 2.4], 0xb9b7b0, [0, -1, 0]); b.pushQuad(0, [a, 3, HZ + 2.4], [c, 3, HZ + 2.4], [c, 3.22, HZ + 2.4], [a, 3.22, HZ + 2.4], WHITE, [0, 0, 1]); }
    { surface(b, (u, v) => [-5 + 10 * u, 5 + .55 * Math.sin(v * Math.PI), HZ + .2 + 4.2 * v], 1, 5, RED); surface(b, (u, v) => [5 - 10 * u, 4.9 + .55 * Math.sin(v * Math.PI), HZ + .2 + 4.2 * v], 1, 5, 0xc9a49c); for (const x of [-4.7, 4.7]) for (const z of [HZ + 4.1]) addStrut(b, [x, 0, z], [x, 5, z], .09, FRAMEC); }
    for (const x of [-30, -18, -7, 7, 19, 31]) { addBox(b, x - .14, x + .14, 3.95, 4.2, HZ, HZ + .22, 0xe6d6b0, GLOW); addBox(b, x - .14, x + .14, -.55, -.3, -HZ - .22, -HZ, 0xe6d6b0, GLOW); }
  });
  return L;
}
function tint(hex, k) { return [16, 8, 0].reduce((v, s) => v | Math.min(255, Math.round((hex >> s & 255) * k)) << s, 0); }
