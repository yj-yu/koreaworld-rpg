// Finds the football pitch in the model of a stadium: its painted lines are long thin level faces, the touch lines 100 to 106 m, the straights of a running track 84.4 m.
import { topView } from './top-view.mjs';

const { PI, abs, atan2, hypot, max, min, round } = Math;
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;

/** Long thin bright faces that lie level: { long, dir (degrees, 0 to 180), x, z } */
function lines({ pos, col }) {
  const out = [];
  for (let t = 0; t < pos.length / 9; t++) {
    const p = [0, 3, 6].map(k => pos.slice(t * 9 + k, t * 9 + k + 3));
    if (max(...p.map(q => q[1])) - min(...p.map(q => q[1])) > .05) continue;
    const sides = p.map((a, k) => ({ a, b: p[(k + 1) % 3] })).map(e => ({ ...e, long: hypot(e.a[0] - e.b[0], e.a[2] - e.b[2]) })).sort((a, b) => b.long - a.long);
    const { a, b, long } = sides[0];
    const area = abs((p[1][0] - p[0][0]) * (p[2][2] - p[0][2]) - (p[2][0] - p[0][0]) * (p[1][2] - p[0][2])) / 2;
    if (long < 80 || long > 107 || 2 * area / long > .6 || mean(col.slice(t * 3, t * 3 + 3)) < .45) continue;
    out.push({ long, dir: (atan2(b[2] - a[2], b[0] - a[0]) * 180 / PI + 180) % 180, x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2 });
  }
  return out;
}

/** { x, z, dir, track } in the frame of the model. track: whether a 400 m track runs round the pitch */
export function findPitch(model, given) {
  const all = lines(model);
  const touch = all.filter(l => l.long >= 100);
  const straights = all.filter(l => abs(l.long - 84.4) < .3);
  const track = straights.length > 0 ? 1 : 0;
  if (given?.pitch) return { x: given.pitch[0], z: given.pitch[1], dir: given.pitch[2], track };
  // the lines of a second pitch beside the stadium would pull the middle away: keep those that run like the first one and near it
  const own = (touch.length ? touch : straights).filter((l, _, [first]) => abs(l.dir - first.dir) < 3 && hypot(l.x - first.x, l.z - first.z) < 105);
  if (own.length < 2) throw new Error('no pitch found');
  const spread = axis => [min(...own.map(l => l[axis])), max(...own.map(l => l[axis]))];
  const [x0, x1] = spread('x');
  const [z0, z1] = spread('z');
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, dir: round(mean(own.map(l => l.dir)) * 10) / 10, track };
}

/** Height of the grass round a point: the middle value of the open faces within 6 m */
export function levelAt(model, x, z) {
  const V = topView(model, 170, 1);
  const found = [];
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) found.push(V.h[Math.floor(z + j + 170) * V.n + Math.floor(x + i + 170)]);
  return found.sort((a, b) => a - b)[found.length >> 1];
}
