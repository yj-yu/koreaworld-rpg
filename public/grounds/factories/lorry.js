// Lorries at docks and in yards: tractor with a trailer, the trailer alone on its legs, a lorry with a wing body. General forms, no maker and no lettering.
//   +v is the way they drive, so a lorry at a dock looks away from the hall. Lengths and widths: format.js. ESTIMATED: all details.
import { hash, tint } from '../../nature/kit.js';
import { panel } from '../../countryside/field/parts.js';
import { prism, wheel } from '../../countryside/town/forms.js';
import { container } from './boxes.js';
import { DARK, GLASS, PANELS, RUBBER, RUST, STEEL, WHITE, WOOD, ZINC, pick } from './colours.js';
import { LORRIES } from './format.js';

const CABS = [WHITE, WHITE, [.24, .34, .5], [.5, .52, .54], [.55, .2, .15], [.26, .4, .34]];
const WIDE = 2.48;
const FLOOR = 1.18; // metres to the floor of a trailer: the height of a dock

/** A pair of wheels. From afar one dark box, the round ones near by */
function axle({ far, near }, z, r = .5) {
  far.box(0, .12, z, 2.1, r * 1.6, r * 1.5, RUBBER);
  for (const e of [-1, 1]) wheel(near, e * 1.03, z, r, .36, 9);
}

/** Cab over the engine, its front at z */
function cab(h, z, colour, high) {
  const { far, near } = h;
  prism(far, [[z - 2.15, .75], [z, .55], [z, 1.75], [z - .22, high], [z - 2.15, high]], -WIDE / 2, WIDE / 2, colour);
  near.quad([-1.1, 1.8, z + .03], [1.1, 1.8, z + .03], [1.05, high - .45, z - .12], [-1.05, high - .45, z - .12], GLASS);
  for (const side of [1, 3]) panel(near, side, WIDE / 2 + .04, side === 1 ? -(z - .75) : z - .75, 1.75, .95, .85, GLASS);
  for (const e of [-1, 1]) near.box(e * .95, .75, z + .03, .36, .2, .06, WHITE, { bottom: true }).box(e * 1.38, 1.7, z - .12, .12, .7, .16, DARK, { bottom: true });
  near.box(0, .42, z - .05, 2.4, .28, .2, tint(colour, .6), { bottom: true });
}

function tractor(h, front, colour) {
  cab(h, front, colour, 3.15 + .4 * hash(h.seed, 5, 75));
  h.far.box(0, .62, front - 3.6, .95, .3, 3.2, DARK, { bottom: true });
  axle(h, front - 1.35);
  axle(h, front - 4.75);
}

/** What lies on a flat bed: 0 coils, 1 plates, 2 bars, 3 boards */
function onFlat({ far, near }, from, to, load) {
  const mid = (from + to) / 2;
  if (load % 4 === 0) {
    for (const z of [mid - 3, mid, mid + 3]) far.bar([-.65, FLOOR + .76, z], [.65, FLOOR + .76, z], .74, .74, 9, ZINC, 2);
    return;
  }
  const [colour, high, wide] = [[RUST, .24, 2.2], [STEEL, .5, 1.9], [WOOD, 1.15, 2.2]][load % 4 - 1];
  far.box(0, FLOOR + .1, mid, wide, high, to - from - 1.4, colour, { bottom: true });
  for (let k = 1; k < 5; k++) near.box(0, FLOOR + .1 + high * k / 5, mid, wide + .05, .025, to - from - 1.36, tint(colour, .6), { bottom: true });
}

/** The trailer from z = from to z = to */
function trailer(h, name, from, to, site, alone) {
  const { far, near, seed } = h;
  const mid = (from + to) / 2;
  const long = to - from;
  for (const k of [1.7, 3.05, 4.4]) axle(h, from + k);
  if (name === 'van') {
    const skin = pick([WHITE, WHITE, ...PANELS], seed, 6);
    far.box(0, FLOOR - .08, mid, WIDE, 2.82, long, skin, { bottom: true });
    for (const e of [-1, 1]) near.box(e * .6, FLOOR, from - .03, 1.14, 2.65, .05, tint(skin, .92), { bottom: true });
    for (const x of [-.75, -.2, .2, .75]) near.bar([x, FLOOR, from - .07], [x, FLOOR + 2.6, from - .07], .02, .02, 3, STEEL);
    for (const e of [-1, 1]) near.box(e * (WIDE / 2 + .01), FLOOR - .1, mid, .06, .12, long, tint(STEEL, .8), { bottom: true });
  } else {
    far.box(0, FLOOR - .32, mid, name === 'flat' ? WIDE : 1, .3, long, DARK, { bottom: true });
    if (name === 'box') container(h, 0, FLOOR, mid, 40, site.look, { turned: true });
    if (name === 'flat') onFlat(h, from, to, site.load);
    if (name === 'tank') {
      far.bar([0, FLOOR + 1.05, from + .3], [0, FLOOR + 1.05, to - .3], 1.08, 1.08, 12, ZINC, 2);
      near.box(0, FLOOR + 2.1, mid, .5, .06, long - 2, STEEL, { bottom: true });
      for (const k of [-.3, 0, .3]) near.bar([0, FLOOR + 2.1, mid + k * long], [0, FLOOR + 2.32, mid + k * long], .28, .28, 8, STEEL, 1);
    }
  }
  if (alone) for (const e of [-1, 1]) far.box(e * .75, -h.drop, to - 2.6, .14, FLOOR + h.drop - .1, .14, STEEL);
  for (const e of [-1, 1]) near.box(e * .95, .75, from - .04, .4, .14, .06, [.55, .1, .08], { bottom: true });
}

function rigid(h, long) {
  const { far, near, seed } = h;
  const front = long / 2;
  cab(h, front, pick(CABS, seed, 1), 2.7);
  far.box(0, .6, -1, .9, .3, long - 2.4, DARK, { bottom: true });
  axle(h, front - 1.3, .46);
  axle(h, -front + 1.5, .46);
  axle(h, -front + 2.6, .46);
  const body = pick([WHITE, WHITE, ZINC, PANELS[1]], seed, 2);
  const [from, to] = [-front, front - 2.4];
  far.box(0, .98, (from + to) / 2, WIDE, 2.55, to - from, body, { bottom: true });
  for (const e of [-1, 1]) near.box(e * (WIDE / 2), 2, (from + to) / 2, .06, .06, to - from, tint(body, .7), { bottom: true });
  near.box(0, .98, from - .03, .04, 2.5, .05, tint(body, .6), { bottom: true });
}

/** site.stands: 1 the trailer alone, 2 the whole lorry (rules.js lorryAt) */
export function* lorry(h, site) {
  if (!site.stands) return;
  const { name, long, alone } = LORRIES[site.type];
  const back = -long / 2;
  if (name === 'rigid') rigid(h, long);
  else {
    trailer(h, name, back, back + alone, site, site.stands === 1);
    yield;
    if (site.stands === 2) tractor(h, long / 2, pick(CABS, h.seed, 1));
  }
  const body = site.stands === 1 ? alone : long;
  h.block(0, back + body / 2, WIDE, body, name === 'flat' ? 2.4 : 3.9);
}
