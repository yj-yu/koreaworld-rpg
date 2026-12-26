// Timber framing of the two Ganggyeong houses: posts and rails over plaster, boarded shopfronts, exposed eaves beams.
import { addStrut, bar, jitter, panel, shade } from '../../../lib/honam-kit.mjs';
import { drawOpening, holeOf } from './parts-openings.mjs';
import { courses } from './parts-walls.mjs';

/**
 * Half-timbered wall. posts: centres along u, rails: heights, post and rail widths, openings as in parts-openings.mjs.
 * The plaster stands .06 behind the timber.
 */
export function framedWall(b, f, u0, u1, y0, y1, { posts, rails, openings = [], wood, plaster, post = .2, rail = .13, lower = null, lowerHex = shade(plaster, .8) }) {
  const holes = openings.map(holeOf), opt = { row: 1.2, run: 4, amount: .025, bond: 0 };
  if (lower) courses(b, f, u0, u1, y0, lower, { hex: lowerHex, holes, ...opt });
  courses(b, f, u0, u1, lower ?? y0, y1, { hex: plaster, holes, ...opt });
  for (const o of openings) {
    const { u, y, w, h } = o, t = .1;
    drawOpening(b, f, { wallHex: wood, depth: .08, ...o });
    for (const [p, q, r, s] of [[u - w / 2 - t, u - w / 2, y - t, y + h + t], [u + w / 2, u + w / 2 + t, y - t, y + h + t], [u - w / 2, u + w / 2, y + h, y + h + t], [u - w / 2, u + w / 2, y - t, y]]) bar(b, f, p, q, r, s, 0, .07, o.casing ?? wood);
  }
  for (const y of rails) {
    let from = u0;
    for (const o of [...openings.filter(o => o.y < y && o.y + o.h > y).sort((p, q) => p.u - q.u), { u: u1, w: 0 }]) { bar(b, f, from, o.u - o.w / 2, y - rail / 2, y + rail / 2, 0, .05, jitter(b, wood, .08)); from = o.u + o.w / 2; }
  }
  for (const u of posts) bar(b, f, u - post / 2, u + post / 2, y0, y1, 0, .09, jitter(b, wood, .1));
}

// Upright boards with a dark joint, weathered unevenly.
export function boards(b, f, u0, u1, y0, y1, hex, { w = .24, d = .04, gap = .016 } = {}) {
  const n = Math.round((u1 - u0) / w), s = (u1 - u0) / n;
  panel(b, f, u0, u1, y0, y1, d - .03, shade(hex, .35));
  for (let i = 0; i < n; i++) panel(b, f, u0 + i * s + gap / 2, u0 + (i + 1) * s - gap / 2, y0, y1, d, jitter(b, hex, .2));
}

// Purlins, seen as stacked round logs below the eaves, and their ends past the corners.
export function eavesLogs(b, f, u0, u1, levels, hex, { r = .1, past = .5 } = {}) {
  for (const [y, d] of levels) addStrut(b, f(u0 - past, y, d), f(u1 + past, y, d), r, jitter(b, hex, .12));
}

// Common rafters below a sloping eave, from (yIn, dIn) at the wall to (yOut, dOut).
export function rafters(b, f, u0, u1, step, [yIn, dIn], [yOut, dOut], hex, r = .05) {
  const n = Math.round((u1 - u0) / step);
  for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; addStrut(b, f(u, yIn, dIn), f(u, yOut, dOut), r, jitter(b, hex, .12)); }
}

// Sliding window with staggered bars, as on the upper floor of the pharmacy.
export function staggered(b, f, u, y, w, h, hex, d) {
  const t = .018, n = 3;
  for (const s of [-1, 1]) {
    const c = u + s * w / 4, l = w / 2;
    for (let i = 1; i < n; i++) panel(b, f, c - l / 2 + l * i / n - t, c - l / 2 + l * i / n + t, y, y + h, d, hex);
    for (let i = 0; i < n; i++) for (const k of i % 2 ? [.25, .75] : [.42, .9]) panel(b, f, c - l / 2 + l * i / n, c - l / 2 + l * (i + 1) / n, y + h * k - t, y + h * k + t, d, hex);
  }
  panel(b, f, u - .05, u + .05, y, y + h, d + .01, hex);
}
