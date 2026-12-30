// Soju and rice wine: the earthen still (sojutgori) on its cauldron, the mat where steamed rice cools, jars in which the mash works, sealed or with a strainer in it.
// The still is 40 to 60 cm high, shaped like a snowman without a head, with a long spout at its waist; cold water stands in the lid and is changed again and again, the
// seams are closed with dough (encykorea E0030278). First runs of 70 degrees, stopped at 45 (m.seoul.co.kr 2004-02-20). Sogokju is drawn off with a strainer of
// wicker, the yongsu (seoul.co.kr 20010716025001). ESTIMATED: hearth, sheds, how many jars.
import { hash, tint } from '../../nature/kit.js';
import { lathe, tray } from '../../countryside/yard/parts.js';
import { jar } from '../../countryside/yard/jars.js';
import { stand } from '../../retreats/stand.js';
import { EARTH, shed, table } from '../shed.js';

const IRON = [.16, .16, .17];
const BROWN = [.38, .24, .16];
const RICE = [.95, .93, .86];
const STRAWMAT = [.76, .66, .42];
const FIRED = [1, .5, .14];
const CLOTH = [.92, .9, .84];
export const STILL = { u: -.6, v: -.35, rim: .82, tall: .55, water: 1.45 };

export function still(piece, env, out, running) {
  const h = stand(env, out, piece, { half: [2, 1.6], fall: .7 });
  if (!h) return;
  shed(h, 3.8, 3, { high: 2.4, rise: .95, walls: ['back'] });
  const { u, v, rim, tall } = STILL;
  h.far.box(0, .12, v, 2.5, rim - .16, 1.1, EARTH, { taper: .96, top: tint(EARTH, 1.15) });
  for (const x of [u, u + 1.25]) {
    lathe(h.far, x, rim - .1, v, [[.42, 0], [.46, .1], [.46, .13]], 12, IRON);
    h.near.box(x, .14, v + .54, .36, .32, .05, tint(IRON, .7));
    if (running && x === u) h.near.mark(0, 1).box(x, .15, v + .57, .26, .2, .02, FIRED).mark();
  }
  lathe(h.near, u + 1.25, rim + .02, v, [[.47, 0], [.2, .1], [.05, .13], [0, .16]], 12, IRON); // the lid of the other cauldron
  // lower belly, waist, upper bowl, and the lid full of cold water
  lathe(h.far, u, rim, v, [[.36, 0], [.38, .1], [.21, .27], [.2, .3], [.31, .46], [.33, tall]], 12, [BROWN, tint(BROWN, 1.1), tint(BROWN, .9), tint(BROWN, 1.05), tint(BROWN, 1.15)]);
  lathe(h.near, u, rim + tall - .02, v, [[.33, 0], [.39, .1], [.36, .1], [.3, .05]], 12, IRON);
  h.near.bar([u, rim + tall + .055, v], [u, rim + tall + .06, v], .34, .34, 12, [.3, .42, .46], 1);
  h.near.bar([u + .18, rim + .32, v + .1], [u + .3, rim + .1, v + .66], .035, .022, 6, tint(BROWN, 1.2)); // spout
  h.near.box(u + .34, .12, v + .82, .36, .36, .3, tint(EARTH, .85));
  lathe(h.near, u + .33, .48, v + .8, [[.08, 0], [.12, .1], [.1, .2], [.05, .25], [.06, .28]], 9, BROWN); // the bottle under it
  h.near.bar([1.45, .12, .9], [1.45, .5, .9], .25, .28, 10, [.55, .42, .3]).bar([1.45, .42, .9], [1.45, .44, .9], .25, .25, 10, [.3, .42, .46], 1); // cold water
  h.solid(-.6, v, .62, 1.4);
  h.solid(.65, v, .62, 1.1);
}

export function brew(piece, env, out, state) {
  const h = stand(env, out, piece, { half: [2, 1.6], fall: .7 });
  if (!h) return;
  shed(h, 3.8, 3, { high: 2.4, rise: .95, walls: ['back', 'left'] });
  for (let i = 0; i < 6; i++) {
    const [u, v] = [-1.45 + (i % 4) * .85, i < 4 ? -.95 : -.15];
    const high = .68 + .12 * hash(piece.seed, i, 681);
    jar(h.far, u, .12, v, high, 'middle', { sides: 9 });
    const top = .12 + high;
    if (state === 'sealed') {
      // cloth and cord over the mouth
      lathe(h.near, u, top - .1, v, [[high * .33, 0], [high * .35, .13], [0, .17]], 9, CLOTH);
      h.near.bar([u, top - .06, v], [u, top - .03, v], high * .35, high * .35, 9, [.55, .16, .12]);
    } else if (state === 'drawn' && i % 2) h.near.bar([u, top - .2, v], [u, top + .3, v], .09, .1, 8, STRAWMAT, 1);
  }
  if (state === 'rice' || state === 'brew') {
    // steamed rice spread to cool on a straw mat
    h.far.box(.45, .12, .85, 2, .025, 1, STRAWMAT);
    for (let i = 0; i < 12; i++) h.near.rock(-.3 + (i % 4) * .48, .15, .58 + Math.floor(i / 4) * .27, .27, .05, .17, tint(RICE, .95 + .08 * hash(i, 2, 682)), { seed: i, sides: 7, rows: 1, rough: .25, sunk: .2 });
  } else {
    table(h.near, 1.1, .8, 1.1, .5, .7);
    for (let i = 0; i < 4; i++) h.near.bar([.72 + i * .25, .7, .8], [.72 + i * .25, .77, .8], .11, .105, 9, [.72, .6, .4], 1); // round cakes of nuruk
    tray(h.near, 1.1, .12, .8, .7, .25, .4, { col: STRAWMAT, flare: 1.1 });
  }
  h.solid(-.2, -.95, .5, .9);
  h.solid(-1.2, -.6, .5, .9);
  h.solid(1.1, -.95, .4, .9);
}
