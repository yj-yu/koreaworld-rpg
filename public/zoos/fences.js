// A length of fence: posts at the points, and between them what the style asks for. Every panel follows the ground.
//   far: what makes the line of the fence; near: wires, copings, clamps.
import { tint } from '../nature/kit.js';
import { CONCRETE, GREEN_STEEL, GREY_STEEL, OLD_TIMBER, STONE, WIRE } from './colours.js';
import { STYLES } from './styles.js';

const { ceil, hypot } = Math;
const SINK = .3;

/** Flat strip between two points seen from both sides, hi and lo: heights over the ground at a and b */
function strip(S, a, b, lo, hi, col) {
  const P = [[a[0], a[1] + lo, a[2]], [b[0], b[1] + lo, b[2]], [b[0], b[1] + hi, b[2]], [a[0], a[1] + hi, a[2]]];
  S.quad(...P, col);
  S.quad(...[...P].reverse(), col);
}

/** Upright wire at share t of a panel */
function wire(S, a, b, t, lo, hi, wide, col) {
  const [x, y, z] = a.map((v, i) => v + (b[i] - v) * t);
  const l = hypot(b[0] - a[0], b[2] - a[2]) || 1;
  const [u, v] = [(b[0] - a[0]) / l * wide / 2, (b[2] - a[2]) / l * wide / 2];
  const P = [[x - u, y + lo, z - v], [x + u, y + lo, z + v], [x + u, y + hi, z + v], [x - u, y + hi, z - v]];
  S.quad(...P, col);
  S.quad(...[...P].reverse(), col);
}

/** Rails: those of `heights` are seen from afar, those of `between` only from nearby */
function tubes(heights, between, thick, col) {
  return (far, near, a, b) => {
    for (const h of heights) strip(far, a, b, h - thick / 2, h + thick / 2, col);
    for (const h of between) strip(near, a, b, h - thick / 2, h + thick / 2, col);
  };
}

/** Rails with wires between them */
function wired(heights, between, thick, col, gap, top) {
  const rails = tubes(heights, between, thick, col);
  return (far, near, a, b) => {
    rails(far, near, a, b);
    const n = ceil(hypot(b[0] - a[0], b[2] - a[2]) / gap);
    for (let i = 1; i < n; i++) wire(near, a, b, i / n, .06, top, .05, WIRE);
  };
}

function masonry(far, near, a, b) {
  const l = hypot(b[0] - a[0], b[2] - a[2]) || 1;
  const [nx, nz] = [(b[2] - a[2]) / l * .11, -(b[0] - a[0]) / l * .11];
  const at = (p, s, h) => [p[0] + s * nx, p[1] + h, p[2] + s * nz];
  far.quad(at(a, 1, -SINK), at(a, 1, .95), at(b, 1, .95), at(b, 1, -SINK), CONCRETE);
  far.quad(at(b, -1, -SINK), at(b, -1, .95), at(a, -1, .95), at(a, -1, -SINK), CONCRETE);
  far.quad(at(a, 1, .95), at(a, -1, .95), at(b, -1, .95), at(b, 1, .95), tint(CONCRETE, 1.1));
  strip(far, a, b, 1.28, 1.35, GREY_STEEL);
  for (const s of [1, -1]) { // a course of stones along the foot
    const P = [at(a, s * 1.45, -.05), at(a, s * 1.45, .22), at(b, s * 1.45, .22), at(b, s * 1.45, -.05)];
    near.quad(...(s > 0 ? P : P.reverse()), STONE);
  }
}

const PANEL = {
  rails: tubes([.75, 1.4], [.25], .08, GREEN_STEEL),
  tall: wired([1.1, 2.1], [.12], .08, GREEN_STEEL, .42, 2.1),
  stock: tubes([.8, 1.6], [], .17, OLD_TIMBER),
  mesh: wired([1.8, 3.5], [.1], .08, GREEN_STEEL, .4, 3.5),
  wall: masonry,
  net: wired([2.1, 4.1], [.1], .07, GREY_STEEL, .55, 4.1),
};
/** Radius and colour of the posts */
const POST = { rails: [.07, GREEN_STEEL], tall: [.07, GREEN_STEEL], stock: [.16, GREY_STEEL], mesh: [.08, GREEN_STEEL], wall: [.05, GREY_STEEL], net: [.09, GREY_STEEL] };

export function* buildFence(site, env, out) {
  const { high, solid } = STYLES[site.style];
  const [far, near] = [out.far, out.near].map(S => S.at(0, 0, 0));
  const [thick, col] = POST[site.style];
  const P = site.points.map(([x, z]) => [x, env.H(x, z), z]);
  // a building, a road or a tree of the map in the way: the fence ends there and goes on behind it
  const clear = P.slice(1).map((b, i) => env.free((P[i][0] + b[0]) / 2, (P[i][2] + b[2]) / 2, .2));
  for (let i = 0; i < P.length; i++) {
    const [p, q] = [P[i], P[i + 1]];
    if (clear[i - 1] || clear[i]) far.bar([p[0], p[1] - SINK, p[2]], [p[0], p[1] + high, p[2]], thick, thick, 3, col);
    if (!q || !clear[i]) continue;
    PANEL[site.style](far, near, p, q);
    const parts = ceil(hypot(q[0] - p[0], q[2] - p[2]) / .9);
    for (let k = 0; k < parts; k++) {
      const [x, y, z] = p.map((v, e) => v + (q[e] - v) * (k + .5) / parts);
      out.solid(x, z, .45, y + solid);
    }
    if (i % 4 === 3) yield;
  }
}
