// Heads of stone Buddhas and Bodhisattvas, one unit from the chin to the top of the skull: hair with the raised knot (yukgye), long ears,
// half closed eyes, crowns, and the flat hats of stone that the large country Buddhas of the Goryeo age carry against the rain.
// Forms after common Korean examples; the features are simplified, worn ones are left out.
import { hash, tint } from '../../nature/kit.js';
import { turned, worn } from '../stone.js';
import { frontOf, limb, oval, skin, weathered } from './skin.js';
import { arc, ribbon } from './line.js';

// [height, half width, half depth, middle in depth]
const SKULL = [[-.3, .25, .24, -.06], [0, .24, .25, -.03], [.07, .3, .34, .02], [.24, .39, .42, .02], [.5, .43, .46, 0], [.74, .41, .45, -.02], [.92, .3, .33, -.04], [1, .2, .21, -.05]];
const KNOT = [[1.04, .2, .2, -.05], [1.16, .18, .18, -.05], [1.25, .07, .07, -.05]];
const HAIR = .74;
const face = frontOf(SKULL);

/** Head in its own pen. top: 'knot', 'crown', 'tall' (a high round crown), 'hood', 'bald' or 'hat' (nothing above the skull). */
export function head(far, near, { col, seed, top = 'knot', worn: age = .3, sides = 10, detail = true }) {
  const stack = top === 'knot' ? [...SKULL, ...KNOT] : SKULL, tone = weathered(col, seed, stack.length);
  const dark = top === 'bald' ? 1 : .84;
  skin(far, stack.map(([y, a, b, z]) => oval(y, a, b, sides, { cz: z })), (k, i) => tint(tone(k, i), stack[k][0] >= HAIR ? dark : 1), { smooth: true });
  if (top === 'crown') crown(far, col, seed, .42, sides);
  if (top === 'tall') crown(far, col, seed, .85, sides);
  if (top === 'hood') hood(far, col, sides);
  for (const e of [-1, 1]) {
    const x = e * .44;
    limb(detail ? far : near, [[x, .66, -.02], [x + e * .05, .5, -.03], [x + e * .03, .2, 0], [x - e * .01, .02, .02]], [[.05, .09], [.05, .1], [.045, .07], [.03, .04]], 4, tint(col, .97), { smooth: false });
  }
  if (!detail) return;
  features(near, col, age);
}

function features(P, col, age) {
  const z = (x, y) => face(x, y) + .012, line = tint(col, .5 + .32 * age), soft = tint(col, .7 + .2 * age);
  // nose: a wedge from the brow, broad at the wings
  const tip = [0, .31, .6 - .05 * age], brow = [0, .6, .46], wing = [[-.085, .29, .43], [.085, .29, .43]];
  P.tri(brow, wing[0], tip, tint(col, 1.03)); P.tri(brow, tip, wing[1], tint(col, .9)); P.tri(wing[0], wing[1], tip, tint(col, .6));
  for (const e of [-1, 1]) {
    ribbon(P, arc(e * .19, .53, .15, .11, -1.35, 1.35, 4), .026, soft, { z });
    if (age < .8) ribbon(P, arc(e * .19, .52, .13, -.05, -1.45, 1.45, 4), .036, line, { z });
  }
  ribbon(P, arc(0, .21, .13, -.035, -1.5, 1.5, 4), .036, line, { z });
  if (age < .5) ribbon(P, arc(0, .13, .09, -.02, -1.4, 1.4, 2), .02, soft, { z });
}

function crown(P, col, seed, h, sides) {
  const tone = weathered(tint(col, 1.02), seed + 5, 5);
  const stack = h > .6 ? [[.7, .46, .49], [.82, .47, .5], [.84, .4, .43], [.7 + h, .37, .4], [.76 + h, .3, .32]] : [[.7, .46, .49], [.8, .48, .51], [.7 + h * .8, .5, .52], [.7 + h, .34, .36]];
  skin(P, stack.map(([y, a, b]) => oval(y, a, b, sides, { cz: -.03 })), tone, { smooth: false });
  if (h < .6) for (const x of [-.26, 0, .26]) { // three upright leaves on the brow
    const z = x ? .4 : .48, w = .13, up = x ? 1.12 : 1.24;
    P.tri([x - w, .8, z], [x + w, .8, z], [x, up, z - .02], tint(col, 1.08)); P.tri([x + w, .8, z], [x - w, .8, z], [x, up, z - .02], tint(col, .8));
  }
}

const hood = (P, col, sides) => skin(P, [[.62, .47, .5], [.8, .46, .49], [1.06, .33, .36], [1.38, .05, .06]].map(([y, a, b]) => oval(y, a, b, sides, { cz: -.05 })), tint(col, .92), { smooth: true });

/** Stone hat lying on the head at y (metres, in the pen): form 'round', 'square', 'octagon' or 'double' (two square roofs). r: half width. */
export function hat(P, y, r, form, col, seed) {
  const c = worn(col, seed, 70), under = tint(c, .7);
  const plate = (at, half, h, sides, twist) => {
    const flat = sides < 9;
    turned(P, [[half * .9, at], [half, at + h * .3], [half * .96, at + h * .75], [half * .5, at + h * 1.15]], sides, c, { flat, twist });
    const ring = oval(at, half * .9, half * .9, sides, { twist });
    for (let i = 0; i < sides; i++) P.tri([0, at, 0], ring[(i + 1) % sides], ring[i], under);
    lidOn(P, at + h * 1.15, half * .5, sides, twist, c);
    return at + h * 1.15;
  };
  if (form === 'round') return plate(y, r, r * .24, 14, 0);
  if (form === 'octagon') return plate(y, r, r * .3, 8, Math.PI / 8);
  const quarter = Math.PI / 4, top = plate(y, r * 1.3, r * .26, 4, quarter);
  if (form === 'square') return top;
  turned(P, [[r * .42, top], [r * .4, top + r * .34]], 8, tint(c, .92), { flat: true });
  return plate(top + r * .34, r * .98, r * .22, 4, quarter);
}

function lidOn(P, y, r, sides, twist, col) {
  const ring = oval(y, r, r, sides, { twist });
  for (let i = 0; i < sides; i++) P.tri([0, y, 0], ring[i], ring[(i + 1) % sides], tint(col, 1.05));
}

/** Which hat, from a hash: country Buddhas wear round and square ones most often. */
export const anyHat = seed => ['round', 'round', 'square', 'octagon'][hash(seed, 71) * 4 | 0];
