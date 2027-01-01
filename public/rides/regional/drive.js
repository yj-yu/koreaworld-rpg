// These machines have visible shoulder bars. Only their latch and drive are heard.
// Estimate the workload from the actual moving bench centre, once per mixer step.
// ride.motor is its estimated speed in m/s at full power.
import { createRideSound } from '../ride-mix.js';

const latch = [{ t: -2, name: 'lock', gain: .4 }], none = [];
export function createDrive(ride, url, now, player) {
  const { kind, x: X, z: Z } = ride, kinds = [kind];
  let last, previous;
  function moving(_, t) {
    const p = ride.parts[ride.seats[0].part].p, dt = t - last;
    const v = t && dt > 0 && dt < .5 ? Math.hypot(p[0]-previous[0], p[1]-previous[1], p[2]-previous[2]) / dt : 0;
    previous = p; last = t;
    const load = Math.min(1, v / ride.motor);
    return { y: 0, work: .55 * load, rate: .65 + .48 * load };
  }
  // cycle.raised() reaches zero two seconds before the start. Never replay a missed lock.
  const due = (_, a, b) => a < -2 && b >= -2 && b - a < .5 ? latch : none;
  const sound = createRideSound({
    url, X, Z, at: { [kind]: [0, 0] }, base: () => ride.y, kinds: () => kinds, now,
    mine: () => player.ride?.kind, room: () => false, far: () => 0,
    book: { mechanical: true, LENGTH: { [kind]: ride.T }, moving, due },
  });
  const ear = {}, right = [];
  return {
    ride, dispose: sound.dispose,
    update(dt, e) {
      ear.x = e[12]; ear.y = e[13]; ear.z = e[14]; right[0] = e[0]; right[1] = e[2];
      sound.update(dt, ear, right);
    },
  };
}
