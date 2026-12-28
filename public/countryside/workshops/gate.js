// Entrance of an industrial park: the board with its name and the list of the works, bicycles of those who live near, the stop of the works bus.
// The names are those of bus stops of the parks. The list has lines and no names. ESTIMATED: form and size of all three.
import { hash, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, LAYER, STEEL, WHITE, board, field, post } from '../town/forms.js';

const BLUE = [.13, .28, .5];

/** Board on two posts, the name on top and the numbered plots below */
export function parksign(h, { words }) {
  const { far, near, seed } = h;
  for (const x of [-1.5, 1.5]) {
    post(far, x, 0, 3.3, .07, h.drop);
    near.box(x, -h.drop - .1, 0, .4, .22 + h.drop, .4, CONCRETE);
    h.solid(x, 0, .18, 3.3);
  }
  board(far, 0, 2.45, .02, 3.3, .8, .1, BLUE);
  board(far, 0, .95, .02, 2.9, 1.42, .08, WHITE);
  h.text(words, 0, .07 + LAYER, 1.5, 2.65, Math.min(.4, 2.9 / words.length), WHITE);
  h.text('입주업체 안내', 0, .06 + LAYER, .6, 2.14, .16, BLUE);
  field(near, 0, 2.08, .06 + LAYER, 2.7, .03, BLUE);
  for (let i = 0; i < 14; i++) {
    const x = i % 2 ? .7 : -.7;
    const y = 1.9 - Math.floor(i / 2) * .14;
    near.box(x - .55, y - .02, .06 + LAYER / 2, .1, .08, .05, [.76, .3, .16], { bottom: true });
    field(near, x + .05, y, .06 + LAYER, .55 + .4 * hash(seed, i, 83), .05, [.32, .35, .4]);
  }
}

function bicycle(h, x, col) {
  const { far, near } = h;
  for (const z of [-.52, .52]) {
    far.bar([x - .02, .33, z], [x + .02, .33, z], .33, .33, 8, DARK, 2);
    near.bar([x - .035, .33, z], [x + .035, .33, z], .25, .25, 8, [.62, .64, .64], 2);
  }
  const [hub, seat, head, crank] = [[x, .33, -.52], [x, .78, -.2], [x, .82, .36], [x, .3, -.06]];
  for (const [a, b] of [[seat, crank], [crank, head], [seat, head], [hub, seat], [head, [x, .33, .52]]]) near.bar(a, b, .026, .026, 3, col);
  near.box(x, .84, -.22, .14, .07, .26, DARK, { bottom: true });
  near.bar([x - .27, 1, .3], [x + .27, 1, .3], .026, .026, 4, STEEL, 2).bar(head, [x, 1, .3], .026, .026, 3, STEEL);
}

/** Stand under a small curved roof with n bicycles */
export function bikes(h, { n }) {
  const { far, near, seed } = h;
  const y = -h.drop - .1;
  for (const x of [-1.75, 1.75]) {
    far.bar([x, y, -.75], [x, 2.1, -.75], .05, .05, 5, STEEL);
    near.bar([x, 1.7, -.75], [x, 2.2, .3], .035, .035, 4, STEEL, 1);
    h.solid(x, -.75, .1, 2.1);
  }
  const roof = [[-.95, 2.05], [-.3, 2.26], [.4, 2.3], [.95, 2.2]];
  for (let i = 0; i + 1 < roof.length; i++) {
    const [[z0, y0], [z1, y1]] = [roof[i], roof[i + 1]];
    const c = tint([.4, .56, .62], 1 + .06 * i);
    far.quad([-1.9, y0, z0], [-1.9, y1, z1], [1.9, y1, z1], [1.9, y0, z0], c);
    far.quad([1.9, y0 - .03, z0], [1.9, y1 - .03, z1], [-1.9, y1 - .03, z1], [-1.9, y0 - .03, z0], tint(c, .7));
  }
  near.box(0, y, .5, 3.4, .08 - y, .06, STEEL);
  for (let i = 0; i < n; i++) {
    const place = -1.45 + ((i * 3 + seed) % 7) * .48;
    bicycle(h, place, [[.2, .36, .6], [.66, .18, .16], [.26, .28, .3], [.3, .5, .36]][(seed + i) % 4]);
    h.solid(place, 0, .22, 1);
  }
}

/** Stop of the works bus: a pole with a plate, and a bench */
export function busstop(h) {
  const { far, near } = h;
  post(far, -.55, 0, 2.5, .04, h.drop);
  board(far, -.55, 1.85, .06, .56, .56, .05, [.86, .68, .16]);
  h.text('통근버스', -.55, .085 + LAYER, .25, 2.05, .13, DARK);
  far.box(.3, .4, -.1, 1.1, .06, .36, [.6, .46, .3], { bottom: true });
  for (const x of [-.1, .7]) near.box(x, -h.drop, -.1, .08, .4 + h.drop, .32, CONCRETE);
  h.solid(-.55, 0, .1, 2.5);
  h.solid(.3, -.1, .4, .45);
}
