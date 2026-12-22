// Hair as one weight on a string per person: it lags behind the head, overshoots, trails in the wind of walking and comes to
// rest. The vertex shader bends every strand by how far below its root it hangs (pack list `sway`). No THREE here.
const PULL = 26, HOLD = 2.9, AIR = .9, FAR = .16, TURN = .8; // spring 1/s^2, damping 1/s, drag 1/s, most metres and radians

export function createSwing(seed = 0) {
  const at = [0, 0], go = [0, 0], old = [0, 0]; let turn = 0, spin = 0, facing = 0, still = true, time = seed * 7.3 % 50;
  return {
    // out: how far hair hanging .4 m below its root is moved (x, y, z in the world) and how far it lags behind a turn
    out: [0, 0, 0, 0],
    stop() { still = true; },
    // x, z: the head in metres, yaw: where it faces
    step(dt, x, z, yaw) {
      const o = this.out; if (!(dt > 0)) return o; time += dt;
      let dx = x - old[0], dz = z - old[1], dy = yaw - facing; dy -= Math.round(dy / (2 * Math.PI)) * 2 * Math.PI;
      if (still || dt > .3 || Math.hypot(dx, dz) > Math.max(.5, dt * 14)) { still = false; at[0] = at[1] = go[0] = go[1] = turn = spin = dx = dz = dy = 0; }
      old[0] = x; old[1] = z; facing = yaw;
      const n = Math.ceil(dt * 90), h = dt / n, vx = dx / dt, vz = dz / dt, breeze = Math.sin(time * 1.1) * Math.sin(time * .43 + 1) * .22;
      for (let k = 0; k < n; k++) { // `at` is measured from the head, `go` is the speed over the ground
        go[0] += (-PULL * at[0] - HOLD * (go[0] - vx) - AIR * go[0] + breeze) * h; go[1] += (-PULL * at[1] - HOLD * (go[1] - vz) - AIR * go[1] + breeze * .6) * h;
        at[0] += (go[0] - vx) * h; at[1] += (go[1] - vz) * h;
        spin += (-PULL * turn - (HOLD + AIR) * spin) * h; turn += spin * h - dy / n;
      }
      const l = Math.hypot(at[0], at[1]), k = l > 0 ? FAR * Math.tanh(l / FAR) / l : 1; if (l > FAR * 2) { at[0] *= FAR * 2 / l; at[1] *= FAR * 2 / l; } turn = Math.max(-TURN, Math.min(TURN, turn));
      o[0] = at[0] * k; o[2] = at[1] * k; o[3] = turn; return o;
    },
  };
}
