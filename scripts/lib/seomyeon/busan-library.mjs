// Busan Library, Deokpo-dong (opened November 2020): a square white volume lifted on columns.
// Facts: 2 floors below and 4 above ground, 16,305 m2; ground level opened on pilotis so the square mass seems to float;
//   softly curved curtain wall at the main hall; roof garden on the fourth floor; DA Group and ING, by competition.
//   https://www.ytn.co.kr/_ln/0128_202106181640416645
//   Glass front over the full height. https://www.busan.com/view/busan/view.php?code=2021020318503464891
// Plan: the 63 x 64.5 m square outline, 21 m high, of OpenStreetMap 200 m from Deokpo station (matched by size and form).
// Compared by eye with public aerial imagery (nothing stored): higher roof block with solar panels standing out over the
//   south front, sunken brown roof terraces on both sides of it, square light well, two dark courts, second panel field.
// South front (tall glass box with rounded corners and white louvres, entrance recess, stone wings with slit windows on
//   square columns) compared by eye with a visitor photo (Korea Tourism Organization, nothing stored):
//   https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=26b8ac74-ea75-4a26-b140-a794f332e51b
// Estimated: the other three sides (same stone and slits), the wing left of the glass box, exact window places, heights, lit rooms.
import { createLeveled, GLASS, GLOW, addBlob, ribbon, slab, walls } from '../leveled-kit.mjs';
import { blend, hash } from './common.mjs';
import { frame } from './frame.mjs';

const WHITE = 0xd3d1ca, PANEL = 0xc6c4bc, FIN = 0xdad7ce, GREY = 0x9b9c98, DARK = 0x54595b, GLS = 0x4f6873, WOOD = 0xa9835b, PAVE = 0xaaa69c, STEEL = 0xa7adae, STONE = 0xcdc8bf, STONE2 = 0xbfbab1;
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .68, metal: .05 }, emissive: [1, .9, .72] }), { b, d } = L;
  const F = frame(10.6), { P, V, T, ring, box } = F, X = 31.5, Z = 32.25, G = 4.9, FH = 4.7, TOP = 21;
  const pane = (k, s, m = .16) => hash(k, s, 5) < m ? [0x7b8f94, GLOW] : [blend(GLS, 0x8ba4ad, hash(s, k) * .7), GLASS];
  // The glass box over the entrance stands 3.4 m in front of the stone wings; open slots part it from them.
  const BX0 = -14.4, BX1 = 6, BZ = Z + 3.4, BH = TOP + 4, W0 = -16.8, W1 = 8.4;
  // Ground floor, set back under the mass, and the open floor around it.
  box(b, -X, X, -3, .14, -Z, Z, PAVE); for (let k = 1; k < 7; k++) { ribbon(d, [P(-X + k * 9, .155, Z), P(-X + k * 9, .155, Z - 6)], .08, GREY, { across: V(1, 0, 0) }); }
  const gr = [-26, 26, -Z + 4, 19.5];
  walls(ring(...gr), (e, i) => { const n = Math.round(e.len / 4.4), w = e.len / n; for (let k = 0; k < n; k++) { const solid = (i === 0 && k % 3) || hash(i, k, 9) < .16, [h, m] = pane(k, i + 30, .42);
    e.quad(b, k * w, (k + 1) * w, .14, G, 0, solid ? (k % 2 ? WOOD : PANEL) : h, solid ? 0 : m); if (!solid) { for (const u of [0, .5]) e.quad(d, (k + u) * w - .05, (k + u) * w + .05, .14, G, .05, DARK); e.quad(d, k * w, (k + 1) * w, 2.75, 2.83, .05, DARK); } else for (let q = .55; q < w; q += .55) e.quad(d, k * w + q, k * w + q + .03, .14, G, .015, GREY); } });
  const under = [[-X, -Z], [X, -Z], [X, Z], [W1, Z], [W1, Z - 6], [W0, Z - 6], [W0, Z], [-X, Z]];
  slab(b, F.poly(under), G, 0xb9b6ad, { down: true });
  const col = (x, z) => box(b, x - .45, x + .45, -3, G, z - .45, z + .45, 0xaeaca5, { top: false });
  for (const x of [-29.4, -20.2, 12.6, 21, 29.4]) { col(x, Z - 2.1); col(x, -Z + 2.1); } col(-4, -Z + 2.1); for (let k = 1; k < 6; k++) for (const s of [-1, 1]) col(s * 29.4, -Z + 2.1 + k * 10);
  for (let k = 0; k < 7; k++) for (let j = 0; j < 2; j++) { const x = -29 + k * 8.9, z = 21.6 + j * 5; if (x + 1.6 > W0 && x < W1 && j) continue; box(b, x, x + 1.6, G - .05, G - .01, z, z + .16, 0xe2d8c0, { bucket: GLOW, bottom: true, top: false }); }
  // Stone wings: blank pale panels with two rows of tall slit windows, a slanted stone head over each upper one.
  walls(ring(-X, X, -Z, Z), (e, i) => {
    for (const [s0, s1] of i === 2 ? [[0, X - W1], [X - W0, e.len]] : [[0, e.len]]) {
      e.quad(b, s0, s1, G, TOP, 0, STONE); e.quad(d, s0, s1, TOP - .16, TOP, .05, GREY); for (const y of [8.2, 12.3, 16.4]) e.quad(d, s0, s1, y, y + .03, .01, 0xb4afa6);
      for (let k = 0; k < (s1 - s0) / 3.4; k++) { const u = s0 + hash(i, k, 21) * (s1 - s0 - 4), y = G + .4 + Math.floor(hash(k, i, 22) * 15) * 1.03; e.quad(d, u, u + 2.2 + hash(k, i) * 1.8, y, y + 1, .008, k % 3 ? STONE2 : 0xd6d2ca); }
      let u = s0 + 1.7; for (let k = 0; u < s1 - 1.6; k++) { const w = .75 + hash(i, k, 3) * .6, j = (hash(k, i, 4) - .5) * .7;
        for (const [q, y0, y1] of [[u, 6.3, 11.5], [u + j, 13, 17.3]]) { const [h, m] = hash(k, i, y0) < .22 ? [0x8b9d9c, GLOW] : [blend(0x33454e, 0x55757c, hash(i, k, y1)), GLASS];
          e.quad(b, q, q + w, y0, y1, .03, h, m); e.quad(b, q + w, q + w + .16, y0, y1 + (y0 > 12 ? .9 : 0), .035, 0x99958c); if (y0 > 12) e.quad(b, q, q + w, y1, y1 + .9, .035, 0xaaa59b); e.quad(d, q - .05, q + w + .2, y0 - .1, y0, .1, DARK); e.quad(d, q, q + w, y0 + 1.1, y0 + 1.18, .05, DARK); if (y0 > 12) e.quad(d, q, q + w, y1 - 1.1, y1, .045, 0xa9bdb5, GLASS); }
        u += w + 1.5 + hash(k, i, 6) * 2.6; } } });
  // Open slots beside the glass box: dark back wall, floor slabs, side walls of the wings.
  for (const [x0, x1, wx, o] of [[W0, BX0, W0, 1], [BX1, W1, W1, -1]]) { const e = F.line([x0, Z - 6], [x1, Z - 6], [0, 1]); e.quad(b, 0, e.len, G, TOP, 0, 0x5d6668); F.line([wx, Z - 6], [wx, Z], [o, 0]).quad(b, 0, 6, G, TOP, 0, STONE2);
    for (let f = 0; f < 4; f++) { const y = G + f * FH; box(b, x0, x1, y - .35, y + .35, Z - 6, Z - .6, WHITE, { bottom: true }); if (f < 3) for (let k = 0; k <= 6; k++) box(d, x0 + (x1 - x0) * k / 6 - .03, x0 + (x1 - x0) * k / 6 + .03, y + .35, y + 1.4, Z - .72, Z - .66, STEEL, { top: false }); } }
  // Glass box: storey high panes, white louvres all the way up round the corners, entrance recess framed in white.
  { const r = 2.6, path = [[BX0, Z - 6]]; for (let k = 0; k <= 4; k++) { const a = k / 4 * Math.PI / 2; path.push([BX0 + r - Math.cos(a) * r, BZ - r + Math.sin(a) * r]); } for (let k = 0; k <= 4; k++) { const a = k / 4 * Math.PI / 2; path.push([BX1 - r + Math.sin(a) * r, BZ - r + Math.cos(a) * r]); } path.push([BX1, Z - 6]);
    const E0 = -3.6, E1 = 2.9, EH = 5, glassTop = BH - 1.55, mid = [(BX0 + BX1) / 2, BZ - 6], bot = [];
    for (let k = 0; k + 1 < path.length; k++) { const a = path[k], c = path[k + 1], out = [(a[0] + c[0]) / 2 - mid[0], (a[1] + c[1]) / 2 - mid[1]], main = k === 5, e = F.line(a, c, main ? [0, 1] : k < 5 && k ? out : k ? out : [-1, 0]), n = main ? 10 : k === 0 || k === 10 ? 2 : 1;
      const at = x => Math.abs(x - (e.p(0, 0, 0), a[0])) * (Math.hypot(...[0, 2].map(q => e.p(0, 0, 0)[q] - P(a[0], 0, a[1])[q])) < .01 ? 1 : -1) + (Math.hypot(...[0, 2].map(q => e.p(0, 0, 0)[q] - P(a[0], 0, a[1])[q])) < .01 ? 0 : e.len), [h0, h1] = main ? [at(E0), at(E1)].sort((x, y) => x - y) : [0, 0];
      for (let f = 0; f < 5; f++) { const y0 = f ? 5 + (f - 1) * (glassTop - 5) / 4 : .14, y1 = f ? 5 + f * (glassTop - 5) / 4 : 5, spans = main ? (f ? Array.from({ length: 5 }, (_, q) => [q * e.len / 5, (q + 1) * e.len / 5]) : [[0, h0], [h1, e.len]]) : [[0, e.len]];
        spans.forEach(([u, v], q) => { const t = hash(k, f, q), glow = t < .14; e.quad(b, u, v, y0, y1, 0, glow ? 0x6b8580 : blend(0x2c393e, 0x55726e, t), glow ? GLOW : GLASS); }); }
      e.quad(b, 0, e.len, glassTop, BH + .3, .3, 0xdcdad4);
      for (let q = 0; q < 25; q++) { const y = 1 + q * (glassTop - 1) / 25; for (const [u, v] of main && y < EH ? [[0, h0], [h1, e.len]] : [[0, e.len]]) { e.quad(b, u, v, y, y + .13, .34, 0xe0ded8); b.pushQuad(0, e.p(u, y, 0), e.p(v, y, 0), e.p(v, y, .34), e.p(u, y, .34), 0xaeb3b1, [0, -1, 0]); d.pushQuad(0, e.p(u, y + .13, 0), e.p(v, y + .13, 0), e.p(v, y + .13, .34), e.p(u, y + .13, .34), 0xe0ded8, [0, 1, 0]); } }
      for (let q = 0; q < n; q++) { const u = q * e.len / n; e.quad(d, u - .04, u + .04, main && u > h0 && u < h1 ? EH : .14, glassTop, .03, 0x46565a); } }
    const zb = BZ - 3.4; for (const [x, o] of [[E0, 1], [E1, -1]]) { const e = F.line([x, zb], [x, BZ], [o, 0]); e.quad(b, 0, e.len, .14, EH, 0, WHITE); box(b, x - .22, x + .22, .14, EH, BZ - .3, BZ + .4, 0xe0ded8); }
    box(b, E0, E1, EH - .1, EH + .25, zb, BZ + .4, 0xe0ded8, { bottom: true }); { const e = F.line([E0, zb], [E1, zb], [0, 1]); e.quad(b, 0, e.len, .14, EH - .1, 0, 0x7f968f, GLOW); for (let k = 0; k <= 5; k++) e.quad(b, k * e.len / 5 - .06, k * e.len / 5 + .06, .14, EH - .1, .05, 0xc4c8c6); e.quad(d, 0, e.len, 2.6, 2.72, .05, 0xc4c8c6); }
    slab(b, F.poly(path), BH + .3, WHITE, { holes: [ring(BX0 + .7, BX1 - .7, Z - 5, BZ - .7)] }); }
  // Roof: parapet, pale gravel, sunken terraces, light well and courts.
  const y = TOP - 1.1, inner = ring(-X + .4, X - .4, -Z + .4, Z - .4), GRAVEL = 0xa0977f, EARTH = 0x8c5f45, PV = 0x5f717d;
  const wells = [[-29.5, -14.6, 12.2, 28, y - 3.6, EARTH], [6.2, 29, 12.2, 28.8, y - 3.6, EARTH], [-20.4, -12.4, -16, -7.8, y - 9, 0x3d4a45], [12.6, 30.4, 3.2, 9.4, y - 6, 0x46534f], [-30.4, -12.6, 4, 7.6, y - 6, 0x46534f]];
  walls(inner, e => e.quad(b, 0, e.len, y, TOP, 0, PANEL)); slab(b, ring(-X, X, -Z, Z), TOP, WHITE, { holes: [inner] }); slab(b, inner, y, GRAVEL, { holes: wells.map(([x0, x1, z0, z1]) => ring(x0, x1, z0, z1)) });
  wells.forEach(([x0, x1, z0, z1, f, hex], k) => { const q = ring(x0, x1, z0, z1), o = ring(x0 - .45, x1 + .45, z0 - .45, z1 + .45); slab(b, q, f, hex); walls(q, e => { e.quad(b, 0, e.len, f, y + .5, 0, k < 2 ? 0xb9b5a9 : 0x8f9592); if (k > 1) { const n = Math.round(e.len / 2); for (let c = 0; c < n; c++) e.quad(d, c * e.len / n + .15, (c + 1) * e.len / n - .15, f + 1, y - .7, -.05, GLS, GLASS); } }); slab(b, o, y + .5, WHITE, { holes: [q] }); walls(o, e => e.quad(b, 0, e.len, y, y + .5, 0, WHITE)); });
  // Planting, benches and tables on the terraces, and pale paving toward the parapet.
  for (const [x0, x1, z0, z1] of [[-29.4, -26, 12.4, 27.8], [6.4, 14.6, 12.4, 28.6]]) slab(b, ring(x0, x1, z0, z1), y - 3.56, x0 < 0 ? 0xb1aa9a : 0x6f5341);
  for (const [x, z, s] of [[-22, 15, 1], [-20, 21, 2], [-23, 25.5, 3], [19, 16, 4], [24, 21, 5], [18, 25, 6]]) { box(b, x - 1.8, x + 1.8, y - 3.6, y - 3.1, z - .9, z + .9, WHITE); for (let k = 0; k < 3; k++) { const p = P(x - 1.1 + k * 1.1, y - 2.8, z); addBlob(d, { x: p[0], y: p[1], z: p[2], rx: .7, ry: .55, rz: .65, shadeHex: 0x4d6341, midHex: 0x637c4d, sunHex: 0x839a5e, sub: 0, jit: .1, flattenBottom: .5, seed: 60 + k + s * 20 }); } }
  for (const [x, z] of [[9, 16], [11.5, 18.4], [9.4, 21], [11.8, 23.6]]) { box(b, x - .5, x + .5, y - 2.9, y - 2.84, z - .5, z + .5, WHITE); box(d, x - .05, x + .05, y - 3.6, y - 2.9, z - .05, z + .05, DARK, { top: false }); }
  // Open white beams along the west and south-east rims.
  for (let k = 0; k < 9; k++) box(b, 6.6 + k * 2.75, 7 + k * 2.75, TOP - .3, TOP, 29.2, 31.9, WHITE, { bottom: true }); for (let k = 0; k < 6; k++) box(b, 29.4, 31.2, TOP - .3, TOP, 12.6 + k * 2.8, 13 + k * 2.8, WHITE, { bottom: true });
  for (const [x0, x1, z0, z1, n, v] of [[-30.4, -28.2, -26, -6, 14, 1], [-30.4, -12, -31, -28, 14, 0], [8, 28, -31, -27.4, 15, 0]]) { slab(b, ring(x0, x1, z0, z1), y + .05, 0x565f5c); for (let k = 0; k <= n; k++) v ? box(b, x0, x1, y + .2, y + .5, z0 + (z1 - z0) * k / n - .12, z0 + (z1 - z0) * k / n + .12, 0xb9bbb6) : box(b, x0 + (x1 - x0) * k / n - .12, x0 + (x1 - x0) * k / n + .12, y + .2, y + .5, z0, z1, 0xb9bbb6); }
  // Raised block over the entrance: glazed front, white frame, solar panels on top.
  const panels = (x0, x1, z0, z1, h, nx, nz) => { slab(b, ring(x0, x1, z0, z1), h, PV); for (let k = 1; k < nx; k++) slab(b, ring(x0 + (x1 - x0) * k / nx - .07, x0 + (x1 - x0) * k / nx + .07, z0, z1), h + .03, 0x9fa9ad); for (let k = 1; k < nz; k++) slab(d, ring(x0, x1, z0 + (z1 - z0) * k / nz - .04, z0 + (z1 - z0) * k / nz + .04), h + .04, 0x8d999f); };
  { const [x0, x1, z0, z1] = [BX0, BX1, 12, Z - 5.9], q1 = BH; for (const [a, c, o] of [[[x0, z0], [x1, z0], [0, -1]], [[x0, z0], [x0, z1], [-1, 0]], [[x1, z0], [x1, z1], [1, 0]]]) { const e = F.line(a, c, o); e.quad(b, 0, e.len, TOP - 1.2, q1 + .3, 0, PANEL); for (let k = 1; k < 8; k++) e.quad(d, e.len * k / 8 - .03, e.len * k / 8 + .03, TOP, q1 - .2, .02, GREY); }
    slab(b, ring(x0, x1, z0, z1), q1 + .3, WHITE, { holes: [ring(x0 + .7, x1 - .7, z0 + .7, z1 - .02)] }); panels(x0 + .7, x1 - .7, z0 + .7, BZ - .8, q1 + .1, 13, 12); }
  { const [x0, x1, z0, z1] = [12, 29.6, -23.6, -14.6]; box(b, x0, x1, y, y + 2.4, z0, z1, WHITE); panels(x0 + .5, x1 - .5, z0 + .5, z1 - .5, y + 2.46, 11, 5); for (const x of [15, 22]) box(d, x, x + 1, y, y + 2, z1, z1 + .04, DARK); }
  // Plant units between the panel fields.
  for (let k = 0; k < 6; k++) { box(b, -6 + k * 2.7, -4.2 + k * 2.7, y, y + 1.6, -21.6 + (k % 2) * 2.4, -19.8 + (k % 2) * 2.4, 0xb9bdba); box(d, -5.6 + k * 2.7, -4.6 + k * 2.7, y + 1.6, y + 1.7, -21.2 + (k % 2) * 2.4, -20.2 + (k % 2) * 2.4, DARK); }
  // Steps, seats and lamps on the open ground.
  for (const x of [-22, 8, 16]) { box(b, x, x + 4, 0, .5, Z - 1.6, Z - .9, WHITE); box(d, x, x + 4, .5, .56, Z - 1.62, Z - .88, WOOD); }
  return L;
}
