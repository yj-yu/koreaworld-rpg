// Pangyo 3rd Techno Valley, lots 1-1 and 1-2 west of the stream, and the two covered footbridges over stream and road to lot 1-3.
// Planned: work is to start in late 2027. Plan and walls follow the bird's-eye view, see p3/parts.mjs and README.md.
import { offset, groundSpan } from '../../site.mjs';
import { deck, shopfront, planter } from '../../facades.mjs';
import { climb } from '../east/kit.mjs';
import { ascent, N, W, box, DECK, H, PAVE, WOOD, blades, terraces, crown, front, shades, skywalk, solid, WHITE } from './parts.mjs';

export function build(a) {
  const big = box(W, 52, 142, 17, 107), small = box(W, 152, 207, 95, 140), top = DECK + 8 * H, low = DECK + 6 * H;
  const base = offset(big, -2.4), low3 = r => groundSpan(r)[0] - 4, step = (r, y, o = {}) => { deck(a, r, y, { floor: PAVE, ...o }); a.mass(r, low3(r), y, PAVE, { box: false }); };

  a.walls(base, e => { const m = e.p(e.len / 2, 0), g = a.ground(m[0] + a.X, m[2] + a.Z) - 5; shopfront(a, e, { low: g, top: DECK + 1.2, bay: 4.4, head: .9, wall: WHITE, lit: .45 }); });
  a.slab(big, DECK + 1.2, WHITE, { down: true });
  a.walls(big, e => blades(a, e, { y0: DECK + 1.2, floors: 8, h: H - .15 }));
  crown(a, big, top, { rings: 9, step: 3 }); solid(a, big, top + 1.2, 0xaab3b8, DECK + 1.2, top - .1); a.mass(base, low3(base), DECK + 1.2, 0x8d9698, { box: false });
  // Lower roof behind the large block.
  const back = box(W, 62, 128, 107, 120); a.walls(back, (e, i) => i !== 0 && blades(a, e, { y0: DECK - 8, floors: 8, bay: 4.4 })); crownless(a, back, DECK - 8 + 8 * H); solid(a, back, DECK - 8 + 8 * H, 0xaab3b8);

  // Two wooden ledges along the side street, the way to the bridges, and the terrace that leads to the lower block.
  step(box(W, 44, 146, 11, 19.4), DECK, { floor: WOOD, skip: [2], gaps: [[...W(44, 15), 7]] }); step(box(W, 60, 140, 5.5, 11), 75.4, { floor: WOOD, skip: [2] });
  step(box(W, 44, 54.4, 19.4, 107), DECK, { skip: [0, 1], gaps: [[...W(44, 90), 7]] });
  step(box(W, 139.6, 150, 19.4, 95), DECK, { floor: WOOD, skip: [0, 3] }); step([W(150, 58), W(204, 86), W(204, 96), W(150, 96)], DECK, { floor: WOOD, skip: [2, 3] }); step(box(W, 139.6, 153.7, 95, 107), DECK, { skip: [0, 1, 3] });
  shades(a, W(68, 13.5), W(134, 13.5), DECK, 7); shades(a, W(70, 8), W(130, 8), 75.4, 5); shades(a, W(156, 66), W(196, 86.5), DECK, 6);
  planter(a, W(146, 26), W(146, 88), DECK, { w: 2 }); planter(a, W(48.5, 32), W(48.5, 80), DECK, { w: 1.8 });

  front(a, W(60, 5.5), W(140, 5.5), 75.4, { doors: 4, mid: 1.4 }); front(a, W(44, 107), W(44, 11), DECK, { doors: 2 }); front(a, W(204, 86), W(150, 58), DECK, { doors: 1, mid: 3.4 });
  a.walls(small, e => { const m = e.p(e.len / 2, 0), g = a.ground(m[0] + a.X, m[2] + a.Z) - 4; shopfront(a, e, { low: g, top: DECK, o: -1.7, bay: 4, wall: WHITE, lit: .4 }); terraces(a, e, { y0: DECK, floors: 6 }); });
  crown(a, small, low, { rings: 4, solar: false }); solid(a, offset(small, -1.6), low + 1.2, 0x9a9c9b, undefined, low - .1);
  ascent(a, W(120, 1.6), W(102, 5.6), 75.4); climb(a, W(72, 9), W(86, 11.6), 75.4, DECK, 3);

  // Footbridges. Their columns stay out of the stream and the carriageway.
  skywalk(a, W(44, 90), N(430, 134), DECK, DECK, { posts: [.12, .82] });
  skywalk(a, W(44, 15), N(536, 109), DECK, DECK, { posts: [.1, .88] });

  const trees = [];
  for (const [u, v] of [[36, 30], [36, 48], [36, 66], [60, 1], [74, 1], [88, 1], [132, 1], [156, 50], [168, 57], [180, 63], [150, 40], [152, 112], [147, 124], [150, 136]]) trees.push([...W(u, v), 6 + (u + v) % 3]);
  return {
    trees, buildings: [
      { id: 'pangyo3-lot1-1', name: '제3판교 자족1-1 업무동 (2031년 준공 계획)', title: 'Pangyo 3 Offices, Lot 1-1 (planned for 2031)', lot: [W(33, 2), W(148, -1), W(150, 56), W(150, 123), W(60, 123), W(33, 100)], h: top + 1.2 - DECK },
      { id: 'pangyo3-lot1-2', name: '제3판교 자족1-2 연구동 (2031년 준공 계획)', title: 'Pangyo 3 Research Block, Lot 1-2 (planned for 2031)', lot: [W(150, 48), W(210, 78), W(212, 144), W(148, 144)], h: low + 1.2 - DECK },
    ],
  };
}
/** Flat roof with a white edge. */
function crownless(a, ring, y) { a.slab(ring, y, 0x8f8a83); a.walls(ring, e => e.quad(a.b, 0, e.len, a.up(y) - .6, a.up(y) + .7, .1, WHITE)); }
