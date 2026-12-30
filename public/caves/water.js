// Water in a cave: the stream beside the trail, lakes under it, and falls. Its movement is drawn in the material (mesh.js).
import { bed, DECK, partAt } from './rock.js';
import { sideOf } from './lamps.js';
import { dice } from './builder.js';
const { max, min } = Math;
const DEEP = [.06, .20, .21], FOAM = [.75, .85, .88];
export const STREAM = -.78, LAKE = -.42; // surface under the trail

/** Falls of a part stand at even distances round the named place; one of them is the named one */
export function fallsOf(R) {
  return R.cave.sights.filter(f => f.k === 'falls').flatMap(f => {
    const p = R.P[Math.floor(f.at)], a = R.starts[p], len = R.parts[p].len, n = f.n || 1;
    return Array.from({ length: n }, (_, i) => ({ ...f, at: i ? a + len * ((f.at - a) / len + i / n) % len : f.at }));
  });
}
export function* buildWater(B, R, from, to) {
  B.as(3);
  for (let s = from; s < to; s += 2) {
    const k = partAt(R, s).k, b = min(to, s + 2);
    if (k !== 'river' && k !== 'lake') continue;
    const y = q => R.y(q) + (k === 'river' ? STREAM : LAKE);
    const edges = k === 'river' ? [q => DECK + .1, q => DECK + 1 + min(2.6, R.w(q) * .16)] : [q => -R.w(q) / 2 - .4, q => R.w(q) / 2 + .4];
    const p = (q, u) => { const [x, z] = R.side(q, u(q)); return [x, y(q), z]; };
    B.face(p(s, edges[0]), p(b, edges[0]), p(b, edges[1]), p(s, edges[1]), DEEP);
    if ((s - from) % 16 === 0) yield;
  }
  for (const f of fallsOf(R)) if (f.at >= from && f.at < to && f.at !== namedAt(R, f)) waterfall(B, R, f, sideOf(f));
  B.as(0);
}
const namedAt = (R, f) => R.cave.sights.find(q => q.ko === f.ko).at;

/** A fall of h metres on one side of the trail: a ledge of rock, the sheet in folds, foam at its foot */
export function waterfall(B, R, { at, h, w = 1.4 }, side) {
  const wall = max(DECK + .9, min(R.w(at) / 2 - .5, 6)), high = min(h, R.h(at) - .5), y = R.y(at) + min(-.3, bed(R, at, side * wall)), n = max(4, Math.round(w * 3));
  const rows = [];
  for (let i = 0; i <= 7; i++) {
    const t = i / 7, row = [];
    for (let j = 0; j <= n; j++) {
      const s = at + (j / n - .5) * w * (1.15 - .15 * t), u = side * (wall - .5 * (1 - t) ** 2 - .1 * dice(j, at) - .05), [x, z] = R.side(s, u);
      row.push([x, y + high * t, z]);
    }
    rows.push(side < 0 ? row.reverse() : row);
  }
  B.as(4).skin(rows, () => FOAM);
  const [x, z] = R.side(at, side * (wall + .35));
  B.as(1).box(x, y + high - .15, z, w * 1.2, .4, 1.1, R.yaw(at) + Math.PI / 2, [.36, .31, .26]);
  const [fx, fz] = R.side(at, side * (wall - .5));
  for (let i = 0; i < 6; i++) B.as(4).turned(fx + (dice(i, 1) - .5) * w, fz + (dice(i, 2) - .5) * w, [[y - .1, .25], [y + .12, .2], [y + .2, .01]], 6, () => FOAM);
  B.as(1);
}
