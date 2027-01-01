// The other buildings on the south side of Pangyo-ro. Outlines and storeys are mapped (OpenStreetMap); the storeys of the venture tower are published too.
// Mirae Asset Venture Tower (smooth blue glass, tall white fins and a tilted porch on the south side) and Yura (white bands, blue glass bands) follow photographs. The walls of M Tower and KTNET (no. 338) are estimates.
import { outline, groundSpan, offset, rect, parapet, fin } from '../../site.mjs';
import { office, ribbons, uprights, punched, beds } from '../../../lib/district/offices.mjs';
import { finned } from '../../../lib/district/facades.mjs';
import { roofBox } from './sk.mjs';

const high = (ring, top) => top + 1.2 - groundSpan(ring)[1];

// Five storeys of shops and offices with three storeys of flats round a court on top.
const base = rect(11343.6, 11389.3, 18148.3, 18194.3), wing = [rect(11343.6, 11389.3, 18154.5, 18166), rect(11343.6, 11356.6, 18166, 18181.3), rect(11343.6, 11389.3, 18181.3, 18191.1)];
const court = [[11389.3, 18154.5], [11343.6, 18154.5], [11343.6, 18191.1], [11389.3, 18191.1], [11389.3, 18181.3], [11356.6, 18181.3], [11356.6, 18166], [11389.3, 18166]];
export const mTower = { lot: offset(base, 2.4), build(a) {
  const y = office(a, base, { floors: 4, h: 3.8, lobby: 5, back: .6, skin: ribbons, spec: { band: 1.15, wall: 0xd2cdc1, glass: 0x59666a, out: .25, bay: 3.6, pier: .5 }, hex: 0xd2cdc1, core: null, front: { lit: .8, glow: 0x8a7c60 }, far: 0xa79f92 });
  const h = 3.3, top = y + 3 * h;
  a.walls(court, e => punched(a, e, { y0: y, floors: 3, h, bay: 3.2, win: .6, wall: 0xdedad0, glass: 0x5a666b, lit: .3 })); parapet(a.b, a.ring(court), a.up(top), 1.1, 0xdedad0, 0x9b9a94);
  for (const r of wing) a.mass(r, y, top + 1.1, 0xb8b1a5, { open: true });
  a.slab(rect(11360, 11386, 18168, 18179.5), y + .12, 0x66794a); roofBox(a, rect(11345.6, 11354.6, 18169, 18179), top, 3.2, 0xc9c2b5);
  return { h: high(base, top) };
} };

const venture = outline('미래에셋벤처타워');
export const mirae = { lot: offset(venture, 2.2), build(a) {
  // Fins on the south front are in the photograph, those on the north front assumed.
  const skin = (a, e, s) => { const flat = Math.abs(e.dz) > .5; finned(a, e, { ...s, bay: 3, band: .14, wall: 0xa9b9c2, dark: 0x93a9b6, glass: 0x7596aa, proud: .06, lit: .1 });
    if (!flat && e.len > 20) for (let c = 0; c <= 14; c++) { const k = .25 + c * (e.len - .5) / 14; fin(a.b, e, k - .2, k + .2, a.up(s.y0) - 5, a.up(s.y0 + s.floors * s.h) + 1.2, 0, .75, 0xe4e7e7); } };
  // The plan has a 1.5 m step in its east wall: one box for collision is close enough.
  const top = office(a, venture, { floors: 9, h: 4.45, lobby: 5.6, back: .5, solid: false, skin, spec: { wall: 0xc3cacd }, hex: 0xc3cacd, core: null }); roofBox(a, rect(11399, 11415, 18158, 18178), top);
  a.mass(rect(11392, 11422.6, 18142, 18191.1), groundSpan(venture)[0] - 2, top + 1.2, 0x7c97a6); beds(a, venture, 5, 2.4, [[.1, .42]]);
  // Porch at the southeast corner: a thin roof tilted up toward the corner on one trestle.
  const G = groundSpan(venture)[1], pt = (x, z, y) => { const [u, v] = a.at([x, z]); return [u, a.up(y), v]; }, WHITE = 0xdfe2e2;
  for (const [d, k] of [[0, 1], [-.35, -1]]) a.b.pushQuad(0, pt(11411, 18190.5, G + 4 + d), pt(11411, 18196.5, G + 4.4 + d), pt(11425, 18197.5, G + 6.4 + d), pt(11425, 18190.5, G + 5.6 + d), WHITE, [0, k, 0]);
  a.b.pushQuad(0, pt(11411, 18196.5, G + 4.05), pt(11411, 18196.5, G + 4.4), pt(11425, 18197.5, G + 6.4), pt(11425, 18197.5, G + 6.05), WHITE, [0, 0, 1]);
  a.b.pushQuad(0, pt(11425, 18197.5, G + 6.05), pt(11425, 18197.5, G + 6.4), pt(11425, 18190.5, G + 5.6), pt(11425, 18190.5, G + 5.25), WHITE, [1, 0, 0]);
  for (const x of [11420.4, 11423]) { const r = rect(x, x + .35, 18195.4, 18195.75); a.walls(r, e => e.quad(a.b, 0, e.len, a.up(G - 2), a.up(G + 5.6), 0, WHITE)); }
  return { h: high(venture, top) };
} };

const tower = rect(11459.1, 11493, 18145, 18179.6), annex = rect(11459.2, 11493.1, 18179.6, 18188.9);
export const yura = { lot: offset(rect(11459.1, 11493.1, 18145, 18188.9), 4), build(a) {
  const top = office(a, tower, { floors: 8, h: 4.6, lobby: 6, back: 1.8, skin: ribbons, spec: { band: 2, wall: 0xdfe3e3, line: 0xb4bcbe, glass: 0x5a7d92, out: .3, bay: 2.8 }, hex: 0xdfe3e3, core: [.42, .4], far: 0xa9b8c0 });
  const y = office(a, annex, { floors: 3, h: 4.6, lobby: 5, back: .4, skin: ribbons, spec: { band: 2, wall: 0xcdd3d4, glass: 0x5a7d92, out: .2, bay: 2.8 }, hex: 0xcdd3d4, core: null, far: 0xa9b8c0 });
  a.slab(rect(11462, 11490, 18181.5, 18187), y + .12, 0x66794a); beds(a, tower, 0, 3, [[.06, .36], [.64, .94]]);
  return { h: high(tower, top) };
} };

const trade = rect(11761.3, 11799.1, 18138.7, 18182.8);
export const ktnet = { lot: offset(trade, 4), build(a) {
  const top = office(a, trade, { floors: 8, h: 4.35, lobby: 6, back: 2.2, skin: uprights, spec: { bay: 4.2, post: .9, out: .35, group: 2, band: .8, wall: 0xc4beb2, glass: 0x586569 }, hex: 0xc4beb2, core: [.45, .4], far: 0x9b978e });
  beds(a, trade, 0, 3, [[.06, .38], [.62, .94]]);
  return { h: high(trade, top) };
} };
