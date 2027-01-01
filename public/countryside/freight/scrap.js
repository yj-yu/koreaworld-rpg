// A yard where cars are taken apart: shells without wheels and glass in piles, the crane with its grab, tyres. Office, bales and bins are those of ../workshops.
// ESTIMATED: all of it. The shells have the general form of a small, a middle and a high car, no maker's.
import { hash, mix, tint } from '../../nature/kit.js';
import { prism } from '../town/forms.js';
import { DARK, STEEL } from '../works/parts.js';

const PAINT = [[.8, .81, .8], [.2, .22, .24], [.52, .54, .55], [.24, .34, .5], [.5, .17, .14], [.7, .66, .56]];
const RUST = [.42, .27, .18];
/** Half length, height of the body, then the cabin as [z, y] from back to front over it */
const FORMS = [
  { long: 1.75, body: .62, cabin: [[-1.6, .62], [-1.45, 1.2], [.2, 1.22], [.85, .62]] },
  { long: 2.2, body: .64, cabin: [[-1.5, .64], [-.85, 1.16], [.35, 1.18], [1.05, .64]] },
  { long: 2.15, body: .76, cabin: [[-2.05, .76], [-1.95, 1.42], [.3, 1.45], [.95, .76]] },
];

/** One shell, its foot at y, along x. Pressed a little flatter the more lie on it */
function shell(S, near, x, y, z, seed, squash) {
  const { long, body, cabin } = FORMS[Math.floor(hash(seed, 1, 103) * 3)];
  const col = mix(PAINT[Math.floor(hash(seed, 2, 103) * PAINT.length)], RUST, .15 + .35 * hash(seed, 3, 103));
  const g = S.sub(x, z, Math.PI / 2 + (hash(seed, 4, 103) - .5) * .12);
  const k = 1 - squash * .22;
  const half = .8;
  prism(g.far, [[-long, y + .1], [long, y + .1], [long + .04, y + body * .7], [long - .1, y + body], [-long, y + body]], -half, half, col);
  prism(g.far, cabin.map(([a, b]) => [a, y + body + (b - body) * k]), -half * .86, half * .86, tint(col, .9), DARK);
  // roof and pillars stand out against the dark holes of the windows
  for (const e of [-1, 1]) {
    const top = y + body + (cabin[1][1] - body) * k;
    const mid = (cabin[1][0] + cabin[2][0]) / 2;
    near.bar([e * half * .87, y + body, mid], [e * half * .87, top, mid], .05, .05, 4, col);
    for (const at of [-long * .62, long * .62]) near.bar([e * half, y + .3, at], [e * (half + .05), y + .3, at], .3, .3, 5, DARK, 1); // empty wheel arches
  }
  return y + body + (cabin[1][1] - body) * k;
}

/** Two piles side by side, up to three high */
export function* shells(h, { no }) {
  for (const [j, z] of [-1.15, 1.15].entries()) {
    const high = 2 + (hash(h.seed, j, 104) < .55);
    let y = -.08;
    for (let k = 0; k < high; k++) {
      y = shell(h, h.near, (hash(h.seed, j * 4 + k, 105) - .5) * .5, y, z, h.seed + no * 11 + j * 4 + k, high - 1 - k) - .1;
      yield;
    }
    h.sub(0, 0);
    h.block(0, z, 4.6, 1.8, y);
  }
}

/** Crane on tracks with a grab of five claws. At work it holds something */
export function* crane({ far, near, drop, seed, block }, { open }) {
  const col = [.86, .56, .14];
  const x = -2.4;
  for (const z of [-1.1, 1.1]) {
    far.box(x, -drop, z, 3.6, drop + .8, .6, DARK);
    for (let k = 0; k < 4; k++) near.bar([x - 1.2 + k * .8, .4, z + Math.sign(z) * .3], [x - 1.2 + k * .8, .4, z + Math.sign(z) * .36], .28, .28, 7, STEEL, 1);
  }
  far.bar([x, .75, 0], [x, 1.15, 0], .7, .7, 10, DARK);
  far.box(x - .5, 1.15, 0, 2.6, 1.15, 2.3, col);
  far.box(x + .75, 1.2, .75, 1.3, 1.75, 1, tint(col, .95), { top: DARK });
  near.box(x + .8, 1.9, .76, 1.34, .8, 1.04, [.2, .27, .31], { bottom: true });
  yield;
  // boom, stick and the ram between them
  const [foot, knee, tip] = [[x + .6, 2, -.35], [x + 2.6, 6.2, -.35], [x + 5.6, 5, -.35]];
  far.bar(foot, knee, .24, .18, 4, col, 2).bar(knee, tip, .17, .11, 4, col, 2);
  near.bar([x + 1.2, 2.4, -.35], [x + 2.2, 4.8, -.35], .07, .07, 5, STEEL).bar([x + 2, 5.6, -.35], [x + 3.8, 6, -.35], .06, .06, 5, STEEL);
  const down = open ? 3.3 : 1.5;
  far.bar(tip, [tip[0], down + .7, tip[2]], .05, .05, 4, DARK);
  far.bar([tip[0], down + .3, tip[2]], [tip[0], down + .75, tip[2]], .28, .2, 7, DARK, 2);
  for (let k = 0; k < 5; k++) {
    const [s, c] = [Math.sin(k * 1.257), Math.cos(k * 1.257)];
    far.bar([tip[0] + s * .22, down + .4, tip[2] + c * .22], [tip[0] + s * .78, down, tip[2] + c * .78], .08, .06, 4, STEEL);
    far.bar([tip[0] + s * .78, down, tip[2] + c * .78], [tip[0] + s * .3, down - .7, tip[2] + c * .3], .06, .02, 4, STEEL);
  }
  if (open) far.rock(tip[0], down - .55, tip[2], .5, .4, .45, RUST, { seed, sides: 6, rows: 2, sunk: 0, rough: .35 });
  block(x - .2, 0, 3.8, 2.8, 2.9);
}

/** Tyres lying in piles */
export function* tyres({ far, near, drop, seed, solid }, { w, d }) {
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const n = 2 + Math.floor(hash(seed, i * 3 + j, 106) * 5);
      const [x, z] = [(i - 1) * w * .31, (j - 1) * d * .32];
      const high = n * .2;
      far.bar([x, -drop, z], [x, high, z], .32, .32, 8, [.12, .12, .13]);
      near.bar([x, high - .02, z], [x, high + .02, z], .31, .17, 8, [.17, .17, .18], 1);
      for (let k = 1; k < n; k++) near.bar([x, k * .2 - .02, z], [x, k * .2 + .02, z], .335, .335, 8, [.05, .05, .06]);
      solid(x, z, .32, high);
    }
    yield;
  }
}
