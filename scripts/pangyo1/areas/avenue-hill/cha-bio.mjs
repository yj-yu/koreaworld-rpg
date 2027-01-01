// Cha Bio Complex, Pangyo-ro 335 (2014, 8 storeys): a long north wing, an east wing down the slope, a lower wing at the corner of the street and a narrow glass link between two courts.
// Pale screens with dark bands after a photograph. Which wing reaches the full height, how the screens shift and the link are estimates.
import { groundSpan, offset, roundCorner, parapet, fin } from '../../site.mjs';
import { ribbons } from '../../../lib/district/offices.mjs';
import { finned, shopfront } from '../../../lib/district/facades.mjs';
import { roofBox } from '../avenue-south/sk.mjs';

const N = [[11745.7, 18028.7], [11827.1, 18002.3], [11834.3, 18024.5], [11759.5, 18048.7]], E = [[11812.3, 18031.6], [11834.3, 18024.5], [11853.1, 18082.9], [11828.5, 18081.7]], S = [[11749.3, 18059.5], [11764.9, 18054.8], [11771, 18075.2], [11812, 18075.5], [11819.4, 18095.2], [11760.9, 18096.1]], HALL = [[11784.5, 18040.6], [11800.3, 18035.5], [11791.4, 18075.6], [11782.5, 18075.4]];
export const lot = [[11741, 18026], [11829, 17997.5], [11839, 18024], [11858, 18087], [11821.5, 18099.5], [11758, 18100.5], [11745, 18057], [11754, 18050]];
export function build(a) {
  const wing = (ring, floors, corners, i0) => {
    let r = ring; for (const i of corners) r = roundCorner(r, i, 6, 4);
    const base = 50.4, y0 = base + 5.6, h = 4.2, lo = groundSpan(ring)[0] - 2;
    a.walls(offset(r, -.8), e => shopfront(a, e, { low: lo, top: y0, bay: 3.4, lit: .5 })); a.slab(r, y0, 0xb9bbb8, { down: true });
    // Dark ribbon windows, each floor half hidden by a pale perforated screen that shifts from floor to floor.
    a.walls(r, (e, i) => {
      ribbons(a, e, { y0, floors, h, band: 1.75, wall: 0xc9cccb, glass: 0x465156, out: .35, bay: 3 });
      if (e.len > 14) for (let f = 0; f < floors; f++) { const s = ((f * 5 + i * 7 + i0) % 9) / 9 * e.len * .6, l = e.len * (.22 + .06 * (f % 3)); fin(a.b, e, s, Math.min(e.len, s + l), a.up(y0 + f * h + 1.75), a.up(y0 + (f + 1) * h), 0, .3, 0xb9bdbc); for (let k = 1; k < 4; k++) e.quad(a.d, s, Math.min(e.len, s + l), a.up(y0 + f * h + 1.75 + k * .6), a.up(y0 + f * h + 1.83 + k * .6), .33, 0x8e9493); }
    });
    const top = y0 + floors * h; parapet(a.b, a.ring(r), a.up(top), 1.2, 0xc9cccb, 0x96958f); return top;
  };
  const top = wing(N, 7, [3, 2, 1, 0], 0); wing(E, 7, [2, 1], 4); const low = wing(S, 4, [5, 0], 2);
  const lo = groundSpan(E)[0] - 2, FAR = 0xa3a8a8;
  a.mass(N, lo, top + 1.2, FAR); a.mass(E, lo, top + 1.2, FAR); a.mass([S[0], S[1], S[2], [11757, 18086]], lo, low + 1.2, FAR); a.mass([[11755.2, 18079], S[2], S[3], S[4], S[5]], lo, low + 1.2, FAR);
  const roof = 50.4 + 5.6 + 3 * 4.2; a.walls(HALL, e => finned(a, e, { y0: 50.4, floors: 4, h: (roof - 50.4) / 4, bay: 3.4, band: .25, wall: 0xc3cacb, dark: 0x77858a, glass: 0x7d979d, glow: 0x857a62, lit: .3, proud: .1 })); a.slab(HALL, roof, 0x7f979f); a.mass(HALL, lo, roof, 0x8fa3a8);
  a.walls(HALL, e => e.quad(a.b, 0, e.len, a.up(lo), a.up(50.4), 0, 0xa9a79f));
  roofBox(a, [[11772, 18024], [11796, 18016.2], [11799.4, 18026.7], [11775.4, 18034.5]], top); roofBox(a, [[11826, 18043], [11836, 18039.8], [11842, 18058.4], [11832, 18061.6]], top);
  a.slab([[11776, 18079], [11808, 18079], [11812, 18091], [11768, 18091.5]], low + .1, 0x66794a);
  return { h: top + 1.2 - groundSpan(N)[1] };
}
