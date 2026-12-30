// What all guests share: the roof over the sinks (취사장), the tap, the sorted waste and, in some forests, a pool of stream water for children.
// ESTIMATED: sizes and form. The pool is filled from 1 July to 31 August only, as most are.
import { tint } from '../../nature/kit.js';
import { DARKWOOD, LOG, PAPER, SHINGLE, STEEL, STONE, lamp, saddle } from '../wood.js';
import { legs, stand } from '../stand.js';

const TILE = [.8, .82, .82];

/** Open shelter with two rows of sinks, a lamp and a board with the rules of the house */
export function* kitchen(piece, env, out, { dark }) {
  const h = stand(env, out, piece, { half: [3, 2], fall: 2 });
  if (!h) return;
  const { far, near } = h;
  legs(h, far, 6, 4, 0, .5, STONE);
  far.box(0, -.12, 0, 6, .14, 4, STONE);
  for (const x of [-2.8, 0, 2.8]) for (const z of [-1.8, 1.8]) far.box(x, 0, z, .2, 2.5, .2, LOG);
  saddle(far, 6, 4, 2.5, 1.2, SHINGLE, { over: .5, gable: LOG });
  yield;
  far.box(0, 0, 0, 4.8, .8, 1.3, TILE);
  for (const e of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 1.15;
      near.quad([x - .4, .81, e * .33 + .22], [x + .4, .81, e * .33 + .22], [x + .4, .81, e * .33 - .22], [x - .4, .81, e * .33 - .22], [.42, .45, .46]);
      near.bar([x, .8, e * .05], [x, 1.12, e * .05], .018, .018, 4, STEEL).bar([x, 1.12, e * .05], [x, 1.08, e * .25], .016, .016, 4, STEEL);
    }
  }
  yield;
  near.box(0, 2.15, 1.92, 1.7, .32, .05, DARKWOOD, { bottom: true });
  h.text('취사장', 0, 1.95, .42, 2.21, .2, PAPER);
  near.box(-1.6, 1.25, 1.93, 1, .7, .04, PAPER, { bottom: true });
  h.text('정숙 시간', -1.6, 1.955, .32, 1.66, .13, [.2, .35, .25]);
  h.text('22:00~07:00', -1.6, 1.955, .4, 1.42, .13, [.2, .2, .2]);
  for (const x of [-1.4, 1.4]) if (dark) lamp(near, x, 2.36, 0, .2);
  h.wall(-2.2, 0, 2.2, 0, .6, .85);
  for (const x of [-2.8, 0, 2.8]) for (const z of [-1.8, 1.8]) h.solid(x, z, .14, 2.5);
}

const KINDS = [['일반', [.45, .47, .48]], ['음식물', [.62, .48, .24]], ['캔, 병', [.25, .37, .5]], ['종이', [.3, .42, .31]]];

/** Four bins in a frame under a small roof */
export function* bins(piece, env, out) {
  const h = stand(env, out, piece, { half: [1.5, .5], fall: 1 });
  if (!h) return;
  for (const x of [-1.5, 1.5]) h.far.box(x, -.2 - h.drop, -.35, .1, 2.1 + h.drop, .1, DARKWOOD);
  h.far.quad([-1.65, 1.95, -.5], [-1.65, 1.75, .6], [1.65, 1.75, .6], [1.65, 1.95, -.5], SHINGLE);
  h.far.quad([-1.65, 1.93, -.5], [1.65, 1.93, -.5], [1.65, 1.73, .6], [-1.65, 1.73, .6], tint(DARKWOOD, .8));
  for (const [i, [name, colour]] of KINDS.entries()) {
    const x = (i - 1.5) * .72;
    h.far.box(x, -h.drop, 0, .6, .95 + h.drop, .55, colour);
    h.near.box(x, .95, 0, .64, .07, .6, tint(colour, .75));
    h.text(name, x, .285, name.length * .06, .6, .13, PAPER);
  }
  yield;
  h.wall(-1.2, 0, 1.2, 0, .35, 1);
}

/** Shallow pool of river stones, dry outside the summer */
export function* play(piece, env, out, { filled }) {
  const h = stand(env, out, piece, { half: [5, 3.4], fall: 1.6 });
  if (!h) return;
  const n = 20;
  const ring = (k, y) => Array.from({ length: n }, (_, i) => {
    const a = i / n * 2 * Math.PI;
    const r = k * (1 + .13 * Math.sin(a * 3 + piece.seed));
    return [Math.cos(a) * r * 5, y, Math.sin(a) * r * 3.3];
  });
  const [outer, rim, floor] = [ring(1.06, -h.drop - .2), ring(1, .3), ring(.9, .05)];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const c = tint(STONE, .85 + .3 * ((i * 7 % 5) / 5));
    h.far.quad(outer[j], outer[i], rim[i], rim[j], c).quad(rim[j], rim[i], floor[i], floor[j], tint(c, 1.1));
  }
  yield;
  const [level, colour] = filled ? [.2, [.27, .5, .55]] : [.06, [.52, .56, .56]];
  const water = ring(.93, level);
  for (let i = 0; i < n; i++) h.far.tri([0, level, 0], water[(i + 1) % n], water[i], colour);
  yield;
  h.near.box(0, .3, -3.5, .5, 1.3, .3, STONE).box(0, 1.3, -3.3, .3, .06, .5, STEEL);
  if (filled) h.near.quad([-.12, .2, -3.04], [.12, .2, -3.04], [.12, 1.33, -3.06], [-.12, 1.33, -3.06], [.8, .9, .93]);
  h.near.box(3.6, 0, 3.5, .1, 1.5, .1, DARKWOOD).box(3.6, 1.05, 3.57, 1.3, .55, .05, DARKWOOD, { bottom: true });
  h.text('물놀이장', 3.6, 3.6, .44, 1.32, .18, PAPER);
  h.text('깊이 0.3m', 3.6, 3.6, .36, 1.12, .12, PAPER);
}
