// Bodies that meet have weight. Walking or running into a citizen passes momentum on (both lose or gain speed by their mass), so
// one is pushed a step aside and the other is slowed down; a full run can knock somebody over, and they can be helped up again.
// Running into a wall is caught with the hands, and nobody runs on the spot against it. carjack.js finds who touches whom and
// npc.js answers in words; this file decides how hard it was. The bodies show it with people/contact-moves.js.
// Masses are the mean weights of Korean adults (Size Korea 2020-23: men about 74, women about 58 kg); children, the oldest, the
// limits of balance and the time to recover are estimates.
const { hypot, max, min, exp, abs, sin, cos } = Math;
const clamp = (x, a, b) => min(b, max(a, x));

export const TOUCH = .5;          // metres between the middles of two people whose bodies touch
export function massOf(n, me = false) {
  if (me) return 73; const age = +n?.age || 40, w = /^(f|여)/i.test(n?.gender || n?.sex || '');
  return age < 13 ? 18 + age * 1.8 : age < 19 ? 58 : (w ? 58 : 74) - (age > 75 ? 6 : 0);
}
// Speeds after two people run together, along the line between them. Hardly anything bounces back.
export function collide(closing, mine, theirs) {
  const push = 1.1 * closing / (1 / mine + 1 / theirs); return { me: push / mine, them: push / theirs };
}
// The sudden speed (m/s) that somebody can still catch with a step. Children are only ever pushed aside, by choice.
export function balance(n, seed = 0) {
  const age = +n?.age || 40; if (age < 19) return Infinity; return (age > 75 ? 1.7 : age > 64 ? 2.1 : 2.55) * (.88 + (seed % 7) * .04);
}
const DOWN = .38, STAY = 6.2, RISE = 1.5;          // seconds: to the ground, there without help, back up

export function createContact({ st, velVec, coll, G = () => globalThis.__game }) {
  const P = st.pos, pushed = new Map(); let rx = 0, rz = 0, lx = NaN, lz = 0, wallAt = -9, metAt = -9, runs = 0, frame = 1, clock = 0;          // runs: seconds of a free run
  // a direction of the street as somebody facing `yaw` feels it: x to their left, z ahead
  const felt = (x, z, yaw) => ({ x: x * cos(yaw) - z * sin(yaw), z: x * sin(yaw) + z * cos(yaw) });
  const react = (...a) => G()?.hands?.react?.(...a);
  const thud = (v, x, z) => globalThis.__koopSfx?.impact?.('person', v, x, z);

  // a: a citizen next to the player. wx, wz: their speed. Returns how hard they met, 0 when they did not.
  function meet(a, dt, wx = 0, wz = 0) {
    let dx = a.x - P.x, dz = a.z - P.z, d = hypot(dx, dz); if (d >= TOUCH || abs((a.y ?? P.y) - P.y) > (G()?.cj?.onCar ? .25 : 1.5)) return 0;      // up on a bench, a wall or a car nobody down there brushes against them
    // A crowd walker is sampled every third frame. A spawn or a sideways
    // correction between samples is not an impact on a standing player.
    // Use the sidestep speed in carjack.avoid (1.3 m/s, estimated).
    // Apply the same sidestep while a passer-by has no body to bump into.
    if (a.yieldToPlayer || (a.walkBy && !velVec.x && !velVec.z)) {
      const step = min(TOUCH - d, 1.3 * dt);
      a.x += (d < 1e-3 ? cos(st.yaw) : dx / d) * step;
      a.z += (d < 1e-3 ? -sin(st.yaw) : dz / d) * step;
      return 0;
    }
    if (d < 1e-3) { dx = sin(st.yaw); dz = cos(st.yaw); d = 1; }
    const nx = dx / d, nz = dz / d, fixed = a.wt > 99, was = pushed.get(a), sx = was?.vx || 0, sz = was?.vz || 0;
    const closing = (velVec.x - wx - sx) * nx + (velVec.z - wz - sz) * nz, over = TOUCH - min(d, TOUCH); let hard = 0;
    if (closing > .35) {
      const M = massOf(null, true), m = fixed ? 1e6 : massOf(a.npc), v = collide(closing, M, m), t = clock;
      rx -= nx * v.me; rz -= nz * v.me; metAt = t;
      const s = was || { vx: 0, vz: 0, at: -9 }; if (!fixed) { s.vx += nx * v.them; s.vz += nz * v.them; pushed.set(a, s); }
      if (closing > .9 && t - s.at > .9) {
        s.at = t; hard = clamp((closing - .1) / 4.4, .05, 1); const f = felt(nx, nz, a.yaw || 0), mine = felt(-nx, -nz, st.yaw), fall = !fixed && !a.st && v.them > balance(a.npc, a.hs0 || 0);
        a.shv = { t: 0, x: f.x, z: f.z, hard, fall, front: f.z > .35, k: 0, rise: false, fresh: true };
        if (fall) { a.kdT = DOWN + STAY + RISE; a.kdA = false; a.kdR = 0; a.kdVx = s.vx * .8; a.kdVz = s.vz * .8; a.wt = 0; pushed.delete(a); }
        thud(closing, a.x, a.z); react('bumped', { arg: { ...mine, hard: hard * .8, guard: mine.x > 0 ? 'L' : 'R' }, seconds: .5 + .6 * hard });
        if (hard > .45) globalThis.navigator?.vibrate?.(35);
      }
    }
    // what still overlaps is shared, so nobody ploughs through a crowd and nobody is put aside in one frame
    if (over > 0 && !a.kdT) { const k = min(1, 14 * dt), q = fixed ? 0 : .5; a.x += nx * over * q * k; a.z += nz * over * q * k; P.x -= nx * over * (1 - q) * k; P.z -= nz * over * (1 - q) * k; }
    return hard;
  }

  // after the player's own step of this frame
  function walked(dt) {
    if (!(dt > 0)) return; const v = hypot(velVec.x, velVec.z), t = clock;
    if (rx || rz) {
      P.x += rx * dt; P.z += rz * dt; velVec.x += rx; velVec.z += rz; const k = exp(-dt / .30); rx *= k; rz *= k; if (hypot(rx, rz) < .03) rx = rz = 0;
      coll?.push?.(P, .35, P.y + .5);
    }
    const mx = (P.x - lx) / dt, mz = (P.z - lz) / dt, real = hypot(mx, mz);
    if (v > .3 && !st.bike && real < v * 1.5 && Number.isFinite(real)) {
      const along = (mx * velVec.x + mz * velVec.z) / (hypot(velVec.x, velVec.z) || 1);
      if (st.onGround && v > 3 && along < v * .3 && t - metAt > .5 && t - wallAt > 1.2 && runs > .35) { wallAt = t; react('brace', { arg: { hard: clamp(v / 6, 0, 1) }, seconds: .65 }); thud(v * .55, P.x, P.z); }
      if (along < v * .6) { const k = max(0, along) / v; velVec.x *= k; velVec.z *= k; }          // the legs go as fast as the ground does
      runs = v > 3 && along > v * .7 ? runs + dt : along < v * .3 ? 0 : runs;
    } else runs = 0;
    lx = P.x; lz = P.z;
  }
  // everybody who was pushed. once a frame
  function step(dt) {
    clock += dt;
    for (const [a, s] of pushed) {
      if (a.ab || a.kdT > 0) { pushed.delete(a); continue; }
      const x = a.x, z = a.z; a.x += s.vx * dt; a.z += s.vz * dt; const k = exp(-dt / .26); s.vx *= k; s.vz *= k;
      if (hypot(s.vx, s.vz) > .3 && coll?.push) { const p = { x: a.x, y: a.y ?? P.y, z: a.z }; coll.push(p, .3, p.y + .5); if (hypot(p.x - x, p.z - z) < .5) { a.x = p.x; a.z = p.z; } }
      if (a._cx != null) { a._cx += a.x - x; a._cz += a.z - z; }          // it is not a step of their own
      if (hypot(s.vx, s.vz) < .02 && clock - s.at > 1) pushed.delete(a);
    }
    for (const list of [G()?.npc?.active, G()?.npc?.crowd]) if (list) for (let i = 0; i < list.length; i++) { const a = list[i], b = a.shv; if (!b || b.seen === frame) continue; b.seen = frame; b.t += dt; fell(a, b, dt); }
    frame++;
  }
  function fell(a, b, dt) {
    if (!b.fall) { if (b.t > 1.4) a.shv = undefined; return; }
    if (!(a.kdT > 0)) { b.k = 0; a.shv = undefined; a.wt = max(a.wt || 0, 1.2); return; }
    // nobody runs through somebody who lies there
    const dx = P.x - a.x, dz = P.z - a.z, d = hypot(dx, dz); if (st.mode === 'walk' && !st.seat && d < .6 && d > .01 && abs((a.y ?? P.y) - P.y) < 1.2) { const k = (.6 - d) / d * min(1, 12 * dt); P.x += dx * k; P.z += dz * k; }
    b.rise = a.kdT < RISE; b.k = b.rise ? a.kdT / RISE : min(1, b.t / DOWN);
    // Once the player actually reaches, let the other person roll
    // towards that hand. Keep the same arm on the way back down.
    const r = b.offer;
    if (r) {
      const d = st.seat?.doing, p = d?.arg?.offer === r && d.at?.point;
      if (p && r.live && !(r.returning && r.k > d.arg.k)) {
        r.returning = false;
        const x = p.x - a.x, z = p.z - a.z, s = sin(a.yaw || 0), c = cos(a.yaw || 0);
        r.x = x * c - z * s; r.z = x * s + z * c; r.y = p.y - (a._gy ?? a.y ?? P.y);
        r.width = r.height = a._size || 1;
        r.side ||= r.x > .02 ? 'L' : 'R';
        r.k = d.arg.k;
      } else if (r.k > 0) r.k = max(0, r.k - dt / .54);
      else if (!r.live) b.offer = null;
    }
  }

  // The player gives a hand to somebody on the ground: true once they are on the way up.
  async function help(a) {
    const b = a?.shv, H = G()?.hands; if (!b?.fall || !(a.kdT > RISE) || !H) return false;
    const palm = () => { const dx = P.x - a.x, dz = P.z - a.z, d = hypot(dx, dz) || 1; return { x: a.x + dx / d * .46, y: (a.y ?? P.y) + .62 + .42 * (1 - b.k), z: a.z + dz / d * .46 }; };
    let up = false;
    const offer = { live: true, k: 0 };
    await H.do('hand_up', palm, { away: .5, facing: a, reach: .75, back: .54, arg: { offer },
      valid() {
        if (a.shv !== b || a.ab || !(a.kdT > (up ? 0 : RISE)) || abs((a.y ?? P.y) - P.y) > .5) return false;
        // The approach can stop at a fence or the edge of a platform.
        if (st.seat?.doing && hypot(a.x - P.x, a.z - P.z) > 1.16) return false;
        if (b.offer !== offer) {
          // Retrying a cancelled reach should not snap the hand to the ground.
          if (b.offer?.k > 0) Object.assign(offer, b.offer, { live: true, returning: true });
          a.kdT = max(a.kdT, 4);
          b.offer = offer;
        }
        return true;
      },
      touch() { up = true; b.held = palm; a.kdT = min(a.kdT, RISE); },
      until: () => !(b.k > .4)
    });
    offer.live = false;
    if (b.held === palm) b.held = null;
    return up;
  }
  return { meet, walked, step, help, get recoil() { return hypot(rx, rz); }, reset() { rx = rz = 0; pushed.clear(); } };
}
