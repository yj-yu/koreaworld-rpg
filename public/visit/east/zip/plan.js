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
  let L = 0; for (let i = 0; i < 200; i++) L += ds((i + .5) / 200) / 200;
  return { D, L, sag, yaw: Math.atan2(bx - ax, bz - az), y: t => ay + (by - ay) * t - 4 * sag * t * (1 - t), at: t => [ax + (bx - ax) * t, ay + (by - ay) * t - 4 * sag * t * (1 - t), az + (bz - az) * t], dy, ds,
    /** metres of cable left from t to the low end */
    left(t) { let s = 0; const n = 40; for (let i = 0; i < n; i++) s += ds(t + (1 - t) * (i + .5) / n) * (1 - t) / n; return s; } };
}
/** the most sag (from `want` down) with which the cable stays `clear` metres over the ground everywhere between the ends; ground(x, z) */
export function fit(ax, ay, az, bx, by, bz, ground, want, clear = LINE.clear) {
  for (let sag = want; ; sag -= 3) { const l = createLine(ax, ay, az, bx, by, bz, max(2, sag)); let ok = true; for (let i = 2; i < 39 && ok; i++) { const [x, y, z] = l.at(i / 40); ok = y - ground(x, z) >= clear; } if (ok || sag <= 2) return l; }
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
