// Semiflex Tower (lot E8-4), Geumto-ro 40beon-gil 26: 12 storeys above ground, 6 below, 26,478 m2. Mapped outline (OpenStreetMap, ODbL).
// White uprights round a tall opening with a terrace that looks over the expressway, after a published photograph (looked at, not copied).
// Storey heights, levels and the depth of the opening are estimated.
import { offset, along, groundSpan, roundCorner, fin, GLASS } from '../../site.mjs';
import { shopfront, planter } from '../../facades.mjs';
import { uprights, ribbons, roof } from './parts.mjs';

const A = [9976.9, 17628.2], B = [10010.9, 17619.4], C = [10003.7, 17592.7], D = [9984.6, 17573.4], E = [9959.5, 17598.2], F = [9972.4, 17610.4];
export const lot = [[9972, 17632], [10016, 17621], [10008, 17590], [9985, 17567], [9954, 17598], [9969, 17613]];
export function build(a) {
  const G = 63.1, H = 4.2, LOB = 5.2, y0 = G + LOB, full = [A, B, C, D, E, F], P = along(B, C, .32), Q = along(C, D, .54), I = [9990.5, 17612], J = [9979.5, 17591], OPEN = y0 + 4 * H, BEAM = y0 + 9 * H, TOP = y0 + 11 * H;
  const cut = [A, B, P, I, J, Q, D, E, F], side = { bay: 1.6, post: .28, out: .55, group: 0, glass: 0x3b5a70 };
  const outer = i => [0, 1, 5, 6, 7, 8].includes(i);
  a.walls(cut, (e, i) => {
    if (outer(i)) uprights(a, e, { y0, floors: 11, h: H, ...side });
    else if (i === 3) { e.quad(a.b, 0, e.len, a.up(OPEN), a.up(BEAM), 0, 0xcfc8ba); for (let f = 0; f < 5; f++) { fin(a.b, e, 0, e.len, a.up(OPEN + f * H + 3.3), a.up(OPEN + (f + 1) * H), 0, .15, 0x6d7274); e.quad(a.b, e.len * .3, e.len * .7, a.up(OPEN + f * H + .3), a.up(OPEN + f * H + 3.1), .03, 0x4e6675, GLASS); } }
    else ribbons(a, e, { y0: OPEN, floors: 5, h: H, band: .6, out: .12, wall: 0xa9b1b4, glass: 0x4d6c7c, lit: .3 });
  });
  // Rounded glass front below the terrace and the two storeys that bridge the opening.
  const nose = roundCorner([I, P, C, Q, J], 2, 15, 6);
  a.walls(nose, (e, i) => { if (i < 1 || i > 8) return; ribbons(a, e, { y0: y0 + H, floors: 3, h: H, band: .35, out: .1, wall: 0xc4cbcd, glass: 0x7f9aa2, lit: .35, bay: 1.6 }); uprights(a, e, { y0, floors: 1, h: H, ...side }); fin(a.b, e, 0, e.len, a.up(OPEN - .2), a.up(OPEN + 1), 0, .15, 0xe6e8e6); });
  a.slab(nose, OPEN, 0xb39a78); planter(a, along(P, C, .3, 5), along(P, C, .95, 5), OPEN + .1, { w: 1.8 }); planter(a, along(C, Q, .2, 5), along(C, Q, .8, 5), OPEN + .1, { w: 1.8 });
  a.walls([I, P, C, Q, J], (e, i) => { if (i === 1 || i === 2) uprights(a, e, { y0: BEAM, floors: 2, h: H, ...side }); });
  a.slab([I, P, C, Q, J], BEAM, 0xd9dbd9, { down: true });
  // Lobby and roof frame.
  a.walls(offset(full, -1.2), e => shopfront(a, e, { low: groundSpan(full)[0] - 2, top: y0, bay: 2.4, lit: .6 })); a.slab(full, y0, 0xd4d6d4, { down: true });
  roof(a, offset(full, .1), TOP, { hex: 0xeceeec, h: 1.8, core: [[9971, 17599], [9980, 17608], [9991, 17597], [9982, 17588]] });
  const lo = groundSpan(full)[0] - 2;
  a.mass([A, B, P, I], lo, TOP + 1.8, 0xc3cbcf); a.mass([Q, D, E, J], lo, TOP + 1.8, 0xc3cbcf); a.mass([E, F, I, J], lo, TOP + 1.8, 0xc3cbcf); a.mass([F, A, I], lo, TOP + 1.8, 0xc3cbcf);
  a.mass([I, P, C, Q, J], lo, OPEN, 0x9db0b7); a.mass([I, P, C, Q, J], BEAM, TOP + 1.8, 0xc3cbcf, { open: true });
  return { h: TOP + 1.8 - G };
}
