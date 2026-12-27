// Shaped heads and borders of brick windows, corbelled brick cornices and the timber frame of a roof balcony.
import { addStrut, bar, jitter, shade } from '../../../lib/honam-kit.mjs';
import { slab } from '../civic-west/parts-front.mjs';

const { max, min, round } = Math;

/** Raised border round an opening whose head rises in steps to a point; peak 0 leaves a straight head. */
export function pointedBorder(b, f, { u, y, w, h, d = 0 }, hex, { t = .16, out = .06, peak = .55, foot = .14 } = {}) {
  const a = u - w / 2, c = u + w / 2, top = y + h;
  for (const s of [a - t, c]) bar(b, f, s, s + t, y, top, d, d + out, hex);
  bar(b, f, a - t * 1.5, c + t * 1.5, y - foot, y, d, d + out * 1.8, shade(hex, .9));
  const half = w / 2 + t, line = peak ? [[half, top], [half, top + t], [half * .62, top + t + peak * .3], [half * .5, top + t + peak * .62], [0, top + t + peak]] : [[half, top], [half, top + t], [0, top + t]];
  slab(b, f, [...line.slice(0, -1).map(([x, v]) => [u - x, v]).slice(0, 1), ...line.map(([x, v]) => [u + x, v]), ...line.slice(1, -1).reverse().map(([x, v]) => [u - x, v])], d, d + out, hex);
}

/** Brick cornice that steps out in courses, with a row of dentils under the first. */
export function corbelled(b, f, u0, u1, y, hex, { steps = 4, h = .16, out = .07, step = .46, lap = 0 } = {}) {
  for (let i = 0; i < steps; i++) bar(b, f, u0 - lap * out * (i + 1), u1 + lap * out * (i + 1), y + i * h, y + (i + 1) * h, 0, out * (i + 1), jitter(b, hex, .08));
  const n = max(1, round((u1 - u0) / step)), w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) bar(b, f, u0 + w * (i + .25), u0 + w * (i + .7), y - h * 1.5, y, 0, out, shade(hex, .9));
}

/** Open timber cage on a balcony: posts at the corners, rails, a slanting brace in every side. pts: corners [x, z] in order. */
export function timberCage(b, pts, y, h, { hex = 0x4a4038, r = .05 } = {}) {
  pts.forEach(([x, z], i) => {
    addStrut(b, [x, y, z], [x, y + h, z], r, hex); if (i === pts.length - 1) return;
    const [X, Z] = pts[i + 1], p = (t, v) => [x + (X - x) * t, y + h * v, z + (Z - z) * t];
    for (const v of [.18, .55, 1]) addStrut(b, p(0, v), p(1, v), r * .8, hex);
    addStrut(b, p(0, .55), p(min(1, .5), 1), r * .6, hex); addStrut(b, p(1, .55), p(.5, 1), r * .6, hex);
  });
}
