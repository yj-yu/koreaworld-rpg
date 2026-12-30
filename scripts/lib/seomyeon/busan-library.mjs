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
import { createLeveled, GLASS, GLOW, slab, walls } from '../leveled-kit.mjs';
import { blend, hash } from './common.mjs';
import { porch } from './busan-library-porch.mjs';
import { frame } from './frame.mjs';

const WHITE = 0xe1ded8, PANEL = 0xcfcbc4, GREY = 0x9b9c98, DARK = 0x54595b, GLS = 0x4f6873, WOOD = 0xa9835b, STEEL = 0xa7adae, STONE = 0xdacfc7, STONE2 = 0xcec6be;
export function build() {
  const L = createLeveled({ flat: 'all', matte: { rough: .5, metal: .12 } }), { b, d } = L;
  const F = frame(10.6), { ring, box } = F, X = 31.5, Z = 32.25, G = 4.9, FH = 4.7, TOP = 21;
  const pane = (k, s, m = .16) => hash(k, s, 5) < m ? [0x7b8f94, GLOW] : [blend(GLS, 0x8ba4ad, hash(s, k) * .7), GLASS];
  // The glass box over the entrance stands 3.4 m in front of the stone wings; open slots part it from them.
  const BX0 = -14.4, BX1 = 6, BZ = Z + 3.4, BH = TOP + 4, W0 = -16.8, W1 = 8.4;
  // Ground floor, set back under the mass, and the open floor around it.
  const gr = [-26, 26, -Z + 4, 19.5];
  walls(ring(...gr), e => e.quad(b,0,e.len,-3.8,.14,0,0x787875));
  walls(ring(...gr), (e, i) => { const n = Math.round(e.len / 4.4), w = e.len / n; for (let k = 0; k < n; k++) { const solid = (i === 0 && k % 3) || hash(i, k, 9) < .16, [h, m] = pane(k, i + 30, .42);
    e.quad(b, k * w, (k + 1) * w, .14, G, 0, solid ? (k % 2 ? WOOD : PANEL) : h, solid ? 0 : m); if (!solid) { for (const u of [0, .5]) e.quad(d, (k + u) * w - .05, (k + u) * w + .05, .14, G, .05, DARK); e.quad(d, k * w, (k + 1) * w, 2.75, 2.83, .05, DARK); } else for (let q = .55; q < w; q += .55) e.quad(d, k * w + q, k * w + q + .03, .14, G, .015, GREY); } });
  const under = [[-X, -Z], [X, -Z], [X, Z], [W1, Z], [W1, Z - 6], [W0, Z - 6], [W0, Z], [-X, Z]];
  slab(b, F.poly(under), G, 0xb9b6ad, { down: true });
  // Stone wings: blank pale panels with two rows of tall slit windows, a slanted stone head over each upper one.
  walls(ring(-X, X, -Z, Z), (e, i) => {
    for (const [s0, s1] of i === 2 ? [[0, X - W1], [X - W0, e.len]] : [[0, e.len]]) {
      e.quad(b, s0, s1, G, TOP, 0, STONE); e.quad(d, s0, s1, TOP - .16, TOP, .05, GREY); for (const y of [8.2, 12.3, 16.4]) e.quad(d, s0, s1, y, y + .03, .01, 0xb4afa6);
      for (let k = 0; k < (s1 - s0) / 3.4; k++) { const u = s0 + hash(i, k, 21) * (s1 - s0 - 4), y = G + .4 + Math.floor(hash(k, i, 22) * 15) * 1.03; e.quad(d, u, u + 2.2 + hash(k, i) * 1.8, y, y + 1, .008, k % 3 ? STONE2 : 0xd6d2ca); }
      let u = s0 + 1.7; for (let k = 0; u < s1 - 1.6; k++) { const w = .75 + hash(i, k, 3) * .6, j = (hash(k, i, 4) - .5) * .7;
        for (const [q, y0, y1] of [[u, 6.3, 11.5], [u + j, 13, 17.3]]) { const [h, m] = hash(k, i, y0) < .22 ? [0x8b9d9c, GLOW] : [blend(0x33454e, 0x55757c, hash(i, k, y1)), GLASS];
          e.quad(b, q, q + w, y0, y1, .03, h, m); e.quad(d, q + w, q + w + .16, y0, y1 + (y0 > 12 ? .9 : 0), .035, 0x99958c); if (y0 > 12) e.quad(d, q, q + w, y1, y1 + .9, .035, 0xaaa59b); e.quad(d, q - .05, q + w + .2, y0 - .1, y0, .1, DARK); e.quad(d, q, q + w, y0 + 1.1, y0 + 1.18, .05, DARK); if (y0 > 12) e.quad(d, q, q + w, y1 - 1.1, y1, .045, 0xa9bdb5, GLASS);
          if (i === 2) {
            e.quad(d,q,q+w,y1-.09,y1,.1,DARK);
            e.quad(d,q,q+.06,y0,y1,.11,0x485053);
            e.quad(d,q+w-.055,q+w,y0,y1,.11,0x697477);
            e.quad(d,q,q+w,y0+.1,y0+.28,.056,0x32424b);
          }
        }
        u += w + 1.5 + hash(k, i, 6) * 2.6; } } });
  // Open slots beside the glass box: dark back wall, floor slabs, side walls of the wings.
  for (const [x0, x1, wx, o] of [[W0, BX0, W0, 1], [BX1, W1, W1, -1]]) { const e = F.line([x0, Z - 6], [x1, Z - 6], [0, 1]); e.quad(b, 0, e.len, G, TOP, 0, 0x5d6668); F.line([wx, Z - 6], [wx, Z], [o, 0]).quad(b, 0, 6, G, TOP, 0, STONE2);
    for (let f = 0; f < 4; f++) { const y = G + f * FH; box(b, x0, x1, y - .35, y + .35, Z - 6, Z - .6, WHITE, { bottom: true }); if (f < 3) for (let k = 0; k <= 6; k++) box(d, x0 + (x1 - x0) * k / 6 - .03, x0 + (x1 - x0) * k / 6 + .03, y + .35, y + 1.4, Z - .72, Z - .66, STEEL, { top: false }); } }
  // Roof: parapet, pale gravel, sunken terraces, light well and courts.
  const y = TOP - 1.1, inner = ring(-X + .4, X - .4, -Z + .4, Z - .4), GRAVEL = 0xa0977f, EARTH = 0x8c5f45, PV = 0x5f717d;
  const wells = [[-29.5, -14.6, 12.2, 28, y - 3.6, EARTH], [6.2, 29, 12.2, 28.8, y - 3.6, EARTH], [-20.4, -12.4, -16, -7.8, y - 9, 0x3d4a45], [12.6, 30.4, 3.2, 9.4, y - 6, 0x46534f], [-30.4, -12.6, 4, 7.6, y - 6, 0x46534f]];
  walls(inner, e => e.quad(b, 0, e.len, y, TOP, 0, PANEL)); slab(b, ring(-X, X, -Z, Z), TOP, WHITE, { holes: [inner] }); slab(b, inner, y, GRAVEL, { holes: wells.map(([x0, x1, z0, z1]) => ring(x0, x1, z0, z1)) });
  wells.forEach(([x0, x1, z0, z1, f, hex], k) => { const q = ring(x0, x1, z0, z1), o = ring(x0 - .45, x1 + .45, z0 - .45, z1 + .45); if (k > 1) slab(b, q, f, hex); walls(q, e => { e.quad(b, 0, e.len, f, y + .5, 0, k < 2 ? 0xb9b5a9 : 0x8f9592); if (k > 1) { const n = Math.round(e.len / 2); for (let c = 0; c < n; c++) e.quad(d, c * e.len / n + .15, (c + 1) * e.len / n - .15, f + 1, y - .7, -.05, GLS, GLASS); } }); slab(b, o, y + .5, WHITE, { holes: [q] }); walls(o, e => e.quad(b, 0, e.len, y, y + .5, 0, WHITE)); });
  // Open white beams along the west and south-east rims.
  for (let k = 0; k < 9; k++) box(d, 6.6 + k * 2.75, 7 + k * 2.75, TOP - .3, TOP, 29.2, 31.9, WHITE, { bottom: true }); for (let k = 0; k < 6; k++) box(d, 29.4, 31.2, TOP - .3, TOP, 12.6 + k * 2.8, 13 + k * 2.8, WHITE, { bottom: true });
  for (const [x0, x1, z0, z1, n, v] of [[-30.4, -28.2, -26, -6, 14, 1], [-30.4, -12, -31, -28, 14, 0], [8, 28, -31, -27.4, 15, 0]]) { slab(b, ring(x0, x1, z0, z1), y + .05, 0x565f5c); for (let k = 0; k <= n; k++) v ? box(d, x0, x1, y + .2, y + .5, z0 + (z1 - z0) * k / n - .12, z0 + (z1 - z0) * k / n + .12, 0xb9bbb6) : box(d, x0 + (x1 - x0) * k / n - .12, x0 + (x1 - x0) * k / n + .12, y + .2, y + .5, z0, z1, 0xb9bbb6); }
  // Raised block over the entrance: glazed front, white frame, solar panels on top.
  const panels = (x0, x1, z0, z1, h, nx, nz) => { slab(b, ring(x0, x1, z0, z1), h, PV); for (let k = 1; k < nx; k++) slab(b, ring(x0 + (x1 - x0) * k / nx - .07, x0 + (x1 - x0) * k / nx + .07, z0, z1), h + .03, 0x9fa9ad); for (let k = 1; k < nz; k++) slab(d, ring(x0, x1, z0 + (z1 - z0) * k / nz - .04, z0 + (z1 - z0) * k / nz + .04), h + .04, 0x8d999f); };
  { const [x0, x1, z0, z1] = [BX0, BX1, 12, Z - 5.9], q1 = BH; for (const [a, c, o] of [[[x0, z0], [x1, z0], [0, -1]], [[x0, z0], [x0, z1], [-1, 0]], [[x1, z0], [x1, z1], [1, 0]]]) { const e = F.line(a, c, o); e.quad(b, 0, e.len, TOP - 1.2, q1 + .3, 0, PANEL); for (let k = 1; k < 8; k++) e.quad(d, e.len * k / 8 - .03, e.len * k / 8 + .03, TOP, q1 - .2, .02, GREY); }
    slab(b, ring(x0, x1, z0, z1), q1 + .3, WHITE, { holes: [ring(x0 + .7, x1 - .7, z0 + .7, z1 - .02)] }); panels(x0 + .7, x1 - .7, z0 + .7, BZ - .8, q1 + .1, 13, 12); }
  { const [x0, x1, z0, z1] = [12, 29.6, -23.6, -14.6]; box(b, x0, x1, y, y + 2.4, z0, z1, WHITE); panels(x0 + .5, x1 - .5, z0 + .5, z1 - .5, y + 2.46, 11, 5); for (const x of [15, 22]) box(d, x, x + 1, y, y + 2, z1, z1 + .04, DARK); }
  // Plant units between the panel fields.
  for (let k = 0; k < 6; k++) { box(b, -6 + k * 2.7, -4.2 + k * 2.7, y, y + 1.6, -21.6 + (k % 2) * 2.4, -19.8 + (k % 2) * 2.4, 0xb9bdba); box(d, -5.6 + k * 2.7, -4.6 + k * 2.7, y + 1.6, y + 1.7, -21.2 + (k % 2) * 2.4, -20.2 + (k % 2) * 2.4, DARK); }
  // Curved lobby, open gallery, approach and both reading decks.
  porch(L);
  return L;
}
