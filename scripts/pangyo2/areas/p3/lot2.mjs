// Pangyo 3rd Techno Valley, lot 2 beside the Gyeongbu Expressway: two towers of twelve storeys, a link between them and a long podium.
// Planned: work is to start in late 2027. Plan and walls follow the bird's-eye view, see p3/parts.mjs and README.md.
import { offset, groundSpan, fin, GLASS, GLOW } from '../../site.mjs';
import { deck, planter } from '../../facades.mjs';
import { climb } from '../east/kit.mjs';
import { ascent, N, box, DECK, PAVE, crown, front, shades, solid, WHITE } from './parts.mjs';

const F = 3.4, BASE = DECK + 4.2, ROOF = BASE + 9 * F, PANEL = 0xd9dcdc;
/** Small windows in white frames, one a room. `solid0` and `solid1`: metres of plain panel at the ends. */
function rooms(a, e, { floors = 9, solid0 = 0, solid1 = 0 }) {
  const s0 = solid0, s1 = e.len - solid1, n = Math.round((s1 - s0) / 3.3), w = (s1 - s0) / n;
  for (const [p, q] of [[0, s0], [s1, e.len]]) if (q - p > .1) { e.quad(a.b, p, q, a.up(BASE), a.up(ROOF), 0, PANEL); for (let f = 1; f < floors * 2; f++) e.quad(a.d, p, q, a.up(BASE) + f * F / 2 - .04, a.up(BASE) + f * F / 2 + .04, .02, 0xaeb3b4); }
  e.quad(a.b, s0, s1, a.up(BASE), a.up(ROOF), -.6, 0x47535b, GLASS);
  for (let f = 0; f < floors; f++) { const y = a.up(BASE) + f * F; fin(a.b, e, s0, s1, y, y + .95, -.6, 0, WHITE); for (let c = 0; c < n; c++) if (a.rnd() < .24) e.quad(a.b, s0 + c * w + .4, s0 + (c + 1) * w - .4, y + .95, y + F, -.57, 0x7d6f58, GLOW); }
  for (let c = 0; c <= n; c++) { const s = Math.min(s1 - .32, Math.max(s0 + .32, s0 + c * w)); fin(a.b, e, s - .32, s + .32, a.up(BASE), a.up(ROOF), -.6, .02, WHITE); }
}
/** End wall: broad white bands with dark strips of window. */
function bandsOnly(a, e, { floors = 9 }) {
  e.quad(a.b, 0, e.len, a.up(BASE), a.up(ROOF), -.35, 0x47535b, GLASS);
  for (let f = 0; f < floors; f++) { const y = a.up(BASE) + f * F; fin(a.b, e, 0, e.len, y, y + 1.9, -.35, .1, WHITE); for (let s = 2.4; s < e.len - 1; s += 2.4) e.quad(a.d, s - .05, s + .05, y + 1.9, y + F, -.3, 0xb5babb); if (a.rnd() < .7) { const s = 1 + a.rnd() * (e.len - 9); e.quad(a.b, s, s + 6, y + 1.95, y + F, -.32, 0x7d6f58, GLOW); } }
}
export function build(a) {
  const pod = [N(542, 46), N(656, 46), N(656, 102), N(542, 100)], one = box(N, 551, 588, 52, 92), two = box(N, 612, 649, 52, 92), link = box(N, 588, 612, 60, 82);
  deck(a, pod, DECK, { floor: PAVE, skip: [3] }); a.mass(pod, groundSpan(pod)[0] - 4, DECK, 0xb9b6ae);
  // Lower terrace over the shops along the pavement, slanted as in the picture.
  const low = 74.4, shelf = [N(556, 100.2), N(652, 101.8), N(652, 107), N(556, 112)]; deck(a, shelf, low, { floor: PAVE, skip: [0] }); a.mass(shelf, groundSpan(shelf)[0] - 4, low, PAVE, { box: false });
  for (const [r, ends] of [[one, [4.5, 10]], [two, [10, 4.5]]]) {
    a.walls(offset(r, -1.4), e => { e.quad(a.b, 0, e.len, a.up(DECK), a.up(BASE), 0, 0x5d5a52, GLASS); for (let s = 0; s <= e.len; s += 4) e.quad(a.b, s - .12, s + .12, a.up(DECK), a.up(BASE), .05, WHITE); });
    a.slab(r, BASE, WHITE, { down: true });
    a.walls(r, (e, i) => i % 2 ? bandsOnly(a, e, {}) : rooms(a, e, { solid0: i ? ends[1] : ends[0], solid1: i ? ends[0] : ends[1] }));
    crown(a, r, ROOF, { rings: 4, step: 2.2, slat: 1.2, out: 1, rim: 1.6 }); solid(a, r, ROOF + 1.6, 0xc3c7c8, DECK, ROOF - .1);
  }
  // The link is a little lower and stands back behind both towers.
  a.walls(link, (e, i) => i % 2 === 0 && rooms(a, e, { floors: 9 })); a.slab(link, BASE, WHITE, { down: true }); a.slab(link, ROOF - .2, 0x8f9090); solid(a, link, ROOF - .2, 0x9ba0a1, BASE);
  a.walls(offset(link, -1.4), (e, i) => i % 2 === 0 && e.quad(a.b, 0, e.len, a.up(DECK), a.up(BASE), 0, 0x5d5a52, GLASS)); a.mass(offset(link, -1.4), DECK, BASE, 0x5d5a52, { box: false });

  front(a, N(652, 107), N(556, 112), low, { doors: 3, mid: 1.2 }); front(a, N(556, 112), N(556, 100.2), low, { doors: 0, mid: 1.2 }); front(a, N(656, 102), N(656, 46), DECK, { doors: 1, mid: 4.4 });
  shades(a, N(548, 97), N(650, 97.5), DECK, 9); shades(a, N(592, 106.5), N(648, 104.5), low, 5);
  for (const [s, t] of [[553, 572], [590, 610], [628, 648]]) planter(a, N(s, 94.6), N(t, 94.6), DECK, { w: 1.6 });
  planter(a, N(592, 86), N(608, 86), DECK, { w: 3 }); planter(a, N(546, 54), N(546, 88), DECK, { w: 1.8 });
  ascent(a, N(622, 113), N(604, 109.4), low); climb(a, N(572, 103.4), N(586, 101.7), low, DECK, 3);
  const trees = []; for (let s = 562; s < 655; s += 13) trees.push([...N(s, 116), 6.5]); for (let s = 660; s < 684; s += 8) for (const t of [54, 68, 84, 98]) trees.push([...N(s + t % 5, t), 7 + s % 3]);
  return {
    trees, buildings: [{ id: 'pangyo3-lot2-towers', name: '제3판교 자족2 복합동 (2031년 준공 계획)', title: 'Pangyo 3 Twin Towers, Lot 2 (planned for 2031)', lot: [N(546, 40), N(686, 40), N(686, 106), N(655, 117), N(552, 119), N(546, 112)], h: ROOF + 1.6 - DECK }],
  };
}
