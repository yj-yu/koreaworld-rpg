// Dressings of brick and stone school fronts: stone lintels, toothed corner stones, dentils along gables, capped piers, rock-faced blocks.
import { bar, jitter, panel, shade } from '../../../lib/honam-kit.mjs';
import { slab } from '../schools-west/parts-walls.mjs';

const { hypot, max, min, round } = Math;

/** Lintel over and sill under every opening, in pale stone. sill: false for windows that stand on a base. */
export function trims(b, f, openings, hex, { lintel = .2, sill = .16, lap = .14, out = .07, d = 0 } = {}) {
  for (const o of openings) {
    const a = o.u - o.w / 2 - lap, c = o.u + o.w / 2 + lap;
    if (lintel) slab(b, f, a, c, o.y + o.h, o.y + o.h + lintel, out * .6, jitter(b, hex, .05), { d });
    if (sill && o.sillStone !== false) slab(b, f, a, c, o.y - sill, o.y, out, jitter(b, hex, .05), { d });
  }
}

/** Corner strip of long and short stones: a full strip from u0 to u1 with teeth into the brick on the sides named in `teeth` (-1, 1). */
export function quoins(b, f, u0, u1, y0, y1, hex, { h = .3, out = .05, tooth = .16, teeth = [-1, 1] } = {}) {
  const n = round((y1 - y0) / h), s = (y1 - y0) / n;
  for (let i = 0; i < n; i += 2) slab(b, f, teeth.includes(-1) ? u0 - tooth : u0, teeth.includes(1) ? u1 + tooth : u1, y0 + i * s, y0 + (i + 1) * s, out, jitter(b, hex, .08));
  panel(b, f, u0, u1, y0, y1, out * .7, shade(hex, .95));
}

/** Brick dentils that hang below a sloping or level line [[u, y], ...], seen from the front only. */
export function dentils(b, f, line, hex, { step = .42, w = .2, h = .3, drop = .1, out = .06, d = 0 } = {}) {
  for (let i = 1; i < line.length; i++) {
    const [a, ya] = line[i - 1], [c, yc] = line[i], L = hypot(c - a, yc - ya), n = max(1, round(L / step));
    for (let j = 0; j < n; j++) { const t = (j + .5) / n, u = a + (c - a) * t, y = ya + (yc - ya) * t - drop; panel(b, f, u - w / 2, u + w / 2, y - h, y, d + out, hex); }
  }
}

/** Brick pier that climbs past the eaves: body, corbelled head, stone cap. z is the depth of the head behind the wall face. */
export function cappedPier(b, f, u, w, y0, y1, out, hex, cap, { deep = .5 } = {}) {
  bar(b, f, u - w / 2, u + w / 2, y0, y1 - .5, -.02, out, jitter(b, hex, .04));
  bar(b, f, u - w / 2 - .06, u + w / 2 + .06, y1 - .5, y1, -deep, out + .06, shade(hex, .93)); bar(b, f, u - w / 2 - .14, u + w / 2 + .14, y1, y1 + .16, -deep - .08, out + .14, cap);
  const P = (v, y, d) => f(u + v, y, d); b.pushQuad(0, P(w / 2 + .06, y1 - .5, -deep), P(-w / 2 - .06, y1 - .5, -deep), P(-w / 2 - .14, y1 + .16, -deep), P(w / 2 + .14, y1 + .16, -deep), shade(hex, .85));
}

/** Rock-faced blocks: each face is a low pyramid with a smooth margin, so that it catches the light like split stone. */
export function rockFaced(b, f, u0, u1, y0, y1, hex, { row = .5, len = .8, swell = .09, d = 0, stagger = true } = {}) {
  const rows = max(1, round((y1 - y0) / row)), h = (y1 - y0) / rows, n = max(1, round((u1 - u0) / len)), w = (u1 - u0) / n;
  panel(b, f, u0, u1, y0, y1, d, shade(hex, .8));
  for (let r = 0; r < rows; r++) for (let i = stagger && r % 2 && n > 1 ? -.5 : 0; i < n; i++) {
    const a = max(u0, u0 + i * w) + .03, c = min(u1, u0 + (i + 1) * w) - .03, lo = y0 + r * h + .03, hi = lo + h - .06, tone = jitter(b, hex, .09); if (c - a < .06) continue;
    const m = [a + (c - a) * (.35 + b.rng() * .3), lo + (hi - lo) * (.4 + b.rng() * .3)], P = [[a, lo], [c, lo], [c, hi], [a, hi]];
    P.forEach((p, k) => { const q = P[(k + 1) % 4]; b.pushTri(0, f(...p, d + .01), f(...q, d + .01), f(...m, d + swell), shade(tone, [.86, .96, 1.1, 1.02][k])); });
  }
}
