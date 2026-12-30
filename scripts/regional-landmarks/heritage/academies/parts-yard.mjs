// Walled yards of shrines and schools: a level yard on a stone face, tiled walls round it with a gap for the gate, flights of steps.
import { wall } from '../../gangwon/wonju-hanok.mjs';
import { terrace } from '../halls-south/parts-yard.mjs';

/**
 * Level yard from x0 to x1 and z0 to z1 at height y over the ground `low`. faces: sides that show stones. gaps: { side: [[from, to], ...] } leaves openings in the
 * tiled wall, walls: sides that carry one. Returns the collision.
 */
export function yard(k, { x0, x1, z0, z1, y, low = 0, faces = 's', walls = 'sewn', gaps = {}, h = 1.7, t = 0.45, seg = 4.5, body, top = '#93955f', ...stone }) {
  if (y - low > 0.05) terrace(k, x0, x1, z0, z1, y, { bottom: low, faces, size: 1, row: 0.4, top, ...stone });
  const coll = y - low > 0.05 ? [[x0, x1, z0, z1, y]] : [], e = t / 2 + 0.06;
  const side = { s: [[x0, z1 - e], [x1, z1 - e]], n: [[x0, z0 + e], [x1, z0 + e]], w: [[x0 + e, z0], [x0 + e, z1]], e: [[x1 - e, z0], [x1 - e, z1]] };
  for (const s of walls) {
    const [[ax, az], [bx, bz]] = side[s], along = 'sn'.includes(s), from = along ? ax : az, to = along ? bx : bz;
    let a = from;
    for (const [p, q] of [...(gaps[s] ?? []), [to, to]]) {
      if (p - a > 0.3) { const P = along ? [[a, az], [p, az]] : [[ax, a], [ax, p]]; wall(k, P.map(([x, z]) => [x, z, y]), { h, t, seg, body }); coll.push([P[0][0] - (along ? 0 : t / 2), P[1][0] + (along ? 0 : t / 2), P[0][1] - (along ? t / 2 : 0), P[1][1] + (along ? t / 2 : 0), y + h]); }
      a = q;
    }
  }
  return coll;
}

/** Moves collision boxes of a part that was drawn at x, z, y without a turn. */
export const shift = (coll, x, z, y = 0) => coll.map(([a, b, c, d, top, u, under]) => [a + x, b + x, c + z, d + z, top + y, ...(under == null ? [] : [u, under + y])]);
