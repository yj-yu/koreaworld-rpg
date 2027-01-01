// D-Terrace and the two buildings of lot 690. Outlines are mapped (OpenStreetMap); storeys and the 22.3 m of D-Terrace are on the building register.
// The blue glass of the Venture Forum tower follows a photograph. Walls of D-Terrace and no. 331 are estimates.
import { groundSpan, offset, rect, roundCorner, parapet } from '../../site.mjs';
import { office, ribbons, uprights, punched, beds } from '../../../lib/district/offices.mjs';
import { finned, shopfront, prism, columns, solar } from '../../../lib/district/facades.mjs';

const high = (ring, top) => top - groundSpan(ring)[1];

// Four storeys with rounded corners, two storeys of flats set back on an L shaped terrace.
const outer = [[11534.5, 18042.4], [11604.5, 18042.4], [11604.5, 18075.2], [11564.2, 18075.2], [11564.2, 18091.6], [11534.5, 18091.6]], inner = [[11537.6, 18046.2], [11600.7, 18046.2], [11600.7, 18062.5], [11560.8, 18062.5], [11560.8, 18087.8], [11537.6, 18087.8]];
export const dTerrace = { lot: rect(11531, 11607, 18039, 18097), build(a) {
  let ring = outer; for (const i of [5, 4, 2, 1, 0]) ring = roundCorner(ring, i, 3, 2);
  const TERRA = 0xb59c82, y = office(a, ring, { base: 54.6, floors: 3, h: 3.6, lobby: 4.6, back: .9, solid: false, core: null, skin: (a, e, s) => e.len < 6 ? ribbons(a, e, { ...s, band: 1.3, out: .2, bay: 3, wall: TERRA, glass: 0x59666a }) : punched(a, e, { ...s, bay: 3.4, win: .62, tall: .66, wall: TERRA, glass: 0x59666a, joint: 0x8f7a66, lit: .25 }), hex: TERRA, front: { lit: .85, glow: 0x8f7f5e, bay: 3.4 } });
  const top = y + 6.6; a.walls(inner, e => punched(a, e, { y0: y, floors: 2, h: 3.3, bay: 3.4, win: .7, tall: .74, wall: 0xdcd6ca, glass: 0x59666a, lit: .3 })); parapet(a.b, a.ring(inner), a.up(top), .9, 0xdcd6ca, 0x9b9a94);
  a.slab(rect(11562.5, 11600, 18064, 18073.5), y + .1, 0x66794a);
  const lo = groundSpan(outer)[0] - 2; for (const [r, t] of [[rect(11534.5, 11604.5, 18042.4, 18075.2), y + 1.2], [rect(11534.5, 11564.2, 18075.2, 18091.6), y + 1.2]]) a.mass(r, lo, t, 0x9c8b78);
  for (const r of [rect(11537.6, 11600.7, 18046.2, 18062.5), rect(11537.6, 11560.8, 18062.5, 18087.8)]) a.mass(r, y, top + .9, 0xb9b3a8, { open: true });
  // The filling station in the corner of the lot: a kiosk and a white canopy with solar panels on it, seen from the air.
  const cover = rect(11577.5, 11603, 18079, 18094), G = groundSpan(cover)[1]; prism(a, cover, G + 5, G + 5.9, 0xdfe2e2); a.slab(cover, G + 5, 0xc9cccb, { down: true }); solar(a, [11580, 18081], [11601, 18081], G + 5.8, { rows: 3 }); a.mass(cover, G + 5, G + 5.9, 0xdfe2e2, { open: true, wall: 0 });
  columns(a, [[11584, 18084], [11597, 18084], [11584, 18090], [11597, 18090]], G - 1, G + 5, .28);
  const hut = rect(11566, 11575.9, 18080.5, 18095.1), g = groundSpan(hut); prism(a, hut, g[0] - 2, g[1] + 4.4, 0xc9c3b8, { roof: 0x66794a }); a.walls(hut, e => shopfront(a, e, { low: g[0] - 1, top: g[1] + 3.6, o: .06, bay: 3, lit: .7 })); a.mass(hut, g[0] - 2, g[1] + 4.4, 0xb0a99d);
  return { h: high(outer, top + .9) };
} };

const forum = rect(11638, 11665.2, 18046.7, 18090);
export const ventureForum = { lot: offset(forum, 3), build(a) {
  const top = office(a, forum, { base: 51.6, floors: 7, h: 3.95, lobby: 5.4, back: 1.5, skin: finned, spec: { bay: 3, band: .3, wall: 0xb8c6cc, dark: 0x7f939d, glass: 0x5b7f93, proud: .14 }, hex: 0xc3cbce, core: [.45, .35], far: 0x6a8796 }); beds(a, forum, 2, 3, [[.15, .8]]);
  return { h: high(forum, top + 1.2) };
} };

// No. 331: a straight west half of 7 storeys and a slanting east half of 8, which overlap on the map.
const straight = rect(11672.3, 11692, 18046.2, 18088.4), slant = [[11686.6, 18042.6], [11707.8, 18038.1], [11718.7, 18091.9], [11697.5, 18087.6]];
export const no331 = { lot: [[11668.5, 18042.5], [11684, 18040], [11710.5, 18034.5], [11722.5, 18096], [11668.5, 18093]], build(a) {
  office(a, straight, { base: 52.2, floors: 6, h: 3.9, lobby: 5, back: 1, skin: ribbons, spec: { band: 1.3, wall: 0xc2c4c1, glass: 0x5a676b, out: .25, bay: 3 }, hex: 0xc2c4c1, core: null, far: 0x9da3a4 });
  const top = office(a, slant, { base: 52.2, floors: 7, h: 3.95, lobby: 5.2, back: 1.2, skin: uprights, spec: { bay: 2.8, post: .22, out: .3, group: 1, band: .4, wall: 0xd3dad9, glass: 0x7a9896 }, hex: 0xd3dad9, core: [.4, .35], far: 0x8aa09f });
  return { h: high(slant, top + 1.2) };
} };
