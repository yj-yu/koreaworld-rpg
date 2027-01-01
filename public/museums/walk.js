// Walking in the halls: a round body against walls and cases, the way from one piece to the next for visitors, and the eye behind the player. Pure numbers.
import { EYE } from './plan.js';
const { atan2, ceil, cos, floor, hypot, max, min, PI, sin } = Math;
const PACE = 1.45, HURRY = 2.7, BODY = .3, CELL = .4;

const hits = (b, x, z, r) => x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r;
export const free = (P, x, z, r = BODY) => z < -.35 && !P.walls.some(b => hits(b, x, z, r)) && !P.solids.some(b => hits(b, x, z, r));

export const createWalker = () => ({ x: 0, z: -2.4, yaw: PI, back: 0 });
/** ahead and right -1..1 as the camera at camYaw sees them */
export function walk(P, c, dt, ahead, right, camYaw, hurry) {
  const size = hypot(ahead, right);
  if (size < .1) return;
  const a = camYaw + PI - atan2(right, ahead), step = (hurry ? HURRY : PACE) * min(1, size) * dt, n = max(1, ceil(step / .1));
  for (let i = 0; i < n; i++) {
    const x = c.x + sin(a) * step / n, z = c.z + cos(a) * step / n;
    if (P.move) {
      P.move(c, x, c.z);
      P.move(c, c.x, z);
    } else {
      if (free(P, x, c.z)) c.x = x;
      if (free(P, c.x, z)) c.z = z;
    }
  }
  let turn = a - c.yaw;
  turn -= 2 * PI * Math.round(turn / (2 * PI));
  c.yaw += turn * min(1, dt * 11);
}

/** Way over the floor from one point to another as a list of [x, z], or null */
export function route(P, from, to) {
  const [x0, , z0] = P.ext, w = ceil((P.ext[1] - x0) / CELL), h = ceil((P.ext[3] - z0) / CELL), at = ([x, z]) => floor((x - x0) / CELL) + floor((z - z0) / CELL) * w, mid = k => [x0 + (k % w + .5) * CELL, z0 + (floor(k / w) + .5) * CELL];
  P.open ||= Uint8Array.from({ length: w * h }, (_, k) => +free(P, ...mid(k), .34));
  const near = p => { let best = -1, far = Infinity; for (let k = 0; k < P.open.length; k++) if (P.open[k]) { const q = mid(k), d = hypot(q[0] - p[0], q[1] - p[1]); if (d < far) { far = d; best = k; } } return best; };
  const a = P.open[at(from)] ? at(from) : near(from), b = P.open[at(to)] ? at(to) : near(to), came = new Int32Array(w * h).fill(-1), queue = [b];
  came[b] = b;
  for (let i = 0; i < queue.length && came[a] < 0; i++) {
    const k = queue[i], x = k % w;
    for (const [q, ok] of [[k - 1, x > 0], [k + 1, x < w - 1], [k - w, k >= w], [k + w, k < w * (h - 1)]]) if (ok && P.open[q] && came[q] < 0) { came[q] = k; queue.push(q); }
  }
  if (came[a] < 0) return null;
  const way = [from];
  for (let k = a; k !== b; k = came[k]) way.push(mid(k));
  way.push(to);
  // straight lines wherever nothing is in between
  const clear = (p, q) => { const n = ceil(hypot(q[0] - p[0], q[1] - p[1]) / .2); for (let i = 1; i < n; i++) if (!free(P, p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, .32)) return false; return true; }, out = [from];
  for (let i = 0; i < way.length - 1;) { let j = way.length - 1; while (j > i + 1 && !clear(way[i], way[j])) j = j - i > 12 ? i + floor((j - i) / 2) : j - 1; out.push(way[j]); i = j; }
  return out;
}

const seen = (P, x, y, z) => P.visible ? P.visible(x, y, z) : y > .15 && y < P.high - .2 && z < -.3 && !P.walls.some(b => hits(b, x, z, .12)) && !P.solids.some(b => b[4] > y && hits(b, x, z, .1));
/** look: { yaw, pitch, dist, own }. Writes eye and target -> whether the walker is seen */
export function placeEye(P, c, look, eye, target) {
  const cp = cos(look.pitch), dx = sin(look.yaw) * cp, dy = sin(look.pitch), dz = cos(look.yaw) * cp, y = (c.y || 0) + (look.own ? 1.6 : 1.5);
  eye.x = c.x; eye.y = y; eye.z = c.z; target.x = c.x; target.y = y; target.z = c.z;
  if (look.own) { target.x -= dx; target.y -= dy; target.z -= dz; c.back = 0; return false; }
  const dist = P.examining?.(c, look.yaw) ? 0 : look.dist;
  let r = .3;
  while (r < dist && seen(P, c.x + dx * r, y + dy * r, c.z + dz * r)) r += .1;
  r = dist ? max(.35, min(dist, r - .1)) : 0;
  if (P.examining) {
    c.back += (r - c.back) * .22;
    if (r && c.back > r) c.back = r;
    if (c.back < .55) {
      target.x -= dx; target.y -= dy; target.z -= dz;
      return false;
    }
  } else c.back = r < (c.back || r) ? r : (c.back || r) + (r - (c.back || r)) * .1;
  eye.x += dx * c.back; eye.y += dy * c.back; eye.z += dz * c.back;
  target.y = y + (EYE + (c.y || 0) - y) * min(1, c.back / 6);
  return c.back > .55;
}
