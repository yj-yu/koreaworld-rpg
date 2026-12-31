// Traffic stores a forward vector, whereas the player's fleet uses a yaw
// pointing back from the cab. Follow the same right-handed basis as the loader.
export function rideWithDriver(g, ticket) {
  const { st } = g;
  let direction = 0, rise = 0, aboard = false;
  const point = (side, z, y = 0) => {
    const m = ticket.motion;
    return m && { x: m[4] + side * m[8] + z * m[7], y: m[5] + y, z: m[6] - side * m[7] + z * m[8] };
  };
  function follow() {
    const m = ticket.motion;
    if (!m || st.seat !== seat || st.mode !== 'walk') return;
    const f = seat.doing.arg.rise = rise * rise * (3 - 2 * rise);
    st.pos.copy(point(.94, -3.46 + .49 * f, .425 * f));
    st.yaw = Math.atan2(m[7], m[8]);
    st.vy = 0; st.onGround = true; g.velVec?.set(0, 0, 0);
    const person = g.getPerson?.();
    person?.position.copy(st.pos); person?.rotation.set(0, st.yaw, 0);
  }
  function release() {
    if (st.seat === seat) {
      rise = 0; follow(); st.seat = null; st.onGround = false;
    }
    direction = 0;
  }
  function seat(dt) {
    if (!ticket.motion || st.mode !== 'walk') { release(); return false; }
    rise = Math.min(1, Math.max(0, rise + direction * dt / .85));
    follow();
    if (rise === 1 && direction > 0) { direction = 0; ticket.depart(); }
    if (rise === 0 && direction < 0) release();
    return true;
  }
  seat.late = follow;
  seat.doing = { do: 'refuse_rail', upright: true, still: true, arg: { side: 1, rise: 0 } };
  return {
    ticket, point,
    get climbing() { return !!direction; },
    get riding() { return st.seat === seat; },
    get joined() { return aboard; },
    get yaw() { const m = ticket.motion; return Math.atan2(-m[7], -m[8]); },
    board() {
      if (!ticket.waiting || !ticket.motion || st.mode !== 'walk' || st.seat || st.bike ||
          g.traffic?.riding || st.pos.distanceTo(point(.94, -3.46)) > 2.1) return;
      st.seat = seat; aboard = true; direction = 1; follow();
    },
    down() { if (ticket.waiting && st.seat === seat && !direction) direction = -1; },
    leave() { release(); ticket.leave(); }
  };
}
