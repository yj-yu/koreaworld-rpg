// SK Planet, Pangyo-ro 264: 10 storeys above ground, 4 below, 49,679 m2 on 3,772 m2, 2013 (building register). Mapped outline (OpenStreetMap, ODbL).
// After a photograph seen earlier (data/pangyo-lots.json): close upright silver fins before dark glass. After an aerial picture: the wedge at the east end, white roof edges, timber terraces.
// Storey height, the lobby, the wall of the wedge and the lights are estimates.
import { groundSpan } from '../../site.mjs';
import { office, uprights, beds } from '../../../lib/district/offices.mjs';
import { pergola, machines, part, offset, high } from './parts.mjs';

export const planet = { lot: [[11004, 18146], [11093, 18146], [11108, 18160], [11120, 18194], [11052, 18191], [11004, 18190]], build(a) {
  const R = [[11008, 18150], [11057, 18150], [11057, 18153], [11070, 18153], [11070, 18150], [11091, 18150], [11106, 18190], [11053, 18187], [11008, 18186]], W = [[11096, 18163], [11106, 18163], [11116, 18191], [11106, 18190]], base = 43.6;
  const fins = { bay: 2, post: .18, out: .55, group: 0, wall: 0xb7bcbe, line: 0x59646a, glass: 0x2b3942, lit: .07, glow: 0x46565f };
  const top = office(a, R, { base, lobby: 6, floors: 9, h: 4.55, back: 2.2, posts: 8.4, front: { lit: .3, bay: 3.6 }, solid: false, skin: uprights, spec: fins, hex: 0xe6e8e7, soffit: 0x8f979a, core: null });
  const lo = groundSpan(R)[0] - 2; a.mass([[11008, 18150], [11091, 18150], [11106, 18190], [11008, 18186]], lo, top + 1.2, 0x7d868b);
  const wing = office(a, W, { base, lobby: 5.4, floors: 3, h: 3.8, back: .8, skin: uprights, spec: { ...fins, bay: 2.4 }, hex: 0xe6e8e7, core: null }); a.slab(offset(W, -.8), wing + .1, 0x8a5a44);
  const r = [[11010, 18152], [11092, 18152], [11101, 18186], [11010, 18184]], block = part(r, .42, .74, .3, .62);
  a.walls(block, e => { e.quad(a.b, 0, e.len, a.up(top), a.up(top + 4.2), 0, 0xdcdfde); }); a.slab(block, top + 4.2, 0xe6e8e8); a.mass(block, top, top + 4.2, 0xd6d9d8, { wall: 10, open: true });
  machines(a, part(r, .04, .26, .06, .3), top, 3, { size: 5, h: 2.6 }); machines(a, part(r, .1, .4, .38, .55), top, 5, { size: 2.4 });
  a.slab(part(r, .62, .97, .66, .95), top + .1, 0x8a5a44); a.slab(part(r, .8, .95, .08, .6), top + .1, 0x9a6448); a.slab(part(r, .3, .6, .02, .14), top + .1, 0x66794a);
  pergola(a, part(r, .74, .9, .68, .94), top + 2.6, 8, { w: .2, rim: .3, h: .2 });
  beds(a, [[11008, 18186], [11053, 18187]], 0, -3.2, [[.05, .4], [.55, .95]]);
  return { h: high(a, R, top + 1.2) };
} };
