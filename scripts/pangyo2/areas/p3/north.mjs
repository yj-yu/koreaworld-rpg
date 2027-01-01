// Pangyo 3rd Techno Valley, lot 1-3 between Dallaenae-ro and the Gyeongbu Expressway: a square block of ten storeys and a lower one with terraces.
// Planned: work is to start in late 2027. Plan and walls follow the bird's-eye view, see p3/parts.mjs and README.md.
import { offset, groundSpan } from '../../site.mjs';
import { deck, shopfront, planter } from '../../facades.mjs';
import { ascent, N, box, DECK, H, PAVE, blades, terraces, crown, front, shades, solid, WHITE } from './parts.mjs';

export function build(a) {
  const big = box(N, 420, 515, 46, 128), small = box(N, 345, 402, 60, 108), top = DECK + 8 * H, low = DECK + 6 * H;

  // Podium under the large block, a storey of glass set back below the white blades.
  const base = offset(big, -2.4);
  a.walls(base, e => { const m = e.p(e.len / 2, 0), g = a.ground(m[0] + a.X, m[2] + a.Z) - 5; shopfront(a, e, { low: g, top: DECK + 1.2, bay: 4.4, head: .9, wall: WHITE, lit: .45 }); });
  a.slab(big, DECK + 1.2, WHITE, { down: true });
  a.walls(big, e => blades(a, e, { y0: DECK + 1.2, floors: 8, h: H - .15 }));
  crown(a, big, top, { rings: 9, step: 3 }); solid(a, big, top + 1.2, 0xaab3b8, DECK + 1.2, top - .1); a.mass(base, groundSpan(base)[0] - 4, DECK + 1.2, 0x8d9698, { box: false });

  // Deck round the south corner: both footbridges and the podium of lot 2 meet here.
  const south = [N(515, 60), N(542, 60), N(542, 100), N(530, 118), N(515, 124)];
  deck(a, south, DECK, { floor: PAVE, skip: [0, 1, 4], gaps: [[...N(536, 109), 7]] }); a.mass(south, groundSpan(south)[0] - 4, DECK, PAVE, { box: false });
  const ledge = box(N, 424, 512, 127, 134); deck(a, ledge, DECK, { floor: PAVE, skip: [0], gaps: [[...N(430, 134), 7]] }); a.mass(ledge, groundSpan(ledge)[0] - 4, DECK, PAVE, { box: false });
  front(a, N(512, 134), N(424, 134), DECK, { doors: 2 }); front(a, N(530, 118), N(515, 124), DECK, { doors: 0 });
  shades(a, N(440, 131.5), N(505, 131.5), DECK, 6); planter(a, N(518, 64), N(518, 100), DECK, { w: 1.8 }); shades(a, N(524, 70), N(524, 108), DECK, 4);

  // Lower block and the garden that steps down from it to the road.
  a.walls(small, e => { const m = e.p(e.len / 2, 0), g = a.ground(m[0] + a.X, m[2] + a.Z) - 4; shopfront(a, e, { low: g, top: DECK, o: -1.7, bay: 4, wall: WHITE, lit: .4 }); terraces(a, e, { y0: DECK, floors: 6 }); });
  crown(a, small, low, { rings: 4, solar: false }); solid(a, offset(small, -1.6), low + 1.2, 0x9a9c9b, undefined, low - .1);
  const steps = [[348, 418, 108, 116, 80], [348, 414, 116, 124, 77.6], [348, 408, 124, 132, 75.2]];
  for (const [s0, s1, t0, t1, y] of steps) { const r = box(N, s0, s1, t0, t1); deck(a, r, y, { floor: PAVE, skip: [0], front: false, edge: 0xb7afa1 }); a.mass(r, groundSpan(r)[0] - 4, y, PAVE, { box: false }); planter(a, N(s0 + 4, t1 - 1.6), N(s0 + 34, t1 - 1.6), y, { w: 1.5 }); }
  const court = box(N, 402, 420, 60, 108); deck(a, court, DECK, { floor: PAVE, skip: [0, 1, 3] }); a.mass(court, groundSpan(court)[0] - 4, DECK, PAVE, { box: false });
  shades(a, N(356, 111.5), N(400, 111.5), DECK, 4); planter(a, N(411, 66), N(411, 100), DECK, { w: 2 });
  // From the pavement up to the deck.
  ascent(a, N(500, 141), N(484, 134.2), DECK);

  const trees = [];
  for (let s = 352; s < 414; s += 12) trees.push([...N(s, 140), 6.5]);
  for (let s = 432; s < 520; s += 14) trees.push([...N(s, 38.5), 7]);
  const lot = [N(340, 42), N(545, 40), N(545, 116), N(532, 128), N(512, 138), N(430, 140), N(420, 146), N(344, 146)];
  return {
    trees, buildings: [{ id: 'pangyo3-lot1-3', name: '제3판교 자족1-3 업무동 (2031년 준공 계획)', title: 'Pangyo 3 Offices, Lot 1-3 (planned for 2031)', lot, h: top + 1.2 - DECK }],
  };
}
