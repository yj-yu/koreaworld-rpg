// The ice of a fall as plain lists: pillars that hang from the lip and grow together, and the mound that the splash builds at the foot.
//   Which pillars there are follows the thickness of the winter, so a mild week shows single icicles and a hard one a closed curtain.
import { hash } from '../nature/kit.js';

const { sin, cos, PI, max, min, ceil } = Math;
const SIDES = 6;
const RINGS = 7;
const BLUE = [.40, .55, .63];
const WHITE = [.80, .87, .90];

/** parts: as in falls.js, share: iceOf(). -> { p, n, c, i } */
export function pillars(parts, share) {
  const [p, n, c, index] = [[], [], [], []];
  const corner = (at, normal, shade) => {
    p.push(...at);
    n.push(...normal);
    c.push(...BLUE.map((v, k) => v + (WHITE[k] - v) * shade));
  };
  parts.forEach((part, k) => {
    const count = max(3, ceil(part.w * 2.2));
    const wide = part.w / count;
    for (let i = 0; i < count; i++) {
      const luck = hash(i, k, 71);
      if (luck > share * 1.35) continue; // still open water here
      const u = (i + .5) / count * 2 - 1;
      const reach = min(1, share * 1.5 - luck * .4); // how far down it has grown
      const thick = wide * (.75 + .6 * share) * (.8 + .4 * hash(i, k, 72));
      const first = p.length / 3;
      for (let r = 0; r <= RINGS; r++) {
        const t = r / RINGS * reach;
        const [x, y, z] = part.at(u, t);
        const foot = reach > .97 ? .55 * max(0, t - .72) / .28 : -.85 * (r / RINGS) ** 2; // stands on its mound, or ends as an icicle
        const body = max(.02, thick * (1 + foot) * (.85 + .3 * hash(i * 9 + r, k, 73)));
        for (let s = 0; s < SIDES; s++) {
          const a = s / SIDES * 2 * PI + luck;
          corner([x + cos(a) * body, y - .02, z + sin(a) * body * .7], [cos(a), .15, sin(a)], .25 + .75 * hash(i * 5 + s, r + k * 11, 74));
        }
      }
      for (let r = 0; r < RINGS; r++) {
        for (let s = 0; s < SIDES; s++) {
          const [a, b] = [first + r * SIDES + s, first + r * SIDES + (s + 1) % SIDES];
          index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
        }
      }
    }
  });
  return { p: new Float32Array(p), n: new Float32Array(n), c: new Float32Array(c), i: new Uint16Array(index) };
}
