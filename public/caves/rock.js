// The skin of the passage by kind of rock. Limestone: uneven walls eaten by water, a trough beside the trail where a stream runs. Lava tube: an arch over a flat
// floor, with the shelves that the falling level of the lava left along the walls. Mine: straight walls and a shallow vault with the marks of blasting.
// roof() and bed() give the same surfaces to whatever hangs from them or stands on them.
import { noise } from './builder.js';
const { abs, cos, max, min, PI, sign, sin } = Math;

export const TINT = {
  lime: [[.50, .43, .34], [.63, .56, .45], [.36, .31, .26]],
  lava: [[.23, .22, .215], [.31, .28, .26], [.15, .145, .15]],
  mine: [[.36, .34, .31], [.45, .42, .37], [.25, .235, .22]],
};
export const DECK = .9;       // half the width of the trail
const FOOT = .32;             // the bed lies this much under the trail
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export const rockAt = (R, s) => R.parts[R.P[Math.round(max(0, min(R.L, s)))]].rock || R.cave.rock;
export const partAt = (R, s) => R.parts[R.P[Math.floor(max(0, min(R.L, s)))]];
const wild = (kind, w, h) => min(h * .1, kind === 'lime' ? min(1.5, .28 + w * .045) : kind === 'lava' ? min(.5, .1 + w * .022) : .13);

/** Unevenness of the wall at a place, metres outwards */
function rough(kind, x, y, z, w, h) {
  const k = wild(kind, w, h);
  if (kind === 'mine') return k * (noise(x * 1.3, y * 1.5, z * 1.3) + .7 * noise(x * 3.1, y * 2.9, z * 3.1));
  if (kind === 'lava') return k * (noise(x * .22, y * .3, z * .22) + .3 * noise(x * .9, y * 1.7, z * .9));
  return k * (noise(x * .33, y * .42, z * .33) + .45 * noise(x * .95, y * .8, z * .95));
}

/** The wall and roof at angle t (0 the foot on the +u side, PI the foot on the other): [u, height] before it is made uneven */
function arch(kind, t, w, h) {
  const c = cos(t), v = sin(t);
  if (kind === 'mine') return [w / 2 * sign(c) * min(1, abs(c) * 1.9), h * (v < .78 ? v / .78 * .72 : .72 + .28 * sin((v - .78) / .22 * PI / 2))];
  if (kind === 'lava') return [w / 2 * sign(c) * abs(c) ** .82, h * v ** .92];
  return [w / 2 * sign(c) * abs(c) ** .72, h * v ** .8];
}
/** Lava shelves: how far the wall steps in at a share of the height */
const shelf = v => (v > .16 && v < .23 ? .55 : v > .4 && v < .45 ? .34 : 0);

/** Height of the bed u metres beside the trail, over the trail itself: a trough where water runs */
export function bed(R, s, u) {
  const kind = rockAt(R, s), k = partAt(R, s).k, w = R.w(s), [x, z] = R.side(s, u), a = abs(u);
  if (kind === 'mine') return -.03 + .02 * noise(x * 2, 0, z * 2);
  const lumps = (kind === 'lava' ? .07 : .16) * noise(x * .8, 5, z * .8) + (kind === 'lava' ? .03 * sin(s * 4 + 2 * cos(u * .8)) : 0);
  let y = -FOOT + lumps * min(1, a / DECK);
  if (a > DECK) y += (kind === 'lime' ? .32 : .05) * min(3, a - DECK) * (kind === 'lime' && w > 14 ? .5 : 1);
  if (k === 'river') { const side = u - (DECK + 1); if (side > -.8) y -= 1.15 * max(0, 1 - (side / min(2.6, w * .16)) ** 2); }
  if (k === 'lake') y = min(y, -.6 - 1.6 * min(1, max(0, a - .6) / 2));
  return y;
}
/** Height of the roof u metres beside the trail, over the trail */
export function roof(R, s, u) {
  const kind = rockAt(R, s), w = R.w(s), h = R.h(s), c = min(.98, abs(u) / (w / 2));
  const v = sin(Math.acos(c ** (kind === 'lava' ? 1 / .82 : 1 / .72)));
  const y = h * v ** (kind === 'lava' ? .92 : .8), [x, z] = R.side(s, u);
  return y + rough(kind, x, R.y(s) + y, z, w, h);
}

/** One ring of the passage at metre s: the bed from -u to +u, then up the +u wall and over the roof */
function ring(R, s, sides) {
  const kind = rockAt(R, s), w = R.w(s), h = R.h(s), y0 = R.y(s), floor = Math.round(sides * .36), row = [];
  for (let j = 0; j <= floor; j++) {
    const u = w / 2 * (2 * j / floor - 1), [x, z] = R.side(s, u);
    row.push([x, y0 + bed(R, s, u), z]);
  }
  const lift = [bed(R, s, w / 2), bed(R, s, -w / 2)];
  for (let j = 1; j < sides - floor; j++) {
    const t = PI * j / (sides - floor);
    let [u, v] = arch(kind, t, w, h);
    const low = lift[t < PI / 2 ? 0 : 1];
    v = low + (h - low) * v / h;
    const [ax, az] = R.side(s, u), out = rough(kind, ax, y0 + v, az, w, h) * min(1, sin(t) * 3), step = kind === 'lava' && w > 5 ? shelf(v / h) : 0;
    const k = (out - step) / Math.hypot(u, v - h * .4 || .1);
    u += u * k;
    v += (v - h * .4) * max(0, k);
    const [x, z] = R.side(s, u);
    row.push([x, y0 + v, z]);
  }
  row.push(row[0]);
  return row;
}

// Height at a vertical ray through one roof triangle. Test in xz so a
// sloping or bending passage uses the same diagonal as the rendered mesh.
function hit(a, b, c, x, z) {
  const bx = b[0] - a[0], bz = b[2] - a[2], cx = c[0] - a[0], cz = c[2] - a[2];
  const det = bx * cz - bz * cx;
  if (abs(det) < 1e-10) return;
  const dx = x - a[0], dz = z - a[2];
  const u = (dx * cz - dz * cx) / det;
  if (u < -1e-7 || u > 1.0000001) return;
  const v = (bx * dz - bz * dx) / det;
  if (v < -1e-7 || u + v > 1.0000001) return;
  return a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]);
}

// Retain only this piece's rings until its formations have been built.
// Most rays hit their own strip. At bends a neighbour can cover the point.
function ceiling(rows, from, step, floor, sides, before, after) {
  function strip(a, b, x, z) {
    if (!a || !b) return;
    for (let j = floor; j < sides; j++) {
      const y = hit(a[j], b[j + 1], a[j + 1], x, z) ?? hit(a[j], b[j], b[j + 1], x, z);
      if (y !== undefined) return y;
    }
  }
  const last = rows.length - 1;
  return (s, x, z) => {
    const i = max(0, min(last - 1, Math.floor((s - from) / step)));
    return strip(rows[i], rows[i + 1], x, z)
      ?? strip(i ? rows[i - 1] : before, rows[i], x, z)
      ?? strip(rows[i + 1], i + 1 < last ? rows[i + 2] : after, x, z);
  };
}

/** Generator: the skin from metre `from` to `to`. Neighbours share their last and first ring */
export function* buildRock(B, R, from, to, sides) {
  const rows = [], step = R.w((from + to) / 2) > 30 ? 2 : 1, floor = Math.round(sides * .36);
  for (let s = from; s < to + step; s += step) { rows.push(ring(R, min(s, to), sides)); if (rows.length % 8 === 0) yield; }
  // seams: the normals at both ends look one ring further
  const before = ring(R, max(0, from - 1), sides), after = ring(R, min(R.L, to + 1), sides);
  const kinds = rows.map((_, i) => rockAt(R, min(from + i * step, to)));
  const colour = (i, j, [x, y, z], n) => {
    const kind = kinds[i], [a, b, c] = TINT[kind], q = noise(x * .5, y * 2.2, z * .5), r = noise(x * 1.7 + 9, y * 1.7, z * 1.7);
    let col = q > 0 ? mix(a, b, q) : mix(a, c, -q * .9);
    if (kind === 'lava' && R.cave.lime && n[1] < .4 && r > .1) col = mix(col, [.72, .68, .58], min(1, r * 1.8)); // lime washed in from the shell sand above
    if (kind === 'lime' && j > floor && r > .35) col = mix(col, [.72, .66, .54], .6);
    return j <= floor ? mix(col, c, .35) : col;
  };
  B.as(1);
  const all = [before, ...rows, after], m = sides + 1;
  const ids = rows.map((row, i) => row.map((p, j) => {
    const l = row[j ? j - 1 : m - 2], r = row[j < m - 1 ? j + 1 : 1], lo = all[i][j], hi = all[i + 2][j];
    const a = [r[0] - l[0], r[1] - l[1], r[2] - l[2]], b = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
    const n = [b[1] * a[2] - b[2] * a[1], b[2] * a[0] - b[0] * a[2], b[0] * a[1] - b[1] * a[0]], q = Math.hypot(...n) || 1;
    n[0] /= q; n[1] /= q; n[2] /= q;
    return B.corner(p, n, colour(i, j, p, n));
  }));
  yield;
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < m; j++) B.tri(ids[i][j], ids[i + 1][j + 1], ids[i][j + 1]).tri(ids[i][j], ids[i + 1][j], ids[i + 1][j + 1]);
  if (!from && R.cave.gate) cap(B, rows[0], [.5, .56, .62]);
  if (to >= R.L) cap(B, rows.at(-1).slice().reverse(), TINT[kinds.at(-1)][2]);
  return ceiling(rows, from, step, floor, sides, before, after);
}
/** Closes an end: daylight behind the mouth, rock at the far end */
function cap(B, row, col) {
  const mid = [0, 1, 2].map(k => row.reduce((a, p) => a + p[k], 0) / row.length);
  B.as(col[2] > col[0] ? 5 : 1, col[2] > col[0] ? [1.6, 1.7, 1.8] : null);
  for (let j = 0; j + 1 < row.length; j++) { const n = [0, 0, 1], q = [mid, row[j + 1], row[j]].map(p => B.corner(p, n, col)); B.tri(q[0], q[1], q[2]).tri(q[0], q[2], q[1]); }
  B.as(1);
}
