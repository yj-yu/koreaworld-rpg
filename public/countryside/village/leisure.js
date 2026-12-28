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
    const machine = MACHINES[(first + i) % 3];
    machine(out.near.at(x, y, z, p.yaw), a, b);
    out.far.at(x, y, z, p.yaw).box(0, -.2, 0, 1.3, .24, .9, [.62, .61, .58]);
    // On the twister the feet stand on the front disc, .5 m from the post.
    // Block the centre, leaving room to step off with a .35 m walk radius.
    if (machine === twister && Math.abs(env.H(x + .5 * s, z + .5 * c) - y) < .05) {
      out.near.gym = { x, y, z, s, c, yaw: p.yaw };
      out.solid(x, z, .08, y + 1.35);
    } else out.solid(x, z, .5, y + 1.3);
    yield;
  }
}

// Registration may arrive after a village. The provider keeps only the
// pool's short list of visible machines, emptied in place on scene disposal.
const providers = new WeakMap();
export function bindGyms(gyms, interact) {
  if (!gyms?.length || !interact?.register) return;
  let provider = providers.get(interact);
  if (!provider) {
    provider = { gyms, near };
    providers.set(interact, provider);
    interact.register(provider);
  } else provider.gyms = gyms;
}

function near(x, z, out) {
  if (!this.gyms.length) return;
  const st = globalThis.__game?.st;
  if (!st?.onGround || st.bike || !Number.isFinite(st.pos?.y)) return;
  let best, distance = 1.6;
  for (const m of this.gyms) {
    const dx = x - m.x, dz = z - m.z;
    if (Math.abs(dx) > distance || Math.abs(dz) > distance || Math.abs(st.pos.y - m.y) > .5) continue;
    // Only the gap in front of the +z disc. Never walk through the central
    // post or across the neighbouring air walker to reach the machine.
    if (dx * m.s + dz * m.c < .48 || Math.abs(dx * m.c - dz * m.s) > .6) continue;
    const d = Math.hypot(dx, dz);
    if (d < distance) { best = m; distance = d; }
  }
  if (!best) return;
  const { x: px, y, z: pz, yaw } = best;
  out.push({ kind: 'gym', model: 'village-waist-twister', px, pz, x: px, y, z: pz, yaw,
    d: distance, r: 1.6, icon: '💪', label: '허리 돌리기 운동' });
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
