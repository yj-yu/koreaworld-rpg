// A drone show as one field of lights (glow.js): figure after figure, each held for a while. Used over Gwangalli bay and at Ganjeolgot.
import { createGlow, rgb } from '../glow.js';
import { figure } from './figures.js';
import { turnOf, STEP } from './plan.js';

/** at: world place under the middle of the show, yaw: the way the audience looks, up: height of the middle, metres */
export function createFlight(THREE, n, [x, y, z], yaw, { up = 105, scale = 1 } = {}) {
  const F = createGlow(THREE, n, 'morph', [x, y + up, z], { size: 1.0 * scale, reach: 420, name: 'visit-drones' }), c = Math.cos(yaw), s = Math.sin(yaw); F.points.rotation.y = yaw; let at = -1, names = [];
  for (let i = 0; i < n; i++) F.seed.set([(i * .618034) % 1, (i * .7548) % 1, (i * .5698) % 1, (i * .3247) % 1], i * 4);
  // yaw 0 looks along +z: the right hand of the audience is -x there
  const fill = (pos, col, name) => figure(name, n).forEach(([a, b, d, k], i) => { pos.set([-a * scale, name === 'pad' ? -up + 1 : b * scale, d * scale], i * 3); col.set(k ? rgb(k, 1.5) : [0, 0, 0], i * 3); });
  return {
    points: F.points, get name() { return names[at] || ''; }, right: [-c, s],
    /** list: names of the figures; t: seconds since the start. Returns the name when a new figure begins */
    step(list, t, clock) {
      const now = turnOf(list, t); F.U.uT.value = clock; F.points.visible = now.i >= 0; if (now.i < 0) { at = -1; return ''; }
      let fresh = ''; if (now.i !== at || names !== list) { names = list; at = now.i; fill(F.from, F.col, at ? list[at - 1] : 'pad'); fill(F.to, F.col2, list[at]); F.touch(); fresh = list[at]; }
      F.U.uK.value = Math.min(1, now.t / STEP.fly); return fresh;
    },
  };
}
