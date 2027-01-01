// Tower cranes at work: the hook goes down over open ground, takes a load, goes up, the jib turns, the trolley runs out (a luffing jib is raised or lowered instead), the load
// goes down on the building that is being made, and all goes back. At night, on days off and in strong wind the jib points away from the wind and sways a little.
//   ESTIMATED, from the data of usual cranes: 0.45 turns a minute, hook 50 m a minute, trolley 40 m a minute, 25 s to sling a load and to take it off.
import { hash } from '../../../nature/kit.js';
import { hook, house, level, luffer, parked, raised, ring, rope, tip, trolley, RUNS } from '../../construction/crane.js';
import { LUFFING } from '../../construction/rules.js';
import { DARK, PLY, RUST, STEEL } from '../../construction/parts.js';
import { keyed, sample, stepsOf } from '../clock.js';
import { downwind, lifting } from '../hours.js';
import { frameOf, planOf } from '../plan.js';
import { about, aroundX, aroundY, between, gone, on, pose } from '../poses.js';
import { around, errand, into, openings, through, widest } from './reach.js';

const { PI, acos, abs, cos, max, min, sin } = Math;
const SLEW = .047;      // radians a second
const LIFT = .85;       // m/s
const RUN = .65;
const RAISE = .012;     // radians a second of a luffing jib
const SLING = 25;       // seconds
const UP = 4;           // metres under the jib that the hook is on the way
const HANGS = 3.6;      // metres from the hook block down to the foot of its load
const SWAY = [.05, 100]; // radians and seconds in the wind
const [FLAT, STEEP] = [.35, 1.32]; // of a luffing jib
const EVERY = 3;        // seconds from pose to pose

/** What hangs on the hook, from its foot at y = -HANGS: a bundle of bars, panels of formwork or a tub of concrete, in slings */
function loads(S, look) {
  const y = -HANGS;
  const kind = look % 3;
  const half = kind === 2 ? .5 : 1.7;
  if (kind === 0) S.box(0, y, 0, 4.6, .4, .5, RUST, { bottom: true });
  else if (kind === 1) S.box(0, y, 0, 3.6, .7, 1.2, PLY, { bottom: true });
  else S.bar([0, y, 0], [0, y + 1.3, 0], .45, .75, 8, STEEL, 2);
  for (const e of [-1, 1]) S.bar([e * half, y + (kind === 2 ? 1.3 : .6), 0], [0, -.85, 0], .025, .025, 3, DARK);
}

/** The angle of a luffing jib whose tip is r metres out */
const angleFor = (site, r) => max(FLAT, min(STEEP, acos(max(0, min(1, (r - 1) / site.reach)))));

/** Poses of the parts for: turn of the jib from where it rests, metres out (level) or angle of the jib (luffing), hook: metres under the jib's foot, laden */
function posesOf(site, [slew, out, down], laden) {
  const { high } = site;
  const top = pose([0, 0, 0], aroundY(slew));
  if (site.type !== LUFFING) {
    const low = [0, high - down, out];
    return [top, on(top, pose([0, 0, out])), on(top, between(low, [0, high + RUNS, out])), hanging(on(top, pose(low)), laden)].flat();
  }
  const l = luffer(site);
  const end = tip(site, out);
  const low = [0, high - down, end[2]];
  return [
    top,
    on(top, about(l.foot, aroundX(l.parked - out))),
    on(top, between(l.head, tip(site, out, l.stay))),
    on(top, between(low, end)),
    hanging(on(top, pose(low)), laden),
  ].flat();
}
const hanging = (at, laden) => [at, laden ? at : gone(at)];

const cord = S => rope(S, [0, 0, 0], [0, 1, 0]);
const block = S => hook(S, 0, 0);
const cargo = [0, 1, 2].map(k => S => loads(S, k));

function partsOf(site) {
  const { high } = site;
  const load = cargo[site.look % 3];
  if (site.type !== LUFFING) {
    const crown = (far, near) => { ring(far, near, high); level(far, near, site); };
    return [crown, S => trolley(S, high + RUNS, 0), cord, block, load];
  }
  const l = luffer(site);
  return [(far, near) => { ring(far, near, high); house(far, near, site); }, S => raised(S, site, l.parked), cord, cord, block, load];
}

/** What a crane can do where it stands. Kept with its machine, as the buildings do not change */
function survey(site, place, env) {
  const jib = place.y + site.high;
  const room = around(site, env);
  const run = widest(openings(site, room, jib));
  const draw = n => hash(Math.round(site.x), Math.round(site.z), 870 + n);
  const reach = site.type === LUFFING ? [site.reach * cos(STEEP) + 2, site.reach * cos(FLAT)] : [7, site.reach - 3];
  return { run, jib, room, task: run && errand(site, run, room, env, draw, reach) };
}

/** Of { yaw, r, y }: turn, out and how far the hook goes down there */
function jointsAt(site, { jib }, place, spot) {
  const out = site.type === LUFFING ? angleFor(site, spot.r) : spot.r;
  return { slew: spot.yaw - place.yaw, out, down: jib - spot.y - HANGS };
}

/** Rounds of work: they begin and end with the hook up over the place where loads are taken */
export function working(site, place, known) {
  const [a, b] = [known.task.from, known.task.to].map(s => jointsAt(site, known, place, s));
  b.slew = through(known.run, a.slew + place.yaw, b.slew + place.yaw) - place.yaw;
  const outward = site.type === LUFFING ? RAISE : RUN;
  const turn = max(abs(b.slew - a.slew) / SLEW, abs(b.out - a.out) / outward) + 5;
  const [ha, hb] = [a, b].map(s => max(2, (s.down - UP) / LIFT + 3));
  const keys = [[0, a.slew, a.out, UP]];
  const go = (seconds, slew, out, down) => keys.push([keys.at(-1)[0] + seconds, slew, out, down]);
  go(ha, a.slew, a.out, a.down);
  go(SLING, a.slew, a.out, a.down);
  const taken = keys.at(-1)[0];
  go(ha, a.slew, a.out, UP);
  go(turn, b.slew, b.out, UP);
  go(hb, b.slew, b.out, b.down);
  const set = keys.at(-1)[0];
  go(SLING, b.slew, b.out, b.down);
  go(hb, b.slew, b.out, UP);
  go(turn, a.slew, a.out, UP);
  go(6, a.slew, a.out, UP);
  return { cycle: keys.at(-1)[0], joints: t => keyed(keys, t), laden: t => t >= taken && t <= set };
}

const RESTING = 2; // steps after the end of a bridge

/** The joints of a crane that nobody works with */
function vane(site, place, known, point) {
  const [z, down] = parked(site);
  const yaw = into(known.run, downwind(point));
  return { slew: yaw - place.yaw, out: site.type === LUFFING ? luffer(site).parked : z, down: site.type === LUFFING ? -site.reach * sin(luffer(site).parked) * .45 : down, yaw };
}

/** From one resting pose to another */
function bridge(site, a, b, run, place) {
  const to = through(run, a.slew + place.yaw, b.slew + place.yaw) - place.yaw;
  const outward = site.type === LUFFING ? RAISE : RUN;
  const long = max(abs(to - a.slew) / SLEW, abs(b.out - a.out) / outward, abs(b.down - a.down) / LIFT) + 5;
  return { cycle: long + RESTING, once: true, joints: t => keyed([[0, a.slew, a.out, a.down], [long, to, b.out, b.down]], t), laden: () => false };
}

/** What is done in a mode: { cycle, joints(t), laden(t) }. Modes: work, vane:p (in a wind from point p), and once between them home:p, out:p, turn:p:q */
export function doing(site, place, known, mode) {
  const [what, point, next] = mode.split(':');
  if (!known.run) return { cycle: 60, joints: () => still(site), laden: () => false };
  const wind = p => vane(site, place, known, Number(p));
  const first = known.task && { ...jointsAt(site, known, place, known.task.from), down: UP };
  const over = (a, b) => bridge(site, a, b, known.run, place);
  if (what === 'turn') return over(wind(point), wind(next));
  if (first && what === 'work') return working(site, place, known);
  if (first && what === 'home') return over(first, wind(point));
  if (first && what === 'out') return over(wind(point), first);
  const [far, cycle] = SWAY;
  const { slew, out, down, yaw } = wind(point ?? 0);
  // it sways to the side where there is room
  const room = [1, -1].find(e => abs(into(known.run, yaw + e * far) - yaw) > far * .9) || 0;
  return { cycle, joints: t => [slew + room * far * (.5 - .5 * cos(2 * PI * t / cycle)), out, down], laden: () => false };
}

const still = site => {
  const [z, down] = parked(site);
  return site.type === LUFFING ? [0, luffer(site).parked, -site.reach * sin(luffer(site).parked) * .45] : [0, z, down];
};

export const crane = {
  reach: 480,
  fine: 45,
  cost: { corners: 780, parts: 6, texels: 1500 },
  idle: 'vane:0',
  mode: (_, clock) => (lifting(clock) ? 'work' : `vane:${clock.from}`),
  /** What comes between two modes. A bridge ends in what it leads to */
  between(from, to) {
    const parts = from.split(':');
    const point = parts[0] === 'work' || parts[0] === 'out' ? null : parts.at(-1);
    if (to === 'work') return point === null ? [] : [`out:${point}`];
    const next = to.split(':')[1];
    if (point === null) return [`home:${next}`];
    return point === next ? [] : [`turn:${point}:${next}`];
  },
  plan(site, mode, place, env) {
    const known = place.known ||= survey(site, place, env);
    const { cycle, once, joints, laden } = doing(site, place, known, mode);
    const n = stepsOf(cycle, EVERY);
    const all = sample(cycle, n, t => posesOf(site, joints(t), laden(t)));
    const draws = place.draws ||= partsOf(site);
    return planOf({
      ...frameOf(place), cycle, once, reach: site.reach + 16,
      tracks: draws.map((_, k) => ({ path: all.map(p => p[k]) })),
      parts: draws.map((draw, k) => ({ draw, track: k })),
    });
  },
};
