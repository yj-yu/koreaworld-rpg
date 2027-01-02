// The player's hands on a handrail. Walking up or down a stair close to its rail, the hand on that side takes it: down it slides along,
// up it holds on and moves to the next hold. Standing at the rail of a footbridge or a hill walk for a moment and looking over it,
// both hands come to rest on it. It is a thing of the hands alone: feet, speed and keys stay as they are, and every other use of the
// hands comes first. people/player.js shows it (`st.handrail`). Where the rails are: lib/handrails.js. Limits and times are estimates.
import { createGrip, nearest, pending } from '../lib/handrails.js';
const { hypot, sin, cos, abs } = Math, RUN = 3, WAIT = .9, APART = .21;          // m/s, seconds of standing, half the way between two resting hands

export function createRail({ st, velVec = { x: 0, z: 0 }, G = () => globalThis.__game }) {
  const P = st.pos, grip = createGrip(), hit = {}, L = { x: 0, y: 0, z: 0 }, R = { x: 0, y: 0, z: 0 }, held = { two: false, side: 'R', L, R, rise: 0, k: 1 }; let still = 0, rest = false, empty = 0;
  const taken = side => { const list = st.rainHands || st.hands; return !!list?.some(h => h.side === side || h.grip === 'both'); };
  const put = (p, x, y, z) => { p.x = x; p.y = y; p.z = z; };
  const off = () => { still = 0; rest = false; grip.drop(); if (st.handrail) st.handrail = null; };
  return {
    get held() { return st.handrail || null; },
    step(dt, away = false) {
      const speed = hypot(velVec.x, velVec.z);
      if (away || st.mode !== 'walk' || !st.onGround || st.seat || st.bike || st.doing || st.inTalk || st.inCar || speed > RUN || G()?.cj?.onCar) return off();
      if (empty > 0 && (empty -= dt) > 0) return;                                  // nothing near: look again in a moment
      const near = nearest(P.x, P.y, P.z, .8, hit); if (!near) { off(); empty = pending() ? 0 : .12; return; }
      const r = near.rail;
      if (abs(r.rise) < .15) {
        grip.drop(); const fx = sin(st.yaw), fz = cos(st.yaw), facing = -(fx * r.nx + fz * r.nz); still = speed < .15 ? still + dt : 0;
        rest = still > 0 && near.d < .62 && facing > (rest ? .6 : .75) && (rest || still > WAIT) && !taken('L') && !taken('R');
        if (!rest) { st.handrail = null; return; }
        // one spot for each hand, left and right as the body stands
        const s = fz * r.ux - fx * r.uz > 0 ? 1 : -1, at = d => Math.min(r.long, Math.max(0, near.t + d * s)), spot = (p, t) => put(p, r.ax + r.ux * t, r.ay + r.rise * t, r.az + r.uz * t);
        spot(L, at(APART)); spot(R, at(-APART)); held.two = true; held.rise = 0; st.handrail = held; return;
      }
      still = 0; rest = false; const g = grip.step(dt, P.x, P.y, P.z, st.yaw, speed, s => !taken(s));
      if (!g) { st.handrail = null; return; }
      put(g.side === 'L' ? L : R, g.x, g.y + g.lift, g.z); held.two = false; held.side = g.side; held.rise = g.rise; st.handrail = held;
    },
  };
}
