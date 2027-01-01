// Offices along Geumto-ro 80beon-gil and the path between them. Most plans were read from the official layout map, so place and size are estimates.
// HL Mando NEXT M: 12 storeys above ground, 5 below, 32,399 m2. Telechips: 12 above, 5 below, 30,919 m2. Tri Tower: three towers of 13 storeys, 5 below, 56,152 m2.
// Mando has fins outside its windows, seen from the inside in the architect's photographs. For the others no storey count or picture was found: their height and walls are plain estimates.
import { offset, groundSpan, roundCorner } from '../../site.mjs';
import { office, ribbons, uprights, punched, beds } from '../west/parts.mjs';

const lotOf = (ring, m = 5) => offset(ring, m), high = (ring, top) => top + 1.2 - groundSpan(ring)[1];
const tower = (ring, spec, bed = 0) => ({ lot: lotOf(ring), build(a) { const top = office(a, ring, spec); beds(a, ring, bed); return { h: high(ring, top) }; } });

export const mando = tower([[9583.5, 17720.1], [9543.5, 17723.9], [9547, 17762.4], [9586.5, 17760]], { floors: 11, h: 4.2, lobby: 6, skin: uprights, spec: { bay: 1.9, post: .3, out: .6, group: 0, wall: 0xdde1e2, glass: 0x48636f }, hex: 0xdfe2e2 }, 2);
export const telechips = tower([[9669.2, 17697.3], [9612.7, 17698.3], [9618.3, 17751.3], [9674.5, 17747.9]], { base: 69, floors: 11, h: 4.2, lobby: 5.8, skin: uprights, spec: { bay: 3.4, post: .5, out: .4, group: 1, band: .9, wall: 0xbfc6ca, glass: 0x3c586a }, hex: 0xb5bcc0, core: [.4, .35] }, 2);

const TRI = [[[9701.5, 17819.6], [9736.7, 17809.2], [9725.5, 17782.9], [9691.1, 17794]], [[9741.3, 17777.2], [9756.7, 17802.6], [9787.4, 17789.3], [9772.1, 17764.2]], [[9787.4, 17755.9], [9805.1, 17779.6], [9835.7, 17762.6], [9816.7, 17739.3]]];
export const tri = { lot: [[9686, 17791], [9729, 17777], [9768, 17758], [9818, 17732], [9842, 17764], [9806, 17786], [9757, 17809], [9698, 17826]], build(a) {
  const wall = [0xd9d5cb, 0xcfd3d5, 0xdcdedd]; let h = 0;
  TRI.forEach((r, i) => { const top = office(a, r, { floors: 12, h: 4.15, lobby: 5.6, skin: uprights, spec: { bay: 3.1, post: .55, out: .35, group: 2, band: .7, wall: wall[i], glass: 0x466273 }, hex: wall[i] }); beds(a, r, 1); h = Math.max(h, high(r, top)); });
  return { h };
} };
/** The long curved block north of the main road. */
export const long = { lot: [[9680, 17722], [9716, 17717], [9768, 17679], [9791, 17699], [9791, 17709], [9765, 17728], [9735, 17733], [9728, 17745], [9683, 17757]], build(a) {
  const G = 67.4, H = 4.2, y0 = G + 5.6, F = 8, top = y0 + F * H;
  let ring = [[9683, 17726.5], [9715, 17721.5], [9768, 17683], [9787.6, 17700], [9787.5, 17707], [9764, 17724], [9733, 17729.5], [9725.8, 17741.5], [9684, 17753]]; ring = roundCorner(ring, 1, 40, 5);
  office(a, ring.slice(), { base: G, floors: F, h: H, lobby: 5.6, back: 1.5, skin: ribbons, spec: { band: 1.5, wall: 0xcdd2d3, line: 0x8b9498, out: .5, glass: 0x3f5866, bay: 3.4 }, hex: 0xc3c8ca, core: null, solid: false });
  const lo = groundSpan(ring)[0] - 2;
  for (const m of [[[9683, 17726.5], [9713, 17722.5], [9726, 17741.5], [9684, 17753]], [[9713, 17722.5], [9726, 17713.5], [9733, 17729.5], [9726, 17741.5]], [[9726, 17713.5], [9768, 17683], [9764, 17724], [9733, 17729.5]], [[9768, 17683], [9787.6, 17700], [9787.5, 17707], [9764, 17724]]]) a.mass(m, lo, top + 1.2, 0x9ba4a8);
  return { h: top + 1.2 - groundSpan(ring)[1] };
} };
export const south1 = tower([[9725.6, 17868.8], [9760.4, 17859], [9747.2, 17830.9], [9712.8, 17842.1]], { floors: 10, h: 4.1, skin: punched, spec: { wall: 0xc9c2b4, bay: 3, win: .66 }, hex: 0xbdb7aa }, 0);
export const south2 = tower([[9768.3, 17823.4], [9785.2, 17850.1], [9815.4, 17837.1], [9799.4, 17809.6]], { floors: 9, h: 4.2, skin: ribbons, spec: { band: 1, wall: 0x7d868b, glass: 0x496676, out: .25, pier: .5 }, hex: 0x8b9397 }, 1);
export const south3 = tower([[9813.5, 17803.2], [9832, 17829.3], [9868.7, 17808], [9850.6, 17782.3]], { floors: 10, h: 4.1, skin: uprights, spec: { bay: 1.9, post: .24, out: .4, group: 0, wall: 0xeceeed, glass: 0x4b6676 }, hex: 0xe2e4e3 }, 1);
