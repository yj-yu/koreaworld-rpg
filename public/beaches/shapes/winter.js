// The beach outside the season: platforms and parasol poles stacked under a tarpaulin, bamboo sand traps, wood that the sea has thrown up.
// Sources
//   zigzag bamboo fences at Baramarae, Sambong and Gijipo: https://koreascience.kr/article/JAKO201467352677967.pdf
//   V shaped bamboo fences along more than a kilometre of Oegi beach: https://v.daum.net/v/20250707050311300
//   Taean county has set up sand traps since 2002: https://go.seoul.co.kr/news/newsView.php?id=20120707012008
// ESTIMATED: height of the traps (1.1 m) and length of a leg (3 m), the sand behind them, the stacks, size and number of the logs.
import { hash, tint } from '../../nature/kit.js';
import { BAMBOO, GREY_WOOD, STEEL, TARP, WOOD, oneOf } from './colours.js';

/** Pallets of decking and a bundle of poles, half under blue tarpaulin with weights on it */
export function stacks(h, { seed }) {
  const { far, near } = h;
  const n = 4 + Math.floor(hash(seed, 1) * 4);
  for (let i = 0; i < n; i++) far.box((hash(seed, i, 2) - .5) * .12, i * .17, (hash(seed, i, 3) - .5) * .1, 2.4, .13, 2.4, tint(WOOD, .85 + .25 * hash(seed, i, 4)));
  const y = n * .17;
  far.box(0, y - .02, 0, 2.6, .05, 2.6, TARP);
  for (const s of [-1, 1]) {
    far.quad([-1.3, y - .5, s * 1.34], [1.3, y - .42, s * 1.34], [1.3, y + .02, s * 1.3], [-1.3, y + .02, s * 1.3], tint(TARP, s > 0 ? .9 : .7));
    far.quad([1.3, y - .5, s * 1.34], [-1.3, y - .42, s * 1.34], [-1.3, y + .02, s * 1.3], [1.3, y + .02, s * 1.3], tint(TARP, .6));
  }
  for (let i = 0; i < 4; i++) near.rock(-.9 + i * .6, y + .03, (hash(seed, i, 6) - .5) * 1.8, .17, .1, .12, [.78, .74, .62], { seed: seed + i, sides: 5, rows: 2, sunk: .2 });
  for (let i = 0; i < 7; i++) near.bar([1.75 + i % 3 * .09, .06 + (i / 3 | 0) * .09, -1.2], [1.75 + i % 3 * .09, .06 + (i / 3 | 0) * .09, 1.2], .035, .035, 4, i % 2 ? STEEL : WOOD);
  h.solid(0, 0, 1.4, y);
}

/** Bamboo trap in zigzag along the foot of the dune: legs of 3 m that each stand on their own ground. n: legs */
export function trap(h, { seed, legs = 6 }) {
  const { far, near } = h;
  const wide = 2.4;
  const corner = i => [(i - legs / 2) * wide, i % 2 ? .9 : -.9];
  for (let i = 0; i < legs; i++) {
    const [a, c] = [corner(i), corner(i + 1)];
    const at = t => {
      const [x, z] = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
      return [x, h.ground(x, z), z];
    };
    const [p, q] = [at(0), at(1)];
    far.bar([p[0], p[1] - .3, p[2]], [p[0], p[1] + 1.2, p[2]], .04, .035, 4, BAMBOO);
    for (const y of [.35, .95]) far.bar([p[0], p[1] + y, p[2]], [q[0], q[1] + y, q[2]], .018, .018, 3, tint(BAMBOO, .8));
    // slats leave as much room as they are wide: far off they read as a thin screen
    for (let k = 0; k < 9; k++) {
      const m = at((k + .5) / 9);
      const high = .95 + .2 * hash(seed, i * 9 + k);
      const lean = (hash(seed, i * 9 + k, 5) - .5) * .06;
      const s = k % 3 ? near : far;
      const w = .055;
      const L = [[m[0] - w, m[1] - .1, m[2]], [m[0] + w, m[1] - .1, m[2]], [m[0] + w + lean, m[1] + high, m[2]], [m[0] - w + lean, m[1] + high, m[2]]];
      const col = tint(BAMBOO, .75 + .4 * hash(seed, k, i));
      s.quad(...L, col).quad(L[1], L[0], L[3], L[2], tint(col, .8));
    }
    // sand that the leg has caught lies on its lee side
    const m = at(.5);
    far.rock(m[0], m[1] - .02, m[2] - .5, 1.2, .3, .7, [.77, .71, .57], { seed: seed + i, sides: 6, rows: 2, rough: .15, sunk: .5, smooth: true });
  }
}

/** Logs and branches, a rope, now and then a float of a sea farm or a drum */
export function driftwood(h, { seed }) {
  const { far, near } = h;
  const long = 1.2 + 2.6 * hash(seed, 1);
  const r = .07 + .1 * hash(seed, 2);
  const col = tint(GREY_WOOD, .8 + .35 * hash(seed, 3));
  far.bar([-long / 2, h.ground(-long / 2, 0) + r * .6, 0], [long / 2, h.ground(long / 2, 0) + r * .8, .2], r, r * .6, 6, col, 2);
  for (let i = 0; i < 3; i++) {
    const x = (hash(seed, i, 4) - .4) * long * .8;
    const y = h.ground(x, 0);
    near.bar([x, y + r, .05], [x + .25 + .3 * hash(seed, i, 5), y + r + .2 + .35 * hash(seed, i, 6), (hash(seed, i, 7) - .5) * .9], r * .35, .012, 4, col);
  }
  for (let i = 0; i < 4; i++) {
    const [x, z] = [(hash(seed, i, 8) - .5) * 3, (hash(seed, i, 9) - .5) * 1.6];
    near.bar([x, h.ground(x, z) + .02, z], [x + .5, h.ground(x + .5, z) + .03, z + .2 * i - .3], .02, .012, 3, tint(col, .85));
  }
  if (hash(seed, 10) < .35) near.rock(1.1, h.ground(1.1, .7), .7, .21, .21, .21, oneOf([[.9, .5, .12], [.12, .14, .16], [.9, .9, .88]], seed, 11), { rough: 0, sides: 6, rows: 3, sunk: .25, smooth: true });
  if (r > .12) h.solid(0, .1, .3, r * 1.6);
}
