// Who lives on the tidal flats and what they do: pure rules, no three.js. Drawn by mud-life.js.
//   Mud crab (칠게, Macrophthalmus japonicus): shell 40 x 26 mm, two to four burrows each, on the upper muddy flat up to one or two kilometres out, hardly active in
//   winter (Seoul National University, Laboratory of Benthic Ecology, 우리나라 저서생물). Mudskipper (짱뚱어): 15 to 20 cm, rests in its burrow from November to April
//   (National Marine Biodiversity Institute, National Institute of Fisheries Science). Fiddler crab (농게): along the seepweed, males wave their one big claw.
//   ESTIMATED: how many to a square metre, how near one may come, every single animal.
import { chance } from './sea-farms-plan.js';

const { hypot, sin, cos, atan2, min, max, PI, floor } = Math;
export const CRAB = 0;
export const FIDDLER = 1;
export const SKIPPER = 2;
export const NAMES = ['mud crab', 'fiddler crab', 'mudskipper'];
/** Cell of the grid in metres: one burrow or none in each */
export const CELL = 1.1;
/** flee: metres at which it runs for its burrow. go, run: metres a second. roam: metres from the burrow. size: metres */
export const WAYS = [
  { flee: 3.6, go: .10, run: 1.1, roam: .45, size: .044 },
  { flee: 3.0, go: .08, run: .9, roam: .35, size: .034 },
  { flee: 4.6, go: .16, run: 1.9, roam: .8, size: .17 },
];

/** Share of a kind that comes out. day: 0 to 365, night: 0 to 1 */
export function awake(kind, day, night = 0) {
  const ramp = (a, b, c, d) => max(0, min(1, (day - a) / (b - a), (d - day) / (d - c)));
  const year = kind === SKIPPER ? ramp(105, 135, 275, 304) : kind === FIDDLER ? ramp(100, 130, 280, 310) : max(.04, ramp(75, 110, 300, 335));
  return year * (1 - .8 * night);
}
// The density draw depends only on the sea texture and cell. Reject
// unlikely cells before evaluating the six layers of terrain noise.
export function possible(i, j, mud, out) {
  if (mud < .45) return false;
  const many = .62 * min(1, (mud - .45) / .3) * (1 - min(1, max(0, (out - .25) / .45)));
  return chance(i, j, 300) <= many;
}

/**
 * The burrow of a grid cell: { x, z, kind, size, turn } or null. ground: as groundOf() of flat-ground.js gives it, with the share of the way out to the lowest water
 */
export function burrow(i, j, ground, out) {
  if (ground.firm < .5 || ground.creek > .5 || !possible(i, j, ground.mud, out)) return null;
  const draw = k => chance(i, j, 300 + k);
  const r = draw(1);
  const kind = out < .1 ? (r < .6 ? FIDDLER : CRAB) : r < .13 ? SKIPPER : CRAB;
  return { x: (i + .15 + .7 * draw(2)) * CELL, z: (j + .15 + .7 * draw(3)) * CELL, kind, up: ground.up, size: .75 + .45 * draw(4), turn: draw(5) * 2 * PI, luck: draw(6), i, j };
}

// Estimated behaviour on a moving waterline. Measure in metres above
// water, so the same burrow responds differently to spring and neap tides.
// A little extra clearance on the ebb prevents repeated exits in ripples.
const RETURN = [.065, .085, .04];
export function wetMargin(hole) {
  return RETURN[hole.kind] * hole.size;
}

/** A new animal at its burrow. out: whether it is outside to begin with */
export function animal(hole, outside) {
  const a = hole.turn;
  const r = outside ? WAYS[hole.kind].roam * (.3 + .7 * hole.luck) : 0;
  return { hole, x: hole.x + cos(a) * r, z: hole.z + sin(a) * r, yaw: a, up: outside ? 1 : 0, state: outside ? 'feed' : 'hidden', wait: 1 + 5 * hole.luck, tx: 0, tz: 0, step: 0, jump: 0, wave: 0, margin: wetMargin(hole), sheltered: false, dip: 0 };
}
/**
 * One step of an animal. px, pz: the player, fast: speed of the player. rnd(): 0 to 1. Returns the animal.
 * hidden -> peek -> feed <-> walk. The water sends them home even
 * when the player stays still. dry is the clearance at the burrow.
 */
export function live(b, dt, px, pz, fast, rnd, dry = Infinity) {
  const { hole } = b;
  const W = WAYS[hole.kind];
  const dx = b.x - px, dz = b.z - pz;
  const radius = W.flee * (fast > 2 ? 1.5 : fast > .2 ? 1 : .45);
  const danger = dx * dx + dz * dz < radius * radius;
  if (dry <= b.margin) b.sheltered = true;
  else if (b.sheltered && dry > b.margin + .035) {
    b.sheltered = false;
    if (b.state === 'hidden') b.wait = 1 + 6 * hole.luck;
  }
  if (b.sheltered && b.state !== 'hidden' && b.state !== 'flee') b.state = 'return';
  if (danger && b.state !== 'hidden' && b.state !== 'flee') b.state = 'flee';
  b.wait -= dt;
  b.wave = 0;
  b.dip = 0;
  const to = (x, z, v) => {
    const dx = x - b.x;
    const dz = z - b.z;
    const d = hypot(dx, dz);
    const s = min(d, v * dt);
    if (d > 1e-4) {
      b.x += dx / d * s;
      b.z += dz / d * s;
      // crabs walk sideways, a mudskipper goes head first
      const face = atan2(dx, dz) + (hole.kind === SKIPPER ? 0 : PI / 2);
      const turn = ((face - b.yaw + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
      b.yaw += turn * min(1, dt * 14);
      b.step += s;
    }
    return d - s < .004;
  };
  if (b.state === 'return') {
    if (to(hole.x, hole.z, W.run * .6)) {
      b.state = 'hidden';
      b.wait = 2 + 5 * hole.luck;
    }
  } else if (b.state === 'flee') {
    if (hole.kind === SKIPPER) b.jump = (b.jump + dt * 4.5) % 1;
    if (to(hole.x, hole.z, W.run)) {
      b.state = 'hidden';
      b.jump = 0;
      b.wait = 9 + 22 * rnd();
    }
  } else if (b.state === 'hidden') {
    b.up = max(0, b.up - dt * 7);
    if (b.sheltered) return b;
    if (b.wait < 0) {
      // A still observer can watch the animal reappear closer to home.
      // Keep room for a full foraging trip without immediately fleeing.
      const clear = radius + W.roam;
      if (hypot(hole.x - px, hole.z - pz) < clear) b.wait = 3 + 5 * rnd();
      else {
        b.state = 'peek';
        b.wait = 1 + 3 * rnd();
      }
    }
  } else if (b.state === 'peek') {
    b.up = min(1, b.up + dt * 1.5);
    if (b.wait < 0) b.state = 'feed';
  } else if (b.state === 'walk') {
    if (to(b.tx, b.tz, W.go)) {
      b.state = 'feed';
      b.wait = 1.5 + 6 * rnd();
    }
  } else {
    // Two short waves and a rest. Mudskippers lower their heads to
    // graze in bursts between trips, with a different phase at each hole.
    const phase = (max(0, b.wait) + hole.luck * 3) % 4;
    if (hole.kind === FIDDLER && hole.luck > .5 && phase < 2.4) {
      b.wave = .5 - .5 * cos(phase * (2 * PI / 1.2));
    } else if (hole.kind === SKIPPER && phase < 1.8) {
      b.dip = .5 - .5 * cos(phase * (2 * PI / .6));
    }
    if (b.wait < 0) {
      const a = rnd() * 2 * PI;
      const r = W.roam * rnd() ** .5;
      b.tx = hole.x + cos(a) * r;
      b.tz = hole.z + sin(a) * r;
      b.state = 'walk';
    }
  }
  return b;
}
/** Height of a hop, 0 to 1 */
export const hop = phase => sin(phase * PI);
/** Grid cells within r of a point, nearest first: [[i, j, distance]] */
export function around(x, z, r, accept) {
  const out = [];
  const n = Math.ceil(r / CELL);
  const ci = floor(x / CELL);
  const cj = floor(z / CELL);
  for (let i = ci - n; i <= ci + n; i++) {
    for (let j = cj - n; j <= cj + n; j++) {
      if (accept && !accept(i, j)) continue;
      const d = hypot((i + .5) * CELL - x, (j + .5) * CELL - z);
      if (d < r) out.push([i, j, d]);
    }
  }
  return out.sort((a, b) => a[2] - b[2]);
}
