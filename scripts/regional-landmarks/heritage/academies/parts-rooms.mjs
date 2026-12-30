// The usual plan of a lecture hall: an open boarded hall in the middle, a heated room at either end, an aisle along the whole front.
import { panel } from '../halls-south/parts-doors.mjs';
import { openRoof } from '../gwana-west/parts-frame.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { C, quad } from './parts-site.mjs';
import { boardBay } from './parts-doors.mjs';

/**
 * h: result of gabled() or rangeHall(), frame: its bays and floor. The front row of bays is the aisle. F: level of the boards.
 * aisle: filling of a room towards the aisle, inner: fillings of one partition from front to rear, seen from the hall; rear: options of boardBay() behind the hall.
 * end: filling of the side of the aisle. Returns the lines of the rooms and the collision, both in the frame of k.
 */
export function rooms(k, h, { bx, bz, y }, F, { r = 0.2, wood = C.timber, fill = C.plaster, aisle, inner, rear, boards = '#86694c', timber = '#5d4735', beam, frames = 'inner', pitch = 0.5, end = null, carved = timber }) {
  const X = h.X, Z = h.Z, x0 = -X + bx[0], x1 = X - bx.at(-1), za = Z - bz.at(-1), top = h.top - 0.2, e = r * 0.8;
  deck(k, [-X, X], [za, Z], F, { hex: boards, along: 'z', gap: 0.7, edges: 's', under: false, t: 0.2 });
  deck(k, [x0, x1], [-Z, za], F, { hex: boards, along: 'x', gap: 0.7, edges: '', under: false });
  const front = k.at(0, za), room = [[-X, x0], [x1, X]];
  room.forEach(([a, b]) => { panel(front, a + e, b - e, F, top, aisle); quad(front.at(0, -0.04, Math.PI), -b, -a, F, top, 0, C.plaster); });
  for (const x of [-X, x0, x1, X]) front.cyl(x, 0, F, top + 0.1, r, r * 0.92, 6, wood);
  for (const s of [1, -1]) {
    const f = k.at(s > 0 ? x1 : x0, 0, -s * Math.PI / 2), zs = bz.slice(0, -1).reduce((q, w) => [...q, q.at(-1) + w], [-Z]);
    zs.slice(1).forEach((z, i) => { const [p, q] = s > 0 ? [zs[i], z] : [-z, -zs[i]]; panel(f, p + e, q - e, F, top, inner[i % inner.length]); if (i < zs.length - 2) f.cyl(s > 0 ? z : -z, 0, F, top, r, r * 0.92, 6, wood); });
    f.beam([s > 0 ? -Z : -za, top + 0.05, 0], [s > 0 ? za : Z, top + 0.05, 0], 0.2, 0.3, wood, { ends: '' });
    if (end) { const g = k.at(s * X, 0, s * Math.PI / 2), [p, q] = s > 0 ? [-Z, -za] : [za, Z]; panel(g, p + e, q - e, F, top, end); }
  }
  let x = x0;
  bx.slice(1, -1).forEach((w, i) => { boardBay(k.at(0, -Z + 0.02), x + e, x + w - e, F, top, { fill, wood, ...rear(i) }); boardBay(k.at(0, -Z - 0.02, Math.PI), -x - w + e, -x - e, F, top, { fill, wood, ...rear(i), frame: 0 }); x += w; });
  const xs = []; bx.slice(1, -2).reduce((q, w) => { xs.push(q + w); return q + w; }, x0);
  openRoof(k, h, { x0: x0 - 0.2, x1: x1 + 0.2, frames: frames === 'inner' ? xs : frames, wood: timber, carved, plaster: '#ddd6c6', beam, pitch });
  for (const [a, b] of room) k.poly([[a, top, za], [b, top, za], [b, top, Z], [a, top, Z]].map(([u, v, w]) => [u, v, w]).reverse(), k.v(C.plaster, 0.03).map(v => v * 0.6));
  return { x0, x1, za, top, coll: [[-X, X, -Z, Z, F], ...room.map(([a, b]) => [a, b, -Z, za, h.top]), [x0, x1, -Z - 0.12, -Z + 0.12, h.top], ...h.S.s.P.map(c => [c - r, c + r, Z - r, Z + r, h.top])] };
}
