// Deokhyeonggwan of Gyeongnam High School, Busan (1956): a round school block of four storeys with a gallery round every floor,
// classrooms like slices of a cake, and a glazed drum over the spiral stair in the middle.
import { addPolyFrustum, addStrut, bar, panel, shade } from '../../../lib/honam-kit.mjs';
import { banded, piers, slab } from '../schools-west/parts-walls.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { arcRail, chord, polar, ringSlab } from './parts-round.mjs';

const b = start(1956), k = kitOf(b), WALL = 0xb3b1a3, EDGE = 0x8f8a7e, FRAME = 0xe3e6e3, ROOF = 0x6fae8c, PIPE = 0x5b5148;
const R = 12.7, OUT = 14.1, H = 3.35, FLOORS = 4, TOP = H * FLOORS, GROUPS = 12, PIER = 5.4, WIN = (360 / GROUPS - PIER) / 3;
const wall = { hex: WALL, row: 1.5, run: 9, amount: .05 };

// Twelve groups of three windows, two to a room. A pier with a rain pipe marks every party wall between the six rooms.
for (let g = 0; g < GROUPS; g++) {
  const a0 = g * 30 - 15 + PIER / 2;
  for (let s = 0; s < FLOORS; s++) {
    const y = s * H, sill = s ? .85 : 1, base = y + (s ? .16 : -.1);
    for (let i = 0; i < 3; i++) {
      const { L, f } = chord(R, a0 + i * WIN, a0 + (i + 1) * WIN), door = i === 2 && (s ? g % 2 === 0 : !g);
      const win = { u: L / 2, y: y + sill, w: L - .16, h: H - sill - .55, cols: 2, rows: 1, frame: FRAME, depth: .14, lit: .1 };
      // The transom bar sits high, the lower lights are divided once more on the ground floor.
      banded(b, f, 0, L, base, y + H - .16, [door ? { ...win, y: base, h: y + H - .55 - base, meet: .74, lit: 0 } : { ...win, meet: .7 }], wall);
      if (!s && !door) panel(b, f, .1, L - .1, y + sill + .72, y + sill + .78, -.1, FRAME);
      if (door) panel(b, f, L / 2 + .06, L - .14, base + .05, base + .8, -.1, shade(WALL, .9));
      else if (!s) slab(b, f, 0, L, y + sill - .09, y + sill, .07, shade(WALL, 1.08));
    }
    const p = chord(R, a0 + 3 * WIN, a0 + 3 * WIN + PIER);
    banded(b, p.f, 0, p.L, base, y + H - .16, [], wall);
    if (g % 2 === 0) { piers(b, p.f, [p.L * .45], .5, base, y + H - .16, .14, WALL); piers(b, p.f, [p.L * .84], .11, base, y + H - .16, .13, PIPE); }
  }
}
for (let s = 1; s < FLOORS; s++) { ringSlab(b, R - .1, OUT, s * H - .16, s * H + .16, EDGE, { topHex: 0x9a968a, under: shade(WALL, .78) }); arcRail(b, OUT - .1, 0, 360, s * H + .16); }

// Roof: a green painted slab that falls to a low kerb, a thin rail at its edge, and the drum with its own disc and lantern.
ringSlab(b, R - .1, OUT + .25, TOP - .16, TOP + .24, EDGE, { under: shade(WALL, .78) });
ringSlab(b, 4.9, OUT + .1, TOP + .2, TOP + .3, ROOF, { rise: .5, under: null, amount: .07 });
arcRail(b, OUT + .05, 0, 360, TOP + .24, { h: .9, bars: 1, both: true });
const DRUM = 5, D0 = TOP + .7, D1 = TOP + 2.95;
for (let i = 0; i < 12; i++) {
  const { L, f } = chord(DRUM, i * 30, i * 30 + 30), w = i % 3 === 2 ? 1.1 : 1.9;
  banded(b, f, 0, L, D0, D1, [{ u: L / 2, y: D0 + .75, w, h: 1.15, cols: w > 1 ? 2 : 1, rows: 1, meet: .68, frame: FRAME, depth: .12, lit: .3 }], wall);
}
ringSlab(b, 4.8, 5.95, D1, D1 + .16, EDGE); ringSlab(b, 0, 5.9, D1 + .16, D1 + .24, 0x74bda2, { rise: .42, amount: .06 });
addPolyFrustum(b, { cx: 0, cz: 0, y0: D1 + .5, y1: D1 + .95, r0: .85, r1: .85, sides: 12, hex: 0xd9dcd6 });
addPolyFrustum(b, { cx: 0, cz: 0, y0: D1 + .95, y1: D1 + 1.25, r0: 1, r1: .1, sides: 12, hex: 0x8fb9a8 });

// Level apron round the foot: retaining wall and railing where the hill falls away, a flight at the side where it does not.
const APRON = 16.1, STAIR = 35;
ringSlab(b, R - .3, APRON, -6.5, 0, 0x8e8a80, { n: 30, topHex: 0x9c978c, under: null }); ringSlab(b, R, R + .35, -.05, .12, shade(WALL, .9), { n: 24, under: null });
arcRail(b, APRON - .15, STAIR + 9, 360 + STAIR - 9, 0, { hex: 0xc6cac9, post: 12, bars: 4, both: true });
{
  const { L, f } = chord(APRON, STAIR - 8, STAIR + 8), n = 7, rise = .17;
  for (let i = 0; i < n; i++) bar(b, f, .3, L - .3, -4, -rise * (i + 1), i * .34 - .2, (i + 1) * .34, shade(0x9f9a8f, i % 2 ? 1.04 : .96));
  for (const u of [.15, L - .15]) { addStrut(b, f(u, 0, 0), f(u, 1, 0), .05, 0xc6cac9); addStrut(b, f(u, 1, 0), f(u, 1 - n * rise, n * .34), .04, 0xc6cac9); addStrut(b, f(u, -n * rise - .6, n * .34), f(u, 1 - n * rise, n * .34), .05, 0xc6cac9); }
}
// The old style lamp beside the walk, and shrubs against the wall.
{
  const [x, , z] = polar(APRON - 1.1, -24), iron = 0x24282c;
  addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: .9, r0: .16, r1: .1, sides: 8, hex: iron }); addStrut(b, [x, .8, z], [x, 3.4, z], .06, iron);
  for (const s of [-1, 1]) addStrut(b, [x, 3.05, z], [x + s * .42, 3.2, z], .035, iron);
  addPolyFrustum(b, { cx: x, cz: z, y0: 3.4, y1: 3.95, r0: .13, r1: .24, sides: 6, hex: 0xd8d6c4, bucket: 2 }); addPolyFrustum(b, { cx: x, cz: z, y0: 3.95, y1: 4.25, r0: .3, r1: .04, sides: 6, hex: iron });
}
for (const a of [-150, -128, 100, 128, 160, 196]) { const [x, , z] = polar(APRON - 1, a); shrub(k, x, z, .75, { seed: a + 200, sub: 0 }); }

const ring = (r, n = 16) => Array.from({ length: n }, (_, i) => { const [x, , z] = polar(r, 360 * i / n); return [x, z]; });
await publish(b, {
  id: 'busan-gyeongnam-round-hall', record: '79-0005680000000-21', name: '부산 경남고등학교 덕형관', en: 'Deokhyeonggwan, Gyeongnam High School, Busan', gu: '부산 서구', enGu: 'Seo-gu, Busan',
  ...placeAt([35.120746, 129.019768], 0, [2.1, .4]), yOff: .9, footprint: ring(APRON + .2),
  coll: [{ pts: ring(R), h: TOP + .3 }, { pts: ring(APRON), h: 0 }],
  documented: 'School building of 1956 designed by Lee Cheon-seung and Lee Yeong-rae, a cylinder with balconies all round; six equal sectors round a central spiral stair (five classrooms, one for toilets and the stair hall), paid for mostly by the parents of the pupils; 582 m2.',
  estimated: 'heights, the number of windows per sector, the level apron with its flight of steps on ground that falls about 7 m from east to west, the door facing south. Left out: the spiral stair inside, the bridge from the third floor gallery to the neighbouring block, and the air conditioners.',
});
