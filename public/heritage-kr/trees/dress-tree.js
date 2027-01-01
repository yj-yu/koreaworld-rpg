// Things on the tree itself: props under low limbs, the straw rope with white paper strips of a shrine tree, a lightning conductor.
import { hash, tint } from '../../nature/kit.js';
import { dir, tube } from './skin.js';
const { PI, hypot, sin } = Math;
const STEEL = [.4, .43, .4], RUBBER = [.13, .13, .13], CONCRETE = [.6, .59, .56], TIMBER = [.45, .34, .24], STRAW = [.72, .6, .36], PAPER = [.92, .91, .87], COPPER = [.34, .42, .36];

// point of a limb where it is `far` metres from the trunk axis, with its radius
function along(path, far) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], p = hypot(a[0], a[2]), q = hypot(b[0], b[2]);
    if (q >= far) { const t = Math.max(0, (far - p) / (q - p || 1)); return a.map((v, k) => v + (b[k] - v) * t); }
  }
  return null;
}

/** A prop under an arm: a steel post with a rubber pad on a concrete foot, or two crossed timbers. Returns where it stands, [u, v], or null. */
export function prop({ far: S, out, T, x, y, z, ground, seed }, path, i) {
  const p = along(path, T.r + 1.7); if (!p) return null;
  const [u, h, v, r] = p, g = ground(u, v), under = h - r, yaw = Math.atan2(u, v), side = [Math.cos(yaw), -sin(yaw)];
  if (hash(seed, 3, 281) < .6) {
    S.bar([u, g - .1, v], [u, under - .04, v], .06, .06, 6, STEEL);
    S.box(u, g - .25, v, .42, .37, .42, CONCRETE, { taper: .9, yaw });
    S.box(u, under - .07, v, r * 1.5 + .1, .09, .34, RUBBER, { yaw, bottom: true });
  } else for (const e of [-1, 1]) {
    const fu = u + side[0] * e * .75, fv = v + side[1] * e * .75, c = r * .75;
    S.bar([fu, ground(fu, fv) - .25, fv], [u - side[0] * e * (c + .1), under + c + .18, v - side[1] * e * (c + .1)], .075, .06, 5, tint(TIMBER, .85 + .3 * hash(seed, i * 2 + e, 282)), 1);
  }
  out.solid(x + u, z + v, .16, y + under);
  return [u, v];
}

/** Rope of rice straw, twisted leftwards, with paper strips: tied round the trees of village rites. */
export function rope({ near: S, B, T, seed }) {
  // its corners are those of the bole, so it lies on the bark all round
  const n = B.sides, y = Math.min(1.5, T.fork * .92), turn = q => Array.from({ length: n + 1 }, (_, i) => { const a = B.angles[i % n]; return [...B.at(a, y + .06 * sin(a * 2 + q) + q * .05, .035, true), .028]; });
  for (const q of [0, 2]) tube(S, turn(q), 3, i => tint(STRAW, i % 2 ? .85 : 1.08));
  for (let i = seed & 1; i < n; i += 2) {
    const a = B.angles[i], long = .24 + .12 * hash(seed, i, 284), [u, v] = dir(a), p = B.at(a, y, .075, true), w = .035, e = [-v * w, u * w], tail = p[1] - long;
    // folded paper: two pieces set off to the side, seen from both sides
    for (const [top, foot, o] of [[p[1], p[1] - long * .5, -.4], [p[1] - long * .45, tail, .5]]) {
      const q = (k, h) => [p[0] + e[0] * (k + o) + u * .01 * (o > 0), h, p[2] + e[1] * (k + o) + v * .01 * (o > 0)];
      S.quad(q(-1, foot), q(-1, top), q(1, top), q(1, foot), PAPER); S.quad(q(1, foot), q(1, top), q(-1, top), q(-1, foot), PAPER);
    }
  }
}

/** Conductor of a lightning rod: a wire down the bark from the leader to an earth box. */
export function wire({ near: S, B, T, ground, leader }) {
  const a = B.angles[2], path = [[...B.at(a, .1, .02), .012]], [u, v] = dir(a);
  for (const y of [.5, 1.2, T.fork]) path.push([...B.at(a, y, .02), .012]);
  for (const p of leader.slice(1)) path.push([p[0] + u * (p[3] + .015), p[1], p[2] + v * (p[3] + .015), .012]);
  tube(S, path, 3, COPPER);
  const b = B.at(a, .1, .16); S.box(b[0], ground(b[0], b[2]) - .15, b[2], .2, .4, .16, STEEL, { yaw: a });
}
