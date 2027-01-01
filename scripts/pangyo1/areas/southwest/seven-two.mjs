// Pangyo Seven Venture Valley 2, Pangyo-ro 228beon-gil 17 (lot 633): Midas IT, Elentec and Innowireless, each 10 storeys, 2009. Mapped outlines and storeys (OpenStreetMap, ODbL).
// Silver floor bands before dark glass follow a colour note made from a photograph of Innowireless (data/pangyo-lots.json); the other two are drawn alike, an estimate.
// White service blocks and roof gardens follow an aerial picture. Storey height, the level of the garden between them, its stair and the lights are estimates.
import { groundSpan, addBlob } from '../../site.mjs';
import { office, ribbons } from '../../../lib/district/offices.mjs';
import { shopfront, stairs, rail } from '../../../lib/district/facades.mjs';
import { box, part, block, machines, patch, high, LAWN, BRICK } from './parts.mjs';

const DECK = 48.6, SILVER = { band: 1.25, out: .32, wall: 0xbfc4c6, line: 0x8f979b, glass: 0x34454f, bay: 2.9, lit: .08 };
const tower = (ring, lot, base, roofed, extra) => ({ lot, build(a) {
  const top = office(a, ring, { base, lobby: 5.2, floors: 9, h: 4.4, back: 1.8, posts: 8.4, front: { lit: .3, bay: 3.6 }, skin: ribbons, spec: SILVER, hex: 0xc3c8ca, core: null });
  roofed(a, ring, top); extra?.(a); return { h: high(a, ring, top + 1.2) };
} });
export const midas = tower(box(10870, 10887, 18391, 18428), [[10864, 18383], [10893, 18383], [10893, 18400], [10890, 18400], [10890, 18436], [10876, 18436], [10866, 18412]], 45, (a, r, top) => { block(a, part(r, .04, .96, .75, .97), top, 3.8); patch(a, part(r, .06, .9, .05, .62), top, LAWN); machines(a, part(r, .6, .95, .5, .7), top, 2); }, a => {
  const t = office(a, box(10870, 10887, 18387, 18391.2), { base: 44.4, lobby: 5, floors: 2, h: 3.8, back: .5, skin: ribbons, spec: SILVER, hex: 0xc3c8ca, core: null }); patch(a, box(10871, 10886, 18388, 18390), t, LAWN);
});
export const elentec = tower(box(10904, 10923.6, 18383, 18417), [[10893, 18380], [10927, 18380], [10927, 18420], [10922, 18420], [10922, 18436], [10890, 18436], [10890, 18400], [10893, 18400]], 44, (a, r, top) => { block(a, part(r, .05, .95, .73, .97), top, 3.8); patch(a, part(r, .5, .92, .05, .6), top, LAWN); patch(a, part(r, .05, .45, .05, .28), top, BRICK); machines(a, part(r, .05, .45, .4, .6), top, 3); }, garden);
export const innowireless = tower(box(10880, 10927, 18439, 18466), [[10876, 18436], [10929, 18436], [10929, 18472], [10881, 18472]], 44.5, (a, r, top) => { block(a, part(r, .2, .62, .04, .32), top, 3.8); patch(a, part(r, .04, .92, .4, .78), top, LAWN); patch(a, part(r, .82, .95, .05, .3), top, BRICK); machines(a, part(r, .02, .18, .05, .4), top, 2, { size: 3 }); machines(a, part(r, .05, .72, .86, .96), top, 7, { size: 2, h: .8, hex: 0x5d6360 }); }, a => {
  office(a, box(10889, 10926.8, 18465.8, 18469), { base: 44.2, lobby: 4.4, floors: 1, h: 3.8, back: .3, skin: ribbons, spec: SILVER, hex: 0xc3c8ca, core: null });
});
/** Raised garden in the middle of the lot, one storey up, with a stair from the street in the north. */
function garden(a) {
  const D = [[10889, 18398], [10904.2, 18398], [10904.2, 18417], [10918, 18417], [10918, 18439.2], [10887, 18439.2], [10887, 18408], [10889, 18408]], lo = groundSpan(D)[0] - 2;
  a.slab(D, DECK, 0xb3aca0); for (const r of [box(10887, 10904.2, 18408, 18439.2), box(10889, 10904.2, 18398, 18408), box(10904.2, 10918, 18417, 18439.2)]) { a.floor(r, DECK); a.mass(r, lo, DECK, 0x9a968c); }
  a.walls(D, (e, i) => { if (![0, 3].includes(i)) return; shopfront(a, e, { low: lo, top: DECK + .1, bay: 3, head: .7, wall: 0xc3c8ca }); for (const [s, t] of i ? [[0, e.len]] : [[0, 4.4], [10.8, e.len]]) rail(a, [e.p(s, a.up(DECK), -.2), e.p(t, a.up(DECK), -.2)]); });
  stairs(a, [10896.6, 18387], [10896.6, 18398], a.ground(10896.6, 18387), DECK, 5.6);
  for (const [x, z, w, d] of [[10896, 18418, 7, 10], [10909, 18428, 9, 8], [10893, 18432, 5, 6]]) { patch(a, box(x - w / 2, x + w / 2, z - d / 2, z + d / 2), DECK, 0x6d8050); const [u, v] = a.at([x, z]); for (const [i, j] of [[-.25, .2], [.3, -.25]]) addBlob(a.b, { x: u + w * i, y: a.up(DECK) + .8, z: v + d * j, rx: 1.5, ry: 1.2, rz: 1.4, hex: 0x4f6a3a, sub: 0, seed: Math.round(x + i * 8) }); }
}
