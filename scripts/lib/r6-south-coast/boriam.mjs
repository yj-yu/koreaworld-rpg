// Boriam hermitage on Geumsan, Namhae: the main hall Bogwangjeon and its neighbours on stone terraces above the sea.
// Facts: hermitage below the summit rocks, terraces over the slope, the pagoda and the sea facing statue stand apart to the south:
//   https://encykorea.aks.ac.kr/Article/E0023299 , http://www.ancnews.kr/news/articleView.html?idxno=15050
// Plan: five OpenStreetMap footprints (ODbL); ground from the terrain model, about 609 m at the main hall.
// Estimated: which outline is the main hall, bay counts, heights, terrace walls, colours.
// Origin: ground at the centre of the main hall. x east, z south.
import { createLeveled, addBox, ribbon, addPolyFrustum, mulberry32, GLOW } from '../leveled-kit.mjs';
import { place, faces, tone, rail } from './parts.mjs';
import { giwa, beams } from './hanok.mjs';
import { gable, bay, flight, post, beam, RED, GREEN, TIMBER } from './halls.mjs';

const WALL = 0xa39c8e;
/** High retaining wall of rough stones, slightly paler cap. */
function rough(L, x0, x1, z0, z1, y0, y1, seed, sides = [0, 1, 3], size = 1.35) {
  const rng = mulberry32(seed); addBox(L.b, x0, x1, y0, y1, z0, z1, tone(WALL, .86)); addBox(L.b, x0 - .1, x1 + .1, y1 - .2, y1 + .02, z0 - .1, z1 + .1, tone(WALL, 1.1));
  const f = faces(x0, x1, z0, z1); for (const k of sides) { const e = f[k]; let y = Math.max(y0, y1 - 5.6); while (y < y1 - .35) { const h = Math.min(y1 - .2 - y, (.5 + rng() * .3) * size); for (let s = 0; s < e.len - .05;) { let q = Math.min(e.len, s + (.8 + rng() * 1.3) * size); if (e.len - q < .5) q = e.len; e.quad(L.d, s + .04, q - .04, y + .04, y + h - .03, .03, tone(WALL, .84 + rng() * .32)); s = q; } y += h; } }
}
/** Hip and gable hall on a floor at y = 0. */
function hall(L, { X, Z, eX, eZ, eave, ridge, n, kinds, rX, roll = .8, board = false, back = 'wall', deep = 2 }) {
  const { b, d } = L, w = 2 * X / n, f = faces(-X, X, -Z, Z), xs = Array.from({ length: n + 1 }, (_, i) => -X + i * w), zs = Array.from({ length: deep - 1 }, (_, i) => -Z + 2 * Z * (i + 1) / deep);
  for (let i = 0; i < n; i++) { bay(L, f[0], i * w + .16, (i + 1) * w - .16, .02, eave - .45, kinds[i] ?? 'door'); }
  for (let i = 0; i < Math.ceil(n / 2); i++) { const q = 2 * X / Math.ceil(n / 2); bay(L, f[2], i * q, (i + 1) * q, .02, eave - .45, back); }
  for (const e of [f[1], f[3]]) for (let i = 0; i < deep; i++) bay(L, e, 2 * Z * i / deep, 2 * Z * (i + 1) / deep, .02, eave - .45, i ? back : 'door');
  for (const x of xs) post(b, x, Z, 0, eave, .21, RED, 6, d); for (const x of [-X, X]) for (const z of [-Z, ...zs]) post(b, x, z, 0, eave, .2, RED, 5, null);
  beams(L, { X, Z, xs, zs, y0: eave - .5, y1: eave + .3 });
  giwa(L, { eaveX: eX, eaveZ: eZ, ridgeX: rX, eaveH: eave + .3, ridgeH: ridge, colX: X, colZ: Z, lift: .6, roll });
  if (board) { addBox(b, -1.2, 1.2, eave - .72, eave + .02, Z + .18, Z + .27, 0x2d322f, 0, { bottom: true }); addBox(d, -1.1, 1.1, eave - .64, eave - .06, Z + .27, Z + .285, 0x4a554e, 0, { bottom: true }); }
}
const lantern = (L, x, z, y) => { const { b } = L, S = 0xaaa396; addPolyFrustum(b, { cx: x, cz: z, y0: y - .1, y1: y + .28, r0: .5, r1: .42, sides: 8, hex: S }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .28, y1: y + 1.25, r0: .17, r1: .17, sides: 6, hex: S, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.25, y1: y + 1.45, r0: .22, r1: .42, sides: 8, hex: S }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.45, y1: y + 1.9, r0: .27, r1: .27, sides: 6, hex: 0xe9d6ac, bucket: GLOW, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.9, y1: y + 2.25, r0: .6, r1: .1, sides: 6, hex: S }); };

export function boriam() {
  const L = createLeveled({ flat: true, matte: { rough: .84 }, emissive: [1, .82, .55], seed: 67 }), { b, d } = L;
  const F = 2.9; // floor of the main hall over the ground at its centre
  place(L, { y: F, ry: .695 }, () => {
    rough(L, -13.6, 13.6, -5.9, 10.2, -13.5, -1.05, 3); // yard terrace over the slope
    addBox(b, -11.6, 11.6, -1.1, 0, -5.1, 5.1, 0xb4ad9f); for (let k = 0; k < 2; k++) for (const e of faces(-11.6, 11.6, -5.1, 5.1).slice(0, 2)) e.quad(d, 0, e.len, -.4 - k * .36, -.36 - k * .36, .012, 0x7f786b);
    flight(L, 0, 3.2, 5.1, 0, -1.03, .32); flight(L, -8.4, 1.8, 5.1, 0, -1.03, .32); flight(L, 8.4, 1.8, 5.1, 0, -1.03, .32);
    hall(L, { X: 10.4, Z: 4, eX: 12.6, eZ: 5.9, eave: 4.3, ridge: 8.4, n: 5, kinds: [], rX: 9.3, board: true, deep: 3, roll: .95 });
    // Stone balustrade at the edge of the yard, lanterns, paving joints.
    for (const [p, q] of [[[-13.3, 9.9], [-3, 9.9]], [[-3, 9.9], [13.3, 9.9]]]) { const n = Math.round((q[0] - p[0]) / 2.1); for (let i = 0; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n; addBox(b, x - .13, x + .13, -1.03, .12, 9.77, 10.03, 0xb9b2a4); } addBox(b, p[0], q[0], -.22, -.06, 9.83, 9.97, 0xb9b2a4, 0, { bottom: true }); addBox(b, p[0], q[0], -.72, -.6, 9.85, 9.95, 0xb9b2a4, 0, { bottom: true }); }
    for (let i = 1; i < 12; i++) ribbon(d, [[-13.6 + i * 2.27, -1.025, 5.2], [-13.6 + i * 2.27, -1.025, 9.7]], .04, 0x7f786b, { across: [1, 0, 0] }); for (const z of [6.8, 8.4]) ribbon(d, [[-13.4, -1.025, z], [13.4, -1.025, z]], .04, 0x7f786b, { across: [0, 0, 1] });
    lantern(L, -4.6, 8.6, -1.03); lantern(L, 4.6, 8.6, -1.03);
  });
  // Long quarters behind, on the next terrace.
  place(L, { x: -4.3, y: 7.3, z: -15.4, ry: .68 }, () => { rough(L, -9.2, 9.2, -5.6, 6.1, -7, -.02, 8); hall(L, { X: 7.4, Z: 3.9, eX: 9.1, eZ: 5.6, eave: 3.2, ridge: 6.7, n: 4, kinds: ['door', 'wall', 'door', 'wall'], rX: 6.5, roll: 1.3 }); });
  place(L, { x: 4.3, y: 8.4, z: -26.9, ry: 2.24 }, () => { addBox(b, -4.9, 4.9, -7, 0, -3.4, 3.4, tone(WALL, .95)); faces(-4.1, 4.1, -2.4, 2.4).forEach((e, k) => { for (let i = 0; i < 2; i++) bay(L, e, e.len * i / 2, e.len * (i + 1) / 2, .02, 2.8, k || i ? 'wall' : 'door'); }); for (const s of [-1, 1]) b.pushTri(0, [s * 4.1, 2.75, -2.4], [s * 4.1, 2.75, 2.4], [s * 4.1, 4.4, 0], 0xcabfa8, [s, 0, 0]); gable(L, { X: 4.95, Z: 3.45, cx: 4.1, cz: 2.4, eave: 2.75, ridge: 4.6, small: true }); });
  // Largest outline, highest on the slope.
  place(L, { x: 23.1, y: 10.6, z: -34.7, ry: .598 }, () => { rough(L, -11.2, 11.2, -7.6, 9.4, -13, -.02, 21); hall(L, { X: 8.9, Z: 5.6, eX: 10.9, eZ: 7.6, eave: 4.1, ridge: 8.6, n: 5, kinds: ['door', 'door', 'door', 'door', 'door'], rX: 7.4, roll: 1.2, board: true, deep: 2 }); rail(b, [[-11, 0, 9.2], [11, 0, 9.2]], { h: 1, gap: 2.4, hex: 0x6d6a62, bars: [.5, 1], r: .04 }); });
  // Small hall below the yard.
  place(L, { x: 11.9, y: -5.7, z: 11.7, ry: .5236 }, () => { rough(L, -7.1, 7.1, -3.5, 4.6, -11, -.02, 33); hall(L, { X: 5.6, Z: 2.3, eX: 6.95, eZ: 3.55, eave: 2.85, ridge: 5.3, n: 3, kinds: [], rX: 4.9, roll: 1.2 }); rail(b, [[-6.9, 0, 4.4], [6.9, 0, 4.4]], { h: 1, gap: 2.3, hex: 0x6d6a62, bars: [.5, 1], r: .04 }); });
  return L;
}
