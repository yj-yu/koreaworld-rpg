// Decorative brick of the 1930s: walls ribbed by courses set forward, stepped piers on pale blocks, windows in corbelled frames.
import { bar, jitter, shade } from '../../../lib/honam-kit.mjs';
import { slab } from '../schools-west/parts-walls.mjs';

/** Level ribs between y0 and y1: every other course stands `out` in front of the wall. */
export function ribs(b, f, u0, u1, y0, y1, hex, { step = .2, out = .05, d = 0 } = {}) {
  for (let y = y0; y + step * .5 <= y1 + 1e-6; y += step) slab(b, f, u0, u1, y, y + step * .5, out, jitter(b, hex, .06), { d, under: true });
}

/** Pier that narrows outwards in n steps and is ribbed on its face, on a pale block that sticks out at the foot. */
export function steppedPier(b, f, u, w, y0, y1, out, hex, { n = 3, block = 0xe6dcc0, blockH = .28, d = 0 } = {}) {
  for (let i = 0; i < n; i++) { const half = w / 2 * (1 - i * .24); bar(b, f, u - half, u + half, y0, y1, d + out * i / n, d + out * (i + 1) / n, shade(hex, .9 + i * .08)); }
  ribs(b, f, u - w * .26, u + w * .26, y0 + .1, y1, shade(hex, .82), { step: .32, out: .025, d: d + out });
  if (block) bar(b, f, u - w * .42, u + w * .42, y0 - blockH, y0, d, d + out + .16, block);
}

/** Frame of an opening made of courses that step out one after the other above and below it. */
export function corbelledFrame(b, f, { u, y, w, h }, hex, { lap = .22, n = 2, t = .12, out = .07 } = {}) {
  for (let i = 0; i < n; i++) for (const [a, c] of [[y + h + i * t, y + h + (i + 1) * t], [y - (i + 1) * t, y - i * t]]) slab(b, f, u - w / 2 - lap, u + w / 2 + lap, a, c, out * (a > y ? i + 1 : n - i), jitter(b, shade(hex, .9), .05), { under: true });
}
