// Where the jib of a tower crane may turn: not through a building of its site that stands higher than the jib, nor through the mast of another crane; and two cranes of about
// the same height whose jibs could meet keep each to its own side of the middle between them, as the zones that are set for cranes on real sites.
// ESTIMATED: how near a jib may come. What the map of the game has outside the site is not looked at: the still crane did not either.
import { STOREY, standing } from '../../construction/rules.js';
import { store } from '../../construction/real.js';

const { PI, cos, hypot, max, sin } = Math;
export const STEPS = 120;       // directions that are looked at
const STEP = 2 * PI / STEPS;
const AROUND = 3.4;             // metres round a building: nets, formwork
const OVER = 2;                 // metres over its slab: formwork, men, bars
const UNDER = 9;                // metres under the jib that hook, slings and load take on the way
const MAST = 2.6;               // metres kept from the middle of another mast
const COUNTER = 15;             // metres behind the mast that the counter jib takes
const ALIKE = 6.5;              // metres of height between two cranes from which one jib passes over the other
const HIGHER = new Set(['tower', 'frame', 'hall']);

/** The buildings and cranes of the site that a crane reaches. base: height of its foot */
export function around(site, env) {
  const near = store.near(site.x, site.z, site.reach + AROUND).filter(s => s !== site);
  const bodies = near.filter(s => HIGHER.has(s.kind)).map(s => ({
    x: s.x, z: s.z, s: sin(s.yaw), c: cos(s.yaw), a: s.long / 2 + AROUND, b: s.wide / 2 + AROUND,
    top: env.H(s.x, s.z) + (s.kind === 'hall' ? s.high : standing(s)) + OVER,
    flat: env.H(s.x, s.z) + (s.kind === 'hall' ? s.high : s.built * STOREY[s.kind]),
  }));
  const cranes = near.filter(s => s.kind === 'crane').map(s => ({ x: s.x, z: s.z, reach: s.reach, top: env.H(s.x, s.z) + s.high }));
  return { bodies, cranes };
}

export const within = (o, x, z, more = 0) => {
  const [dx, dz] = [x - o.x, z - o.z];
  return Math.abs(o.c * dx - o.s * dz) < o.a + more && Math.abs(o.s * dx + o.c * dz) < o.b + more;
};

/** For each direction (yaw in the world) whether the jib may stand there. jib: height of its foot over the sea */
export function openings(site, { bodies, cranes }, jib) {
  const tall = bodies.filter(b => b.top > jib - UNDER);
  return Array.from({ length: STEPS }, (_, i) => {
    const [s, c] = [sin(i * STEP), cos(i * STEP)];
    for (const o of cranes) {
      const [dx, dz] = [o.x - site.x, o.z - site.z];
      const far = hypot(dx, dz);
      const ahead = s * dx + c * dz;
      const aside = Math.abs(c * dx - s * dz);
      if (o.top > jib - 2 && aside < MAST && ahead > -COUNTER - MAST && ahead < site.reach + MAST) return false;
      if (Math.abs(o.top - jib) < ALIKE && far < site.reach + o.reach && ahead > 0 && ahead * site.reach > far * far / 2) return false;
    }
    for (const b of tall) for (let r = -COUNTER; r <= site.reach; r += 2) if (within(b, site.x + s * r, site.z + c * r)) return false;
    return true;
  });
}

/** The longest run of open directions: { from, to } as numbers of steps, to may go beyond a whole turn. whole: all of them are open. null: none */
export function widest(open) {
  if (open.every(Boolean)) return { from: 0, to: STEPS - 1, whole: true };
  let best = null;
  for (let i = 0; i < STEPS; i++) {
    if (!open[i] || open[(i + STEPS - 1) % STEPS]) continue;
    let n = 0;
    while (open[(i + n) % STEPS]) n++;
    if (!best || n - 1 > best.to - best.from) best = { from: i, to: i + n - 1, whole: false };
  }
  return best;
}

/** A yaw as a number in the run, moved to its nearer end if it lies outside */
export function into(run, yaw) {
  let i = yaw / STEP;
  if (run.whole) return yaw;
  const mid = (run.from + run.to) / 2;
  i += STEPS * Math.round((mid - i) / STEPS);
  return Math.max(run.from, Math.min(run.to, i)) * STEP;
}

/** The way from one yaw to another through the run: the second yaw, turned by whole turns so that going there directly stays open */
export function through(run, from, to) {
  if (!run.whole) return into(run, to);
  return to + 2 * PI * Math.round((from - to) / (2 * PI));
}

/**
 * Where a crane takes its loads up and where it sets them down: { from, to } as { yaw, r, y } with y the height of the ground or slab there. at(yaw, r): the place in the
 * world. draw(n): a number from 0 to 1. Up from open ground, down on the building that is being made if it reaches one
 */
export function errand(site, run, { bodies }, env, draw, [least, most]) {
  const spots = [];
  for (let i = run.from; i <= run.to; i += 3) {
    for (let r = least; r <= most; r += 4) {
      const [x, z] = [site.x + sin(i * STEP) * r, site.z + cos(i * STEP) * r];
      const on = bodies.find(b => within(b, x, z, -AROUND - 1.5));
      if (!on && bodies.some(b => within(b, x, z, 1.5))) continue;
      spots.push({ yaw: i * STEP, r, y: on ? on.flat : env.H(x, z), on: !!on, wet: env.cover(x, z) === 3 });
    }
  }
  const ground = spots.filter(s => !s.on && !s.wet);
  if (!ground.length) return null;
  const roofs = spots.filter(s => s.on);
  const to = roofs.length ? roofs[Math.floor(draw(1) * roofs.length)] : ground[Math.floor(draw(1) * ground.length)];
  const apart = s => {
    const d = Math.abs(s.yaw - to.yaw);
    return run.whole ? Math.min(d, 2 * PI - d) : d;
  };
  // about a quarter turn away
  const from = ground.reduce((a, s) => (Math.abs(apart(s) - 1.4) + .02 * Math.abs(s.r - to.r) < Math.abs(apart(a) - 1.4) + .02 * Math.abs(a.r - to.r) ? s : a));
  return max(apart(from), .02) < .03 && from.r === to.r ? null : { from, to };
}
