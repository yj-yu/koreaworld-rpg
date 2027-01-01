// The two H shaped offices on Pangyo-ro: the SK Chemicals laboratory ("Eco Lab", no. 310, 9 storeys) and Eco Hub (no. 332, 9 storeys, 41.8 m on the register).
// Two bars with a glass atrium between them: 9 m wide and 39 m high at no. 310. That building follows a photograph from the northeast: smooth pale glass with a dark
// angled frame over a gallery of upright fins and a band of stone, planted terraces at the east end. Its other sides and all walls of Eco Hub are estimates.
import { outline, groundSpan, offset, rect, fin, GLASS, GLOW } from '../../site.mjs';
import { office, uprights, beds, ribbons } from '../../../lib/district/offices.mjs';
import { finned, solar } from '../../../lib/district/facades.mjs';

/** One H plan: ring, its three boxes for collision, and which edges belong to the atrium. */
function pair(a, ring, parts, atrium, spec) {
  const top = office(a, ring, { back: 1.4, core: null, solid: false, posts: 9, ...spec, skin: (a, e, s) => {
    const box = { y0: s.y0, floors: s.floors, h: s.h };
    if (atrium.includes(s.i)) return finned(a, e, { ...box, bay: 2, band: .22, wall: 0xb9c2c4, glass: 0x7d979d, glow: 0x857a62, lit: .3, proud: .1, fins: false });
    spec.skin(a, e, box);
  } });
  const lo = groundSpan(ring)[0] - 2; for (const p of parts) a.mass(p, lo, top + 1.2, spec.far);
  return top;
}
const lab = outline('SK 케미컬'), hub = outline([11684.8, 18165]);
const STONE = 0xc2c4c4;
/** Smooth glass over a band of stone. Street front: with the gallery and the dark frame. */
function smooth(a, e, { y0, floors, h, street = false }) {
  const lo = a.up(y0), hi = lo + floors * h, g = street ? lo + 2.4 : lo + 2 * h, from = street ? g + h : g, n = Math.round(e.len / 3.2), w = e.len / n;
  e.quad(a.b, 0, e.len, lo, g, .1, STONE); e.quad(a.b, 0, e.len, from, hi + 2.2, 0, 0x8c9fa8, GLASS); e.quad(a.b, 0, e.len, hi - .1, hi + .1, .05, 0x9aa7ad);
  if (street) {
    e.quad(a.b, 0, e.len, g, from, -.8, 0x5c7075, GLASS); e.quad(a.b, .2, e.len - .2, g + 2.6, from - .5, -.77, 0x958a6c, GLOW);
    for (let c = 0; c <= n * 2; c++) { const s = Math.min(e.len, c * w / 2); (c % 2 ? a.d : a.b).pushQuad(0, e.p(s, g, -.7), e.p(s, from, -.7), e.p(s, from, .05), e.p(s, g, .05), 0xd3d6d6, [e.dx, 0, e.dz]); }
    fin(a.b, e, 0, e.len, from - .25, from + .1, -.8, .12, 0xb9c0c2);
  }
  for (let y = from + h; y < hi - 1; y += h) { e.quad(a.b, 0, e.len, y - .07, y + .07, .04, 0xb7c2c6); for (let c = 0; c < n; c++) if (a.rnd() < .25) e.quad(a.b, c * w + .1, (c + 1) * w - .1, y - h + 1.2, y - .4, .03, 0x7d8a8d, GLOW); }
  for (let c = 1; c < n; c++) e.quad(c % 2 ? a.d : a.b, c * w - .04, c * w + .04, from, hi + 2.2, .05, 0xaab7bc);
  if (street) { const F = 0x4d5960, L = e.len; fin(a.b, e, L * .5, L - .1, hi - h - .3, hi - h + .3, 0, .9, F); fin(a.b, e, L * .28, L * .8, hi - 2.4 * h, hi - 2.4 * h + .4, 0, .5, F); fin(a.b, e, L - 1, L - .1, from, hi - h + .3, 0, .9, F); }
}
/** Open end of the street bar: deep planted terraces between round columns, two floors to a terrace. */
function terraces(a, e, { y0, floors, h }) {
  const lo = a.up(y0), hi = lo + floors * h; e.quad(a.b, 0, e.len, lo, lo + 2.4, .1, STONE); e.quad(a.b, 0, e.len, lo + 2.4, hi, -.6, 0x61757b, GLASS);
  for (let f = 1; f <= floors; f++) { const y = lo + f * h; fin(a.b, e, 0, e.len, y - .3, f % 2 ? y + .9 : y + .25, -.6, .7, 0xc9cdce); if (f % 2 && f < floors) { fin(a.d, e, 1, e.len - 1, y + .9, y + 1.5, -.3, .5, 0x647a4b); e.quad(a.b, .3, e.len - .3, y + 2.4, y + h - .6, -.55, 0x958a6c, GLOW); } }
  for (const s of [.8, e.len / 2, e.len - .8]) fin(a.b, e, s - .35, s + .35, lo + 2.4, hi, -.6, .35, 0xd3d6d6);
}
export const chemicals = { lot: offset(lab, 4), build(a) {
  const top = pair(a, lab, [rect(11502.1, 11582.1, 18140, 18161.3), rect(11533.8, 11573.4, 18161.3, 18171), rect(11518, 11596.1, 18171, 18191.7)], [2, 3, 4, 8, 9, 10], { floors: 8, h: 4.35, lobby: 5.4, hex: 0xb4c0c4, far: 0x92a3ab, front: { lit: .75, glow: 0x958a6c },
    skin: (a, e, s) => { const p = e.p(e.len / 2, 0), x = p[0] + a.X, z = p[2] + a.Z; if (z < 18141) smooth(a, e, { ...s, street: true }); else if (z < 18160 && x > 11580) terraces(a, e, s); else smooth(a, e, s); } });
  // Atrium roof with its louvres, a planted roof on the north bar and solar panels on the south one.
  const glass = rect(11534.5, 11572.7, 18162, 18170.2);
  a.slab(glass, top + 1.1, 0x7f979f); a.cap(glass, top, top + 1.1);
  for (let x = 11537; x < 11572; x += 3) a.slab(rect(x, x + .5, 18161.6, 18170.6), top + 1.18, 0xd3d8d8);
  a.slab(rect(11506, 11550, 18144, 18157), top + .12, 0x66794a); roofBox(a, rect(11556, 11576, 18146, 18156), top); roofBox(a, rect(11524, 11540, 18176, 18186), top);
  solar(a, [11546, 18176], [11590, 18176], top, { rows: 3 });
  beds(a, lab, 0, 3, [[.08, .4], [.6, .92]]);
  return { h: top + 1.2 - groundSpan(lab)[1] };
} };
export const ecoHub = { lot: offset(hub, 4), build(a) {
  const top = pair(a, hub, [rect(11648.2, 11720.7, 18140.4, 18160.6), rect(11653.8, 11718.8, 18160.6, 18170.6), rect(11648.4, 11720.8, 18170.6, 18189.6)], [2, 8], { floors: 8, h: 4.35, lobby: 5.6, hex: 0xd5d7d4, far: 0x8a9699, front: { lit: .5 },
    skin: (a, e, s) => e.len > 30 ? uprights(a, e, { ...s, bay: 2.9, post: .34, out: .42, group: 1, band: .7, wall: 0xdcdeda, glass: 0x5f7178 }) : ribbons(a, e, { ...s, band: 1.5, wall: 0xd5d7d4, glass: 0x5f7178, out: .25 }) });
  a.slab(rect(11652, 11690, 18144, 18157), top + .12, 0x66794a); a.slab(rect(11652, 11672, 18174, 18186), top + .12, 0x66794a); roofBox(a, rect(11694, 11716, 18145, 18156), top);
  solar(a, [11664, 18160.5], [11704, 18160.5], top, { rows: 3 }); // panels over the atrium, seen from the air
  beds(a, hub, 0, 3, [[.08, .4], [.6, .92]]);
  return { h: top + 1.2 - groundSpan(hub)[1] };
} };
export function roofBox(a, ring, y, h = 3.8, hex = 0xb3b8b9) {
  a.walls(ring, e => { e.quad(a.b, 0, e.len, a.up(y), a.up(y + h), 0, hex); for (let i = 1; i < 6; i++) e.quad(a.d, 0, e.len, a.up(y + h * i / 6), a.up(y + h * i / 6) + .06, .02, 0x868b8d); });
  a.slab(ring, y + h, 0x8f918e); a.mass(ring, y, y + h, hex, { wall: 10, open: true });
}
