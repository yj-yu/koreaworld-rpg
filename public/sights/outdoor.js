// On-foot E actions may wait for the wallet or a gesture import.
import { visitor } from '../lib/visitor.js';

export function onFoot(ctx, x, z, radius, act) {
  const current = visitor(ctx);
  const allowed = () => current() && ctx.foot && Math.hypot(ctx.P.x - x, ctx.P.z - z) <= radius;
  return () => { if (allowed()) return act(allowed); };
}

// A teleport updates tpFrom before walking can tick again. Release our camera settings,
// but never move somebody to the exit from their new destination or a different seat.
export function takeSeat(ctx, ctl, distance, pitch) {
  const st = ctx.st, current = visitor(ctx), d = st.camDist, p = st.camPitch;
  st.seat = ctl; st.camDist = distance; st.camPitch = pitch;
  return {
    active: () => st.seat === ctl && st.mode === 'walk' && current(),
    release() {
      if (st.seat !== ctl) return false;
      st.seat = null;
      const here = st.mode === 'walk' && current();
      if (here || st.camDist === distance) st.camDist = d;
      if (here || st.camPitch === pitch) st.camPitch = p;
      return here;
    },
  };
}
