// The eye in a cave: behind the walker, drawn in where the wall is near, and out of the walker's own eyes where the roof is low.
import { bed, roof } from './rock.js';
const { abs, cos, max, min, sin } = Math;
const BESIDE = 1.5; // metres from the middle of the trail that the eye keeps within, or the rail would stand in the picture
const LOW = 2.1; // under a roof lower than this one sees with one's own eyes

/** Free space at a place of the cave near metre s */
export function openAt(R, x, y, z, s) {
  const [q, u] = R.find(x, z, s, 9);
  if (q <= .2 || q >= R.L - .2 || abs(u) > min(BESIDE, R.w(q) / 2 * .82 - .1)) return false;
  const h = y - R.y(q);
  return h > max(.12, bed(R, q, u) + .25) && h < roof(R, q, u) - .35;
}

/** c: { s, x, y, z }; look: { yaw, pitch, dist, own }. Writes eye and target, -> whether the walker is seen */
export function placeEye(R, c, look, eye, target) {
  const h = R.h(c.s), own = look.own || h < LOW, stand = min(1.6, h - .35);
  const cp = cos(look.pitch), dx = sin(look.yaw) * cp, dy = sin(look.pitch), dz = cos(look.yaw) * cp;
  eye.x = c.x; eye.y = c.y + (own ? stand : 1.5); eye.z = c.z;
  target.x = eye.x; target.y = eye.y; target.z = eye.z;
  if (own) { target.x -= dx; target.y -= dy; target.z -= dz; c.back = 0; return false; }
  let r = .3;
  while (r < look.dist && openAt(R, eye.x + dx * r, eye.y + dy * r, eye.z + dz * r, c.s)) r += .1;
  r = max(.35, min(look.dist, r - .12));
  c.back = r < (c.back || r) ? r : (c.back || r) + (r - (c.back || r)) * .1;
  eye.x += dx * c.back; eye.y += dy * c.back; eye.z += dz * c.back;
  return c.back > .55;
}
