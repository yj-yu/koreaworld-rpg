// Dry stone work built stone by stone: battered faces that follow a line on the ground, their earth filling, round drums, kerbs and fallen
// blocks. Every visible stone is one quad with a shade and a slight tilt of its own; only stones at the broken upper edge get more sides.
import { hash, tint } from '../../nature/kit.js';
import { worn, turned } from '../stone.js';
import { fronts, skin } from './mound.js';
const { PI, cos, sin, hypot, max, min, ceil, round } = Math;

const DEEP = .45; // metres the lowest course starts below the ground

/**
 * A line on the ground for a stone face, left to right as seen from its front. level: the courses are level from the lowest point (y0 sets it),
 * otherwise they follow the ground. ends (straight lines only): fronts at the first and last point where two faces meet in a corner.
 */
export function run(at, points, { level = false, y0 = null, ends = [] } = {}) {
  const front = fronts(points), way = [0];
  for (let i = 1; i < points.length; i++) way.push(way[i - 1] + hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const length = way[way.length - 1], plain = [front[0], front[front.length - 1]];
  // a corner draws the whole face sideways little by little, so that leaning stones never fold over each other
  for (const [i, f] of front.entries()) front[i] = f.map((v, j) => [0, 1].reduce((q, e) => {
    const share = e ? way[i] / length : 1 - way[i] / length;
    return ends[e] ? q + (ends[e][j] - plain[e][j]) * share : q;
  }, v));
  const ground = points.map(([u, v]) => at.ground(u, v));
  const foot = y0 ?? min(...ground) - DEEP;
  const base = ground.map((g, i) => level ? foot : min(g, (ground[max(0, i - 1)] + g + ground[min(ground.length - 1, i + 1)]) / 3) - DEEP);
  /** Place at s metres along: position u, v, front nu, nv, foot y of the stone work and the ground there. */
  const where = s => {
    let i = 1;
    while (i < way.length - 1 && way[i] < s) i++;
    const t = max(0, min(1, (s - way[i - 1]) / (way[i] - way[i - 1] || 1))), at = list => list[i - 1] + (list[i] - list[i - 1]) * t;
    const pick = (list, j) => list[i - 1][j] + (list[i][j] - list[i - 1][j]) * t;
    return { u: pick(points, 0), v: pick(points, 1), nu: pick(front, 0), nv: pick(front, 1), y: at(base), ground: at(ground) };
  };
  return { where, length, points, front };
}

/** The other side of a wall of the given thickness, as a run of its own. */
export function behind(at, R, thick, o) {
  return run(at, R.points.map(([u, v], i) => [u - R.front[i][0] * thick, v - R.front[i][1] * thick]).reverse(), o);
}

/** Point on a face: s along, h over the foot, d metres behind the surface. lean(h): how far the face has moved back at that height. */
export function onFace(R, s, h, lean, d = 0) {
  const p = R.where(s), k = lean(h) + d;
  return [p.u - p.nu * k, p.y + h, p.v - p.nv * k];
}

/** Courses of rough blocks up to top(s) metres over the foot of the run. rise: height of a course, size: usual length of a stone. */
export function face(S, R, { top, rise, size, col, seed, lean = h => h * .1, moss = .5, deep = .55 }) {
  let highest = 0;
  for (let s = 0; s <= R.length; s += .5) highest = max(highest, top(s));
  const rows = ceil(highest / rise);
  for (let r = 0; r < rows; r++) {
    const h0 = r * rise, h1 = h0 + rise;
    let s = 0;
    for (let i = 0; s < R.length - .05; i++) {
      let end = min(R.length, s + size * (.65 + .7 * hash(seed + r, i, 4)));
      if (R.length - end < size * .35) end = R.length;
      const mid = (s + end) / 2, reach = top(mid);
      if (h1 <= reach + .02 && R.where(mid).y + h1 > R.where(mid).ground - .1) stone(S, R, s, end, h0, h1, h1 + rise > min(top(s), top(end), reach), i);
      s = end;
    }
  }
  function stone(S, R, s0, s1, h0, h1, edge, i) {
    const p = (s, h, d) => onFace(R, s, h, lean, d), n = R.where((s0 + s1) / 2), id = round(h0 * 50) + i * 7;
    const c = worn(col, seed, id, max(0, moss * (1 - h0 / 2.5))), slant = (hash(seed, id, 6) - .5) * .5, nod = .1 + (hash(seed, id, 7) - .5) * .4;
    const l = hypot(n.nu, n.nv) * hypot(1, slant, nod), normal = [(n.nu + n.nv * slant) / l, nod * hypot(n.nu, n.nv) / l, (n.nv - n.nu * slant) / l];
    const a = p(s0, h0), b = p(s1, h0), d = p(s1, h1), e = p(s0, h1);
    S.quad(a, b, d, e, c, [normal, normal, normal, normal]);
    if (!edge) return;
    const a1 = p(s0, h0, deep), b1 = p(s1, h0, deep), d1 = p(s1, h1, deep), e1 = p(s0, h1, deep);
    S.quad(e, d, d1, e1, tint(c, 1.08));
    S.quad(b, b1, d1, d, tint(c, .95));
    S.quad(a1, a, e, e1, tint(c, .95));
    S.quad(b1, a1, e1, d1, tint(c, .9));
  }
}

/** Earth packed behind a face: level for `walk` metres, then falling to the ground. drop: how far it lies under the edge of the stones. */
export function filling(S, at, R, { top, col, walk = 1.6, drop = .4, lean = h => h * .1, fall = 1.3 }) {
  const n = max(2, ceil(R.length / 1.3)), lines = [[], [], []];
  for (let i = 0; i <= n; i++) {
    const s = R.length * i / n, h = max(.1, top(s) - drop), p = R.where(s), height = max(.1, p.y + h - p.ground);
    const back = walk + height * fall, u = p.u - p.nu * back, v = p.v - p.nv * back;
    lines[0].push(onFace(R, s, h, lean, .12));
    lines[1].push(onFace(R, s, h, lean, max(.4, walk - lean(h))));
    lines[2].push([u, min(at.ground(u, v), p.y + h) - .35, v]);
  }
  for (const i of [0, n]) { // the two ends, down to the ground
    const [a, b, c] = lines.map(l => l[i]), foot = p => [p[0], min(at.ground(p[0], p[2]) - .35, p[1]), p[2]], shade = tint(col, .85);
    if (i) { S.quad(foot(a), foot(b), b, a, shade); S.tri(foot(b), c, b, shade); }
    else { S.quad(foot(b), foot(a), a, b, shade); S.tri(c, foot(b), b, shade); }
  }
  return skin(S, lines, [tint(col, .95), col]);
}

/** Round (or oval: sz) tower of coursed stone, tapering from r0 to r1. Joints alternate from course to course. */
export function drum(S, { cx = 0, cz = 0, y0, y1, r0, r1, sz = 1, sides = 12, rise = .4, col, seed }) {
  const rows = max(1, round((y1 - y0) / rise));
  const point = (r, i) => {
    const a = i / sides * 2 * PI, q = r0 + (r1 - r0) * r / rows;
    return [cx + sin(a) * q, y0 + (y1 - y0) * r / rows, cz + cos(a) * q * sz];
  };
  for (let r = 0; r < rows; r++) for (let i = 0; i < sides; i++) {
    const id = r * 41 + ((i + (r & 1)) % sides >> 1);
    S.quad(point(r, i), point(r, i + 1), point(r + 1, i + 1), point(r + 1, i), worn(col, seed, id, max(0, .4 - r / rows)));
  }
  return S;
}

/** The open top of a drum: rim, inner wall and a sooty floor `deep` metres down. */
export function hollow(S, { cx = 0, cz = 0, y, r, rim = .3, deep = .5, sz = 1, sides = 12, col, floor = [.16, .15, .14] }) {
  return turned(S, [[r, y], [r - rim, y], [r - rim, y - deep], [0, y - deep]], sides, [tint(col, 1.08), tint(col, .6), floor], { flat: true, cx, cz, sz });
}

/** Ring of kerb stones round a mound at local (cx, cz), each on the ground where it stands. posts: narrow pillars set before the joints. */
export function kerb(S, at, { cx = 0, cz = 0, r, h, n = 24, col, seed, posts = 0, turn = 0, plan = () => 1 }) {
  const corner = (i, q) => {
    const a = i / n * 2 * PI + turn;
    return [cx + sin(a) * q * plan(a), cz + cos(a) * q * plan(a)];
  };
  for (let i = 0; i < n; i++) {
    const [a, b, d, e] = [corner(i, r), corner(i + 1, r), corner(i + 1, r - .3), corner(i, r - .3)], c = worn(col, seed, i);
    const g = [at.ground(...a), at.ground(...b)], low = (p, y) => [p[0], y, p[1]];
    S.quad(low(a, g[0] - .35), low(b, g[1] - .35), low(b, g[1] + h), low(a, g[0] + h), c);
    S.quad(low(a, g[0] + h), low(b, g[1] + h), low(d, g[1] + h), low(e, g[0] + h), tint(c, 1.08));
    if (posts && i % posts === 0) S.box(a[0], g[0] - .35, a[1], .26, h + .43, .26, tint(col, 1.05), { yaw: i / n * 2 * PI + turn });
  }
  return S;
}

/** Fallen blocks scattered round local (u, v): spread metres to each side, on the ground. */
export function rubble(S, at, u, v, n, spread, col, seed, size = .32) {
  for (let i = 0; i < n; i++) {
    const x = u + (hash(seed, i, 21) - .5) * 2 * spread, z = v + (hash(seed, i, 22) - .5) * spread, k = size * (.55 + .8 * hash(seed, i, 23));
    S.rock(x, at.ground(x, z), z, k * 1.2, k * .75, k, worn(col, seed, i + 300, .3), { seed: seed % 997 + i, rows: 2, sides: 5, rough: .3, sunk: .3 });
  }
  return S;
}
