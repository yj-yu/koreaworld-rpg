// The station of a coaster: a platform on both sides of the track under one roof, stairs up to it, the booth of the operator, and a train that waits.
// ESTIMATED throughout. Where a building of the game stands over the track the bake puts none.
import { CARS, giantDigger } from './giant-digger.js';
import { tint } from '../../../nature/kit.js';
import { field } from '../../../countryside/town/forms.js';
import { moves } from '../../motion/claims.js';
import { handrail } from '../../masts/round.js';
import { blockRect, footing } from '../../stand.js';
import { CONCRETE, DARK, GLASS, LAMP, PAINT, STEEL, WHITE, YELLOW, pick } from '../paint.js';

const EDGE = 1.05;  // metres from the middle of the track to the platform
const DEEP = 3.1;   // of the platform on each side
const STEP = -.1;   // its floor above the rails: one steps down into a car
const ROOF = 3.6;

/** Both sculptures on the floor of the platform, for a thing whose height is stored with it. down: metres to the lowest ground */
function onFloor(site, f, out, w, d) {
  const { low } = footing(f, w / 2, d / 2);
  for (const S of [out.far, out.near]) S.at(site.x, site.floor, site.z, site.yaw);
  return { ...out, down: site.floor - low + .3 };
}

export function* station(site, f, out) {
  const { long, floor, look } = site;
  const [body, trim] = pick(PAINT, look);
  const { far, near, down } = onFloor(site, f, out, long, 10.8);
  for (const e of [-1, 1]) {
    const v = e * (EDGE + DEEP / 2);
    far.box(0, -down, v, long, down + STEP, DEEP, CONCRETE, { top: tint(CONCRETE, 1.08) });
    blockRect(f, out, 0, v, long, DEEP, floor + STEP);
    near.box(0, STEP, e * (EDGE + .15), long, .02, .22, YELLOW);
    for (const u of [-long / 2 + 1, 0, long / 2 - 1]) far.box(u, STEP, e * (EDGE + DEEP - .3), .22, ROOF - STEP, .22, STEEL);
    const back = e * (EDGE + DEEP - .08);
    handrail(near, Array.from({ length: 6 }, (_, i) => [(i / 5 - .5) * long, STEP, back]), WHITE);
    yield;
    // a gate at every row of the train
    if (giantDigger(site)) {
      for (let i = 0; i < CARS; i++) for (const seat of [-.5, .5]) {
        near.box((i - (CARS - 1) / 2) * CAR + seat, STEP, e * (EDGE + .55), .85, .95, .05, trim, { bottom: true });
      }
    } else for (let i = 0; i < 8; i++) near.box((i - 3.5) * 1.4, STEP, e * (EDGE + .55), 1.1, .95, .05, trim, { bottom: true });
  }
  // a roof in two slopes, open where the track runs in and out
  const half = EDGE + DEEP + .5;
  const over = long / 2 + .6;
  for (const e of [-1, 1]) {
    const P = [[-over, ROOF, e * half], [over, ROOF, e * half], [over, ROOF + 1.4, 0], [-over, ROOF + 1.4, 0]];
    far.quad(...(e > 0 ? P : [...P].reverse()), body);
    far.quad(...(e > 0 ? [...P].reverse() : P), tint(body, .6));
    far.box(0, ROOF - .3, e * (half - .06), 2 * over, .32, .12, trim, { bottom: true });
    far.mark(0, site.state === 'lit' ? .7 : 0);
    far.box(0, ROOF - .12, e * (EDGE + DEEP / 2), long - 3, .06, .16, LAMP, { bottom: true });
    far.mark();
  }
  yield;
  for (const e of [-1, 1]) far.tri(...(e > 0 ? [[over, ROOF, half], [over, ROOF, -half], [over, ROOF + 1.4, 0]] : [[-over, ROOF, -half], [-over, ROOF, half], [-over, ROOF + 1.4, 0]]), tint(trim, .9));
  // the booth, and stairs down along its back
  far.box(long / 2 - 2, STEP, EDGE + DEEP - 1, 2, 2.4, 1.6, WHITE);
  field(near, long / 2 - 2, STEP + 1, EDGE + DEEP - 1 - .82, 1.6, 1, GLASS);
  const steps = Math.min(16, Math.max(2, Math.round((down - .3) / .18)));
  for (let i = 0; i < steps; i++) {
    const top = STEP - (i + 1) * (down - .3 + STEP) / (steps + 1);
    near.box(-long / 2 + 5 - i * .28, -down, EDGE + DEEP + .55, .28, down + top, 1.1, tint(CONCRETE, .92));
  }
}

export const CAR = 2.3; // metres from one car to the next

/** An open car with two rows of two seats, its middle at u on the rails, looking along +x. first: it has the nose of the train */
export function car(far, near, site, u, first) {
  const [body, trim] = pick(PAINT, site.look + 3);
  far.box(u, .12, 0, 2, .5, 1.25, body, { bottom: true });
  for (const s of [-.5, .5]) {
    far.box(u + s - .25, .62, 0, .16, .8, 1.15, DARK);
    near.box(u + s + .05, .5, 0, .45, .2, 1.1, tint(DARK, 1.4));
    near.bar([u + s + .3, .9, -.5], [u + s + .3, .9, .5], .035, .035, 5, YELLOW, 2);
  }
  near.box(u, .3, 0, 2.04, .12, 1.3, trim, { bottom: true });
  for (const a of [-.7, .7]) for (const e of [-.55, .55]) near.bar([u + a, 0, e - .06], [u + a, 0, e + .06], .12, .12, 6, DARK, 2);
  if (first) far.box(u + CAR / 2 - .1, .14, 0, .5, .62, 1.1, trim, { taper: .7, bottom: true });
}

/** A train that waits in the station. While it runs (public/grounds/motion/machines/coaster.js) nothing is here */
export function* cars(site, f, out) {
  if (moves(site)) return;
  const count = giantDigger(site) ? CARS : site.count;
  const { far, near } = onFloor(site, f, out, count * CAR, 1.8);
  for (let i = 0; i < count; i++) {
    car(far, near, site, (i - (count - 1) / 2) * CAR, i === count - 1);
    yield;
  }
}
