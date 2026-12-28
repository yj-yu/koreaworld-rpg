// What belongs to the surfers on the sand: the rack with rental boards, boards laid down before a lesson, the report of the day on a board.
// Price: a board and a wetsuit for a day 30,000 won, a board alone 20,000 won (https://www.ktriptips.com/kor/leisure/3072009, as of 6 April 2026).
// ESTIMATED: sizes (boards of 2.7 to 3 m for beginners), colours, how many there are, the form of the board.
import { hash, tint } from '../../nature/kit.js';
import { board } from '../../countryside/stream/parts.js';
import { BLUE, DARK, WHITE, WOOD, oneOf } from './colours.js';

const { max } = Math;
export const FOAM = [[.2, .55, .75], [.95, .78, .2], [.92, .45, .32], [.9, .9, .87], [.35, .68, .5]];
const OUTLINE = [[-.5, .1], [-.46, .2], [-.2, .285], [.15, .28], [.38, .19], [.5, .02]]; // along the board, half width, both as shares of the length and in metres

/** A soft beginner's board. at(u, v, w): the place of a point u along it, v across, w over its middle; u, v and w are a right handed frame */
export function surfboard(S, at, long, col, { thick = .07 } = {}) {
  for (let i = 0; i + 1 < OUTLINE.length; i++) {
    const [[a, p], [c, q]] = [OUTLINE[i], OUTLINE[i + 1]];
    const P = (u, v, w) => at(u * long, v, w + max(0, u - .05) ** 2 * long * .5); // the nose turns up
    S.quad(P(a, -p, thick), P(c, -q, thick), P(c, q, thick), P(a, p, thick), i === 2 ? WHITE : col);
    S.quad(P(a, p, 0), P(c, q, 0), P(c, -q, 0), P(a, -p, 0), tint(col, .75));
    S.quad(P(a, p, thick), P(c, q, thick), P(c, q, 0), P(a, p, 0), tint(col, .85));
    S.quad(P(a, -p, 0), P(c, -q, 0), P(c, -q, thick), P(a, -p, thick), tint(col, .85));
  }
}

/** Boards on edge in a wooden rack, noses up and leaning back */
export function rack(h, { seed, n = 6 }) {
  const { far, near } = h;
  const wide = n * .42 + .3;
  for (const x of [-wide / 2, wide / 2]) far.box(x, -.2, 0, .09, 1.6, .09, WOOD).bar([x, 1.3, 0], [x, 0, -.9], .04, .04, 4, WOOD);
  for (const y of [.5, 1.32]) far.box(0, y, .02, wide, .07, .07, WOOD, { bottom: true });
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * .42;
    const long = 2.7 + .3 * hash(seed, i, 1);
    // u goes up, the bottom of the board looks to the sea
    surfboard(i % 2 ? near : far, (u, v, w) => [x + w - .03, .1 + (u + long / 2) * .97, .3 - (u + long / 2) * .24 + v], long, oneOf(FOAM, seed, i + 2));
  }
  h.text('서핑보드 대여', 0, .1, wide * .45, 1.35, .15, DARK);
  h.solid(0, 0, wide / 2, 1.8);
}

/** Two rows of boards on the sand, noses to the sea */
export function lesson(h, { seed, n = 6 }) {
  for (let i = 0; i < n; i++) {
    const [x, z] = [(i % 3 - 1) * 2.3, i < 3 ? 0 : -3.8];
    const y = h.ground(x, z) + .02;
    surfboard(i % 2 ? h.near : h.far, (u, v, w) => [x + v, y + w + (h.ground(x, z + u) - h.ground(x, z)), z + u], 2.8, oneOf(FOAM, seed, i));
  }
}

/** Chalk board with the state of the sea. sea: { wave, wind, temp }, mm: wetsuit, words: how good it is */
export function report(h, { sea, mm, words, name }) {
  board(h, {
    w: 1.5, h: 1.15, foot: .75, col: [.1, .16, .15], border: WOOD,
    rows: [[`${name} 오늘의 파도`, .15, WHITE], [`파고 ${sea.wave.toFixed(1)}m  바람 ${Math.round(sea.wind)}m/s`, .13, [.98, .9, .5]], [`수온 ${Math.round(sea.temp)}도  ${mm ? `슈트 ${mm}mm` : '래시가드'}`, .13, [.7, .9, .98]], [words, .15, WHITE]],
  });
  h.near.box(.6, .72, .08, .2, .04, .08, BLUE);
  h.solid(0, 0, .7, 1.9);
}
