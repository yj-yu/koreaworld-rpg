// How a thing on wheels stands on the ground: on four places under it.
import { ofFrame } from './poses.js';

const { cos, hypot, sin } = Math;
const minus = (a, b) => a.map((v, k) => v - b[k]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = hypot(...v) || 1; return v.map(q => q / l); };

/** Pose of a thing whose middle is over (x, z), looking along yaw, wheels w apart and d from axle to axle. H(x, z): height under a wheel */
export function onWheels(H, x, z, yaw, w, d) {
  const [s, c] = [sin(yaw), cos(yaw)];
  const at = (u, v) => { const [a, b] = [x + c * u + s * v, z - s * u + c * v]; return [a, H(a, b), b]; };
  const [front, back, left, right] = [at(0, d / 2), at(0, -d / 2), at(w / 2, 0), at(-w / 2, 0)];
  const along = unit(minus(front, back));
  const aside = unit(minus(right, left));
  const up = unit(cross(aside, along));
  return ofFrame({ p: [x, (front[1] + back[1] + left[1] + right[1]) / 4, z], right: unit(cross(along, up)), up, along });
}
