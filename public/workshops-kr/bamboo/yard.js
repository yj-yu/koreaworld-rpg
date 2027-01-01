// Bamboo work: culms leaning in a frame, and the platform where they are split into strips, planed, and woven into baskets and lidded boxes. The strips of a chaesang are
// dyed in the five colours before they are woven; a set of three takes some forty days (v.daum.net 20260603203302763). ESTIMATED: sizes, how much lies about.
import { hash, mix, tint } from '../../nature/kit.js';
import { lathe } from '../../countryside/yard/parts.js';
import { stand } from '../../retreats/stand.js';
import { POST, shed } from '../shed.js';

const GREEN = [.42, .56, .27];
const DRY = [.76, .68, .42];
const STRIP = [.85, .77, .52];
const FIVE = [[.13, .22, .45], [.66, .14, .12], [.86, .68, .2], [.93, .91, .84], [.13, .13, .14]];
export const DECK = .42;

export function culms(piece, env, out) {
  const h = stand(env, out, piece, { half: [1.7, .8], fall: .6 });
  if (!h) return;
  h.far.bar([-1.8, 2, -.4], [1.8, 2, -.4], .05, .05, 6, POST);
  for (const e of [-1, 1]) {
    h.far.bar([e * 1.7, h.ground(e * 1.7, -.4) - .2, -.4], [e * 1.7, 2.1, -.4], .06, .055, 6, POST);
    h.solid(e * 1.7, -.4, .12, 2);
  }
  for (let i = 0; i < 18; i++) {
    const x = -1.5 + i * .175;
    const c = tint(mix(GREEN, DRY, hash(piece.seed, i, 691)), .85 + .25 * hash(piece.seed, i, 692));
    const foot = [x, h.ground(x, .45), .45 + .1 * (i % 3)];
    const tall = 4 + 1.2 * hash(piece.seed, i, 693); // cut to length for the workshop
    const head = [x + .16 * (hash(piece.seed, i, 694) - .5), tall, .45 - tall * .42 + .1 * (i % 3)];
    h.far.bar(foot, head, .042, .034, 5, c, 1);
    for (let k = 1; k < 9; k++) {
      const p = foot.map((v, j) => v + (head[j] - v) * k / 9);
      h.near.bar(p, p.map((v, j) => v + (head[j] - foot[j]) / tall * .02), .047, .047, 4, tint(c, .7));
    }
  }
  for (const x of [-1, 0, 1]) h.solid(x, .2, .45, 1.5);
}

/** A woven box or basket: bands of colour going round */
function basket(S, x, y, z, r, high, bands, sides = 10) {
  const n = 5;
  for (let k = 0; k < n; k++) lathe(S, x, y, z, [[r * (.86 + .03 * k), high * k / n], [r * (.86 + .03 * (k + 1)), high * (k + 1) / n]], sides, bands[k % bands.length]);
  lathe(S, x, y, z, [[r, high], [r * .88, high - .02], [r * .8, .03], [0, .03]], sides, tint(STRIP, .75));
}

export function weaver(piece, env, out) {
  const h = stand(env, out, piece, { half: [1.8, 1.5], fall: .6 });
  if (!h) return;
  shed(h, 3.5, 2.9, { high: 2.4, rise: .9, walls: ['back'] });
  h.far.box(0, DECK - .1, -.2, 3.2, .1, 2, tint(DRY, .85), { bottom: true });
  for (const u of [-1.4, 0, 1.4]) for (const v of [-1, .6]) h.near.box(u, .1, v, .12, DECK - .2, .12, POST);
  h.floor(-1.6, 1.6, 1, DECK);
  basket(h.near, -1.15, DECK, -.75, .26, .3, [STRIP, tint(STRIP, .82)]);
  basket(h.near, 1.2, DECK, -.8, .22, .24, FIVE);
  basket(h.near, 1.2, DECK + .24, -.8, .15, .18, FIVE.slice(1));
  // strips in bundles, shavings round the splitting block
  for (let i = 0; i < 14; i++) h.near.box(-.35 + .02 * (i % 5), DECK + .008 * i, -.85 + .035 * i, 1.4, .006, .022, tint(STRIP, .85 + .3 * hash(i, 5, 695)), { yaw: .05 * (hash(i, 6, 696) - .5) });
  for (let i = 0; i < 18; i++) h.near.box(1.2 * (hash(i, 7, 697) - .5), DECK, .55 * hash(i, 8, 698), .16, .008, .02, tint(STRIP, 1.05), { yaw: 6 * hash(i, 9, 699) });
  h.near.bar([.55, DECK, .15], [.55, DECK + .16, .15], .11, .11, 8, POST, 1);
  h.wall(-1.5, -.2, 1.5, -.2, .25, DECK);
}
