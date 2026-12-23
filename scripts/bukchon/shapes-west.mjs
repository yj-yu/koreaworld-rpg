// Shapes used in the west of Bukchon only (Sogyeok-dong): the two halls of Jongchinbu, the old office of the royal clan.
// A government hall, not a home: dressed granite platform, round-looking posts, latticed doors on every bay, deep eaves
// and a tall hipped gable roof. Bays follow the Encyclopedia of Korean Culture (7 x 5 and 5 x 3), metres are estimates.
import { heightAt } from './site.mjs';
import { angleOf, lowest } from './plan.mjs';
import { COL, Frame, box, roof, steps, stone, wall } from './kit.mjs';

const RED = 0x6e3c2f;
const HALL = { big: { w: 18.4, d: 11.4, bays: [7, 5], hw: 3.5, rise: 3.7, plat: 1.05 }, small: { w: 13.6, d: 8, bays: [5, 3], hw: 3, rise: 2.7, plat: .8 } };

/** Draws the hall in the middle of outline `pts`. Returns the solid parts: { f, u0, u1, v0, v1, top, low }. */
export function hall(M, pts, set) {
  const q = HALL[set.size ?? 'big'], xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  // u runs along the long side, v looks out of the front (`front` picks which of the two long sides)
  let a = angleOf(pts); const span = (A, n) => { const F = new Frame(cx, cz, A), v = pts.map(p => F.local(...p)[n]); return Math.max(...v) - Math.min(...v); };
  if (span(a, 0) < span(a, 1)) a += Math.PI / 2;
  const look = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[set.front ?? 'south'];
  if (-Math.sin(a) * look[0] + Math.cos(a) * look[1] < 0) a += Math.PI;
  const F = new Frame(cx, cz, a), hu = q.w / 2, hv = q.d / 2, pu = hu + 1.5, pv = hv + 1.5;
  const ring = [[-pu, -pv], [pu, -pv], [pu, pv], [-pu, pv]], P = ring.map(([u, v]) => { const p = F.p(u, 0, v); return [p[0], p[2]]; }), low = lowest(P), high = Math.max(...P.map(p => heightAt(...p)));
  const y = high + q.plat, top = y + q.hw;
  ring.forEach((c, i) => { const n = ring[(i + 1) % 4], o = [[0, -1], [1, 0], [0, 1], [-1, 0]][i]; stone(M, F, c, n, low - .4, y, o); });
  box(M, F, -pu, pu, -pv, pv, y - .2, y, COL.step, { skip: 'lrfb' });
  // The front steps, three bays wide
  const front = F.p(0, 0, pv + 1.2); steps(M, F, -hu * .42, hu * .42, pv, y, heightAt(front[0], front[2]));
  const sides = [[[-hu, hv], [hu, hv], [0, 1], q.bays[0], true], [[-hu, -hv], [hu, -hv], [0, -1], q.bays[0], false], [[hu, -hv], [hu, hv], [1, 0], q.bays[1], false], [[-hu, -hv], [-hu, hv], [-1, 0], q.bays[1], false]];
  for (const [s, e, o, n, doors] of sides) {
    const L = Math.hypot(e[0] - s[0], e[1] - s[1]), at = k => [s[0] + (e[0] - s[0]) * k, s[1] + (e[1] - s[1]) * k], hd = y + Math.min(2.7, q.hw - .5);
    if (doors) wall(M, F, s, e, y, hd, o, 'doors', { scale: n * 2 / L });
    else { wall(M, F, s, e, y, y + .9, o, 'sago'); wall(M, F, s, e, y + .9, hd, o, 'street', { scale: n * 2 / L }); }
    wall(M, F, s, e, hd, top + .5, o, 'plain', { hex: RED });
    for (let i = doors ? 0 : 1; i <= (doors ? n : n - 1); i++) { const [u, v] = at(i / n), r = .17; box(M, F, u - r + o[0] * .06, u + r + o[0] * .06, v - r + o[1] * .06, v + r + o[1] * .06, y, top + .1, RED, { skip: 't' }); }
  }
  const peak = roof(M, F, { U0: -hu - 1.5, U1: hu + 1.5, V0: -hv - 1.5, V1: hv + 1.5, y: top + .15, rise: q.rise, ends: ['hip', 'hip'], wallIn: 1.5, lift: .55, thick: .24, foot: .3 });
  return [{ f: F, u0: -pu, u1: pu, v0: -pv, v1: pv, top: y, low }, { f: F, u0: -hu, u1: hu, v0: -hv, v1: hv, top: peak, low, body: true }];
}
