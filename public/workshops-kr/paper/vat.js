// The paper vat (jitong) with its screen on one cord (oebal), a pile of wet sheets under the press, a stone where the boiled bark is beaten, and the boards on which the
// sheets dry. A sheet is lifted with two dips; for 200 parts of water there are 3 of fibre and 5 of mallow root slime (koreancenter.or.kr 1443194).
// ESTIMATED: sizes: vat 2.1 by 1.4 m, screen 1.6 by .95 m, boards of 1 by 1.8 m.
import { hash, tint } from '../../nature/kit.js';
import { tray } from '../../countryside/yard/parts.js';
import { stand } from '../../retreats/stand.js';
import { POST, shed } from '../shed.js';

const TUB = [.6, .47, .33];
const PULP = [.86, .86, .78];
const PAPER = [.94, .92, .83];
const STONE = [.5, .5, .48];
export const VAT = { u: .8, v: -.2, wide: 2.1, deep: 1.4, water: .72, floor: .12 };
export const STONES = { u: -1.75, v: .95 };

export function vat(piece, env, out) {
  const h = stand(env, out, piece, { half: [2.9, 2.1], fall: .8 });
  if (!h) return;
  shed(h, 5.6, 4, { high: 2.5, rise: 1.15, walls: ['back'] });
  const { u, v, wide, deep, water, floor } = VAT;
  tray(h.far, u, floor, v, wide, .72, deep, { col: TUB, inside: tint(TUB, .8), t: .07 });
  h.far.quad([u - wide / 2 + .08, water, v + deep / 2 - .08], [u + wide / 2 - .08, water, v + deep / 2 - .08], [u + wide / 2 - .08, water, v - deep / 2 + .08], [u - wide / 2 + .08, water, v - deep / 2 + .08], PULP);
  // the pole over the vat from which the far edge of the screen hangs
  h.near.bar([u, 2.35, v - 1.25], [u, 2.15, v - .3], .035, .025, 6, POST).bar([u, 2.15, v - .3], [u, 1.05, v - .28], .008, .008, 3, PAPER);
  // wet sheets with a thread between each two, under a plank with stones on it
  h.far.box(-1.3, floor, -.95, 1.8, .4, 1.1, tint(POST, .8));
  h.far.box(-1.3, .52, -.95, 1.6, .24, .95, PAPER);
  h.near.box(-1.3, .76, -.95, 1.7, .06, 1.02, TUB, { bottom: true });
  for (const e of [-1, 0, 1]) h.near.rock(-1.3 + e * .5, .9, -.95 + e * .1, .2, .15, .17, STONE, { seed: 5 + e, sides: 6, rows: 2, sunk: .15 });
  // beating stone with a heap of boiled bark
  h.far.box(STONES.u, floor, STONES.v, 1, .3, .7, STONE, { taper: .94 });
  h.near.rock(STONES.u, .44, STONES.v, .34, .09, .22, PULP, { seed: 3, sides: 8, rows: 1, rough: .3, sunk: .2 });
  // tub of slime from the roots of the mallow
  h.near.bar([2.35, floor, .9], [2.35, .55, .9], .24, .27, 10, TUB).bar([2.35, .48, .9], [2.35, .5, .9], .24, .24, 10, [.7, .72, .6], 1);
  h.solid(u - .5, v, .72, .9);
  h.solid(u + .5, v, .72, .9);
  h.solid(-1.3, -.95, .75, 1);
  h.solid(STONES.u, STONES.v, .4, .5);
}

/** Boards leaning on a frame towards the sun, each with one sheet; bare in the rain */
export function sheets(piece, env, out, full) {
  const h = stand(env, out, piece, { half: [2, .7], fall: .6 });
  if (!h) return;
  h.far.bar([-2.1, 1.5, -.35], [2.1, 1.5, -.35], .04, .04, 5, POST);
  for (const e of [-1, 0, 1]) h.far.bar([e * 1.95, h.ground(e * 1.95, -.7) - .1, -.75], [e * 1.95, 1.55, -.33], .04, .035, 5, POST);
  for (let i = 0; i < 4; i++) {
    const x = -1.55 + i * 1.03;
    const foot = h.ground(x, .4);
    const at = (a, s, off) => [x + a, foot + s * 1.75, .42 - s * .78 + off];
    h.far.quad(at(-.48, 0, 0), at(.48, 0, 0), at(.48, 1, 0), at(-.48, 1, 0), tint(TUB, 1.1));
    h.far.quad(at(.48, 0, -.04), at(-.48, 0, -.04), at(-.48, 1, -.04), at(.48, 1, -.04), tint(TUB, .7));
    if (full) h.near.quad(at(-.42, .07, .012), at(.42, .07, .012), at(.42, .95, .012), at(-.42, .95, .012), tint(PAPER, .95 + .07 * hash(piece.seed, i, 651)));
    h.solid(x, .05, .42, 1.6);
  }
}
