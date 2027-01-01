// What stands behind the gate: the wheel wash, 세륜기, that every lorry crosses on its way out, and the offices of the site in containers.
// Rule: Enforcement Rule of the Clean Air Conservation Act, table 14, asks for a wash with powered rollers or a basin, and for sprays at the side.
// ESTIMATED: sizes of the wash (rollers of 3 m between screens of 1.4 m), colours, windows. A container office is 3 by 6 m and about 2.6 m high.
import { tint } from '../../nature/kit.js';
import { field, sideField } from '../../countryside/town/forms.js';
import { CONTAINER } from './format.js';
import { RAIL } from './rules.js';
import { CONCRETE, DARK, STEEL, WHITE, YELLOW, beam, block, both, handrail, seat, stand } from './parts.js';

const BLUE = [.27, .38, .5];
const GLASS = [.2, .26, .3];
const LAMP = [.8, .77, .62];
const WALLS = [[.76, .77, .74], [.72, .74, .74], [.66, .71, .73], [.75, .72, .66]];
const CLOSED = 19; // hour at which the last light goes out
const START = 7;   // and work begins: building sites start early

/** Rollers in a steel frame let into the ground, a screen on both sides, driven along u */
export function* wash(site, f, env, out) {
  const at = seat(site, f, env, 8, 4.2, 1);
  if (!at) return;
  const { far, near } = out;
  stand(out, site, at.y);
  far.box(0, -at.drop, 0, 8, at.drop + .06, 3.6, tint(CONCRETE, .8));
  far.box(0, .06, 0, 4.6, .1, 3, DARK, { top: STEEL });
  for (const e of [-1, 1]) {
    far.box(0, .06, e * 1.8, 4.8, 1.4, .1, BLUE);
    block(out, f, 0, e * 1.8, 4.8, .2, at.y + 1.4);
    near.box(0, 1.4, e * 1.8, 4.9, .1, .16, YELLOW, { bottom: true });
    for (let i = 0; i < 6; i++) near.bar([-2 + .8 * i, .5, e * 1.74], [-2 + .8 * i, .5, e * 1.6], .03, .02, 4, STEEL, 1);
  }
  yield;
  for (let i = 0; i < 9; i++) near.bar([-1.9 + .475 * i, .2, -1.4], [-1.9 + .475 * i, .2, 1.4], .09, .09, 5, tint(STEEL, .8));
  far.box(1.2, .06, -2.6, 1.7, 1.3, 1.1, WHITE); // tank and pump
  near.box(-.1, .06, -2.6, .6, .8, .5, BLUE);
}

function unit(far, near, u, y, colour, lit) {
  const { long, wide, high } = CONTAINER;
  const front = long / 2 - .3;
  far.box(u, y, -.3, wide - .06, high - .06, long, colour, { top: tint(colour, .86) });
  field(far, u - .7, y + .08, front + .03, .85, 2, tint(colour, .62));
  far.mark(0, lit ? .5 : 0);
  field(far, u + .55, y + .95, front + .03, 1.2, .9, lit ? LAMP : GLASS);
  far.mark();
  for (const e of [-1, 1]) near.box(u + e * (wide / 2 - .07), y, front - .05, .1, high - .06, .1, tint(colour, .75));
  near.box(u + .55, y + .9, front + .02, 1.36, .05, .1, WHITE);
  near.box(u + .55, y + 1.85, front + .02, 1.36, .05, .1, WHITE);
}

/** Containers side by side, a second row on top with a gallery and stair in front */
export function* office(site, f, env, out) {
  const { count, floors } = site;
  const { long, wide, high } = CONTAINER;
  const at = seat(site, f, env, wide * count, long, 1.4);
  if (!at) return;
  const { far, near } = out;
  stand(out, site, at.y);
  const colour = WALLS[site.look % 4];
  const work = env.hour >= START && env.hour < CLOSED;
  const dark = env.hour < 8 || env.hour > 17;
  const first = -wide * (count - 1) / 2;
  far.box(0, -at.drop, -.3, wide * count, at.drop + .12, long, CONCRETE);
  for (let j = 0; j < floors; j++) {
    for (let i = 0; i < count; i++) {
      unit(far, near, first + wide * i, .12 + high * j, (i + j + site.look) % 5 === 4 ? BLUE : colour, work && dark && (i + j * 2 + site.look) % 3 > 0);
      yield;
    }
  }
  const front = long / 2 - .3;
  if (floors > 1) {
    const deck = .12 + high;
    const half = wide * count / 2;
    far.box(0, deck - .08, front + .55, 2 * half, .08, 1.1, STEEL, { bottom: true });
    for (const u of [-half + .1, half - .1]) beam(far, [u, 0, front + 1.05], [u, deck + RAIL.top, front + 1.05], .05, STEEL);
    handrail(near, [-half, deck, front + 1.08], [half, deck, front + 1.08], RAIL, YELLOW);
    // the stair runs up along the end wall
    both(far, [half + .1, 0, -long / 2 + 1.2], [half + .1, 0, -long / 2 + 1.5], [half + .1, deck, front + .6], [half + .1, deck, front + .3], STEEL);
    for (let i = 0; i < 12; i++) near.box(half + .5, deck * i / 12 + .1, -long / 2 + 1.4 + (long - 1.2) * i / 12, .8, .05, .28, STEEL, { bottom: true });
  }
  sideField(near, -wide * count / 2 - .02, 1.1, 0, 1, .7, GLASS);
  for (let i = 0; i < count; i++) near.box(first + wide * i + 1, .5 + high * (floors - 1), -long / 2 - .5, .7, .55, .3, WHITE, { bottom: true }); // air conditioners
  block(out, f, 0, -.3, wide * count, long, at.y + high * floors);
  const [x, z] = f.world(first, front + .05);
  out.text('현장사무실', x, z, Math.sin(site.yaw), Math.cos(site.yaw), .9, at.y + 2.28, .24, [.12, .2, .42]);
}
