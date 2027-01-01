// How a dome and its telescope move: the shutter runs back in about forty seconds, the dome turns a few degrees a second after the telescope. Rain shuts the slit first,
//   then the tube goes back to rest. ESTIMATED: speeds.
const { PI, abs, sign, min, max } = Math;
const OPENING = 1 / 40; // of the way in a second
const TURNING = 5 * PI / 180;
const LEANING = 1.6 * PI / 180;
const REST = 72 * PI / 180; // height at which the tube waits
const RAD = PI / 180;

const wrap = a => ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
const towards = (from, to, step) => from + sign(to - from) * min(abs(to - from), step);

/** open: 0 to 1, yaw: turn of the bones (z ahead) for the azimuth, alt: height of the line of sight in radians. The dome lags a little behind the mount */
export function createMotion(yaw = 0) {
  const m = { open: 0, dome: yaw, mount: yaw, alt: REST, moving: false };
  const goal = { open: 0, yaw, alt: REST };
  return Object.assign(m, {
    /** target: { alt, az } in degrees, or null when the dome has to be shut */
    aim(target) {
      goal.open = target ? 1 : 0;
      goal.alt = target ? target.alt * RAD : REST;
      if (target) goal.yaw = PI - target.az * RAD;
    },
    /** at once, for somebody who arrives in the middle of the evening */
    settle() { m.open = goal.open; m.dome = m.mount = goal.yaw; m.alt = goal.alt; m.moving = false; },
    /** true while something still moves */
    step(dt) {
      const near = (a, b) => abs(a - b) < 1e-5;
      const off = wrap(goal.yaw - m.mount);
      const behind = wrap(m.mount - m.dome);
      if (near(m.open, goal.open) && near(off, 0) && near(behind, 0) && near(m.alt, goal.alt)) return m.moving = false;
      m.open = towards(m.open, goal.open, dt * OPENING);
      m.mount += towards(0, off, dt * TURNING);
      m.dome += towards(0, behind, dt * TURNING * 1.2);
      if (goal.open || m.open < .05) m.alt = towards(m.alt, goal.alt, dt * LEANING);
      return m.moving = max(abs(off), abs(behind), abs(m.alt - goal.alt)) > .002 || abs(m.open - goal.open) > .002;
    },
    settled() { return m.open > .98 && abs(wrap(goal.yaw - m.mount)) < .01 && abs(m.alt - goal.alt) < .01; },
  });
}
