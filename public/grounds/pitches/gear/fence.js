// Wire fences and backstops: posts and rails from afar, the mesh as thin wires near by. They follow the ground.
import { FENCE } from '../colours.js';
import { thread } from './goals.js';

const STEP = 3; // metres from post to post
const BLOCK = .4;

/** From a to b [u, v], so high. gap: [from, to] metres along it that stay open as the way in */
export function buildFence(f, out, { a, b, high, gap = null }) {
  const { far, near } = out;
  f.zero(far);
  f.zero(near);
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const at = t => [a[0] + (b[0] - a[0]) * t / long, a[1] + (b[1] - a[1]) * t / long];
  const point = (t, h) => {
    const [u, v] = at(t);
    return [u, f.ground(u, v) + h, v];
  };
  const n = Math.max(1, Math.round(long / STEP));
  const stops = [...new Set([...Array.from({ length: n + 1 }, (_, i) => long * i / n), ...(gap || [])])].sort((p, q) => p - q);
  for (const t of stops) far.bar(point(t, -.15), point(t, high), .035, .035, 3, FENCE);
  for (let i = 0; i + 1 < stops.length; i++) {
    const [p, q] = [stops[i], stops[i + 1]];
    const door = gap && p >= gap[0] - 1e-6 && q <= gap[1] + 1e-6;
    thread(far, point(p, high - .03), point(q, high - .03), .025, FENCE);
    if (door) continue;
    thread(far, point(p, .08), point(q, .08), .02, FENCE);
    for (const h of [.2, .4, .6, .8]) thread(near, point(p, high * h), point(q, high * h), .01, FENCE);
    for (const [h, k] of [[.05, .5], [.5, .97]]) {
      thread(near, point(p, high * h), point(q, high * k), .008, FENCE);
      thread(near, point(p, high * k), point(q, high * h), .008, FENCE);
    }
  }
  const m = Math.ceil(long / (2 * BLOCK));
  for (let i = 0; i < m; i++) {
    const t = long * (i + .5) / m;
    if (gap && t > gap[0] - .1 && t < gap[1] + .1) continue;
    f.solid(out, ...at(t), BLOCK, high);
  }
}
