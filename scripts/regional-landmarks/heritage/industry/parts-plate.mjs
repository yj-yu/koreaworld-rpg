// Riveted plate and pipe work: bodies of revolution made of curved plates, ring mains, pipes with flanges, ladders and platforms.
import { tube } from '../../../lib/modern-kit.mjs';
import { lerp, range } from '../works/parts-site.mjs';
import { strut } from '../works/parts-steel.mjs';

const { PI, cos, hypot, round, sin } = Math;
const dir = a => [sin(a), cos(a)];

/** Shell of curved plates around the origin of k. rings: [y, radius] from bottom to top. Every second ring of plates is turned by half
 *  a plate, each plate has its own tone, laps stand out as narrow dark straps with a line of rivets worked into their colour. */
export function plateShell(k, rings, { sides = 24, plates = 6, hex = '#4d464a', strap = '#4a4145', lap = .025, band = .07, amt = .1 } = {}) {
  const each = sides / plates;
  rings.slice(0, -1).forEach(([y0, r0], j) => {
    const [y1, r1] = rings[j + 1], slope = (r0 - r1) / (y1 - y0), shift = j % 2 ? each / 2 : 0;
    const P = (i, y, out) => { const [s, c] = dir((i + shift) / sides * 2 * PI), r = lerp(r0, r1, (y - y0) / (y1 - y0)) + out; return [r * s, y, r * c]; };
    const N = i => { const [s, c] = dir((i + shift) / sides * 2 * PI), l = hypot(1, slope); return [s / l, slope / l, c / l]; };
    let tone;
    for (let i = 0; i < sides; i++) {
      if (i % each === 0) { tone = k.v(hex, amt); k.poly([P(i - .06, y0, lap * .7), P(i + .06, y0, lap * .7), P(i + .06, y1, lap * .7), P(i - .06, y1, lap * .7)], strap, 0, [N(i - .2), N(i + .2), N(i + .2), N(i - .2)]); }
      const low = tone.map(v => v * .82);
      k.poly([P(i, y0, 0), P(i + 1, y0, 0), P(i + 1, y1, 0), P(i, y1, 0)], [low, low, tone, tone], 0, [N(i), N(i + 1), N(i + 1), N(i)]);
      const u = y1 - band;
      if (j < rings.length - 2) k.poly([P(i, u, lap), P(i + 1, u, lap), P(i + 1, y1, lap), P(i, y1, lap)], k.v(strap, .12), 0, [N(i), N(i + 1), N(i + 1), N(i)]);
    }
  });
}

/** Flat ring or thick collar: from radius r0 to r1 between y0 and y1, closed above, below and outside. */
export function collar(k, r0, r1, y0, y1, hex, sides = 24) {
  const P = (i, r, y) => { const [s, c] = dir(i / sides * 2 * PI); return [r * s, y, r * c]; }, N = i => { const [s, c] = dir(i / sides * 2 * PI); return [s, 0, c]; };
  for (let i = 0; i < sides; i++) {
    const t = k.v(hex, .05);
    k.poly([P(i, r1, y0), P(i + 1, r1, y0), P(i + 1, r1, y1), P(i, r1, y1)], t, 0, [N(i), N(i + 1), N(i + 1), N(i)]);
    k.poly([P(i, r1, y1), P(i + 1, r1, y1), P(i + 1, r0, y1), P(i, r0, y1)], t);
    k.poly([P(i, r0, y0), P(i + 1, r0, y0), P(i + 1, r1, y0), P(i, r1, y0)], t.map(v => v * .55));
  }
}

/** Pipe through local points, with flanges [index of the point, width] around it. */
export function pipe(k, pts, r, hex, { sides = 10, flanges = [] } = {}) {
  tube(k.b, pts.map(p => k.w(p)), r, hex, { sides });
  for (const i of flanges) {
    const a = pts[i], b = pts[i + 1] ?? pts[i - 1], l = hypot(...b.map((v, n) => v - a[n])), d = b.map((v, n) => (v - a[n]) / l * .09);
    const q = [a.map((v, n) => v - d[n]), a.map((v, n) => v + d[n])];
    tube(k.b, q.map(p => k.w(p)), r * 1.3, hex, { sides }); // open sleeve: its two discs follow
    for (const [p, s] of [[q[0], -1], [q[1], 1]]) { const c = d.map((v, n) => p[n] + v * s * .05); tube(k.b, [p, c].map(x => k.w(x)), r * 1.25, hex, { sides }); }
  }
}
/** Ring main lying around the origin at height y. */
export function ringMain(k, R, y, r, hex, { sides = 28, round_ = 8 } = {}) {
  tube(k.b, range(sides + 1, i => { const [s, c] = dir(i / sides * 2 * PI); return k.w([R * s, y, R * c]); }), r, hex, { sides: round_ });
}

/** Ladder from p to q, its rungs along the unit vector side [x, z]. */
export function ladder(k, p, q, side, { w = .5, hex = '#4a3a34', rung = .42 } = {}) {
  const o = (a, s) => [a[0] + side[0] * s * w / 2, a[1], a[2] + side[1] * s * w / 2], n = round(hypot(...q.map((v, i) => v - p[i])) / rung);
  for (const s of [-1, 1]) strut(k, o(p, s), o(q, s), .06, hex);
  for (let i = 1; i < n; i++) { const a = p.map((v, m) => lerp(v, q[m], i / n)); strut(k, o(a, -1), o(a, 1), .035, hex); }
}

/** Handrail around a round platform, open over the angles listed in gap [from, to]. */
export function ringRail(k, r, y, { h = 1, n = 16, hex = '#3a3230', bars = 2, w = .05, gap = null } = {}) {
  const at = (i, v) => { const [s, c] = dir(i / n * 2 * PI); return [r * s, v, r * c]; };
  for (let i = 0; i < n; i++) {
    const a = (i + .5) / n * 2 * PI; strut(k, at(i, y), at(i, y + h), w, hex);
    if (gap && a > gap[0] && a < gap[1]) continue;
    for (let b = 1; b <= bars; b++) strut(k, at(i, y + h * b / bars), at(i + 1, y + h * b / bars), w * .8, hex);
  }
}
