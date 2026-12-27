// What has just happened in the street, and what somebody standing there does about it. Whoever causes something calls post();
// the near citizens (npc.js), the far crowd (ambient-crowd.js) and the drivers (traffic-ext/) read the same list, so a blast, a crash
// or a car on the pavement means the same to everybody.
// No THREE and no DOM: node tests run it as it is. Every distance, share and time is an estimate, not a measurement.
// The order of behaviour (startle, a moment of not moving, then flight or looking on, mostly from a distance and few of them helping)
// follows what emergency studies describe; the numbers are ours.
const { min, max, hypot, floor, imul, exp } = Math;

// r: how far it is noticed (m), run: people nearer than this run away, ring: how far onlookers keep, life: seconds it stays of interest
export const KINDS = {
  blast:  { r: 140, run: 60, ring: 26, life: 45, fear: 1 },     // a vehicle explodes
  fire:   { r: 60,  run: 9,  ring: 16, life: 20, fear: .5 },    // a vehicle burns, renewed while it does
  danger: { r: 30,  run: 16, ring: 14, life: 3,  fear: .9 },    // somebody drives on the pavement or straight at people, renewed
  hit:    { r: 45,  run: 5,  ring: 3.2, life: 40, fear: .6 },   // a person has been run over
  crash:  { r: 55,  run: 6,  ring: 7,  life: 30, fear: .45 },   // vehicles or a vehicle and a post
  chase:  { r: 40,  run: 0,  ring: 9,  life: 5,  fear: .25 },   // police run after somebody, renewed
  land:   { r: 45,  run: 5,  ring: 8,  life: 14, fear: .5 },    // the suit comes down hard
  pass:   { r: 60,  run: 0,  ring: 0,  life: 1.5, fear: .2, brief: true }, // something flies past fast and low, renewed
  boom:   { r: 220, run: 0,  ring: 0,  life: 3,  fear: .35, brief: true }, // a bang from the sky
  shock:  { r: 30,  run: 0,  ring: 7,  life: 14, fear: .3 },    // stun gun, arrest, a fight
  theft:  { r: 40,  run: 5,  ring: 9,  life: 16, fear: .45 },   // a driver is dragged out of the car
  pursuit: { r: 70, run: 0,  ring: 0,  life: 4,  fear: .22 },   // patrol cars chase a car down the road, renewed while they do
};
// Use the same road height for noticing a collision and joining a report.
// Fire, a blast and sounds can still reach people on other levels.
export function reachesLevel(e, y) {
  if (y == null || e.y == null) return true;
  const d = Math.abs(e.y - y);
  return e.kind === 'hit' || e.kind === 'crash' ? d < 2.5 : d <= 12;
}
const MAX = 12;
let nextId = 1;

export function createStreetEvents(clock = () => performance.now() / 1000) {
  const list = [];
  // power 0 to 1 scales the reach. The same kind from the same source (or within 6 m) renews the entry instead of adding one.
  function post(kind, x, z, { y = 0, power = 1, vx = 0, vz = 0, who = null } = {}) {
    const K = KINDS[kind]; if (!K || !Number.isFinite(x) || !Number.isFinite(z)) return null;
    const t = clock(); live(t);
    const road = kind === 'hit' || kind === 'crash';
    let e = list.find(q => q.kind === kind && (!road || reachesLevel(q, y)) && (who ? q.who === who : hypot(q.x - x, q.z - z) < 6));
    if (e) { e.x = x; e.z = z; e.y = y; e.vx = vx; e.vz = vz; e.last = t; e.power = max(e.power, power); return e; }
    if (list.length >= MAX) list.splice(list.reduce((o, q, i) => q.last < list[o].last ? i : o, 0), 1);
    e = { id: nextId++, kind, x, y, z, vx, vz, who, power: min(1, max(.1, power)), at: t, last: t, K };
    list.push(e); return e;
  }
  function live(t = clock()) { for (let i = list.length; i--;) if (t - list[i].last > list[i].K.life) list.splice(i, 1); return list; }
  // the event that matters most at a place: fear that falls off with distance. fresh: only what is younger than this (s)
  function at(x, z, y = null, fresh = Infinity) {
    let best = null, bw = .04; const t = clock();
    for (const e of live(t)) {
      if (t - e.last > fresh || !reachesLevel(e, y)) continue;
      const d = hypot(x - e.x, z - e.z), R = e.K.r * (.5 + .5 * e.power); if (d > R) continue;
      const w = e.K.fear * (1 - d / R); if (w > bw) { bw = w; best = e; }
    }
    return best;
  }
  return { list, post, at, live, get any() { return list.length > 0; }, clear() { list.length = 0; } };
}

const roll = (seed, id, k) => { let h = imul(seed ^ imul(id, 2654435761), 1597334677) ^ imul(k + 1, 3812015801); h = imul(h ^ h >>> 15, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };

// What one person does. Always the same answer for the same person and event, so no state is needed to ask again.
//  seed: the person's number, age: years, b5: [openness, conscientiousness, extraversion, agreeableness, neuroticism] about -1 to 1
//  -> null, or { act, delay, dur, ring, speed }
//  act: 'flee' run away, 'duck' crouch covering the head then flee, 'watch' stand and look, 'film' hold the phone up, 'call' ring 112 or
//  119, 'help' go to the person on the ground, 'glance' only turn the head and walk on
export function respond(e, seed, d, age = 35, b5 = null) {
  const K = e.K, R = K.r * (.5 + .5 * e.power); if (d > R) return null;
  const [, , E = 0, A = 0, N = 0] = b5 || [], near = 1 - d / R, kid = age < 13, old = age >= 70;
  const q = roll(seed, e.id, 0), run = K.run * (.6 + .4 * e.power) * (1 + .25 * N);
  const delay = .15 + .45 * roll(seed, e.id, 1) + (old ? .25 : 0) + d / 340;   // sound first, then a moment to understand
  if (K.brief) return q < .35 + .5 * near ? { act: 'glance', delay, dur: 1.2 + 2 * roll(seed, e.id, 6), ring: 0, speed: 0 } : null;
  // over in seconds and out on the road: nobody walks up to it, some stand and look or film from where they are
  if (e.kind === 'pursuit') {
    if (q > .35 + .5 * near) return null; const stand = q < .1 + .22 * near && !old;
    return { act: !stand ? 'glance' : !kid && age < 60 && roll(seed, e.id, 7) < .4 ? 'film' : 'watch', delay, dur: stand ? 3.5 + 3.5 * roll(seed, e.id, 5) : 1.4 + 1.8 * roll(seed, e.id, 6), ring: max(12, d), speed: 1.2 };
  }
  if (d < run) {
    const speed = (kid ? 3 : old ? 1.9 : 3.6) * (.88 + .24 * roll(seed, e.id, 2));
    // very near a blast most people drop first
    if (e.kind === 'blast' && d < run * .6 && q < .7) return { act: 'duck', delay: .08 + .15 * q, dur: 1.1 + 1.4 * roll(seed, e.id, 3), ring: run + 12, speed };
    return { act: 'flee', delay, dur: 4 + 5 * roll(seed, e.id, 3), ring: run + 8 + 16 * q, speed };
  }
  const ring = K.ring * (.9 + .5 * roll(seed, e.id, 4)), dur = 7 + 13 * roll(seed, e.id, 5) * (1 + .3 * E);
  if ((e.kind === 'hit' || e.kind === 'crash') && !kid && !old && d < 18 && q < .1 + .05 * A) return { act: 'help', delay: delay + .4, dur: dur + 8, ring: 1.1, speed: 2.4 };
  const stay = (kid ? .25 : .5) * (.35 + .65 * near) + .1 * E;
  if (q > stay + .1) return q < .93 ? { act: 'glance', delay, dur: 1.2 + 1.8 * roll(seed, e.id, 6), ring: 0, speed: 0 } : null;
  const p = roll(seed, e.id, 7), callers = e.kind === 'chase' || e.kind === 'shock' || e.kind === 'theft' ? 0 : .16;
  return { act: !kid && p < callers ? 'call' : !kid && age < 65 && p < callers + .3 ? 'film' : 'watch', delay, dur, ring, speed: 1.5 };
}

// The direction to run: away from the event, and out of the way of something moving rather than along its path
export function away(e, x, z, out = {}) {
  let dx = x - e.x, dz = z - e.z; const L = hypot(dx, dz) || 1, v = hypot(e.vx, e.vz);
  dx /= L; dz /= L;
  if (v > 1.5) {
    const fx = e.vx / v, fz = e.vz / v, s = dx * -fz + dz * fx >= 0 ? 1 : -1, k = min(1, v / 8) * max(0, dx * fx + dz * fz);
    dx = dx * (1 - k) - fz * s * k; dz = dz * (1 - k) + fx * s * k;
  }
  const n = hypot(dx, dz) || 1; out.x = dx / n; out.z = dz / n; return out;
}

// one list for the whole page. Producers may run before this file has arrived: they call globalThis.__koopStreetEvents?.post(...)
export const street = globalThis.__koopStreetEvents ||= createStreetEvents();
