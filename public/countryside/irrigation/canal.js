// Puts a canal beside its farm road: the channel with drops on sloping ground, a culvert where another road crosses, slabs with steps for people, gates, and what
// keeps people safe. The road lies on the side of -z, the field on that of +z.
import { hash, tint } from '../../nature/kit.js';
import { frame } from '../field/ground.js';
import { latitude } from '../field/calendar.js';
import { checkLift, frozen, littered, outletLift, waterOn } from './calendar.js';
import { beside, crossings } from './canal-line.js';
import { channel, drop, headwall, leg, litter } from './canal-shapes.js';
import { checkGate, outlet } from './gates.js';
import { CONCRETE } from './palette.js';
import { profile, rimAt } from './profile.js';
import { board, ladder, rail, staff } from './safety.js';
import { VERGE, sectionOf } from './sections.js';

const SLAB = 1.1;   // metres along the canal
const TREAD = .25;
const RISERS = 4;   // more steps would reach into the road
// Metres from the line of the file towards the field. The game gives many farm roads a verge or a pavement that the map, from which the file is made, does not have
const ASIDE = [0, .6, 1.2, 1.8, 2.4, 3.2, 4, 5];

/** Slab over the canal at t with steps down to the ground on both sides, and the way over it */
function crossing(ctx, pieces, t) {
  const { f, sec, out, ground } = ctx;
  const { half } = sec;
  const top = Math.max(rimAt(pieces, t - SLAB / 2), rimAt(pieces, t + SLAB / 2)) + .08;
  const col = tint(CONCRETE, 1.03);
  out.far.box(t, top - .1, 0, SLAB, .1, half * 2 + .06, col, { bottom: true });
  const line = [];
  for (const side of [-1, 1]) {
    const foot = ground(t, side * (half + VERGE));
    const risers = Math.max(1, Math.min(RISERS, Math.ceil((top - foot) / .23)));
    for (let k = 1; k < risers; k++) {
      const y = top - (top - foot) * k / risers;
      const z = side * (half + .03 + TREAD * (k - .5));
      const under = ground(t, z) - .15;
      out.near.box(t, under, z, SLAB - .1, y - under, TREAD, col);
    }
    const end = half + .03 + TREAD * (risers - 1);
    line.push([side * end, foot - top], [side * half, 0]);
  }
  const [x, z] = f.at(t, 0);
  out.path(x, z, top, f.yaw - Math.PI / 2, [line[0], line[1], line[3], line[2]], SLAB / 2, 0);
}

/** Walls stop walkers, but not at the slabs */
function walls({ f, sec, out }, pieces, from, to, over) {
  const r = sec.half;
  const n = Math.ceil((to - from) / (r + .55));
  for (let k = 0; k <= n; k++) {
    const t = from + (to - from) * k / n;
    if (over.every(c => Math.abs(c - t) > SLAB / 2 + r * 1.42)) out.solid(...f.at(t, 0), r, rimAt(pieces, t));
  }
}

function* stretch(ctx, [from, to], first) {
  const { f, sec, out, ground, water, seed, day } = ctx;
  const line = profile(ground, from, to, sec);
  if (!line) return;
  const { far, near } = out;
  const { pieces, down } = line;
  const home = () => { far.at(f.x, 0, f.z, f.yaw); near.at(f.x, 0, f.z, f.yaw); };
  const put = (S, t, y, z = 0, turn = 0) => { const [x, w] = f.at(t, z); return S.at(x, y, w, f.yaw + turn); };
  home();
  for (const [k, p] of pieces.entries()) {
    channel(far, p, sec, water, k % 2 ? .95 : 1);
    if (sec.shell) {
      // every other leg is left out from afar
      const legAt = (S, t) => leg(S, t, rimAt(pieces, t) - sec.shell, ground(t, 0), sec.half);
      legAt(far, p.a + .4);
      legAt(near, (p.a + p.b) / 2 + .2);
    }
    const next = pieces[k + 1];
    if (next && Math.abs(next.ya - p.yb) > .02) drop(far, near, p.b, Math.max(next.ya, p.yb), Math.min(next.ya, p.yb), ground(p.b, 0), sec, water, down);
    if (water === 'dry') {
      const draws = Array.from({ length: 12 }, (_, q) => hash(seed + k, q, 441));
      litter(near, p, sec, { ice: frozen(day) && k % 2 === 0, leaves: littered(day) }, draws);
    }
    yield;
  }
  for (const [t, y] of [[from, pieces[0].ya], [to, pieces.at(-1).yb]]) headwall(far, t, y, ground(t, 0), sec.half);
  const over = crossings([from, to]);
  for (const t of over) crossing(ctx, pieces, t);
  walls(ctx, pieces, from, to, over);
  yield;

  // what else there is stands halfway between two slabs, off the drops
  const span = (to - from) / over.length;
  const free = [from + span * .18, ...over.slice(1).map((_, k) => from + span * (k + 1)), to - span * .18]
    .map(t => (pieces.some(p => Math.abs(p.b - t) < .7 && p.b < to) ? t - 1 : t));
  const rim = t => rimAt(pieces, t);
  const gateAt = free[over.length > 1 ? 1 : 0];
  if (first) {
    checkGate(put(far, gateAt, rim(gateAt)), put(near, gateAt, rim(gateAt)), sec, checkLift(water, seed));
    home();
    staff(near, gateAt - down * .6, -sec.inner, rim(gateAt) - sec.deep, sec.deep + .15);
  }
  const others = free.filter(t => t !== gateAt);
  const skip = Math.floor(hash(seed, 442) * others.length); // a paddy that is fed from its other side
  others.forEach((t, k) => {
    if (others.length > 2 && k === skip) return;
    outlet(put(near, t, rim(t)), sec, outletLift(water, seed, k), rim(t) - ground(t, sec.half + .5), water === 'full');
  });
  yield;
  if (sec.shell || !first) return;
  const beside = -(sec.half + .3);
  if (over.length > 1) {
    const reach = Math.min(3.4, span / 2 - 1.2);
    home();
    rail(far, near, [-1, 0, 1].map(e => [gateAt + e * reach, ground(gateAt + e * reach, beside), beside]));
    ladder(near, gateAt - down * 1.4, -sec.inner, rim(gateAt) - sec.deep, rim(gateAt));
  }
  const t = free.at(-1);
  const y = ground(t, beside);
  const [x, z] = f.at(t, beside);
  board(out, S => put(S, t, y, beside, Math.PI), [x, z, -Math.sin(f.yaw), -Math.cos(f.yaw)], y);
  home();
}

export function* canal(site, env, out) {
  const sec = sectionOf(site.raised);
  const map = frame(site.x, site.z, site.yaw);
  let f = map;
  const line = yield* beside(site.length, ASIDE, v => {
    f = frame(...map.at(0, v), site.yaw);
    return [t => env.free(...f.at(t, 0), sec.half + .1), t => !!env.road(...f.at(t, 0), sec.half)];
  });
  if (!line) return;
  const ground = (t, v) => env.H(...f.at(t, v));
  const ctx = { f, sec, out, ground, water: waterOn(env.day, latitude(site.z)), seed: site.seed, day: env.day };
  for (const [k, run] of line.runs.entries()) yield* stretch({ ...ctx, seed: site.seed + k * 7 }, run, k === 0);
}
