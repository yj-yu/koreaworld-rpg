// KT Pangyo Building, Geumto-ro 32: 12 storeys above ground, 4 below, 51,916 m2, finished 2023. Mapped outline (OpenStreetMap, ODbL).
// Stacked layers of ribbon windows and metal bands, a 12 storey block and a lower wing with a tall glass hall between them,
// after the architect's photographs (looked at, not copied). Storeys of the wing, heights and levels are estimated.
import { offset, along, groundSpan, fin, GLASS } from '../../site.mjs';
import { shopfront } from '../../facades.mjs';
import { ribbons, roof, beds } from './parts.mjs';

const T = [[9941.4, 17729.3], [9893.1, 17757], [9910.8, 17787.9], [9959.2, 17760.2]], L = [[9946.3, 17737.8], [10004.4, 17704.4], [10017.3, 17726.9], [9959.2, 17760.2]];
export const lot = [[9941, 17724], [9888, 17755], [9909, 17793], [10023, 17728], [10006, 17699]];
export function build(a) {
  const B = 62.1, H = 4.15, LOB = 8.8, y0 = B + LOB, tone = [0xdddfdf, 0xdddfdf, 0xb4b9bc], TOP = y0 + 10 * H, WING = y0 + 6 * H;
  const layer = (ring, from, floors, out, skip = () => false) => { const r = offset(ring, out), y = y0 + from * H; a.walls(r, (e, i) => { if (!skip(e, i)) ribbons(a, e, { y0: y, floors, h: H, band: 1.55, out: .5, wall: tone, line: 0x7d858a, lit: .2, bay: 2.8 }); }); a.slab(r, y, 0xa9adae, { down: true }); a.slab(r, y + floors * H, 0xb9bcbb); };
  layer(T, 0, 3, .5); layer(T, 3, 4, 0); layer(T, 7, 3, .7);
  const hall = along(L[0], L[1], .2), hall2 = along(L[3], L[2], .2), wing = [hall, L[1], L[2], hall2];
  layer(wing, 0, 2, .3, (e, i) => i === 3); layer(wing, 2, 4, 1.1, (e, i) => i === 3);
  roof(a, offset(T, .7), TOP, { hex: 0xd6d9d9, h: 1.4, core: [[9913, 17758], [9919.5, 17769.5], [9941, 17757], [9934.5, 17745.8]] });
  roof(a, offset(wing, 1.1), WING, { hex: 0xd6d9d9, h: 1.2, core: [[9978.4, 17719.4], [9984.8, 17730.7], [10000.6, 17721.7], [9994, 17710.4]], coreH: 5, sun: [[[9964, 17734], [9975, 17727.6]], { rows: 4 }] });
  // Glass hall, seven storeys high, a little behind the bands on both sides.
  const [p, q] = [along(L[0], L[1], 0, -1.2), along(L[0], L[1], .2, -1.2)], [u, v] = [along(L[3], L[2], 0, 1.2), along(L[3], L[2], .2, 1.2)], hallRing = [p, q, v, u];
  a.walls(hallRing, (e, i) => { if (i % 2) return; e.quad(a.b, 0, e.len, a.up(58), a.up(WING - 2), 0, 0x66858d, GLASS); for (let s = 0; s <= e.len; s += 1.65) fin(a.b, e, Math.max(0, s - .05), Math.min(e.len, s + .05), a.up(58), a.up(WING - 2), 0, .22, 0xc2c9ca); for (let y = B + 4.4; y < WING - 3; y += H) fin(a.b, e, 0, e.len, a.up(y) - .09, a.up(y) + .09, 0, .15, 0xb4bdbf); });
  a.slab(hallRing, WING - 2, 0x9caaad);
  // Street storeys: stone ends and tall glass.
  for (const r of [T, L]) a.walls(offset(r, -1), (e, i) => {
    if ((r === T && i === 3) || (r === L && i === 3)) return;
    shopfront(a, e, { low: 57, top: y0, bay: 2.4, lit: .6, frame: 0x2e353a }); fin(a.b, e, 0, e.len, a.up(B + 4.5), a.up(B + 4.9), 0, .9, 0x4a4f52);
    for (const s of [0, e.len - 3.4]) fin(a.b, e, s, s + 3.4, a.up(57), a.up(y0), 0, .55, 0x77746f);
  });
  beds(a, T, 0, 3); beds(a, T, 1, 3.2);
  a.mass(T, groundSpan(T)[0] - 2, TOP + 1.4, 0xaab0b3);
  // The lower wing meets the tower across the recessed glass hall.
  a.mass(L, groundSpan(L)[0] - 2, WING + 1.2, 0xaab0b3, { roof: WING - 2 });
  a.cap(offset(wing, 1.1), WING - 2, WING);
  return { h: TOP + 1.4 - B };
}
