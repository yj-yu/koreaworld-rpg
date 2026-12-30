// A zip line from a cliff down to a river: the day, the hanging cable, and what gravity, the pulley and the air do to a rider on it.
// No page and no drawing here: the test (tests/visit-east-zip.mjs) runs these rules alone.
// REAL: the place (Arihills zip wire beside the Byeongbangchi skywalk, Jeongseon, down to the Donggang ecological park), the price
//   35,000 won, the skywalk's hours 9 to 18 (to 17 in winter), and what the operator lists: 1.1 km long, 325.5 m down, up to 120 km/h.
// ESTIMATES: where exactly the two ends stand (placed on the mapped viewpoint and the mapped park: about 1.0 km apart on the map), the
//   height of the tower and the deck, the sag of the cable, the mass and drag of a rider, the brake. The speed that comes out of these
//   is lower than the listed top speed and is not tuned to it.
export const SITE = { name: '아리힐스 짚와이어', top: [37.36213, 128.63561], low: [37.36001, 128.62479] };
export const PRICE = 35000, OPEN = 9, LISTED = { long: 1100, drop: 325.5, fast: 120 };
export const LINE = { sag: .028, tower: 10, deck: 4, clear: 6, brake: 80, mass: 85, cda: .55, roll: .012, wait: 3, hang: 1.75, slow: 1.2 };
const G = 9.81, AIR = 1.2, { hypot, max, min, sqrt } = Math;
export const closing = month => (month === 12 || month <= 2 ? 17 : 18);
export const running = (hour, month, wet, storm) => hour >= OPEN && hour < closing(month) && !wet && !storm;

/** The cable between two points as a parabola that hangs `sag` metres under the straight line in the middle. t: 0 at the top, 1 at the low end */
export function createLine(ax, ay, az, bx, by, bz, sag) {
  const D = hypot(bx - ax, bz - az), dy = t => (by - ay) - 4 * sag * (1 - 2 * t), ds = t => hypot(D, dy(t));
  // dy is linear with slope 8*sag. Integrate hypot(D, dy) once at the
  // terminal and once at the pulley instead of sampling each frame.
  const arc = u => .5 * (u * hypot(D, u) + D * D * Math.asinh(u / D));
  const end = D ? arc(dy(1)) : 0;
  function left(t) {
    // A straight cable, or a very short tail, needs no subtraction of close values.
    if (!D || Math.abs(8 * sag * (1 - t)) < 1e-6 * D) return (1 - t) * ds((1 + t) / 2);
    return (end - arc(dy(t))) / (8 * sag);
  }
  const L = left(0);
  return { D, L, sag, yaw: Math.atan2(bx - ax, bz - az), y: t => ay + (by - ay) * t - 4 * sag * t * (1 - t), at: t => [ax + (bx - ax) * t, ay + (by - ay) * t - 4 * sag * t * (1 - t), az + (bz - az) * t], dy, ds,
    /** metres of cable left from t to the low end */
    left };
}
/** Fit both strands and their centreline above the ground. A straight
 *  chord through a ridge cannot be fixed by tightening the line. Leave it closed instead. */
export function fit(ax, ay, az, bx, by, bz, ground, want, clear = LINE.clear, halfGap = 0, riderT = null) {
  const dx = bx - ax, dz = bz - az, D = hypot(dx, dz), drop = ay - by;
  if (!(D > 0 && drop > 0 && want >= 2) || !Number.isFinite(D + drop + want + clear + halfGap)) return null;
  const step = min(1, 10 / max(Math.abs(dx), Math.abs(dz)));
  let sag = min(want, drop / 4); // no uphill stretch before the brake
  // Ground triangles are linear between the 10 m grid edges and either diagonal.
  // At least one boundary every step bounds the dip below its chord by sag * step².
  function strand(side) {
    const x = ax + side * dz / D, z = az - side * dx / D;
    function limit(t) {
      const room = ay - drop * t - ground(x + dx * t, z + dz * t) - clear;
      if (!Number.isFinite(room)) return false;
      sag = min(sag, room / (4 * t * (1 - t) + step * step));
      return sag >= 2;
    }
    function crossings(start, delta) {
      const end = start + delta, hi = max(start, end);
      for (let a = (Math.floor(min(start, end) / 10) + 1) * 10; a < hi; a += 10) {
        if (!limit((a - start) / delta)) return false;
      }
      return true;
    }
    if (!limit(0) || !limit(1) || (riderT !== null && !limit(riderT))) return false;
    return crossings(x, dx) && crossings(z, dz) && crossings(x + z, dx + dz) && crossings(x - z, dx - dz);
  }
  if (!strand(0) || (halfGap && (!strand(-halfGap) || !strand(halfGap)))) return null;
  return createLine(ax, ay, az, bx, by, bz, sag);
}
/** Somebody on the pulley. line() gives the cable as it is now. After `wait` seconds the gate opens; a spring brake takes the last stretch. */
export function createRide(line, P = LINE) {
  const r = { t: 0, v: 0, time: 0, top: 0, done: false, gone: 0,
    step(dt) {
      if (r.done) return; r.time += dt; if (r.time < P.wait) return; const l = line(), s = l.ds(r.t), left = l.left(r.t);
      let a = -G * l.dy(r.t) / s - P.roll * G * l.D / s - .5 * AIR * P.cda / P.mass * r.v * r.v;
      if (left < P.brake) a -= max(0, r.v * r.v - P.slow * P.slow) / (2 * max(1, left)) * 1.3;
      r.v = max(P.slow * .6, r.v + a * dt); r.top = max(r.top, r.v); r.gone += r.v * dt; r.t = min(1, r.t + r.v * dt / s); if (r.t >= 1) { r.done = true; r.v = 0; }
    } };
  return r;
}
