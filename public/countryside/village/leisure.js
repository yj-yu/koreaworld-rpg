// Outdoor exercise machines beside the hall, and a bicycle on its stand.
// ESTIMATED: which two machines a village has, their sizes and colours, after the kinds the counties put up everywhere: an air walker, a waist twister, a shoulder wheel.
import { hash, tint } from '../../nature/kit.js';
import { TURN } from './forms.js';

const { cos, sin } = Math;
const COLOURS = [[[.2, .42, .62], [.85, .72, .25]], [[.3, .5, .32], [.82, .8, .74]], [[.62, .3, .22], [.82, .8, .74]]];
const RUBBER = [.13, .13, .14];
const PLATE = [.4, .42, .43];

/** Two platforms swing between posts under a bar for the hands */
function walker(S, a, b) {
  for (const e of [-1, 1]) {
    S.bar([e * .55, -.2, -.1], [e * .55, 1.3, -.1], .045, .045, 6, a, 1);
    const x = e * .2;
    S.bar([x, 1.2, -.1], [x, .28, -.1 + e * .22], .034, .034, 3, b);
    S.box(x, .22, -.1 + e * .22, .15, .06, .38, RUBBER, { bottom: true });
  }
  S.bar([-.55, 1.2, -.1], [.55, 1.2, -.1], .04, .04, 6, a, 2);
  S.bar([-.42, 1.38, .22], [.42, 1.38, .22], .034, .034, 3, b, 2);
  for (const e of [-1, 1]) S.bar([e * .42, 1.38, .22], [e * .55, 1.24, -.1], .034, .034, 3, b);
}

/** Three turning plates round a post with a ring to hold */
function twister(S, a, b) {
  S.bar([0, -.2, 0], [0, 1.35, 0], .055, .055, 7, a, 1);
  for (let i = 0; i < 3; i++) {
    const t = i / 3 * TURN;
    const at = (q, y) => [sin(t) * q, y, cos(t) * q];
    const next = (q, y) => [sin(t + TURN / 3) * q, y, cos(t + TURN / 3) * q];
    S.bar(at(0, .1), at(.5, .1), .04, .04, 4, a);
    S.bar(at(.5, .1), at(.5, .16), .17, .17, 9, PLATE, 1);
    S.bar(at(0, 1.2), at(.3, 1.2), .034, .034, 3, b);
    S.bar(at(.3, 1.2), next(.3, 1.2), .034, .034, 3, b);
  }
}

/** A wheel with grips on a post */
function wheel(S, a, b) {
  S.bar([0, -.2, 0], [0, 1.75, 0], .06, .05, 7, a, 1);
  const n = 10;
  const at = i => [cos(i / n * TURN) * .36, 1.35 + sin(i / n * TURN) * .36, .16];
  for (let i = 0; i < n; i++) S.bar(at(i), at(i + 1), .034, .034, 3, b);
  for (let i = 0; i < 2; i++) S.bar(at(i * 2.5), at(i * 2.5 + 5), .03, .03, 3, b);
  S.bar([0, 1.35, .04], [0, 1.35, .19], .04, .04, 6, a, 1);
  S.bar([.36, 1.35, .16], [.36, 1.35, .3], .03, .03, 3, RUBBER, 1);
}

const MACHINES = [walker, twister, wheel];

export function* exercise(env, out, p) {
  const seed = Math.round(p.x) * 11 + Math.round(p.z);
  const [a, b] = COLOURS[Math.floor(hash(seed, 1) * 3)];
  const first = Math.floor(hash(seed, 2) * 3);
  const c = cos(p.yaw);
  const s = sin(p.yaw);
  for (let i = 0; i < 2; i++) {
    const u = (i ? 1 : -1) * .95;
    const x = p.x + c * u;
    const z = p.z - s * u;
    const y = env.H(x, z);
    const kind = (first + i) % 3;
    MACHINES[kind](out.near.at(x, y, z, p.yaw), a, b);
    out.far.at(x, y, z, p.yaw).box(0, -.2, 0, 1.3, .24, .9, [.62, .61, .58]);
    out.solid(x, z, .5, y + 1.3);
    if (out.coll) {
      const stations = env.exerciseStations ||= stationReader(env);
      stations.add(out.coll, { x, y, z, yaw: p.yaw, c, s, kind });
    }
    yield;
  }
}

// The two machines share the site's collision array. Nature publishes
// that exact array only after a complete build. A dropped or superseded
// mesh releases its stations without keeping the village tile alive.
function stationReader(env) {
  const groups = new WeakMap();
  const nearby = [];
  let active, pending, start;
  function leave() {
    nearby.length = 0;
    active?.close();
    active = null;
  }
  function look(sites, x, z) {
    nearby.length = 0;
    const built = globalThis.__game?.scene?.userData?.nature?.built;
    if (!built || env.signal?.aborted) return leave();
    for (const site of sites) {
      if (!site.place || Math.abs(site.x - x) > 18 || Math.abs(site.z - z) > 18) continue;
      const key = 'village:' + site.k;
      const coll = built.get(key)?.coll;
      const pair = groups.get(coll);
      if (!pair) continue;
      for (const machine of pair) {
        if (Math.hypot(machine.x - x, machine.z - z) > 12) continue;
        machine.key = key;
        nearby.push(machine);
      }
    }
    if (!nearby.length) return leave();
    if (active) return active.update();
    if (start) return activate();
    if (pending) return;
    pending = import('./workout.js').then(m => {
      start = m.createWorkout;
      activate();
    }, () => {}).finally(() => { pending = null; });
  }
  function activate() {
    if (!nearby.length || env.signal?.aborted) return;
    active = start(env, nearby);
    active.update();
  }
  return {
    look, leave,
    add(coll, machine) {
      let pair = groups.get(coll);
      if (!pair) groups.set(coll, pair = []);
      machine.coll = coll;
      pair.push(machine);
    },
  };
}

const PAINT = [[.18, .28, .42], [.5, .16, .14], [.22, .22, .24], [.6, .62, .62]];

export function* bicycle(env, out, p) {
  const seed = Math.round(p.x) * 13 + Math.round(p.z);
  const S = out.near;
  const col = PAINT[Math.floor(hash(seed, 1) * 4)];
  const c = cos(p.yaw);
  const s = sin(p.yaw);
  // both wheels stand on the ground, the frame follows it. x runs from the back wheel to the front one
  const half = .54;
  const back = env.H(p.x - c * half, p.z + s * half);
  const front = env.H(p.x + c * half, p.z - s * half);
  const base = (back + front) / 2;
  S.at(p.x, base, p.z, p.yaw);
  const lift = x => (front - back) / 2 * x / half;
  const at = (x, y, z = 0) => [x, y + lift(x), z];
  const n = 12;
  const r = .33;
  for (const x of [-half, half]) {
    const rim = i => at(x + cos(i / n * TURN) * r, r + sin(i / n * TURN) * r);
    for (let i = 0; i < n; i++) S.bar(rim(i), rim(i + 1), .03, .03, 3, RUBBER);
    S.bar(at(x, r, -.05), at(x, r, .05), .05, .05, 5, [.6, .61, .62], 2);
    yield;
  }
  const seat = at(-.18, .82);
  const crank = at(-.08, .3);
  const head = at(.36, .84);
  const axle = [at(-half, r), at(half, r)];
  for (const [a, b] of [[axle[0], crank], [axle[0], at(-.15, .7)], [crank, seat], [crank, at(.4, .68)], [at(-.15, .68), head], [at(.33, .92), axle[1]]]) S.bar(a, b, .03, .03, 3, col);
  S.bar(at(.31, 1.0, -.27), at(.31, 1.0, .27), .03, .03, 3, [.7, .71, .72], 2);
  S.bar(at(.31, 1.0), at(.34, .88), .03, .03, 3, [.7, .71, .72]);
  S.box(-.2, .82 + lift(-.2), 0, .25, .06, .15, RUBBER, { bottom: true, taper: .8 });
  // carrier with a crate for what comes from the field, and the stand
  S.box(-.52, .7 + lift(-.52), 0, .38, .02, .16, [.6, .61, .62], { bottom: true });
  if (hash(seed, 2) < .5) S.box(-.52, .72 + lift(-.52), 0, .4, .24, .3, tint([.62, .2, .14], 1), { taper: 1.05, top: [.2, .09, .07] });
  for (const e of [-1, 1]) S.bar(at(-half, r, e * .05), at(-half - .08, .01, e * .14), .025, .025, 3, [.6, .61, .62]);
  out.solid(p.x, p.z, .3, base + 1);
}
