// Indigo: the bed of plants, the jars sunk in the floor of the dye house, and the cloth that hangs out to turn blue in the air.
// Cut at 60 to 70 cm early in August, steeped for two days, settled with shell lime, ripened with lye until it froths; a deep blue takes eight to fifteen dips
// (encykorea E0067256). ESTIMATED: size of the jars and the bed, how many cloths hang and their shades.
import { hash, mix, tint } from '../../nature/kit.js';
import { lathe, sheet } from '../../countryside/yard/parts.js';
import { stand } from '../../retreats/stand.js';
import { EARTH, POST, shed } from '../shed.js';

const CLAY = [.4, .27, .19];
const PALE = [.72, .84, .86];
const DEEP = [.07, .12, .33];
const LEAF = [.25, .42, .25];
const LIQUID = { steep: [.3, .42, .24], lime: [.55, .66, .62], froth: [.2, .28, .5], dye: [.1, .13, .27] };
export const FULL = 15; // dips for the deepest blue
/** Colour of cotton after some dips: every dip adds less than the one before */
export const blue = dips => mix(PALE, DEEP, 1 - Math.exp(-dips / 4.6));

const JARS = [[-1.35, -.45], [-.45, -.45], [.45, -.45], [1.35, -.45], [-.9, .45], [0, .45], [.9, .45]];
export const DYER = { u: 0, v: .45, stand: 1.15, floor: .12, rim: .5 };

export function dyevat(piece, env, out, what) {
  const h = stand(env, out, piece, { half: [2.3, 1.7], fall: .7 });
  if (!h) return;
  shed(h, 4.4, 3.2, { high: 2.35, rise: 1, walls: ['back'] });
  for (const [i, [u, v]] of JARS.entries()) {
    lathe(h.far, u, .1, v, [[.36, 0], [.37, .22], [.31, .37], [.33, .41], [.27, .39], [.27, .3]], 9, [CLAY, tint(CLAY, 1.1), tint(CLAY, 1.3), tint(CLAY, 1.3), tint(CLAY, .6)]);
    const c = LIQUID[what];
    h.far.bar([u, .36, v], [u, .37, v], .28, .28, 9, c, 1);
    if (what === 'froth' || what === 'dye' && i === 5) for (let k = 0; k < 5; k++) h.near.rock(u + .1 * Math.cos(k * 1.9), .38, v + .1 * Math.sin(k * 1.9), .06, .025, .05, mix(c, [.6, .62, .85], .6), { seed: k, sides: 5, rows: 1, sunk: .3 });
    if (what === 'steep') for (let k = 0; k < 6; k++) h.near.blade(u + .16 * Math.cos(k), .36, v + .16 * Math.sin(k), .22, .09, k * 1.7, .1, tint(LEAF, .8 + .1 * k));
    h.solid(u, v, .33, .55);
  }
}

const POLE = 2.7;
/** Three lines between bamboo poles with lengths of cloth, each a dip deeper than the last */
export function lines(piece, env, out, hung) {
  const h = stand(env, out, piece, { half: [3.6, 1.8], fall: 1 });
  if (!h) return;
  for (const [j, z] of [-1.7, 0, 1.7].entries()) {
    for (const e of [-1, 1]) {
      h.far.bar([e * 3.9, h.ground(e * 3.9, z) - .2, z], [e * 3.9, POLE + .25, z], .045, .035, 6, [.62, .6, .36]);
      h.solid(e * 3.9, z, .1, POLE);
    }
    h.far.bar([-3.9, POLE, z], [3.9, POLE, z], .03, .03, 5, [.66, .63, .4]);
    if (!hung) continue;
    h.far.mark(0, 0, p => Math.max(0, Math.min(1, (POLE - p[1]) / 2)));
    for (let i = 0; i < 5; i++) {
      const x = -3 + i * 1.5;
      const c = tint(blue(1 + (i * 3 + j * 5 + piece.seed) % FULL), .94 + .12 * hash(i, j, 661));
      const long = 1.75 + .3 * hash(piece.seed, i * 3 + j, 662);
      for (let k = 0; k < 3; k++) {
        const [y0, y1] = [POLE - long * (k + 1) / 3, POLE - long * k / 3];
        // folds of the cloth
        for (const [a, b, s] of [[-.52, 0, .05], [0, .52, -.05]]) sheet(h.far, [x + a, y0, z + s], [x + b, y0, z - s], [x + b, y1, z - s], [x + a, y1, z + s], tint(c, s > 0 ? 1.04 : .92));
      }
    }
    h.far.mark();
  }
}

/** Six rows of plants, as high as the day of the year has them */
export function indigo(piece, env, out, high) {
  const h = stand(env, out, piece, { half: [2.6, 1.9], fall: .9 });
  if (!h) return;
  for (let j = 0; j < 6; j++) {
    const z = -1.9 + j * .76;
    h.far.box(0, -.15 - h.drop, z, 5.4, .24 + h.drop, .5, tint(EARTH, .72), { taper: .96 });
    if (!high) continue;
    for (let i = 0; i < 12; i++) {
      const x = -2.5 + i * .45 + .1 * hash(piece.seed + i, j, 663);
      const c = tint(LEAF, .8 + .35 * hash(i, j, 664));
      if (high < .15) {
        for (const k of [0, 1]) h.near.blade(x + k * .06, .06, z, high + .04, .025, i + k, .02, [.5, .3, .25]);
        continue;
      }
      h.far.rock(x, .08 + high * .5, z, .2, high * .5, .2, c, { seed: i * 7 + j, sides: 6, rows: 2, rough: .35, sunk: 0 });
      for (let k = 0; k < 3; k++) h.near.blade(x + .12 * Math.cos(k * 2 + i), .1 + high * .55, z + .12 * Math.sin(k * 2 + i), high * .5, .07, k * 2 + i, .1, tint(c, 1.25));
    }
  }
}
