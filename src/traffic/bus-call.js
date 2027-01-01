// Gameplay distances in metres, dwell in seconds. The ordinary boarding
// radius stays the same. Only a city bus with open doors can take a signal.
export const BOARD_RADIUS = 16, WAVE_RADIUS = 26;

export function canWaveToBus(st, bus, now = 0) {
  if (st?.mode !== 'walk' || st.bike || st.onGround === false ||
      !bus?.active || !bus.isBus || bus.doorAt == null || (bus.waitUntil && bus.waitUntil <= now) ||
      bus.hw || bus.off || bus.respawn || bus.edge?.dead) return false;
  const p = st.pos, m = bus.motion, stop = bus.edge?.stopS;
  if (!(stop > 0 && Math.abs(stop - m[0]) < 2 && m[2] > 0 && m[1] < .3)) return false;
  const dx = p.x - m[4], dz = p.z - m[6], d2 = dx * dx + dz * dz;
  // Door side, same level. A pedestrian across the road or above a tunnel
  // cannot hold the bus. Never stop moving traffic.
  return d2 >= BOARD_RADIUS ** 2 && d2 < WAVE_RADIUS ** 2 &&
    Math.abs(p.y - m[5]) < 2 && dz * m[7] - dx * m[8] > 0;
}

export function waveToBus(st, bus, now) {
  if (!canWaveToBus(st, bus, now)) return false;
  // One request per stop. Do not reset the deadline on repeated taps.
  if (!bus.waitUntil) bus.waitUntil = now + 6;
  return true;
}

// Count down normal boarding first, including any time NPC riders need.
// Keep the doors open only while waiting for the player. Once aboard, the
// player never has to sit through the unused part of the extra wait.
export function stepBusDoors(bus, dt, now) {
  const m = bus.motion;
  m[2] = Math.max(0, m[2] - dt);
  if (bus.waitUntil > now) {
    m[2] = Math.max(m[2], Math.min(dt, bus.waitUntil - now));
    m[3] = Math.max(m[3], m[2] + 4);
  }
  if (!m[2]) { bus.doorAt = null; bus.waitUntil = 0; }
}

// At alighting the camera targets a walker at eye level. Test its boom
// against this bus in bus-local coordinates once, without a scene raycast.
// Allow a little space for the avatar beyond the 2.5 m wide body.
export function frameBusExit(st, bus, shelters) {
  const m = bus.motion, fx = m[7], fz = m[8];
  const dx = Math.sin(st.camYaw), dz = Math.cos(st.camYaw);
  const across = dx * fz - dz * fx, along = dx * fx + dz * fz;
  const offset = (st.pos.z - m[6]) * fx - (st.pos.x - m[4]) * fz;
  const gap = offset - (bus.wid || 2.5) / 2 - .3;
  const reach = st.camDist * Math.cos(st.camPitch);
  if (!(gap > 0 && across * reach > gap)) return;
  const hit = gap / across;
  if (Math.abs(along) * hit > bus.len / 2 + .3 || hit * Math.tan(st.camPitch) > 2.1) return;
  // Props stream in over several frames. At an actual stop the doors
  // give us a safe corridor even before the roof joins the scene.
  // Mid-block, leave room for the roof only if there is one nearby.
  const sign = along > 0 ? 1 : -1;
  const canopy = bus.doorAt != null || shelters?.some(p => Math.abs(p.y - st.pos.y) < 3 &&
    Math.hypot(p.x - st.pos.x, p.z - st.pos.z) < reach + 4);
  const side = canopy ? -Math.min(.14, gap / reach) : .32;
  st.camYaw = Math.atan2(sign * fx - side * fz, sign * fz + side * fx);
}
