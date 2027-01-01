import { poseAt } from './service.js';

const { abs, sin, cos, min, max, exp } = Math;
const loadControls = () => import('./helm-panel.js');

// Check the actual walker's feet against the wheel stand, including on a
// delayed interaction. The saloon directly underneath has the same map pin.
function atWheel({ P, owner, pose }) {
  if (P.ship || !pose || owner?.mode !== 'walk' || !owner.pos) return false;
  const { x, y, z } = owner.pos, dx = x - pose.x, dz = z - pose.z;
  const c = cos(pose.yaw), s = sin(pose.yaw);
  return abs(y - 8.33) < .35 && abs(dx * c - dz * s) < .85 && abs(dx * s + dz * c - 8.35) < .5;
}

// The same clock still runs the gangways and offshore handoff for everyone.
// Limit the helm to the cleared channel. A four metre offset and a ten degree
// yaw leave the corners of a 46.8 x 11.2 m ferry inside its 16 m half-width.
// Throttle borrows up to 1.2 s on this leg and pays it back before arrival.
export function createHelm(tr, load = loadControls) {
  let session = null, controls = null, pending = null;
  function release() {
    pending = null;
    controls?.dispose();
    controls = null;
  }
  function reset() { release(); session = null; }
  function check(ride, jump) {
    if (jump || session && session.ride !== ride || pending && pending.ride !== ride) reset();
  }
  function available(ride, st, has) {
    if (ride.n !== st.n || ride.stage !== st.stage || !atWheel(ride)) return false;
    if (st.stage === 'out') return has(ride.P) && st.sea > 2;
    return st.stage === 'in' && ride.pose.v > .1;
  }
  function near(out, ride, st, now, has, current) {
    if (controls || pending) return true;
    if (!available(ride, st, has)) return false;
    const { x, z } = ride.owner.pos, { n, stage } = st;
    const valid = () => current() && ride.n === n && ride.stage === stage && available(ride, now(ride.P.l), has);
    out.push({ kind: 'deck', x, z, d: .1, r: 1, icon: '⚓', label: tr('조타하기'), run: async () => {
      if (pending || controls || !valid()) return false;
      const attempt = pending = { ride };
      try {
        const { helmPanel } = await load();
        if (pending !== attempt || !valid() || globalThis.document?.hidden) return false;
        controls = helmPanel(tr, release);
        if (!session) session = { ride, n, stage, side: 0, lead: 0, delta: 0, turn: 0, refresh: 0 };
        controls.reading(ride.pose.yaw, ride.pose.v);
        return true;
      } catch (error) {
        if (pending === attempt) {
          release();
          ride.g?.toast?.(tr('잠시 후 다시 시도해 주세요.'));
          console.warn('[harbours] helm', error);
        }
        return false;
      } finally {
        if (pending === attempt) pending = null;
      }
    } });
    return true;
  }
  function step(dt, ride, jump, now, has, owner) {
    check(ride, jump);
    const a = session;
    if (!a) return;
    if (owner !== ride.owner || owner?.mode !== 'walk') return reset();
    const st = now(ride.P.l);
    if (a.n !== st.n || a.stage !== st.stage || (a.stage === 'out' && !has(ride.P))) return reset();
    if (controls && !available(ride, st, has)) release();

    // Let go anywhere. The pilot brings the vessel back under the passenger
    // over several seconds, including if they walk away from the wheel.
    const h = max(0, min(dt, .25)), base = poseAt(ride.P.l, ride.P.e, st);
    const free = min(1, base.v / 3, a.stage === 'out' ? max(0, (st.sea - 1) / 9) : 1);
    if (!free) {
      a.side = a.lead = a.turn = a.delta = 0;
      if (!controls) return reset();
    } else if (h > 0) {
      const old = a.lead, speed = controls?.throttle || 0, turn = controls?.rudder || 0;
      const approach = (v, target, t) => v + (target - v) * (1 - exp(-h / t));
      a.lead = approach(a.lead, speed * 1.2, 5);
      a.lead = max(-1.2 * free, min(1.2 * free, a.lead));
      a.delta = (a.lead - old) / h;
      // Follow the lane tangent at the limit, steering back toward centre
      // when released. The rudder changes the visible heading before drift.
      const target = (turn * 4 - a.side) / max(6, base.v * 2);
      a.turn = approach(a.turn, max(-.17, min(.17, target)), .65);
      a.turn = max(-.17 * free, min(.17 * free, a.turn));
      a.side = max(-4 * free, min(4 * free, a.side + base.v * sin(a.turn) * h));
      if (!controls && abs(a.lead) < .003 && abs(a.side) < .01 && abs(a.turn) < .001) return reset();
    }
    if (controls && (a.refresh -= h) <= 0) {
      a.refresh = .15;
      const p = pose(ride.P, st, base);
      controls.reading(p.yaw, p.v);
    }
  }
  function pose(P, st, base) {
    const a = session;
    if (!a || a.ride.P !== P || a.n !== st.n || a.stage !== st.stage) return base;
    const p = a.lead ? poseAt(P.l, P.e, { ...st, u: st.u + a.lead }) : base;
    return {
      x: p.x + cos(p.yaw) * a.side, z: p.z - sin(p.yaw) * a.side,
      yaw: p.yaw + a.turn, v: p.v * max(.7, min(1.3, 1 + a.delta)),
    };
  }
  return { near, step, pose, reset, check };
}
