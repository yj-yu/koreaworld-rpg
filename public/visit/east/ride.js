// The player sits in or on something that moves: a sled, a boat, a swing, a stool on the ice. Walking keys get off again.
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];

/** place(dt, o): writes x, y, z, yaw of the feet, returns false at the end. leave(): once when it is over. free: seconds before a key gets off.
 *  gear: what the other players of the channel see them ride, { is, lean, ... } (online/gear.js), changed by place() */
export function startRide(S, { place, sit = .4, doing = 'hands_lap', arg = null, gear = null, free = .6, leave }) {
  const G = S.G(), st = G.st; if (st.seat || S.ride || st.mode !== 'walk') return null;
  const o = { x: st.pos.x, y: st.pos.y, z: st.pos.z, yaw: st.yaw }, act = { do: doing, side: 'R', still: true, over: false, fresh: true, sit, arg, gear }; let t = 0;
  const ride = { o, act, stop() { if (S.ride !== ride) return; S.ride = null; if (st.seat === hold) st.seat = null; leave?.(o); } };
  function hold(dt) {
    if (S.ride !== ride) return false;
    // something else moved the player (a jump on the map, the list of things to do): let go there instead of pulling them back
    if (Math.hypot(st.pos.x - o.x, st.pos.z - o.z) > 40) { const x = st.pos.x, y = st.pos.y, z = st.pos.z; ride.stop(); st.pos.set(x, y, z); return false; }
    t += dt; if (st.mode !== 'walk' || t > free && MOVE.some(k => G.keys?.has(k)) || place(dt, o) === false) { ride.stop(); return false; }
    st.pos.set(o.x, o.y, o.z); st.yaw = o.yaw; st.vy = 0; st.onGround = true; G.velVec?.set(0, 0, 0);
    const body = G.getPerson?.(); if (body) { body.position.copy(st.pos); body.rotation.set(0, st.yaw, 0); } st.onWalk?.(body, false); return true;
  }
  // The seat skips swim ticks. Release the stroke and water camera floor on boarding.
  if (G.swim?.on) G.swim.stop?.();
  hold.jump = true; hold.doing = act; S.ride = ride; st.seat = hold; return ride;
}
