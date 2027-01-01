// Long school fronts in equal bays: one or more windows a bay on every floor, one sill below them, piers and drainpipes between the bays.
import { panel, shade } from '../../../lib/honam-kit.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { banded, piers, slab, spread } from '../schools-west/parts-walls.mjs';

/**
 * n bays between u0 and u1 on the frame f, wall from y0 to y1. rows: [[sill height, window height], ...].
 * per windows of width w stand gap apart in every bay. pier: { w, out, y0, y1, hex, ends } or null, pipes: every how many bays a
 * drainpipe runs (0 none), extra: openings of other kinds, skip(bay, row) leaves the windows of a bay out. Returns the openings.
 */
export function bays(b, f, u0, u1, n, { y0, y1, rows, per = 2, w, gap = .35, wall, sash, sill = null, pier = null, pipes = 0, pipeHex = 0xc9c6bd, pipeTop = y1, extra = [], skip = () => false, d = 0 }) {
  const step = (u1 - u0) / n, half = (per * w + (per - 1) * gap) / 2, U = spread(u0, u1, n), O = [];
  rows.forEach(([y, h], r) => U.forEach((c, i) => {
    if (skip(i, r)) return;
    for (let k = 0; k < per; k++) O.push({ u: c - half + w / 2 + k * (w + gap), y, w, h, ...sash });
    if (sill) slab(b, f, c - half - (sill.lap ?? .12), c + half + (sill.lap ?? .12), y - (sill.h ?? .16), y, sill.out ?? .1, sill.hex, { d });
  }));
  banded(b, f, u0, u1, y0, y1, [...O, ...extra], { ...wall, d });
  const joints = Array.from({ length: n + 1 }, (_, i) => u0 + i * step);
  if (pier) piers(b, f, pier.ends ? joints : joints.slice(1, -1), pier.w, pier.y0 ?? y0, pier.y1 ?? y1, pier.out, pier.hex, { d });
  if (pipes) for (let i = pipes; i < n; i += pipes) downpipe(b, f, joints[i], y0, pipeTop, pipeHex, d + (pier?.out ?? 0));
  return O;
}

/** Side walls between two planes: joins a projecting front to the wall behind it. s: 1 faces right, -1 faces left. */
export function cheek(b, x, zBack, zFront, y0, y1, s, hex) {
  const q = [[x, y0, zFront], [x, y0, zBack], [x, y1, zBack], [x, y1, zFront]]; b.pushQuad(0, ...(s > 0 ? q : q.reverse()), hex);
}

/** Raised joints of a rendered or stone faced wall: level lines and, where step is set, upright ones. */
export function joints(b, f, u0, u1, levels, hex, { step = 0, t = .025, d = .012 } = {}) {
  for (const y of levels) panel(b, f, u0, u1, y - t / 2, y + t / 2, d, shade(hex, .72));
  if (step) for (let j = 1; j < levels.length; j++) for (let u = u0 + (j % 2 ? step : step / 2); u < u1; u += step) panel(b, f, u - t / 2, u + t / 2, levels[j - 1], levels[j], d, shade(hex, .72));
}
