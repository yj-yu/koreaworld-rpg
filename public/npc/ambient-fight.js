// The unnamed walkers of the far crowd (ambient-crowd.js) when the player's fist lands on one of them (life/fight.js): they reel, then run
// off crying for help, or put their fists up and hit back, by the same rules as the named citizens (street-reacts.js). Out of health they
// lie on the ground until the ambulance comes, like somebody run over. Others who see a fight come up and step in between (step-in.js),
// by the same rule as the named citizens. While one of them reels, fights or steps in their own walk stands still;
// afterwards they go on from the nearest place on their own path. No THREE and no DOM (tests/ambient-fight.mjs). Times and shares are estimates.
import { brave, steps, BACK, RUN, ENOUGH, GUARD, PART, PARTED } from './street-reacts.js';
import { fightOf, join, keep, lastWord, nextLine, placeOf, rages, roomFor, turn } from './step-in.js';
import { createWalkerVoices } from './ambient-voice.js';
import { createWalkerDread } from './dread.js';
import { ACT } from './ambient-events.js';
import { LAND, LENGTH } from '../people/fight-moves.js';
import { ADULT, REACH, push as pushed } from '../life/blow.js';
const { sin, cos, atan2, hypot, min, max, exp } = Math;
const part = (seed, k) => { let h = Math.imul(seed ^ Math.imul(k * 101 + 7, 2654435761), 1597334677); h = Math.imul(h ^ h >>> 15, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
const REEL = .4, NEAR = .95, SHOWN = 1.3; // seconds of reeling, m they stand from the player, seconds a knock is seen on the body
const COMES = 20, FAN = [0, .5, -.5, 1, -1, 1.6, -1.6]; // m from which somebody steps in, ways round whoever stands in their way
const CALM = { name: 'calm_down', hold: true, two: true, side: 'R', arg: {} };

/** S: createAmbientSim(). foe: the player { x, z, on(), quiet(), hit(harm, nx, nz, from) }. hp(key), hurt(key, harm) -> what is left.
 *  fell(i, fall): they cannot get up again. scare(x, z, y): the event of street-events.js they run from. ok(x, z, y): may stand there. bubble: speech-bubble.js.
 *  rival(): the named citizen who fights the player { x, z, hold() } or null. police(): they are at it already. taken(x, z): a named citizen stands there */
export function createWalkerFights(S, { foe, hp, hurt, fell, scare, ok = () => true, solid = () => {}, bubble = () => {}, rival = () => null, police = () => false, taken = () => false }) {
  const list = new Map(); // walker -> what they are doing about it
  const keyOf = i => 'walker-' + (S.seed[i] >>> 0), age = i => S.ageOf(i);
  const voices = createWalkerVoices(S, bubble, foe), say = (i, lines, n = 0, s = 2.4) => voices.say(i, lines[((S.seed[i] >>> 3) + n) % lines.length], s);
  const holds = b => b.ph === 'reel' || b.ph === 'fight' || b.ph === 'part';
  const dread = createWalkerDread(S, { foe, say: voices.say, busy: i => list.has(i) });
  const take = i => { const pal = S.mate[i], b = { pal, palSeed: pal >= 0 ? S.seed[pal] : 0, t: 0, ph: '', at: 0, knock: null, knockAt: 0, act: null, n: 0 }; list.set(i, b); S.loosen(i); return b; };
  const strikable = i => !!S.ch[i] && S.fade[i] > .5 && !S.falls.has(i) && age(i) >= ADULT;

  function strike(i, seed, harm, nx, nz) {
    if (S.seed[i] !== seed || !strikable(i)) return false; const old = age(i) >= 65; let b = list.get(i); dread.mark(i, 'f');
    if (hurt(keyOf(i), harm * (old ? 1.3 : 1)) <= 0) {
      gone(i); const f = S.knock(i, { vx: nx * 1.3, vy: .3, vz: nz * 1.3 }); S.yaw[i] = atan2(-nx, -nz); fell(i, f); return 'down';
    }
    b ||= take(i);
    b.knock = pushed(S.yaw[i], harm, nx, nz); b.knockAt = b.t; b.vx = nx * 1.1; b.vz = nz * 1.1;
    if (b.ph === 'fight') { b.stun = .38; if (b.blow != null && !b.landed) { b.blow = null; b.act = GUARD; } return 'hit'; }
    const calm = !b.ph || b.ph === 'part', up = calm && brave(seed, age(i)); b.at = b.t; if (!up) b.act = null; b.ph = up ? 'fight' : 'reel';
    if (up) { b.stun = .45; b.beat = .4; b.blow = null; b.limit = part(seed, 22) < .5 ? 34 : 0; b.act = GUARD; }
    if (calm || !voices.talks(i)) say(i, up ? BACK : RUN, b.n++);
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
      if (foe.on() && beaten) { say(i, ENOUGH); runOff(i, b); } else { b.ph = 'off'; b.act = null; b.at = b.t; S.settle(i); } return;
    }
    // somebody stands between them: they hold back, and walk off when the player leaves off too
    const held = b.t - (b.held ?? -9) < .4, q = foe.quiet(); b.cool = held && q > 1.5 ? (b.cool || 0) + dt : 0; if (b.cool > 2.6) { say(i, ENOUGH); walkOff(i, b); return; }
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
    if (b.beat <= 0 && !(held && q > .8)) { const side = ++b.n % 2 ? 'L' : 'R'; b.act = { name: side === 'L' ? 'jab' : 'cross', two: true, side, fight: true }; b.blow = 0; b.landed = false; b.beat = .7 + .9 * part(S.seed[i], b.n + 32); }
  }
  function walkOff(i, b) { b.ph = 'off'; b.act = null; b.at = b.t; S.settle(i); S.react.scare(i, { id: 0, kind: 'dread', x: foe.x, z: foe.z, y: S.y[i], vx: 0, vz: 0, K: { life: 30, run: 0 } }, 5, 1.7); }

  // ---- stepping in. e: the event of the fight, q: metres to it. Asked once per person and fight (ambient-events.js ask)
  function stepIn(i, e, q) {
    const { WALK, WAIT, STOP } = S.STATES, st = S.st[i], a = S.react.act[i], m = S.mate[i];
    if (q > COMES || !rages(e, foe, police) || Math.abs(e.y - S.y[i]) > 3 || list.has(i) || S.falls.has(i) || S.fade[i] < 1 || S.hl[i] || S.dr[i] || a && a !== ACT.GLANCE && a !== ACT.WATCH) return false; // whoever watched the row steps in too
    if (st !== WALK && st !== WAIT && st !== STOP || !steps(S.seed[i], e.id, age(i)) || m >= 0 && age(m) < 13 || !roomFor(e)) return false;
    const b = take(i); b.ph = 'part'; b.e = e; b.wait = .8 + 1.2 * part(S.seed[i], 41); join(e, b, () => list.get(i) === b && b.ph === 'part'); return true;
  }
  const fighter = () => { for (const [i, b] of list) if (b.ph === 'fight' && hypot(S.x[i] - foe.x, S.z[i] - foe.z) < 5) return { x: S.x[i], z: S.z[i], hold() { b.held = b.t; } }; return null; };
  const clear = (i, x, z) => { if (!ok(x, z, S.y[i]) || taken(x, z)) return false; for (let j = 0; j < S.N; j++) if (j !== i && S.ch[j] && (S.x[j] - x) ** 2 + (S.z[j] - z) ** 2 < .2 && S.fade[j] > .5) return false; return true; };
  const nears = (p, X, Z, x, z) => { const d = hypot(p.x - x, p.z - z); return d < .65 && d < hypot(p.x - X, p.z - Z); }; // round the two, not through them
  function between(i, b, dt) {
    const X = S.x[i], Z = S.z[i], { F, M, on, over, brawl } = fightOf(b.e, foe, () => fighter() || rival(), dt), L = hypot(F.x - X, F.z - Z), a = S.react.act[i];
    if (b.wait > 0) { b.wait -= dt; face(i, F.x, F.z, dt, 4); return; }
    if (!on || L > COMES + 4 || b.t - b.at > 40 || over || b.stuck > 2 || a === ACT.FLEE || a === ACT.DUCK || !brawl && police()) {
      voices.hush(i); if (over && b.there && L < 6 && lastWord(b.e)) voices.say(i, nextLine(b.e, PARTED), 2.6); b.ph = 'off'; b.act = null; b.at = b.t; S.settle(i); return;
    }
    let p = placeOf(b.e, b, X, Z, F, M); if (!ok(p.x, p.z, S.y[i])) p = placeOf(b.e, b, X, Z, F, M, true);
    const far = hypot(p.x - X, p.z - Z), near = hypot(p.cx - X, p.cz - Z) < 2.6; if (near) b.there = true; keep(b.e, b, M, near);
    const mine = turn(b.e, b, dt); if (mine && !(b.word > b.t) && L < 12) { b.word = b.t + 3.4 + part(S.seed[i], 42); voices.say(i, nextLine(b.e, PART), 2.6); }
    if (far > (near ? .5 : .2)) {
      const v = far > 3 ? 3 : 1.8, k = min(v * dt, far), w = atan2(p.x - X, p.z - Z), side = S.seed[i] & 1 ? 1 : -1;
      for (const o of FAN) {
        const r = w + o * side, s = sin(r), c = cos(r), ahead = min(far, .45); const x = X + s * max(k, ahead), z = Z + c * max(k, ahead); if (nears(F, X, Z, x, z) || M && nears(M, X, Z, x, z) || !clear(i, x, z)) continue;
        b.act = null; face(i, X + s, Z + c, dt); S.stride(i, X + s * k, Z + c * k, v); b.stuck = max(0, (b.stuck || 0) + (o > 1 || o < -1 ? dt * .5 : -dt)); return;
      }
      b.stuck = (b.stuck || 0) + dt; if (!near) { face(i, p.cx, p.cz, dt); return; }
    }
    b.act = CALM; face(i, p.cx, p.cz, dt, 7);
  }
  /** One frame of walker i. true: their own walk waits */
  function step(i, dt) {
    const b = list.get(i); if (!b) return false; b.t += dt;
    if (b.knock && b.t - b.knockAt > SHOWN) b.knock = null;
    if (!holds(b)) { if (!b.knock && b.t - b.at > 3) list.delete(i); return false; }
    S.v[i] = 0; S.gait[i] = 0; S.hd[i] = 0;
    if (b.vx || b.vz) { S.x[i] += b.vx * dt; S.z[i] += b.vz * dt; const k = exp(-dt / .12); b.vx *= k; b.vz *= k; if (hypot(b.vx, b.vz) < .03) b.vx = b.vz = 0; }
    if (b.ph === 'fight') fight(i, b, dt); else if (b.ph === 'part') between(i, b, dt); else if (b.t - b.at > REEL) runOff(i, b);
    solid(i); S.level(i, dt); return holds(b);
  }
  function gone(i) { voices.hush(i); list.delete(i); }
  S.react.join = stepIn; S.react.say = voices.say; S.react.frighten = i => dread.frighten(i, true);
  return {
    step, gone, strike, strikable, list, voices, dread, fighter,
    /** once a frame, before anybody steps */
    frame(dt) { voices.frame(dt); dread.frame(dt); },
    get size() { return list.size; },
    clear() { for (const i of [...list.keys(), ...voices.list.keys()]) gone(i); },
    /** what the body shows on top of its walk (people/walkers.js): the knock and the fists */
    knock: i => list.get(i)?.knock || null, act: i => list.get(i)?.act || null,
    /** for life/blow.js */
    offer(add, P) { for (let i = 0; i < S.N; i++) if (S.ch[i] && Math.abs(S.x[i] - P.x) < 4 && Math.abs(S.z[i] - P.z) < 4 && strikable(i)) { const seed = S.seed[i]; add({ ref: 'w' + seed, kind: 'citizen', x: S.x[i], y: S.y[i], z: S.z[i], hit: (h, x, z) => strike(i, seed, h, x, z) }); } },
  };
}
