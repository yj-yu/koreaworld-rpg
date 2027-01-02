// The player sits in or on something that moves: a sled, a boat, a swing, a stool on the ice. Walking keys get off again.
import { visitor } from '../../lib/visitor.js';

const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];

/** place(dt, o): writes x, y, z, yaw of the feet, returns false at the end. leave(o, interrupted): always clean up, but never score or re-board an interrupted ride. free: seconds before a key gets off.
 *  gear: what the other players of the channel see them ride, { is, lean, ... } (online/gear.js), changed by place() */
export function startRide(S, { place, sit = .4, doing = 'hands_lap', arg = null, gear = null, free = .6, leave }) {
  const G = S.G(), st = G.st; if (st.seat || S.ride || st.mode !== 'walk') return null;
  if (st.parkBike?.() === false) return null;
  const o = { x: st.pos.x, y: st.pos.y, z: st.pos.z, yaw: st.yaw }, act = { do: doing, side: 'R', still: true, over: false, fresh: true, sit, arg, gear }; let t = 0;
  const current = visitor(S);
  // A move to the same pin, or a change of citizen, may cover no metres.
  // Keep the distance check for moves which do not set a travel marker.
  const away = () => !current() || st.seat !== hold || st.mode !== 'walk' ||
    Math.hypot(st.pos.x - o.x, st.pos.z - o.z) > 40;
  const ride = {
    o, act,
    get seated() { return st.seat === hold; },
    // A prompt can outlive its rider for one scan, before hold() runs.
    get active() { return S.ride === ride && !away(); },
    stop() { if (S.ride === ride) finish(away()); },
  };
  function finish(interrupted) {
    if (S.ride !== ride) return;
    S.ride = null;
    if (st.seat === hold) st.seat = null;
    if (!interrupted) { leave?.(o, false); return; }
    // Unloading can call stop before the next seat tick. Even an old
    // dismount that puts the rider ashore must not overwrite the arrival.
    const { x, y, z } = st.pos, { yaw, camYaw, camPitch } = st;
    try { leave?.(o, true); }
    finally {
      st.pos.set(x, y, z);
      st.yaw = yaw; st.camYaw = camYaw; st.camPitch = camPitch;
    }
  }
  function hold(dt) {
    if (S.ride !== ride) return false;
    if (away()) { finish(true); return false; }
    // Check displacement before place() writes the next point, never
    // against the endpoint of a completed journey.
    t += dt;
    if (t > free && MOVE.some(k => G.keys?.has(k)) || place(dt, o) === false) { finish(false); return false; }
    if (S.ride !== ride) return false;
    st.pos.set(o.x, o.y, o.z); st.yaw = o.yaw; st.vy = 0; st.onGround = true; G.velVec?.set(0, 0, 0);
    const body = G.getPerson?.(); if (body) { body.position.copy(st.pos); body.rotation.set(0, st.yaw, 0); } st.onWalk?.(body, false); return true;
  }
  // The seat skips swim ticks. Release the stroke and water camera floor on boarding.
  if (G.swim?.on) G.swim.stop?.();
  hold.jump = true; hold.doing = act; S.ride = ride; st.seat = hold; return ride;
}
