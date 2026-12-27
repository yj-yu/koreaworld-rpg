// Extra shapes for the south area (Jae, Anguk-dong): the dressed stone platform and double eaves of a large upper-class
// house. Sizes are estimates from the usual proportions, not a survey.
import { COL, box, steps, wall } from './kit.mjs';

/**
 * Platform of long dressed blocks (three courses) that stands out past the walls, with stone steps on the front side.
 * w: walls { u0, u1, v0, v1 }, y: top, low: deepest ground, front: 'u0' | 'u1' | 'v0' | 'v1' or null for no steps, ground: height at the foot of the steps.
 */
export function terrace(M, F, w, y, low, { out = .85, front = null, ground = low, blocks = false } = {}) {
  const u0 = w.u0 - out, u1 = w.u1 + out, v0 = w.v0 - out, v1 = w.v1 + out, h = (y - low + .3) / 3;
  for (const [a, b, d] of [[[u0, v1], [u1, v1], [0, 1]], [[u0, v0], [u1, v0], [0, -1]], [[u1, v0], [u1, v1], [1, 0]], [[u0, v0], [u0, v1], [-1, 0]]])
    for (let i = 0; i < 3; i++) wall(M, F, a, b, y - (i + 1) * h, y - i * h, d, 'sago', blocks ? { f0: .03 + i * .21, f1: .24 + i * .21, scale: .62, m0: i * 1.1 } : { f0: .7, f1: .97, scale: .45, m0: i * 1.1 });
  box(M, F, u0, u1, v0, v1, y - .02, y, COL.stone, { skip: 'fblr' });
  if (!front) return;
  // The steps are drawn for a front along +v, so other sides turn the frame
  const turn = { v1: 0, u0: Math.PI / 2, v0: Math.PI, u1: -Math.PI / 2 }[front], along = front[0] === 'v', c = along ? (u0 + u1) / 2 : (v0 + v1) / 2, edge = { v1, v0, u1, u0 }[front], p = along ? F.p(c, 0, edge) : F.p(edge, 0, c), f = Object.assign(Object.create(Object.getPrototypeOf(F)), { x: p[0], z: p[2], a: F.a + turn, c: Math.cos(F.a + turn), s: Math.sin(F.a + turn) });
  steps(M, f, -.9, .9, 0, y, ground);
}

/** Second, squared row of rafters that carries the wide eaves out past the round ones. y: height of the eaves. */
export function flyingEaves(M, F, { u0, u1, v0, v1 }, eave, y) {
  const a = { u0: u0 - eave + .12, u1: u1 + eave - .12, v0: v0 - eave + .12, v1: v1 + eave - .12 }, d = .42, t = .1;
  const fine = M.fine; M.fine = true;
  for (const [p, q, n] of [[[a.u0 + d, a.v1 - d], [a.u1 - d, a.v1 - d], [0, 1]], [[a.u0 + d, a.v0 + d], [a.u1 - d, a.v0 + d], [0, -1]], [[a.u1 - d, a.v0 + d], [a.u1 - d, a.v1 - d], [1, 0]], [[a.u0 + d, a.v0 + d], [a.u0 + d, a.v1 - d], [-1, 0]]])
    wall(M, F, p, q, y - .17 - t, y - .1, n, 'raft', { m0: .2 });
  M.fine = fine;
}
