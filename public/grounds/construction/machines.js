// Machines that wait on a site: a tracked excavator of the 20 tonne class, a dump truck of 15 tonnes, and the rig that drives piles.
// ESTIMATED: usual sizes of these classes (excavator 9.5 m with its arm out, 2.8 m wide, cab 3 m high; dump truck 8.2 by 2.5 m; rig with a leader of 24 to 33 m).
// They stand still here, their buckets on the ground; what moves of them has functions of its own for public/grounds/motion/machines/diggers.js. No maker's shape, badge or colour scheme is copied.
import { hash, mix, tint } from '../../nature/kit.js';
import { prism, rim, wheel } from '../../countryside/town/forms.js';
import { give, moves } from '../motion/claims.js';
import { LIT } from './rules.js';
import { CONCRETE, DARK, EARTH, ORANGE, RED, STEEL, WHITE, YELLOW, beam, blade, block, seat, stand } from './parts.js';

const GLASS = [.2, .26, .3];
const PAINTS = [YELLOW, YELLOW, ORANGE, [.62, .6, .22]];
const CABS = [[.7, .7, .67], [.3, .42, .55], [.62, .55, .24], [.45, .5, .47]];

/** Tracks with rounded ends, along v */
function tracks({ far, near }, long, wide, r, apart) {
  for (const e of [-1, 1]) {
    const [x0, x1] = [e * apart / 2 - wide / 2, e * apart / 2 + wide / 2];
    const h = long / 2;
    prism(far, [[-h + r * .4, 0], [h - r * .4, 0], [h, r], [h - r * .5, 2 * r], [-h + r * .5, 2 * r], [-h, r]], x0, x1, DARK);
    for (let i = 0; i < 5; i++) near.bar([x0 - .02, r * .75, (i / 4 - .5) * (long - 1.4)], [x1 + .02, r * .75, (i / 4 - .5) * (long - 1.4)], r * .5, r * .5, 6, [.27, .26, .25], 2);
  }
}

/** A flat arm between two points of the plane x: [y, z] each, thick there */
function arm(S, x, wide, a, b, thickA, thickB, col) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  const at = (p, t) => [p[1] + n[1] * t, p[0] + n[0] * t];
  prism(S, [at(a, -thickA / 2), at(b, -thickB / 2), at(b, thickB / 2), at(a, thickA / 2)], x - wide / 2, x + wide / 2, col);
}

const DIG_BACK = -1.6; // metres that the tracks stand back from the middle of the site: the arm reaches to the front
/** Hinges of the arm at rest, [x, y, z] in the frame of the tracks */
export const HINGES = { boom: [.25, 1.6, 1], stick: [.25, 3.5, 4.8], bucket: [.25, 1.1, 5.6], teeth: [.25, .02, 5.5] };
const paintOf = site => PAINTS[site.look % 4];

/** Engine, cab and counterweight on the ring over the tracks */
export function body(far, near, site) {
  const paint = paintOf(site);
  far.box(0, 1, -.35, 2.7, 1.05, 3, paint);
  far.box(0, 1, -2.1, 2.6, 1, .7, tint(DARK, 1.5)); // counterweight
  far.box(-.85, 1, 1.2, .95, 1.9, 1.5, paint, { taper: .94 });
  for (const [u, v, w, d] of [[-.85, 1.97, .8, .03], [-1.34, 1.2, .03, 1.2], [-.36, 1.2, .03, 1.2]]) near.box(u, 1.7, v, w, .95, d, GLASS);
  near.box(.75, 2.05, -.8, .9, .22, 1.4, tint(paint, .85));
  near.bar([.9, 2.05, -1.3], [.9, 2.6, -1.3], .06, .06, 5, DARK, 1);
}
export function boom(far, near, site) {
  const paint = paintOf(site);
  arm(far, .25, .42, [1.6, 1], [3.9, 3.4], .5, .62, paint);
  arm(far, .25, .4, [3.9, 3.4], [3.3, 4.9], .62, .4, paint);
  for (const u of [-.02, .52]) near.bar([u, 1.5, 1.4], [u, 3.1, 2.9], .07, .05, 5, STEEL);
  near.bar([.25, 4.2, 3], [.25, 3.9, 4.6], .06, .05, 5, STEEL);
}
export const stick = (far, near, site) => arm(far, .25, .32, [3.6, 4.7], [1.1, 5.6], .5, .3, paintOf(site));
export function bucket(far, near) {
  prism(far, [[5.1, 1.15], [5.75, 1.05], [6, .35], [5.6, .02], [5.05, .3]], -.35, .85, DARK);
  for (let i = 0; i < 4; i++) near.box(-.2 + .3 * i, -.02, 5.45, .1, .12, .3, STEEL);
}

export function* excavator(site, f, env, out) {
  const at = seat(site, f, env, 3, 7, 1.2);
  if (!at) return;
  const { far, near } = out;
  const digs = moves(site);
  const [x, z] = f.world(0, DIG_BACK);
  const place = { x, y: at.y - at.drop / 2 + .1, z, yaw: site.yaw };
  stand(out, { x, z, yaw: site.yaw }, place.y);
  tracks(out, 4.3, .6, .45, 2.2);
  far.box(0, .5, 0, 1.6, .5, 2, DARK);
  yield;
  if (digs) yield* give(site, out, place);
  else for (const draw of [body, boom, stick, bucket]) draw(far, near, site);
  block(out, f, 0, DIG_BACK, 2.9, 4.6, at.y + 2.9);
  f.solid(out, .25, DIG_BACK + 5.3, .6, 1.2);
}

const skipPaint = site => mix(STEEL, CABS[(site.look >> 2) % 4], .5);
/** The hinge of the body over the hind axles: [x, y, z] */
export const TIPS = [0, 1.05, -3.8];
export const loaded = site => hash(site.look, 1, 85) < .5;
/** The tipping body, dark inside */
export function skip(far, near, site) {
  const paint = skipPaint(site);
  prism(far, [[1.8, 1.05], [1.95, 2.35], [-4.1, 2.35], [-3.8, 1.05]], -1.24, 1.24, paint);
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) near.box(e * 1.26, 1.1, 1.3 - i, .07, 1.22, .09, tint(paint, .85));
}
export function load(far, near, site) {
  const full = loaded(site);
  far.box(0, 2.35, -1.1, 2.3, .28, 5.6, full ? EARTH : tint(DARK, .8), { taper: full ? .7 : 1 });
}

/** Dump truck with two axles behind: cab in front, body with sloping ends, sometimes loaded */
export function* dump(site, f, env, out) {
  const at = seat(site, f, env, 2.5, 8, 1);
  if (!at) return;
  const { far, near } = out;
  stand(out, site, at.y - at.drop / 2 + .1);
  const cab = CABS[site.look % 4];
  const tips = moves(site);
  far.box(0, .75, -.3, 1, .3, 7.4, DARK);
  prism(far, [[2.1, .75], [4, .75], [4.05, 1.8], [3.75, 2.85], [2.1, 2.9]], -1.22, 1.22, cab);
  far.quad([-1.05, 1.85, 4.07], [1.05, 1.85, 4.07], [1.05, 2.7, 3.83], [-1.05, 2.7, 3.83], GLASS);
  if (tips) yield* give(site, out, { x: site.x, y: at.y - at.drop / 2 + .1, z: site.z, yaw: site.yaw });
  else {
    skip(far, near, site);
    load(far, near, site);
  }
  yield;
  for (const z of [3, -1.9, -3.2]) for (const e of [-1, 1]) {
    wheel(far, e * 1, z, .5, .34, 8);
    rim(near, e * 1, z, .5, .34, .5, STEEL);
  }
  for (const e of [-1, 1]) {
    near.box(e * 1.23, 1.75, 3.1, .03, .7, .9, GLASS);
    near.box(e * .85, .95, 4.06, .4, .2, .05, [.75, .74, .68]);
    near.box(e * 1.4, 2, 3.9, .16, .4, .1, DARK);
  }
  near.box(0, .55, 4, 2.4, .32, .14, DARK);
  block(out, f, 0, 0, 2.5, 8.2, at.y + 2.6);
}

const LEADER = 3.1; // metres before the middle of the tracks
const rigPaint = site => [YELLOW, [.32, .43, .55], ORANGE][site.look % 3];
/** Metres to the head of the pile that is driven */
export const pileTop = site => site.high * (.35 + .35 * hash(site.look, 2, 86));
/** The hammer on the head of the pile */
export const hammer = (far, near, site) => far.box(0, pileTop(site), LEADER + .65, .8, 3.4, .8, tint(rigPaint(site), .8), { bottom: true });

/** Pile driver: tracks, machine house, a leader held by two stays, a pile under its hammer */
export function* rig(site, f, env, out) {
  const at = seat(site, f, env, 4.5, 7, 1.4);
  if (!at) return;
  const { far, near } = out;
  const { high } = site;
  const paint = rigPaint(site);
  stand(out, site, at.y);
  tracks(out, 5.4, .8, .5, 3.4);
  far.box(0, .9, -1, 3, 2, 4.4, paint);
  far.box(-1.1, .9, 1.7, 1, 2.1, 1.3, tint(paint, .9));
  near.box(-1.1, 1.8, 2.37, .8, .95, .03, GLASS);
  // the leader: two chords and their lattice
  const z = LEADER;
  for (const x of [-.35, .35]) beam(far, [x, .2, z], [x, high, z], .1, tint(RED, .95));
  const n = Math.round(high / 2.4);
  for (let i = 0; i < n; i++) blade(far, [i % 2 ? .35 : -.35, .4 + (high - 1) * i / n, z], [i % 2 ? -.35 : .35, .4 + (high - 1) * (i + 1) / n, z], [0, .22, 0], RED);
  yield;
  for (const e of [-1, 1]) beam(far, [e * 1.2, 2.6, -2.6], [e * .3, high * .62, z - .1], .1, STEEL);
  far.box(0, high, z, 1.3, .5, .9, DARK, { bottom: true });
  const drop = pileTop(site);
  const beats = moves(site);
  if (beats) yield* give(site, out, { x: site.x, y: at.y, z: site.z, yaw: site.yaw });
  else hammer(far, near, site);
  far.bar([0, 0, z + .65], [0, drop, z + .65], .25, .25, 6, CONCRETE);
  for (const x of [-.15, .15]) near.bar([x, drop + 3.4, z + .6], [x, high, z + .3], .02, .02, 3, DARK);
  near.box(0, 2.95, -1, 1.2, .5, 2, WHITE);
  if (high >= LIT) far.mark(0, 1).box(0, high + .5, z, .3, .3, .3, RED).mark();
  block(out, f, 0, -.4, 4.2, 5.6, at.y + 2.9);
  f.solid(out, 0, z + .4, .7, 3);
}
