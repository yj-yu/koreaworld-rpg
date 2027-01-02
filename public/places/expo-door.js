// Keep the city building solid. Doors are usable from the public pavement,
// both with the interaction key and by walking up to the threshold.
import { activityStarts, visitor } from '../lib/visitor.js';

export function doorVisit(K, site, doors, label) {
  let pending,
    ride,
    hall,
    armed = true;
  const st = K.g.st;
  function atDoor(d) {
    if (K.closed || !K.onFoot() || hall) return false;
    const p = K.p;
    if (Math.hypot(p.x - d.x, p.z - d.z) > d.r) return false;
    return Math.abs(p.y - K.ground(p.x, p.z, p.y)) < 2;
  }
  const walking = (d) => !st.bike && !st.parkBike && atDoor(d);
  async function enter(d) {
    if (pending || !walking(d)) return;
    armed = false;
    const current = visitor({ G: () => K.g, signal: K.signal });
    const trip = st.activityTrip, choice = activityStarts.get(st);
    const valid = () =>
      current() && st.activityTrip === trip && activityStarts.get(st) === choice && walking(d);
    pending = valid;
    try {
      const { enterExpo } = await import('./expo-hall.js');
      if (!valid()) return;
      K.g.hands?.react?.('open_door', { seconds: 0.8 });
      hall = await enterExpo(
        K,
        site,
        d.entry,
        () => {
          hall = null;
        },
        valid,
      );
    } catch (e) {
      console.warn('[places]', site, e);
      if (valid()) K.toast('문이 열리지 않아요. 잠시 뒤에 다시 와 주세요');
    } finally {
      pending = null;
    }
  }
  for (const d of doors) {
    d.icon = '🚪';
    d.label = label;
    d.run = () => enter(d);
    d.ok = () => !pending && walking(d);
  }
  // Leave the automatic walk-in doors alone. A deliberate press pauses
  // only the rental that the player saw, even after parking and resuming.
  function offers() {
    const park = st.parkBike;
    if (!st.bike || typeof park !== 'function') return doors;
    const choice = activityStarts.get(st);
    if (ride?.park !== park || ride.choice !== choice) {
      const list = doors.map((d) => {
        const ok = () => !pending && st.bike && st.parkBike === park && activityStarts.get(st) === choice && atDoor(d);
        return {
          ...d, label: '자전거 세우고 입장', ok,
          run() { if (ok() && park()) return enter(d); },
        };
      });
      ride = { park, choice, list };
    }
    return ride.list;
  }
  return {
    // Reserve the action key during loading and the fade only for this visit.
    get busy() { return !!pending?.(); },
    near(x, z, out) {
      for (const d of offers()) K.prompt(out, d);
    },
    tick() {
      if (hall || pending || !K.onFoot()) return;
      const p = K.p,
        v = K.g.velVec;
      let close = false;
      for (const d of doors) {
        if (!d.auto || Math.abs(p.x - d.x) > 10 || Math.abs(p.z - d.z) > 10) continue;
        const dx = p.x - d.x,
          dz = p.z - d.z,
          s = Math.sin(d.yaw),
          c = Math.cos(d.yaw);
        const depth = dx * s + dz * c;
        if (Math.abs(dx * c - dz * s) > d.auto || depth > 2.4 || depth < -2.2) continue;
        close = true;
        if (armed && depth < 0.6 && v && v.x * s + v.z * c < -0.22) {
          enter(d);
          break;
        }
      }
      if (!close) armed = true;
    },
    dispose() {
      hall?.exit(true, true);
    },
  };
}
