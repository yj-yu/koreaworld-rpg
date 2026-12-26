// The low walls round graves: the plastered brick wall with a tiled ridge behind royal mounds (gokjang) and the loose basalt wall that
// closes a grave field on Jeju (sandam).
import { hash, tint } from '../../nature/kit.js';
import { BASALT, worn } from '../stone.js';
import { fronts } from './mound.js';
const { atan2, hypot } = Math;

const BRICK = [.66, .58, .5], TILE = [.3, .31, .33];

function pieces(at, points) {
  return points.slice(1).map((b, i) => {
    const a = points[i], u = (a[0] + b[0]) / 2, v = (a[1] + b[1]) / 2;
    return { u, v, g: at.ground(u, v), low: Math.min(at.ground(...a), at.ground(...b)), long: hypot(b[0] - a[0], b[1] - a[1]), yaw: atan2(-(b[1] - a[1]), b[0] - a[0]) };
  });
}

/** Curved wall with a tiled ridge, along points [[u, v], ...]; each piece steps with the ground. */
export function tiledWall(S, at, points, h, seed) {
  for (const [i, p] of pieces(at, points).entries()) {
    S.box(p.u, p.low - .4, p.v, p.long + .06, p.g - p.low + .4 + h, .36, worn(BRICK, seed, i), { yaw: p.yaw });
    S.box(p.u, p.g + h, p.v, p.long + .12, .26, .74, tint(TILE, .95 + .1 * hash(seed, i, 8)), { yaw: p.yaw, taper: .55, bottom: true });
  }
  return S;
}

/** Loose field stone wall of basalt, wider at the foot, its upper edge uneven. */
export function fieldWall(S, at, points, h, seed, col = BASALT) {
  const front = fronts(points), stones = points.map((p, i) => ({ p, n: front[i], g: at.ground(...p), top: h * (.82 + .3 * hash(seed, i, 9)) }));
  const corner = (q, d, y) => [q.p[0] + q.n[0] * d, q.g + y, q.p[1] + q.n[1] * d];
  for (let i = 0; i + 1 < stones.length; i++) {
    const a = stones[i], b = stones[i + 1], rows = [[.42, -.35], [.36, h * .4], [.28, null]], y = (q, v) => v ?? q.top;
    for (const e of [1, -1]) for (let r = 0; r < 2; r++) {
      const [d0, y0] = rows[r], [d1, y1] = rows[r + 1], c = worn(col, seed, i * 5 + r * 2 + e, .2);
      const quad = [corner(a, e * d0, y(a, y0)), corner(b, e * d0, y(b, y0)), corner(b, e * d1, y(b, y1)), corner(a, e * d1, y(a, y1))];
      S.quad(...(e > 0 ? quad : quad.reverse()), c);
    }
    S.quad(corner(a, .28, a.top), corner(b, .28, b.top), corner(b, -.28, b.top), corner(a, -.28, a.top), tint(col, 1.1));
  }
  for (const [i, turn] of [[0, 1], [stones.length - 1, -1]]) {
    const q = stones[i], end = [corner(q, -.42, -.35), corner(q, .42, -.35), corner(q, .28, q.top), corner(q, -.28, q.top)];
    S.quad(...(turn > 0 ? end : end.reverse()), col);
  }
  return S;
}
