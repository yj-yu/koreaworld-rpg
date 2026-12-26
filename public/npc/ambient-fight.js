// The unnamed walkers of the far crowd (ambient-crowd.js) when the player's fist lands on one of them (life/fight.js): they reel, then run
// off crying for help, or put their fists up and hit back, by the same rules as the named citizens (street-reacts.js). Out of health they
// lie on the ground until the ambulance comes, like somebody run over. While one of them reels or fights their own walk stands still;
// afterwards they go on from the nearest place on their own path. No THREE and no DOM (tests/ambient-fight.mjs). Times and shares are estimates.
import { brave, BACK, RUN, ENOUGH, GUARD } from './street-reacts.js';
import { LAND, LENGTH } from '../people/fight-moves.js';
import { ADULT, REACH, push as pushed } from '../life/blow.js';
const { sin, cos, atan2, hypot, min, max, exp } = Math;
const part = (seed, k) => { let h = Math.imul(seed ^ Math.imul(k * 101 + 7, 2654435761), 1597334677); h = Math.imul(h ^ h >>> 15, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
const REEL = .4, NEAR = .95, SHOWN = 1.3; // seconds of reeling, m they stand from the player, seconds a knock is seen on the body

/** S: createAmbientSim(). foe: the player { x, z, on(), quiet(), hit(harm, nx, nz, from) }. hp(key), hurt(key, harm) -> what is left.
 *  fell(i, fall): they cannot get up again. scare(x, z, y): the event of street-events.js they run from. ok(x, z, y): may stand there. bubble: speech-bubble.js */
export function createWalkerFights(S, { foe, hp, hurt, fell, scare, ok = () => true, solid = () => {}, bubble = () => {} }) {
  const list = new Map(); // walker -> what they are doing about it
  const keyOf = i => 'walker-' + (S.seed[i] >>> 0), age = i => S.ageOf(i);
  const say = (b, lines, seed, s = 2.4) => { b.voice.say = lines[(seed >>> 3) % lines.length]; b.until = b.t + s; };
  const hush = b => bubble(b.voice, null);
  const holds = b => b.ph === 'reel' || b.ph === 'fight';
  const strikable = i => !!S.ch[i] && S.fade[i] > .5 && !S.falls.has(i) && age(i) >= ADULT;

  function strike(i, seed, harm, nx, nz) {
    if (S.seed[i] !== seed || !strikable(i)) return false; const old = age(i) >= 65; let b = list.get(i);
    if (hurt(keyOf(i), harm * (old ? 1.3 : 1)) <= 0) {
      gone(i); const f = S.knock(i, { vx: nx * 1.3, vy: .3, vz: nz * 1.3 }); S.yaw[i] = atan2(-nx, -nz); fell(i, f); return 'down';
    }
    if (!b) { const pal = S.mate[i]; list.set(i, b = { pal, palSeed: pal >= 0 ? S.seed[pal] : 0, t: 0, ph: '', voice: {}, until: -1, at: 0, knock: null, knockAt: 0, act: null, n: 0 }); S.loosen(i); }
    b.knock = pushed(S.yaw[i], harm, nx, nz); b.knockAt = b.t; b.vx = nx * 1.1; b.vz = nz * 1.1;
    if (b.ph === 'fight') { b.stun = .38; if (b.blow != null && !b.landed) { b.blow = null; b.act = GUARD; } return 'hit'; }
    const up = b.ph ? false : brave(seed, age(i)), first = !b.ph; b.at = b.t; b.ph = up ? 'fight' : 'reel';
    if (up) { b.stun = .45; b.beat = .4; b.blow = null; b.limit = part(seed, 22) < .5 ? 34 : 0; b.act = GUARD; }
    if (first || b.t > b.until) say(b, up ? BACK : RUN, seed + b.n++ * 8);
    return 'hit';
  }
  function runOff(i, b) {
    b.ph = 'off'; b.act = null; b.at = b.t; S.settle(i);
    const e = scare(foe.x, foe.z, S.y[i]), len = 6 + 4 * part(S.seed[i], 23), pace = age(i) >= 70 ? 1.9 : 3.8; if (!e) return;
    S.react.scare(i, e, len, pace);
    // whoever walked beside them runs too, instead of strolling on in their way
    const p = b.pal; if (p >= 0 && S.ch[p] && S.seed[p] === b.palSeed && !S.falls.has(p) && !list.has(p)) S.react.scare(p, e, len, min(pace, age(p) >= 70 ? 1.9 : 3.8));
  }
  function face(i, x, z, dt, k = 9) { const r = atan2(x - S.x[i], z - S.z[i]) - S.yaw[i]; S.yaw[i] += atan2(sin(r), cos(r)) * min(1, dt * k); }
  function fight(i, b, dt) {
    const dx = foe.x - S.x[i], dz = foe.z - S.z[i], L = hypot(dx, dz) || 1, left = hp(keyOf(i)), beaten = left < b.limit;
    if (!foe.on() || L > 16 || b.t - b.at > 45 || beaten || foe.quiet() > 9 || b.stuck > 2) {
      if (foe.on() && beaten) { say(b, ENOUGH, S.seed[i]); runOff(i, b); } else { b.ph = 'off'; b.act = null; b.at = b.t; S.settle(i); } return;
    }
    face(i, foe.x, foe.z, dt); if (b.stun > 0) { b.stun -= dt; b.beat = max(b.beat, .35); return; }
    if (b.blow != null) {
      b.blow += dt; if (!b.landed && b.blow > LAND[b.act.name]) { b.landed = true; if (L < REACH.fist) foe.hit(7 + 3 * part(S.seed[i], b.n + 31), dx / L, dz / L, { x: S.x[i], z: S.z[i] }); }
      if (b.blow > LENGTH[b.act.name]) { b.blow = null; b.act = GUARD; } return;
    }
    b.beat -= dt;
    if (L > NEAR + .05) { // after the player, but never onto the carriageway or through a wall
      const v = L > 3 ? 4 : 1.9, k = min(v * dt, L - NEAR), x = S.x[i] + dx / L * k, z = S.z[i] + dz / L * k;
      if (ok(x, z, S.y[i])) { S.stride(i, x, z, v); b.stuck = 0; } else b.stuck = (b.stuck || 0) + dt; return;
    }
    if (b.beat <= 0) { const side = ++b.n % 2 ? 'L' : 'R'; b.act = { name: side === 'L' ? 'jab' : 'cross', two: true, side, fight: true }; b.blow = 0; b.landed = false; b.beat = .7 + .9 * part(S.seed[i], b.n + 32); }
  }
  /** One frame of walker i. true: their own walk waits */
  function step(i, dt) {
    const b = list.get(i); if (!b) return false; b.t += dt;
    if (b.voice.say) { if (b.t > b.until || hypot(S.x[i] - foe.x, S.z[i] - foe.z) > 40) { hush(b); b.voice.say = ''; } else bubble(b.voice, { x: S.x[i], y: S.y[i] + 1.95, z: S.z[i] }); }
    if (b.knock && b.t - b.knockAt > SHOWN) b.knock = null;
    if (!holds(b)) { if (!b.voice.say && !b.knock && b.t - b.at > 3) list.delete(i); return false; }
    S.v[i] = 0; S.gait[i] = 0; S.hd[i] = 0;
    if (b.vx || b.vz) { S.x[i] += b.vx * dt; S.z[i] += b.vz * dt; const k = exp(-dt / .12); b.vx *= k; b.vz *= k; if (hypot(b.vx, b.vz) < .03) b.vx = b.vz = 0; }
    if (b.ph === 'fight') fight(i, b, dt); else if (b.t - b.at > REEL) runOff(i, b);
    solid(i); S.level(i, dt); return holds(b);
  }
  function gone(i) { const b = list.get(i); if (b) { hush(b); list.delete(i); } }
  return {
    step, gone, strike, strikable, list, get size() { return list.size; },
    clear() { for (const i of [...list.keys()]) gone(i); },
    /** what the body shows on top of its walk (people/walkers.js): the knock and the fists */
    knock: i => list.get(i)?.knock || null, act: i => list.get(i)?.act || null,
    /** for life/blow.js */
    offer(add, P) { for (let i = 0; i < S.N; i++) if (S.ch[i] && Math.abs(S.x[i] - P.x) < 4 && Math.abs(S.z[i] - P.z) < 4 && strikable(i)) { const seed = S.seed[i]; add({ ref: 'w' + seed, kind: 'citizen', x: S.x[i], y: S.y[i], z: S.z[i], hit: (h, x, z) => strike(i, seed, h, x, z) }); } },
  };
}
