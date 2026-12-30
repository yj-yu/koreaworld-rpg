// The things of a school yard: the platform from which the headmaster speaks (조회대), the weather box (백엽상). ESTIMATED: sizes, but for the box, whose louvres stand 1.2 to 1.5 m
// over the grass with the door to the north, as weather boxes do.
import { tint } from '../../nature/kit.js';
import { field } from '../../countryside/town/forms.js';
import { strip } from '../barriers/lay.js';
import { blockRect, level } from '../stand.js';
import { CONCRETE, GRANITE, STEEL, WHITE, pick } from '../standing/colours.js';

const UP = 1.1; // metres of the platform over the yard

/** 6 by 3 m, stairs on both sides, half of them with a roof on four posts. It faces the yard */
export function* platform(site, f, out) {
  const { look, roof } = site;
  const at = level(f, out, 4, 1.9);
  const { far, near, drop } = at;
  const stone = pick([CONCRETE, GRANITE, tint(CONCRETE, 1.1)], look);
  far.box(0, -drop, 0, 6, drop + UP, 3, stone, { top: tint(stone, 1.12) });
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) far.box(e * (3.15 + i * .3), -drop, -.6, .3, drop + UP * (4 - i) / 5, 1.6, tint(stone, .92 + .03 * i));
  blockRect(f, out, 0, 0, 6, 3, at.high + UP);
  for (const e of [-1, 1]) blockRect(f, out, e * 3.4, -.6, .8, 1.6, at.high + UP * .55);
  yield;
  const cover = pick([[.36, .5, .58], [.4, .52, .44], [.75, .74, .7]], look >> 2);
  if (roof) {
    for (const x of [-2.8, 2.8]) for (const z of [-1.3, 1.3]) far.box(x, UP, z, .12, 2.7, .12, tint(STEEL, 1.2));
    // an arched roof of sheet metal
    const P = Array.from({ length: 6 }, (_, i) => [(i / 5 - .5) * 3.7, UP + 2.7 + .5 * Math.sin(i / 5 * Math.PI)]);
    for (let i = 0; i < 5; i++) {
      const [[a, b], [c, d]] = [P[i], P[i + 1]];
      far.quad([-3.3, d, c], [-3.3, b, a], [3.3, b, a], [3.3, d, c], cover).quad([3.3, d - .03, c], [3.3, b - .03, a], [-3.3, b - .03, a], [-3.3, d - .03, c], tint(cover, .7));
    }
  } else for (const x of [-2.8, 0, 2.8]) far.box(x, UP, -1.4, .06, .95, .06, STEEL);
  yield;
  for (const y of [.5, .95]) near.box(0, UP + y - .04, -1.4, 5.7, .05, .05, STEEL, { bottom: true });
  for (const e of [-1, 1]) near.box(e * 2.9, UP + .9, -.9, .05, .05, 1, STEEL, { bottom: true }).box(e * 2.9, UP, -.45, .05, .9, .05, STEEL);
  field(near, 0, .3, 1.512, 5.4, .5, tint(stone, .84));
  near.box(0, UP, .9, .7, 1, .45, tint(GRANITE, .7), { taper: 1.05 }); // where one speaks
}

/** White box of louvres on four legs in a white fence of pickets */
export function* weather(site, f, out) {
  const at = level(f, out, 1.4, 1.4);
  const { far, near, drop } = at;
  for (const x of [-.27, .27]) for (const z of [-.27, .27]) far.box(x, -drop, z, .07, drop + 1.05, .07, WHITE);
  far.box(0, 1.05, 0, .66, .72, .6, WHITE, { bottom: true });
  const R = [[-.45, 1.77, .42], [.45, 1.77, .42], [.45, 2, 0], [-.45, 2, 0], [.45, 1.77, -.42], [-.45, 1.77, -.42]];
  far.quad(R[0], R[1], R[2], R[3], tint(WHITE, 1.05)).quad(R[4], R[5], R[3], R[2], WHITE).tri(R[1], R[4], R[2], WHITE).tri(R[5], R[0], R[3], WHITE);
  far.quad(R[5], R[4], R[1], R[0], tint(WHITE, .6));
  yield;
  for (let i = 0; i < 7; i++) near.box(0, 1.1 + i * .092, 0, .69, .02, .63, tint(WHITE, .72), { bottom: true });
  for (const [a, b] of [[[-1.3, -1.3], [1.3, -1.3]], [[1.3, -1.3], [1.3, 1.3]], [[-1.3, 1.3], [-1.3, -1.3]], [[1.3, 1.3], [.45, 1.3]], [[-.45, 1.3], [-1.3, 1.3]]]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const side = [(b[0] - a[0]) / l, 0, (b[1] - a[1]) / l];
    for (const y of [.25, .6]) strip(far, [a[0], y, a[1]], [b[0], y, b[1]], .025, [0, 1, 0], WHITE);
    const n = Math.round(l / .22);
    for (let i = 0; i <= n; i++) {
      const p = [0, 1].map(k => a[k] + (b[k] - a[k]) * i / n);
      strip(near, [p[0], -drop, p[1]], [p[0], .8, p[1]], .035, side, WHITE);
    }
  }
  blockRect(f, out, 0, -.1, 2.6, 2.2, at.high + 1.2);
}
