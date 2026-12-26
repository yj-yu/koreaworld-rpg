// Earth and grass: smooth skins, burial mounds of any plan, and long banks. Everything is smooth shaded, follows the ground at its edge and
// ends below it, so a mound of 100 to 250 triangles reads as one soft body on any slope.
import { hash, mix, tint } from '../../nature/kit.js';
const { PI, cos, sin, abs, hypot, max } = Math;

const GREEN = [.4, .5, .25], STRAW = [.68, .61, .43], SOIL = [.46, .39, .29];
const SINK = .4; // metres an edge goes into the ground

/** Colour of a mown lawn on a grave: green in summer, turning while the trees are bare, straw coloured in winter. */
export const grass = (env, seed = 0) => tint(mix(GREEN, STRAW, env.winter ? 1 : env.bare ? .65 : 0), .95 + .1 * hash(seed, 71));

/** Bare or thinly grown earth. */
export const soil = (env, seed = 0) => mix(SOIL, grass(env, seed), .25);

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * Smooth surface through lines of points [x, y, z], all of the same length, from the outer or front line to the inner or back one.
 * closed: the lines are rings, counter clockwise seen from above. tip: a point that closes the last ring. col: one colour or one a band.
 */
export function skin(S, lines, col, { closed = false, tip = null } = {}) {
  const count = lines[0].length, last = closed ? count : count - 1, faces = [];
  const normals = lines.map(l => l.map(() => [0, 0, 0])), top = [0, 0, 0];
  const colour = k => Array.isArray(col[0]) ? col[Math.min(k, col.length - 1)] : col;
  const add = (c, ...corners) => {
    const [a, b, d] = corners.map(q => q[0]), n = cross(minus(b, a), minus(d, a));
    if (hypot(...n) < 1e-7) return;
    for (const [, normal] of corners) for (let i = 0; i < 3; i++) normal[i] += n[i];
    faces.push([corners, c]);
  };
  const corner = (k, i) => [lines[k][i % count], normals[k][i % count]];
  for (let k = 0; k + 1 < lines.length; k++) for (let i = 0; i < last; i++) {
    add(colour(k), corner(k, i), corner(k, i + 1), corner(k + 1, i + 1));
    add(colour(k), corner(k, i), corner(k + 1, i + 1), corner(k + 1, i));
  }
  if (tip) for (let i = 0; i < last; i++) add(colour(lines.length - 1), corner(lines.length - 1, i), corner(lines.length - 1, i + 1), [tip, top]);
  const unit = n => { const l = hypot(...n) || 1; return n.map(v => v / l); };
  for (const [[a, b, d], c] of faces) S.tri(a[0], b[0], d[0], c, [unit(a[1]), unit(b[1]), unit(d[1])]);
  return S;
}

/** Plan of a rounded square for mound(): how far the edge is from the centre in direction a. */
export const square = a => (abs(sin(a)) ** 5 + abs(cos(a)) ** 5) ** -.2;

/**
 * A grass mound at local (cx, cz) with half sizes rx, rz and height h over the ground at its centre; the sculpture must be at home().
 * full: 1 a flat cone like bowl, .5 a half ball. flat: share of the radius that is level on top. lift: the edge starts this high (on a kerb).
 */
export function mound(S, at, { cx = 0, cz = 0, rx, rz = rx, h, col, sides = 18, rings = 5, full = .7, flat = 0, lift = 0, plan = () => 1 }) {
  const centre = at.ground(cx, cz), lines = [];
  for (let k = 0; k < rings; k++) {
    const angle = k / rings * PI / 2, t = cos(angle), rise = (1 - t * t) ** full;
    lines.push(Array.from({ length: sides }, (_, i) => {
      const a = i / sides * 2 * PI, q = (flat + (1 - flat) * t) * plan(a), u = cx + sin(a) * rx * q, v = cz + cos(a) * rz * q;
      const base = centre + (at.ground(u, v) - centre) * t * t;
      return [u, k ? base + lift + (h - lift) * rise : base + lift - SINK, v];
    }));
  }
  return skin(S, lines, [tint(col, .86), tint(col, .96), col], { closed: true, tip: [cx, centre + h, cz] });
}

/** Offsets [u, v] to the front side (left hand to right hand, front is +v) at every point of a line. */
export function fronts(points) {
  return points.map((_, i) => {
    const a = points[max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  });
}

/** Long bank along points [[u, v], ...]. section: [[metres to the front, share of the height], ...] from front to back, height(i) in metres. */
export function bank(S, at, points, section, height, col) {
  const front = fronts(points), most = section.length - 1;
  const lines = section.map(([d, share], k) => points.map(([u, v], i) => {
    const x = u + front[i][0] * d, z = v + front[i][1] * d;
    return [x, at.ground(x, z) + (k === 0 || k === most ? -SINK : share * height(i)), z];
  }));
  return skin(S, lines, col);
}

/** Points of an arc round local (cx, cz), from angle a0 to a1; 0 is the front (+v), PI the back. */
export const arc = (cx, cz, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = a0 + (a1 - a0) * i / n;
  return [cx + sin(a) * r, cz + cos(a) * r];
});
