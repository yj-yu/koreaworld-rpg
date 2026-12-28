// Former Suwon City Hall: a long front of cast stone piers below a blind band of squared rubble, a taller glazed pavilion at its
// left end, a wide canopy over the steps, a stair tower behind and deep concrete fins on the right end.
import { addBox, addPolyFrustum, bar, jitter, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { flagpole } from '../../../lib/modern-kit.mjs';
import { clippedJuniper } from '../schools-east/parts-trees.mjs';
import { rockEdge } from '../civic-west/parts-yard.mjs';
import { deepDoor, landing } from '../schools-east/parts-fronts.mjs';
import { rockWall } from '../schools-east/parts-stone.mjs';
import { trims } from '../schools3/parts-masonry.mjs';
import { placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { slab, spread } from '../schools-west/parts-walls.mjs';
import { deepCanopy, flatRoof, light, pierRow, roofLamp } from './parts-colonnade.mjs';

const b = start(1956), CAST = 0xb8ab92, SLAB = 0xc9c3b4, FRAME = 0x33393a, STONE = { hex: 0x98907e, warm: 0xa38c69, tint: .22, amount: .15, rough: 0 };
const X = 21.4, XP = -16.2, XR = 17.4, Z = 5.6, ZP = 9.2, ZR = 8.2, TOP = 9.1, HIGH = 10.15, DEEP = .42;
const at = (side, d) => wallFrame(side, d), front = at('front', Z);
// Rubble wall. Below the ground it goes on as one plain face.
const stone = (f, u0, u1, y0, y1, open = [], o = {}) => { if (y0 < -.6) panel(b, f, u0, u1, y0, -.6, 0, shade(STONE.hex, .8)); rockWall(b, f, u0, u1, Math.max(y0, -.6), y1, open.map(w => ({ cols: 2, rows: 1, meet: .3, frame: FRAME, depth: .28, lit: .15, ...w })), { ...STONE, row: .6, len: 1.35, ...o }); };
const base = (f, u0, u1) => { panel(b, f, u0, u1, -3.6, .35, .04, shade(CAST, .72)); slab(b, f, u0, u1, .35, .5, .08, shade(CAST, .9)); };

// Long front between pavilion and right block: 18 fields, above them the lintel and the blind band.
{
  const u0 = XP + .75, u1 = XR; base(front, XP, u1); stone(front, XP, u0, .5, 7.2, [], { row: .38, len: .5 }); stone(front, XP, u1, 7.42, TOP, [], { row: .42, len: .68 });
  slab(b, front, XP, u1, 7.2, 7.42, .1, SLAB, { under: true });
  const cx = 2, door = c => Math.abs(c - cx) < 3.9;
  pierRow(b, front, u0, u1, .5, 7.2, 18, (i, a, c) => {
    const m = (a + c) / 2; b.pushQuad(0, front(a, 7.2, -DEEP), front(c, 7.2, -DEEP), front(c, 7.2, 0), front(a, 7.2, 0), shade(CAST, .5));
    light(b, front, a, c, 5.05, 7.2, -DEEP, { frame: FRAME, split: [.26], blind: [.72, .5, .74, .4][i % 4] });
    slab(b, front, a, c, 4.93, 5.05, .16, SLAB, { d: -DEEP }); if (door(m)) return;
    stone(front, a, c, 3.95, 4.93, [], { row: .49, len: .6 });
    light(b, front, a, c, 3.42, 3.95, -DEEP, { frame: FRAME }); slab(b, front, a, c, 3.3, 3.42, .3, SLAB, { d: -DEEP, under: true });
    light(b, front, a, c, 1.5, 3.3, -DEEP, { frame: FRAME, split: [.3], blind: i % 3 ? .4 : 0 }); slab(b, front, a, c, 1.38, 1.5, .3, SLAB, { d: -DEEP });
    stone(front, a, c, .5, 1.38, [], { row: .44, len: .6 });
  }, { w: .62, deep: DEEP, hex: CAST, course: 1.35 });
}
// Entrance under the canopy: doors in a cast stone wall, two broad supports that narrow towards the floor, four steps between cheeks.
{
  const cx = 2, w = 8.9, Y = .62, S = shade(CAST, .93), g = at('front', Z + .02);
  for (const [a, c] of [[cx - 4, cx - 1.5], [cx + 1.5, cx + 4]]) panel(b, g, a, c, Y, 4.2, 0, S);
  panel(b, g, cx - 1.5, cx + 1.5, 3.25, 4.2, 0, S); deepDoor(b, g, cx, Y, 3, 2.63, { depth: .5, wall: CAST, leaves: 3, top: .5, frame: 0x8b8f8e });
  for (const s of [-1, 1]) { panel(b, g, cx + s * 2.7 - .45, cx + s * 2.7 + .45, 1.2, 3, .02, 0x46545c, 1); panel(b, g, cx + s * 2.7 - .03, cx + s * 2.7 + .03, 1.2, 3, .04, FRAME); }
  deepCanopy(b, front, cx - w / 2, cx + w / 2, 4.15, 4.95, 5.3, { hex: SLAB, drop: .55 });
  for (const s of [-1, 1]) addPolyFrustum(b, { cx: cx + s * 2.95, cz: Z + 3.7, y0: Y, y1: 3.75, r0: .62, r1: .86, sides: 4, rotation: Math.PI / 4, hex: CAST, course: 1.35 });
  landing(b, cx, 7.4, Z, 4.7, Y, 0xb4aea2, { n: 4, tread: .36 });
  for (const s of [-1, 1]) { const x = cx + s * 4.05; addBox(b, x - .32, x + .32, -3, 1.05, Z + 3.4, Z + 6.2, shade(CAST, 1.04)); addBox(b, x - .36, x + .36, 1.05, 1.15, Z + 3.36, Z + 6.24, SLAB, 0, { bottom: true }); }
}
// Pavilion: stone cheeks round four tall lights that run through both storeys, a small canopy over its own door.
{
  const f = at('front', ZP), a = -X, c = XP, u0 = a + .72, u1 = c - .78, y0 = .5, y1 = 9;
  base(f, a, c); stone(f, a, u0, y0, HIGH, [], { row: .36, len: .42 }); stone(f, u1, c, y0, HIGH, [], { row: .36, len: .42 }); stone(f, u0, u1, y1, HIGH, [], { row: .36, len: .5 });
  pierRow(b, f, u0, u1, y0, y1, 4, (i, p, q) => {
    light(b, f, p, q, 5.55, y1, -.3, { frame: FRAME, split: [.36, .74], blind: .26 }); panel(b, f, p, q, 4.35, 5.55, -.3, jitter(b, 0x5d8a80, .06), 1);
    light(b, f, p, q, i % 3 ? 2.9 : y0, 4.35, -.3, { frame: FRAME, split: [.5], blind: .2 });
  }, { w: .17, deep: .3, hex: SLAB, course: 9 });
  const m = (u0 + u1) / 2; panel(b, f, m - .9, m + .9, y0, 2.7, -.2, 0x23282a, 1); for (const s of [-.9, 0, .9]) bar(b, f, m + s - .05, m + s + .05, y0, 2.7, -.2, -.1, FRAME);
  bar(b, f, m - 1.35, m + 1.35, 2.7, 2.95, -.1, .95, SLAB); landing(b, m, 2.6, ZP, 1.1, y0 - .02, 0xb4aea2, { n: 2 });
  const side = at('right', XP); stone(side, -ZP, -Z, -3.6, HIGH, [{ u: -7.6, y: 5.3, w: .7, h: 1.6, cols: 1 }], {}); stone(side, -Z, Z, TOP, HIGH, []);
  stone(at('left', X), -Z, ZP, -3.6, HIGH, [-3.4, -1, 1.4, 3.8].flatMap(u => [1.5, 5.1].map(y => ({ u, y, w: 1.2, h: 1.9 }))));
  stone(at('back', Z), -XP, X, -3.6, HIGH, [1.5, 5.1].map(y => ({ u: 18.8, y, w: 1.5, h: 1.9 })));
  flatRoof(b, a, c, -Z, ZP, HIGH, { hex: SLAB });
}
// Right block: blank rubble to the street, and on its end four concrete fins that stand in a recess two storeys high.
{
  const f = at('front', ZR), side = at('right', X), u0 = -5.6, u1 = -.2, y1 = 8.05;
  base(f, XR, X); stone(f, XR, X, .5, TOP, [{ u: 19.4, y: 5.05, w: 1.1, h: 2.1 }]); stone(at('left', -XR), Z, ZR, -3.6, TOP, []);
  stone(side, -ZR, u0, -3.6, TOP, []); stone(side, u1, Z, -3.6, TOP, [1.5, 5.1].map(y => ({ u: 3.1, y, w: 1.3, h: 1.9 }))); stone(side, u0, u1, y1, TOP, []);
  panel(b, side, u0, u1, -3.6, y1, -.75, shade(CAST, .8)); b.pushQuad(0, side(u0, y1, -.75), side(u1, y1, -.75), side(u1, y1, .16), side(u0, y1, .16), shade(CAST, .6)); slab(b, side, u0, u1, y1 - .02, y1 + .2, .16, SLAB);
  pierRow(b, side, u0, u1, -3.6, y1, 3, (i, a, c) => { for (const y of [.7, 3.3, 5.7]) { light(b, side, a, c, y, y + 1.75, -.72, { frame: FRAME }); slab(b, side, a, c, y - .16, y, .5, SLAB, { d: -.75, under: true }); } }, { w: .58, deep: .75, hex: CAST, course: .85, out: .16 });
}
// Rear wall with plain windows, and the stair tower with its small paired lights.
{
  const f = at('back', Z), x0 = -4.3, x1 = 2.7, zt = 11.6, H = 11.3, win = (U, w = 1.15) => U.flatMap(u => [1.5, 5.05].map(y => ({ u, y, w, h: 2, cols: 1 })));
  for (const [a, c, n] of [[-X, -x1, 10], [-x0, -XP, 6]]) { const o = win(spread(a + .4, c - .4, n)); stone(f, a, c, -3.6, TOP, o); trims(b, f, o, SLAB, { lintel: .24, sill: .14, lap: .12 }); }
  const g = at('back', zt), duo = (m, list) => list.flatMap(y => [-.62, .62].map(s => ({ u: m + s, y, w: .82, h: y > 8 ? .95 : 1.35, cols: 1, meet: 0 })));
  const o = duo(.8, [1.6, 5, 9.3]); stone(g, -x1, -x0, -3.6, H, o); trims(b, g, o, SLAB, { lintel: .18, sill: .12, lap: .1 });
  for (const [side, d] of [['right', x1], ['left', -x0]]) { const s = side === 'right' ? 1 : -1, p = duo(s * 8.6, [4.2, 8.4]); stone(at(side, d), s > 0 ? Z : -zt, s > 0 ? zt : -Z, -3.6, H, p); trims(b, at(side, d), p, SLAB, { lintel: .18, sill: .12, lap: .1 }); stone(at(side, d), s > 0 ? 3 : -Z, s > 0 ? Z : -3, TOP, H, []); }
  stone(at('front', -3), x0, x1, TOP, H, []); flatRoof(b, x0, x1, -zt, -3, H, { hex: SLAB });
}
flatRoof(b, XP + .57, X, -Z, Z, TOP, { hex: SLAB, over: .5 }); flatRoof(b, XR, X, Z - .1, ZR, TOP + .005, { hex: SLAB });
for (const x of [-7.6, -3, 7, 11.6]) roofLamp(b, x, TOP + .25, Z + .25);

// Clipped junipers in beds edged with field stones beside the steps, three flagpoles.
for (const [x, h, r, s] of [[-4.6, 5, 1.75, 2], [8.6, 4.9, 1.6, 5]]) { clippedJuniper(b, x, 10.4, h, { r, tiers: 4, seed: s, hex: 0x46603a }); rockEdge(b, Array.from({ length: 10 }, (_, i) => [x + 2 * Math.cos(i / 9 * 6.28), 10.4 + 1.5 * Math.sin(i / 9 * 6.28)]), { h: .42, seed: s }); }
clippedJuniper(b, -13.6, 8.4, 3.6, { r: 1.1, tiers: 3, seed: 8, hex: 0x46603a });
[-9.6, -8.1, -6.9].forEach((x, i) => flagpole(b, x, 11.4, i === 1 ? 10.4 : 9.8, null));

await publish(b, {
  id: 'suwon-old-city-hall', record: '79-0005980000000-31', name: '구 수원시청사', en: 'Former Suwon City Hall', gu: '수원', enGu: 'Suwon',
  ...placeAt([37.271791, 127.013525], .497, [-.3, 0]),
  footprint: [[-X - .6, -Z - .6], [-4.9, -Z - .6], [-4.9, -12.2], [3.3, -12.2], [3.3, -Z - .8], [X + .6, -Z - .8], [X + .6, ZR + .6], [10.6, 11.9], [-6.8, 12.2], [-X - .6, 12.2]],
  coll: [[XP, X, -Z, Z, TOP + .26], [-X, XP, -Z, ZP, HIGH + .26], [XR, X, Z, ZR, TOP + .26], [-4.3, 2.7, -11.6, -Z, 11.55], [-1.7, 5.7, Z, Z + 4.7, .62], [-2.4, -1.72, Z + 3.4, Z + 6.2, 1.15], [5.72, 6.4, Z + 3.4, Z + 6.2, 1.15], [-1.6, -.3, 8.7, 9.9, 3.7], [4.3, 5.6, 8.7, 9.9, 3.7]],
  documented: 'Government building from the beginning of Korean modernism after the war, functionalist in character; registered area 662 m2.',
  estimated: 'heights, the number of window fields, the left end, most of the rear, the place of the fins on the right end, and the lawn side. The slogan board on the canopy, the banners, the street wall and the gate posts are left out. The exact year is not in the record.',
});
