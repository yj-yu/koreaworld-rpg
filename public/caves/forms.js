// What water and lava have made: one function for each shape. A place is given on the trail as (s, u); heights are metres.
//   Limestone: stalactite, soda straws, stalagmite, column, flowstone, curtain, rimstone pools, cave coral. Lava: small drops of the roof, flow lines, column, raft stone.
import { dice, noise } from './builder.js';
import { bed, roof } from './rock.js';
const { cos, max, min, PI, sin } = Math;

export const CALCITE = [[.70, .60, .46], [.78, .71, .58], [.60, .48, .34]];
export const BASALT = [.27, .255, .25];
const tone = seed => CALCITE[Math.floor(dice(seed, 11) * 3)];
const bands = (col, seed) => (i, j, p) => { const k = .86 + .2 * noise(p[1] * 5 + seed, j * .7, seed); return col.map(v => v * k); };

const top = (R, s, u, x, z) => R.ceiling?.(s, x, z) ?? R.y(s) + roof(R, s, u);
const foot = (R, s, u) => R.y(s) + bed(R, s, u);

/** len is cut so that a head never meets it over the trail */
export function stalactite(B, R, s, u, len, r, seed = 1, col = tone(seed)) {
  const [x, z] = R.side(s, u), y = top(R, s, u, x, z), l = min(len, y - foot(R, s, u) - (Math.abs(u) < 1.4 ? 2.5 : .5));
  if (l < .12) return;
  const n = l > 1 ? 5 : 3, rings = [[y + .5 + r, r * 1.5]];
  for (let i = 0; i <= n; i++) { const t = i / n; rings.push([y - l * t, max(.006, r * (1 - t) ** .75)]); }
  B.as(1).turned(x, z, rings, r > .15 ? 8 : 5, bands(col, seed), { rough: .22, seed, folds: r > .15 ? 5 : 0 });
}
export function straws(B, R, s, u, len, count, seed = 1) {
  B.as(1);
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + seed, d = .16 * Math.sqrt(i), q = s + d * cos(a), v = u + d * sin(a);
    const [x, z] = R.side(q, v);
    const y = R.ceiling ? R.ceiling(q, x, z) : R.y(q) + roof(R, q, v);
    if (y === undefined) continue; // outside the arch, no surface to grow from
    const room = y - R.y(q) - (Math.abs(v) < 1.2 ? 2 : .2);
    const l = min(room, len * (.4 + .6 * dice(i, seed)));
    if (l < .04) continue;
    B.turned(x, z, [[y + .3, .008], [y - l, .006]], 3, () => CALCITE[1]);
  }
}
export function stalagmite(B, R, s, u, h, r, seed = 1, col = tone(seed)) {
  const y = foot(R, s, u), [x, z] = R.side(s, u), high = min(h, roof(R, s, u) - bed(R, s, u) - .25);
  if (high < .1) return;
  const n = high > 1.2 ? 7 : 4, rings = [[y - .25, r * 1.35]];
  for (let i = 0; i <= n; i++) { const t = i / n; rings.push([y + high * t, r * (1 - .55 * t) * (1 + .13 * sin(t * n * 2.1 + seed)) * (t > .99 ? .45 : 1)]); }
  rings.push([y + high * 1.02, .005]);
  B.as(1).turned(x, z, rings, r > .3 ? 11 : 7, bands(col, seed), { rough: .16, seed });
}
export function column(B, R, s, u, r, seed = 1, col = tone(seed), waist = .45) {
  const a = foot(R, s, u) - .3, [x, z] = R.side(s, u), b = top(R, s, u, x, z) + .6, rings = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; rings.push([a + (b - a) * t, r * (waist + (1 - waist) * (2 * t - 1) ** 2) * (1 + .1 * sin(i * 2.3 + seed))]); }
  B.as(1).turned(x, z, rings, r > .2 ? 16 : 9, bands(col, seed), { rough: .2, seed, folds: r > .2 ? 7 : 0 });
}
/** A frozen fall of calcite down the wall on the side of u: wide is measured along the trail */
export function flowstone(B, R, s, side, h, wide, seed = 1, col = CALCITE[0]) {
  const rows = [], n = Math.round(min(30, 10 + h)), m = Math.max(12, Math.round(wide * 5)), high = min(h, R.h(s) - .3);
  for (let i = 0; i <= n; i++) {
    const t = i / n, row = [];
    for (let j = 0; j <= m; j++) {
      const q = j / m * 2 - 1, at = s + q * wide / 2 * (1.12 - .3 * t), u0 = R.w(at) / 2 * (1 - .9 * max(0, t - .75)), fold = Math.abs(sin(q * wide * 1.5 + seed + .8 * sin(t * 5))), out = (.5 + h * .05) * (1 - t) ** 1.4 + (.34 + h * .018) * fold * (1.1 - .6 * t) + .16 * Math.abs(sin(t * (6 + h * .9) + q * 3));
      const u = side * max(1.35, u0 - out * Math.sqrt(max(0, 1 - q * q)) - .05), [x, z] = R.side(at, u);
      row.push([x, R.y(at) + bed(R, at, u) - .2 + high * t, z]);
    }
    rows.push(side < 0 ? row.reverse() : row);
  }
  B.as(1).skin(rows, bands(col, seed));
}
/** A thin sheet of the roof in folds, banded like bacon when bacon is set. Seen from both sides */
export function curtain(B, R, s, u, drop, long, seed = 1, bacon = false) {
  const m = Math.max(8, Math.round(long * 5)), rows = [[], [], [], []];
  for (let j = 0; j <= m; j++) {
    const q = j / m, at = s + (q - .5) * long, v = u + .22 * sin(q * long * 3.4 + seed), [x, z] = R.side(at, v), y = top(R, at, v, x, z), room = y - R.y(at) - (Math.abs(v) < 1.3 ? 2.4 : .4);
    const l = min(room, drop * (.35 + .65 * sin(PI * min(1, q * 1.15 + .1))));
    rows.forEach((row, i) => row.push([x, y + .35 - (l + .35) * i / 3, z]));
  }
  const paint = i => (bacon && i % 2 ? [.42, .20, .12] : CALCITE[i % 2]);
  B.as(1).skin(rows, paint).skin(rows.map(r => [...r].reverse()), paint);
}
/** Rimstone: pools in steps, each behind a wall of calcite */
export function rimstone(B, R, s, side, count, r, seed = 1) {
  for (let i = 0; i < count; i++) {
    const at = s + (i - count / 2) * r * 1.2, u = side * min(R.w(at) / 2 - r * .5, 1.5 + r + (i % 2) * r * .5), y = foot(R, at, u) + .12 + .1 * (count - i), [x, z] = R.side(at, u), k = r * (.8 + .4 * dice(i, seed));
    B.as(1).turned(x, z, [[y - .5, k * 1.08], [y, k * 1.02], [y + .06, k * .97], [y - .04, k * .9]], 16, bands(CALCITE[1], seed + i), { rough: .22, seed: seed + i });
    disc(B, x, y - .02, z, k * .96, 14, [.10, .27, .27]);
  }
}
export function disc(B, x, y, z, r, sides, col) {
  B.as(3);
  const mid = B.corner([x, y, z], [0, 1, 0], col), ids = Array.from({ length: sides + 1 }, (_, j) => B.corner([x + r * cos(j / sides * 2 * PI), y, z - r * sin(j / sides * 2 * PI)], [0, 1, 0], col));
  for (let j = 0; j < sides; j++) B.tri(mid, ids[j], ids[j + 1]);
  B.as(1);
}
/** Knobs of cave coral or tufts of crystal on the wall */
export function coral(B, R, s, side, count, size, seed = 1, col = CALCITE[1]) {
  B.as(1);
  for (let i = 0; i < count; i++) {
    const at = s + (dice(i, seed) - .5) * 2.4, h = .4 + 1.5 * dice(i, seed, 2), u = side * (R.w(at) / 2 * Math.sqrt(max(.1, 1 - (h / R.h(at)) ** 2)) - .1), [x, z] = R.side(at, u), r = size * (.35 + .65 * dice(i, seed, 3)), y = R.y(at) + h;
    B.turned(x, z, [[y - r, .01], [y, r * .6], [y + r * .8, r * .4], [y + r * 1.1, .005]], 5, () => col, { rough: .5, seed: i });
  }
}

// ---- lava
/** Lines that the falling stream drew along the wall: ledges a hand deep over some metres of the trail */
export function flowLines(B, R, s, side, long, heights, deep = .16) {
  for (const h of heights) {
    const rows = [[], [], []];
    for (let j = 0; j <= 12; j++) {
      const at = max(0, min(R.L, s + (j / 12 - .5) * long)), wall = R.w(at) / 2 * (1 - (h / R.h(at)) ** 2.2) ** .5, k = deep * sin(PI * j / 12) ** .4;
      for (const [i, [o, y]] of [[.25, -.16], [-k, 0], [.25, .1]].entries()) { const [x, z] = R.side(at, side * max(1.2, wall + o)); rows[i].push([x, R.y(at) + h + y, z]); }
    }
    B.as(1).skin(side < 0 ? rows.map(r => r.reverse()) : rows, () => BASALT);
  }
}
/** A block of the roof that swam on the lava and was left behind, melted round */
export function raft(B, R, s, u, long, h, seed = 1) {
  const y = foot(R, s, u), [x, z] = R.side(s, u);
  B.as(1).turned(x, z, [[y - .2, long * .5], [y + h * .35, long * .55], [y + h * .75, long * .42], [y + h, long * .2], [y + h * 1.03, .01]], 12, bands(BASALT, seed), { rough: .25, seed, flat: .62 });
}
/** The lava column: a stream that fell through the roof, spread at the foot and froze */
export function lavaColumn(B, R, s, u, h, seed = 1) {
  const y = foot(R, s, u), [x, z] = R.side(s, u), up = max(h, roof(R, s, u) - bed(R, s, u) + .8), rings = [[-.3, 3.1], [.25, 2.7], [.55, 1.75], [1.4, 1.1], [3, .95], [5, 1.05], [h * .9, 1.35], [h, 1.8], [up, 2.4]];
  B.as(1).turned(x, z, rings.map(([a, r]) => [y + a, r]), 18, (i, j, p) => BASALT.map(v => v * (1.25 + .3 * noise(p[0] * 3, p[1] * .6, p[2] * 3))), { rough: .17, seed });
}
/** A pillar round which the stream parted */
export function pillar(B, R, s, u, r, seed = 1) { column(B, R, s, u, r, seed, BASALT, .8); }
