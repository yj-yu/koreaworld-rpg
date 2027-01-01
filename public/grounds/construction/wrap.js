// What is hung round a building while it grows: nets that catch what falls, dust sheets on a scaffold, the formwork that climbs with the walls, rails at open edges.
// Rules (rules.js): a net within every 10 m of height, 2 m out, 20 to 30 degrees from level; rails at 90 cm at least.
// ESTIMATED: colours, which sides have sheets, two storeys of climbing formwork (gang form, 갱폼) with its platforms.
import { hash, tint } from '../../nature/kit.js';
import { NET as RULE, RAIL } from './rules.js';
import { NET, STEEL, YELLOW, both, handrail } from './parts.js';

export const SHEETS = [[.33, .44, .49], [.36, .45, .38], [.56, .58, .55], [.42, .49, .53]];
const FORMS = [[.47, .34, .28], [.36, .42, .46], [.55, .45, .24]];

/** Corners of a rectangle grown by e metres, counted round */
const ring = (long, wide, e) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [a * (long / 2 + e), b * (wide / 2 + e)]);

/** Nets on brackets along the long sides, or all round, up to a height. On a high building only the lowest four are drawn */
export function nets(S, long, wide, high, round = false) {
  const [inner, outer] = [ring(long, wide, .1), ring(long, wide, RULE.out)];
  for (let y = Math.min(RULE.every, high) - 2.5; y < Math.min(high - 3, 4 * RULE.every); y += RULE.every) {
    for (let i = 0; i < 4; i += round ? 1 : 2) {
      const j = (i + 1) % 4;
      const at = (P, k, up) => [P[k][0], y + up, P[k][1]];
      both(S, at(inner, i, 0), at(outer, i, RULE.rise), at(outer, j, RULE.rise), at(inner, j, 0), NET);
    }
  }
}

/** Dust sheets on a scaffold before some sides, from y0 to y1, in strips a little apart in colour */
export function sheets(S, long, wide, y0, y1, look, some = 3) {
  const P = ring(long, wide, 1.1);
  const col = SHEETS[look % SHEETS.length];
  for (let i = 0; i < 4; i++) {
    if ((i + look) % 4 >= some) continue;
    const [a, b] = [P[i], P[(i + 1) % 4]];
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12));
    for (let k = 0; k < n; k++) {
      const [p, q] = [k / n, (k + 1) / n].map(t => a.map((v, e) => v + (b[e] - v) * t));
      const top = y1 - (hash(look, i * 9 + k, 91) < .2 ? 1.9 : 0); // a strip hangs lower here and there
      both(S, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], top, q[1]], [p[0], top, p[1]], tint(col, .93 + .12 * hash(look, i * 9 + k, 92)));
    }
  }
}

/** Steel panels of the climbing formwork round the storey that is made, its rails near by */
export function climbing({ far, near }, long, wide, y0, y1, look) {
  const col = FORMS[look % FORMS.length];
  const [P, Q] = [ring(long, wide, .25), ring(long, wide, 1)];
  P.forEach((a, i) => {
    const b = P[(i + 1) % 4];
    both(far, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], col);
    const [c, d] = [Q[i], Q[(i + 1) % 4]];
    for (const y of [y0 - .1, (y0 + y1) / 2]) {
      both(far, [a[0], y, a[1]], [c[0], y, c[1]], [d[0], y, d[1]], [b[0], y, b[1]], STEEL);
      handrail(near, [c[0], y, c[1]], [d[0], y, d[1]], RAIL, YELLOW);
    }
    const n = Math.max(2, Math.min(9, Math.round(Math.hypot(d[0] - c[0], d[1] - c[1]) / 3)));
    for (let k = 0; k < n; k++) {
      const [x, z] = [0, 1].map(e => c[e] + (d[e] - c[e]) * k / n);
      near.bar([x, y0 - .1, z], [x, y1 + .3, z], .035, .035, 3, STEEL);
    }
  });
}
