// The inside of a tube: walls and vault, slab track, walkways with a handrail, lamps and the cable trough.
import { FOOT, daylight, vault } from './section.js';
const LINING = [.42, .42, .4], SLAB = [.3, .3, .29], WALK = [.36, .36, .34], RAIL = [.4, .39, .37], PIPE = [.5, .42, .12], LAMP = [1, .95, .82], CABLE = [.08, .08, .085], WIRE = [.1, .1, .1], DARK = [.004, .004, .005];
const GAUGE = .7175, HEAD = .035, BED = .3, RAIL_TOP = .47, WALK_W = .95, WALK_H = .75, LAMP_GAP = 20;
const dim = (c, f) => [c[0] * f, c[1] * f, c[2] * f];

// at(s, o, h) as in portal.js. offs(s): metres to the right of each track. deep(s): metres to the nearest open mouth.
export function drawLining({ quad }, at, { half, crown, from, to, offs, deep, fine, capFrom, capTo }) {
  const ring = vault(half, crown, fine ? 10 : 6), step = fine ? 5 : 10, n = Math.max(1, Math.ceil((to - from) / step));
  if (from <= 0) from = -.5; // up to the sill
  let lamp = Math.ceil(from / LAMP_GAP) * LAMP_GAP;
  for (let k = 0; k < n; k++) {
    const s = from + (to - from) * k / n, e = from + (to - from) * (k + 1) / n, f = daylight(deep((s + e) / 2));
    const strip = (o0, h0, o1, h1, col, l = f) => quad(at(s, o0, h0), at(e, o0, h0), at(e, o1, h1), at(s, o1, h1), dim(col, l));
    for (let i = 1; i < ring.length; i++) strip(...ring[i - 1], ...ring[i], LINING, f * (i === 1 || i === ring.length - 1 ? .8 : 1));
    strip(-half, BED - .06, half, BED - .06, SLAB);
    for (const sd of [-1, 1]) {
      strip(half * sd, WALK_H, (half - WALK_W) * sd, WALK_H, WALK);
      strip((half - WALK_W) * sd, WALK_H, (half - WALK_W) * sd, FOOT, WALK, f * .75);
      if (!fine) continue;
      strip((half - .06) * sd, 1.7, (half - .06) * sd, 1.78, PIPE);
      for (const h of [2.3, 2.5]) strip((half - .05) * sd, h, (half - .05) * sd, h + .09, CABLE);
    }
    const a = offs(s), b = offs(e);
    if (deep(s) < 90 || fine) a.forEach((o, i) => {
      for (const g of [-GAUGE, GAUGE]) {
        quad(at(s, o + g - HEAD, RAIL_TOP), at(e, b[i] + g - HEAD, RAIL_TOP), at(e, b[i] + g + HEAD, RAIL_TOP), at(s, o + g + HEAD, RAIL_TOP), dim(RAIL, Math.min(1, f * 1.5)));
        if (fine) for (const d of [-HEAD, HEAD]) quad(at(s, o + g + d, BED - .06), at(e, b[i] + g + d, BED - .06), at(e, b[i] + g + d, RAIL_TOP), at(s, o + g + d, RAIL_TOP), dim(RAIL, f * .5));
      }
    });
    // contact wire and carrier, hung lower than in the open
    if (fine) a.forEach((o, i) => { for (const h of [5.45, 6.05]) quad(at(s, o - .015, h), at(e, b[i] - .015, h), at(e, b[i] + .015, h), at(s, o + .015, h), WIRE); });
    for (; fine && lamp < e; lamp += LAMP_GAP) for (const sd of [-1, 1]) {
      const o = (half - .12) * sd;
      quad(at(lamp - .6, o, 3.05), at(lamp + .6, o, 3.05), at(lamp + .6, o, 3.2), at(lamp - .6, o, 3.2), LAMP);
    }
  }
  // the edge of the slab over the ballast outside
  if (from < 0) quad(at(from, -half, FOOT), at(from, half, FOOT), at(from, half, BED - .06), at(from, -half, BED - .06), dim(SLAB, .8));
  // Nothing is drawn further in: a dark end instead of a view through the hill.
  for (const s of [capFrom && from, capTo && to]) if (s !== false && s != null) for (let i = 1; i < ring.length; i++) quad(at(s, 0, FOOT), at(s, ...ring[i - 1]), at(s, ...ring[i]), at(s, 0, FOOT), DARK);
}
