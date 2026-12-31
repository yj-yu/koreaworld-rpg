// NS Home Shopping annex: a car park of 6 mapped storeys with parking and a lawn on its roof, and a taller white-roofed block at its south end.
// Outlines are mapped (OpenStreetMap, ODbL). The two parts, the car deck and the slanting screen in the east follow an aerial picture; the height of the south block is
// worked out from its shadow there (about 21 m above the car deck) and is an estimate. No photograph of the walls was found: they are estimates too.
import { fin, GLASS } from '../../site.mjs';
import { office, ribbons, uprights, roof } from '../../../lib/district/offices.mjs';
import { shopfront } from '../../../lib/district/facades.mjs';
import { box, part, block, machines, patch, offset, high, clear, LAWN, BRICK } from './parts.mjs';

export const annex = { lot: [[10928, 18388], [10971, 18385], [10971, 18480], [10929, 18482]], build(a) {
  const P = [[10930, 18394], [10967, 18390], [10967, 18445], [10931, 18445]], T = [[10931, 18444.8], [10961, 18444.8], [10961, 18476], [10931, 18477.6]], base = 42.2, lo = 38, top = base + 24;
  // Car park: open storeys between pale bands, a glazed ground floor.
  a.walls(offset(P, -.8), e => shopfront(a, e, { low: lo, top: base + 5, bay: 3.4, lit: .4 }));
  a.walls(P, (e, i) => {
    if (i === 2) return;
    a.lip(e, top, top + 1, -.5, .1);
    const h = 19 / 5, dark = 0x3a4247; e.quad(a.b, 0, e.len, a.up(base + 5), a.up(top), -.5, dark); for (let f = 0; f <= 5; f++) fin(a.b, e, 0, e.len, a.up(base + 5 + f * h) - (f ? .3 : 0), a.up(base + 5 + f * h) + (f < 5 ? 1.1 : 1), -.5, .1, 0xd3d6d5); const n = Math.round(e.len / 1.2); for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .06, c * e.len / n); fin(c % 3 ? a.d : a.b, e, s, s + .1, a.up(base + 5), a.up(top), .1, .3, 0xb9bfc0); }
  });
  roof(a, P, top, { hex: 0xd3d6d5, floor: 0xc9cac6, h: 1 }); a.slab(P, base + 5, 0x9a9f9f, { down: true }); a.mass(P, lo, top + 1, 0x9aa09f);
  patch(a, box(10943, 10956, 18406, 18443), top, LAWN); patch(a, box(10961, 10966, 18396, 18443), top, 0x7a6a50); patch(a, box(10932.5, 10937, 18412, 18444), top, BRICK);
  for (let i = 0; i < 9; i++) for (const x of [10938, 10957]) a.b.pushQuad(0, ...[[0, 0], [2.6, 0], [2.6, .1], [0, .1]].map(([u, v]) => { const [p, q] = a.at([x + u, 18409 + i * 3.4 + v]); return [p, a.up(top + .06), q]; }), 0xf0f0ec, [0, 1, 0]);
  // South block.
  const t = office(a, T, { base, lobby: 6, floors: 9, h: 4.4, back: 1.6, posts: 8, front: { lit: .3, bay: 3.6 }, skin: (a, e, o) => { if (o.i === 1) clear(a, e, { ...o, glass: 0x47626e, strip: 0x35495a, bay: 1.8 }); else ribbons(a, e, { ...o, band: 1.5, out: .3, wall: 0xdfe1e0, glass: 0x455b66, lit: .07, pier: .8 }); }, hex: 0xe3e5e4, core: null });
  patch(a, part(T, .02, .64, .03, .97), t, 0xeceeed); block(a, part(T, .66, .97, .3, .75), t, 3, 0xcfd3d3, 0xd9dcdc); machines(a, part(T, .25, .55, .45, .55), t, 3, { size: 2.6, h: 1.1, hex: 0x59605f });
  // Slanting screen beside the south block, lower halls behind it.
  const S = [[10961, 18445], [10967, 18445], [10967, 18474], [10961, 18474]]; a.walls(S, (e, i) => { if (i === 1) uprights(a, e, { y0: base, floors: 3, h: 4.6, bay: 1.6, post: .16, out: .35, group: 0, wall: 0xdfe1e0, glass: 0x506872, lit: .1 }); else e.quad(a.b, 0, e.len, a.up(lo), a.up(base + 13.8), 0, 0x506872, GLASS); }); a.walls([S[0], [10967, 18445], [10967, 18474], S[3]], (e, i) => i === 1 && e.quad(a.b, 0, e.len, a.up(lo), a.up(base), 0, 0xb4b5b0));
  a.slab(S, base + 13.8, 0xc9cac6); a.mass(S, lo, base + 13.8, 0x8b989d);
  return { h: high(a, T, t + 1.2) };
} };
