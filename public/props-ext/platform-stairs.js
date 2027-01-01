// Stairs and escalators from the low platforms of Seoul Station up to its two halls, drawn into the rail mesh (railways.js, +0 draws).
//   Estimates (추정): how many there are, where they stand along the platform and how wide they are. No public data lists them.
//   They are drawn only: nobody can climb them yet, the way into the station is the entrance hall on the square.
import { conc } from './rail-viaduct.js';

// [foot z, top z, height of the ceiling they pass]: two under the south hall, three under the main hall (its deck covers z 1214 to 1388).
export const SEOUL_STAIRS = [[1488, 1472.6, 38.62], [1424, 1439.4, 38.62], [1356, 1340.6, 38.2], [1290, 1305.4, 38.2], [1230, 1245.4, 38.2]];
const SIDE = [.40, .42, .43], CAP = [.05, .052, .055], STEEL = [.50, .52, .53], STEP = [.40, .40, .39], NOSE = [.13, .13, .13], MOVING = [.15, .155, .16], SHAFT = [.62, .59, .52];

// Does a pillar of the hall stand where a stair does?
export const onStair = (x, z) => x > -700 && x < -570 && SEOUL_STAIRS.some(([a, b]) => z > Math.min(a, b) - 1.2 && z < Math.max(a, b) + 1.2);

// across(z): [west edge, east edge] of the platform at z, or null. near(z): draw every step?
export function platformStairs(quad, across, Y, near) {
  for (const [z0, z1, top] of SEOUL_STAIRS) {
    const a = across(z0), b = across(z1);
    if (!a || !b) continue;
    const dir = Math.sign(z1 - z0), run = Math.abs(z1 - z0), rise = top - Y, room = Math.min(a[1] - a[0], b[1] - b[0]), W = Math.min(4.7, room - 5);
    if (W < 3) continue; // two and a half metres must stay free on either side
    const mid = s => (a[0] + a[1] + (b[0] + b[1] - a[0] - a[1]) * s / run) / 2, P = (o, s, y) => [mid(s) + o, y, z0 + dir * s], line = s => Y + rise * s / run;
    const moving = W > 4 ? 2 : 1, first = W / 2 - moving * 1.1, shut = run * 2.7 / rise, fine = near((z0 + z1) / 2);
    // closed below as far as one can bump the head, a hanging band from there on
    for (const o of [-W / 2, W / 2]) {
      quad(P(o, 0, Y), P(o, shut, Y), P(o, shut, line(shut) + 1), P(o, 0, Y + 1), SIDE, [0, 32], [shut, 32], [shut, 35.7], [0, 33]);
      quad(P(o, shut, line(shut) - .6), P(o, run, top - .6), P(o, run, top + .2), P(o, shut, line(shut) + 1), SIDE, [shut, 34.1], [run, 32 + rise - .6], [run, 32 + rise], [shut, 35.7]);
    }
    quad(P(-W / 2, shut, Y), P(W / 2, shut, Y), P(W / 2, shut, line(shut) - .6), P(-W / 2, shut, line(shut) - .6), SIDE, [0, 32], [W, 32], [W, 34.1], [0, 34.1]);
    quad(P(-W / 2, shut, line(shut) - .6), P(W / 2, shut, line(shut) - .6), P(W / 2, run, top - .6), P(-W / 2, run, top - .6), STEEL, conc(0, 2), conc(W, 2), conc(W, 6), conc(0, 6));
    // balustrades: outside, and beside each escalator with its black handrail
    const rails = [[-W / 2, 0], ...Array.from({ length: moving + 1 }, (_, i) => [first + i * 1.1, 1])];
    for (const [o, belt] of rails) {
      const u = o - .09, v = o + .09, end = run * .9;
      quad(P(u, 0, Y + 1), P(v, 0, Y + 1), P(v, end, line(end) + 1), P(u, end, line(end) + 1), belt ? CAP : STEEL);
      quad(P(u, 0, Y), P(v, 0, Y), P(v, 0, Y + 1), P(u, 0, Y + 1), belt ? CAP : STEEL);
      for (const e of o === -W / 2 ? [v] : o > W / 2 - .01 ? [u] : [u, v]) quad(P(e, 0, Y), P(e, run, top), P(e, run, top + .2), P(e, 0, Y + 1), SIDE);
    }
    const lanes = [[-W / 2 + .09, first - .09, 0], ...Array.from({ length: moving }, (_, i) => [first + i * 1.1 + .09, first + (i + 1) * 1.1 - .09, 1])];
    for (const [l, r, belt] of lanes) {
      const n = fine ? Math.round(rise / (belt ? .29 : .165)) : 0, tread = belt ? MOVING : STEP;
      if (!n) { quad(P(l, 0, Y), P(r, 0, Y), P(r, run, top), P(l, run, top), belt ? MOVING : [.30, .30, .29]); continue; }
      for (let i = 0; i < n; i++) {
        const s = run * i / n, t = run * (i + 1) / n, y = line(s), h = line(t);
        quad(P(l, s, y), P(r, s, y), P(r, s, h), P(l, s, h), belt ? CAP : NOSE);
        quad(P(l, s, h), P(r, s, h), P(r, t, h), P(l, t, h), tread);
      }
    }
    // the opening in the ceiling with light from the hall above, and the fascia round it
    const s0 = run * Math.max(0, 1 - 2.9 / rise), s1 = run + .8, w = W / 2 + .35, y = top - .02;
    quad(P(-w, s0, y), P(w, s0, y), P(w, s1, y), P(-w, s1, y), SHAFT);
    for (const [p, q] of [[[-w, s0], [w, s0]], [[w, s0], [w, s1]], [[w, s1], [-w, s1]], [[-w, s1], [-w, s0]]])
      quad(P(p[0], p[1], top - .5), P(q[0], q[1], top - .5), P(q[0], q[1], top + .05), P(p[0], p[1], top + .05), STEEL);
  }
}
