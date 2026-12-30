// Former College of Liberal Arts and Sciences of Jeonbuk National University, Jeonju: a front of 104 m in white and brick red bands
// that steps up from two storeys to three, a tower of pierced blocks in the middle and a canopy on Y shaped supports.
import { addBox, bar, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { dome, lathe } from '../../../lib/modern-kit.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { deepDoor, landing } from '../schools-east/parts-fronts.mjs';
import { gable, hip } from '../schools-west/parts-roofs.mjs';
import { banded, belts, piers, slab, spread } from '../schools-west/parts-walls.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { crossSlab, screen, ySupport } from './parts-screens.mjs';

const b = start(1957), k = kitOf(b), WHITE = 0xd9d5c8, RED = 0xa9584d, BASE = 0x7e3e36, FRAME = 0x4a4744, ROOF = { hex: 0xcfd4b2, step: 1.9, rib: .06, amount: .06 }, EDGE = 0x5a524b;
const X = 52.2, XP = 39.7, XC = 20.2, XT = 4.3, ZP = 8.2, Z0 = -5.7, Z1 = 7, ZT = 8.1;
const STOREY = 3.45, SILL = 1.25, HEAD = 3.2, EAVE = n => STOREY * (n - 1) + 3.65;

/** One stretch of wall: dark base, white bands that hold the windows, red bands between them, white ledges at every change. */
function stretch(f, u0, u1, floors, n, { w = .98, bays = 1, lit = .15, skip = () => false } = {}) {
  const U = spread(u0 + .25, u1 - .25, n), top = EAVE(floors);
  banded(b, f, u0, u1, -3.4, SILL - .1, [], { hex: BASE, row: 2.4, run: 5 });
  for (let i = 0; i < floors; i++) {
    const y = i * STOREY, open = U.filter(u => !skip(u, i)).map(u => ({ u, y: y + SILL, w, h: HEAD - SILL, cols: 2, rows: 1, meet: .68, frame: FRAME, depth: .22, lit }));
    banded(b, f, u0, u1, y + SILL - .1, i < floors - 1 ? y + HEAD + .16 : top, open, { hex: WHITE, row: 3, run: 14, amount: .03 });
    slab(b, f, u0, u1, y + SILL - .16, y + SILL, .1, shade(WHITE, 1.05));
    if (i < floors - 1) { belts(b, f, u0, u1, shade(WHITE, 1.02), [[y + HEAD + .08, .14, .1]]); banded(b, f, u0, u1, y + HEAD + .16, y + STOREY + SILL - .1, [], { hex: RED, row: .6, run: 3.4, amount: .06 }); }
  }
  piers(b, f, Array.from({ length: bays + 1 }, (_, i) => u0 + .2 + (u1 - u0 - .4) * i / bays), .36, 0, top - .02, .09, WHITE, { amount: .02 });
}

const at = (side, dist, cx = 0) => wallFrame(side, dist, cx, 0);
for (const s of [-1, 1]) {
  const [pa, pb] = s < 0 ? [-X, -XP] : [XP, X], [wa, wb] = s < 0 ? [-XP, -XC] : [XC, XP], [ca, cb] = s < 0 ? [-XC, -XT] : [XT, XC];
  stretch(at('front', ZP), pa, pb, 2, 5); stretch(at('front', Z1), wa, wb, 2, 10, { bays: 3 }); stretch(at('front', Z1), ca, cb, 3, 8, { bays: 2 });
  // Rear: wider windows at a slower beat, not photographed.
  stretch(at('back', ZP), -pb, -pa, 2, 4, { w: 1.5 }); stretch(at('back', -Z0), -wb, -wa, 2, 6, { w: 1.7, bays: 2 });
  stretch(at('back', -Z0), s < 0 ? XT : -XC, s < 0 ? XC : -8.7, 3, s < 0 ? 5 : 4, { w: 1.7 });
  const out = at(s < 0 ? 'left' : 'right', X), inn = d => at(s < 0 ? 'right' : 'left', d, 0);
  stretch(out, -ZP, ZP, 2, 6, { w: 1.1 });
  // Short returns of the end blocks, and the third storey of the middle seen over the wings.
  for (const [z0, z1] of [[Z1, ZP], [-ZP, Z0]]) { const g = inn(-XP), [u0, u1] = s < 0 ? [-z1, -z0] : [z0, z1]; banded(b, g, u0, u1, -3.4, SILL, [], { hex: BASE, row: 2.4, run: 9 }); panel(b, g, u0, u1, SILL, EAVE(2), 0, shade(WHITE, .97)); }
  const side = at(s < 0 ? 'left' : 'right', XC), [v0, v1] = s < 0 ? [Z0, Z1] : [-Z1, -Z0];
  banded(b, side, v0, v1, EAVE(2) - .3, EAVE(3), spread(v0, v1, 4).map(u => ({ u, y: 2 * STOREY + SILL + .35, w: 1, h: 1.6, cols: 2, rows: 1, frame: FRAME })), { hex: WHITE, row: 3, run: 9, amount: .03 });

  const cx = s * (X + XP) / 2, half = (X - XP) / 2;
  hip(b, cx - half, cx + half, -ZP, ZP, EAVE(2) + .24, 1.95, { ...ROOF, over: .55, fascia: .22, fasciaHex: EDGE });
  gable(b, s < 0 ? -XP - 6 : XC, s < 0 ? -XC : XP + 6, (Z0 + Z1) / 2, (Z1 - Z0) / 2, EAVE(2) + .1, EAVE(2) + 1.8, { ...ROOF, over: .55, end: 0, edge: EDGE });
  for (const u of [XC + .5, XP - .5]) downpipe(b, at('front', Z1), s * u, .1, EAVE(2) - .5, 0x8d8a84);
  downpipe(b, at('front', Z1), s * (XT + .55), .1, EAVE(3) - .5, 0x8d8a84);
}
hip(b, -XC, XC, Z0, Z1, EAVE(3) + .24, 1.9, { ...ROOF, over: .6, fascia: .22, fasciaHex: EDGE });

// Tower of the entrance: four white piers, three fields of pierced blocks, and a ground floor of dark stone set back behind them.
{
  const f = at('front', ZT), top = 13.1, low = 4.35, P = [[-XT, -3.62], [-1.92, -1.5], [1.5, 1.92], [3.62, XT]];
  for (const s of [-1, 1]) { panel(b, at(s < 0 ? 'left' : 'right', XT), s < 0 ? Z1 - 7 : -ZT, s < 0 ? ZT : 7 - Z1, 0, top, 0, shade(WHITE, .95)); panel(b, at(s < 0 ? 'left' : 'right', XT), s < 0 ? 0 : -ZT, s < 0 ? ZT : 0, EAVE(3) - .4, top, 0, shade(WHITE, .95)); }
  panel(b, at('back', 0), -XT, XT, EAVE(3), top, 0, shade(WHITE, .92)); addBox(b, -XT - .06, XT + .06, top, top + .16, -.06, ZT + .1, shade(WHITE, .9), 0, { bottom: true });
  P.forEach(([u0, u1], i) => bar(b, f, u0, u1, i % 3 ? low - .4 : -3, top - (i % 3 ? .55 : 0), -.35, i % 3 ? .04 : .1, WHITE));
  bar(b, f, -3.62, 3.62, top - .55, top, -.3, .1, WHITE); bar(b, f, -3.62, 3.62, low - .4, low, -.35, .02, shade(WHITE, .96));
  for (let i = 0; i < 3; i++) screen(b, f, P[i][1], P[i + 1][0], low, top - .55, { d: -.3 });
  // Entrance: glazed doors between slabs of dark stone, small windows above a balustrade of the same blocks on both sides.
  const g = at('front', Z1 + .1), stone = 0x4d4a48; panel(b, g, -3.62, 3.62, 0, low, -.02, shade(stone, .85));
  for (const s of [-1, 1]) {
    const [a, c] = s < 0 ? [-3.62, -2.15] : [2.15, 3.62]; bar(b, g, s < 0 ? -2.15 : 1.75, s < 0 ? -1.75 : 2.15, .45, low - .4, 0, .8, stone);
    panel(b, g, a + .25, c - .25, 1.7, 3.6, .02, 0x46545c, 1); panel(b, g, (a + c) / 2 - .03, (a + c) / 2 + .03, 1.7, 3.6, .04, FRAME);
    const q = at('front', ZT - .1); screen(b, q, a, c, .55, 1.35, { row: .8, slot: [.1, .52] }); bar(b, q, a, c, 1.35, 1.47, -.2, .05, WHITE); bar(b, q, a, c, .3, .55, -.2, .04, WHITE);
  }
  deepDoor(b, at('front', Z1 + .5), 0, .45, 3.5, 3.2, { depth: .38, wall: stone, leaves: 4, top: .7, frame: 0x8f9290, open: 1 });
}
// Canopy: a thick slab whose underside rises towards its edges, on two supports that stand on granite blocks.
{
  const W = 5.1, D = 14.4, y0 = 3.75, y1 = 4.35, zs = 11.7, stone = 0x9b9892;
  crossSlab(b, -W, W, [[ZT - .3, y0], [zs, y0], [D, y0 + .22], [D, y1], [ZT - .3, y1]], WHITE, { edge: shade(WHITE, .93) });
  for (const s of [-1, 1]) { ySupport(b, s * 3.55, zs, .45, y0 + .02, { hex: WHITE }); addBox(b, s * 3.55 - .55, s * 3.55 + .55, -2.5, .95, zs - .55, zs + 1.5, stone); panel(b, wallFrame('front', zs + 1.51), s * 3.55 - .4, s * 3.55 + .4, .3, .75, 0, 0x7d7a75); }
  landing(b, 0, 6, ZT - 1.1, 5.2, .45, 0xa79f92, { n: 2, tread: .38 }); addBox(b, -4.3, 4.3, -2.5, .449, ZT - .2, 12.2, 0xa79f92);
  // Ramp for wheelchairs on the left, falling along the front.
  b.pushQuad(0, [-10.4, .02, 11.2], [-4.3, .45, 11.2], [-4.3, .45, 9.4], [-10.4, .02, 9.4], 0xa9a398); b.pushQuad(0, [-10.4, -1, 11.2], [-4.3, -1, 11.2], [-4.3, .45, 11.2], [-10.4, .02, 11.2], 0x938d82); b.pushQuad(0, [-4.3, -1, 9.4], [-10.4, -1, 9.4], [-10.4, .02, 9.4], [-4.3, .45, 9.4], 0x938d82);
}
// Stair hall behind, as mapped, with the round water tank seen above the ridge from the air.
{
  const f = at('back', 9.8), y1 = 12.2; banded(b, f, -8.7, 3.7, -3.4, y1, [2, 5.4, 8.8].flatMap(y => [-6, -2.5, 1].map(u => ({ u, y, w: 1.6, h: 1.5, cols: 2, rows: 1, frame: FRAME }))), { hex: WHITE, row: 3, run: 6, amount: .04 });
  for (const [side, d, u0, u1] of [['left', 3.7, -9.8, 0], ['right', 8.7, 0, 9.8]]) panel(b, at(side, d), u0, u1, -3.4, y1, 0, shade(WHITE, .95));
  panel(b, at('front', 0), -3.7, 8.7, EAVE(3), y1, 0, WHITE); addBox(b, -3.9, 8.9, y1, y1 + .2, -10, .2, 0xb9b6aa, 0, { bottom: true });
  lathe(b, 0, -4.4, [[1.5, y1 + .2], [1.7, y1 + 1.1], ...dome(1.7, 1.2, y1 + 1.1, 3).slice(1)], '#ded594', { sides: 12 });
}
// Dwarf hedge, a few pines and air of a lived in campus: shrubs along both wings.
for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) shrub(k, s * (12.5 + i * 3), 8.6 + (i % 2) * .3, .8, { h: .55, seed: i + 5, sub: 0, hex: i % 3 ? '#54703a' : '#6b7f45' }); cloudPine(k, s * 24, 10.6, 3.6, { seed: 3 + s }); }

await publish(b, {
  id: 'jeonju-jbnu-humanities-hall', record: '79-0007660000000-35', name: '전북대학교 구 문리과대학', en: 'Former College of Liberal Arts and Sciences, Jeonbuk National University', gu: '전주', enGu: 'Jeonju',
  ...placeAt([35.846178, 127.126726], 0, [-1.47, -2.58]), ry: .2794,
  footprint: [[-X - .6, -ZP - .6], [-4.3, -ZP - .6], [-4.3, -10.4], [9.3, -10.4], [9.3, -ZP - .6], [X + .6, -ZP - .6], [X + .6, ZP + .9], [10.6, ZP + 1.6], [5.4, 14.6], [-5.4, 14.6], [-10.6, 11.4], [-X - .6, ZP + .9]],
  coll: [[-X, -XP, -ZP, ZP, EAVE(2)], [XP, X, -ZP, ZP, EAVE(2)], [-XP, XP, Z0, Z1, EAVE(2)], [-XC, XC, Z0, Z1, EAVE(3)], [-3.7, 8.7, -9.8, Z0, 12.2], [-XT, XT, Z1, ZT - .2, 13], [-4.3, 4.3, ZT - .2, 12.2, .45], [-4.1, -3, 11.15, 13.2, .95], [3, 4.1, 11.15, 13.2, .95]],
  documented: 'Modernist teaching building whose porch over the middle entrance, vertical and horizontal lines of the front and bold division into blocks the record singles out, a simplified Gothic given a modern form; surveyed area 1,273 m2.',
  estimated: 'heights, the number of windows, the whole rear and the ends (not photographed), colours of the roof sheets, and the year. The lettering on the screen wall and the window air conditioners are left out.',
});
