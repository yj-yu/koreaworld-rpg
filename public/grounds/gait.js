// How an athlete of the mesh stands, walks and runs. The motion of a match gives only places; speed and heading come from the change since the last frame.
import { HIP, SHOULDER } from './figures.js';

const { PI, atan2, hypot, min, sin, sqrt } = Math;

/** One body that is moved from place to place. b: its first bone */
export function createBody(b) {
  let [x0, z0, speed, phase, yaw] = [NaN, 0, 0, b * 1.7, 0];
  return {
    b,
    /** rig: puppet(); x, y, z in the frame of the mesh; lookX, lookZ: what the body watches while it stands; dt: seconds; pose: { arm, arm2, crouch } or null */
    move(rig, x, y, z, lookX, lookZ, dt, pose = null) {
      const [dx, dz] = [x - x0, z - z0];
      const far = hypot(dx, dz);
      const jump = !(far < 4); // first frame, or put somewhere else
      const now = jump || dt <= 0 ? 0 : far / dt;
      speed += (min(now, 9) - speed) * min(1, dt * 6);
      const want = !jump && now > .7 ? atan2(dx, dz) : atan2(lookX - x, lookZ - z);
      if (jump) yaw = want;
      else { const turn = ((want - yaw + PI * 3) % (2 * PI) + 2 * PI) % (2 * PI) - PI; yaw += turn * min(1, dt * 7); }
      x0 = x;
      z0 = z;
      const run = min(1, speed / 5);
      phase += dt * (speed > .15 ? 3.2 + 1.5 * sqrt(speed) * 1.6 : 0);
      const stride = speed > .15 ? min(1, .35 + run * .75) : 0;
      const crouch = pose?.crouch || 0;
      const step = sin(phase) * stride * .85;
      rig.body(b, x, y - crouch * .34 + (stride ? Math.abs(sin(phase)) * .05 * run : 0), z, yaw, .06 + run * .16 + crouch * .5);
      rig.limb(b + 1, .09, HIP, 0, -step - crouch * .95 - run * .1);
      rig.limb(b + 2, -.09, HIP, 0, step - crouch * .95 - run * .1);
      rig.limb(b + 3, .23, SHOULDER, 0, pose?.arm ?? step * .9 - run * .5, .1);
      rig.limb(b + 4, -.23, SHOULDER, 0, pose?.arm2 ?? pose?.arm ?? -step * .9 - run * .5, -.1);
    },
    hide(rig) { rig.hide(b, 5); x0 = NaN; },
    get speed() { return speed; },
    get heading() { return yaw; },
  };
}
