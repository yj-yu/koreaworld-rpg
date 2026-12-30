// Farm stores: walls of flat painted sheets with their laps, slatted vents, leaf doors on a rail, twin turret ventilators, small roof
// dormers, sheet canopies hung on rods, ramps. Frames are Kit frames with the wall at z 0, looking along +z.
import { slope } from '../modern-east/parts-roofs.mjs';
import { range } from '../works/parts-site.mjs';
import { strut } from '../works/parts-steel.mjs';

const { max, min, round, PI, sin, cos } = Math;
const face = (k, x0, x1, y0, y1, z, c, bucket = 0) => k.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c, bucket);

/** Sheets nailed in tiers between the heights ys, the last one ends at high (a height or a roof line). at: x of forced joints, such as
 *  the ridge. Every sheet leans a little, so that its lower edge laps over the one below. */
export function sheets(k, x0, x1, ys, high, { hex = '#a83a26', worn = '#93301f', w = .92, wear = .14, at = [] } = {}) {
  const top = typeof high === 'function' ? high : () => high, stops = [x0, ...at, x1];
  const xs = stops.slice(1).flatMap((b, i) => { const a = stops[i], n = max(1, round((b - a) / w)); return range(n, j => [a + (b - a) * j / n, a + (b - a) * (j + 1) / n]); });
  for (const [a, b] of xs) ys.forEach((y, r) => {
    const last = r === ys.length - 1, A = last ? top(a) : min(ys[r + 1], top(a)), B = last ? top(b) : min(ys[r + 1], top(b)); if (max(A, B) - y < .02) return;
    const c = k.v(k.rng() < wear ? worn : hex, .07), lo = c.map(v => v * .86);
    k.poly([[a, min(y, A), .035], [b, min(y, B), .035], [b, B, .005], [a, A, .005]], [lo, lo, c, c]);
    k.poly([[b - .025, min(y, B), .04], [b, min(y, B), .04], [b, B, .012], [b - .025, B, .012]], c.map(v => v * .55));
    k.poly([[a, y, 0], [b, y, 0], [b, y, .035], [a, y, .035]], '#3a1a14');
  });
}

/** Opening filled with sloping slats in a frame, for vents under the eaves and in gables. */
export function slats(k, x, y, w, h, { hex = '#8b3222', dark = '#1c1513', n = max(3, round(h / .11)), t = .07 } = {}) {
  face(k, x - w / 2, x + w / 2, y, y + h, .045, dark);
  range(n, i => k.poly([[x - w / 2, y + h * i / n, .1], [x + w / 2, y + h * i / n, .1], [x + w / 2, y + h * (i + .62) / n, .05], [x - w / 2, y + h * (i + .62) / n, .05]], k.v(hex, .12)));
  for (const [a, b, c, d] of [[-w / 2 - t, -w / 2, -t, h + t], [w / 2, w / 2 + t, -t, h + t], [-w / 2, w / 2, -t, 0], [-w / 2, w / 2, h, h + t]]) k.box(x + a, x + b, y + c, y + d, .02, .12, hex, { skip: 'n' });
}

/** Pair of great sheet metal leaves on a rail that runs on past the opening; cross rails, handles and a gap between the leaves. */
export function bigLeaves(k, x, y, w, h, { hex = '#d5d3ca', rail = '#4a2a22', run = 1.6, dir = 1, iron = '#6d6a62' } = {}) {
  const L = w / 2; k.box(x - w / 2 - .1 - (dir < 0 ? run : 0), x + w / 2 + .1 + (dir > 0 ? run : 0), y + h + .02, y + h + .14, .02, .2, rail, { skip: 'n' });
  for (const s of [-1, 1]) {
    const a = s < 0 ? x - L : x + .02, b = s < 0 ? x - .02 : x + L, n = 5;
    range(n, i => { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n, c = k.v(hex, .03); k.poly([[p, y + .04, .12], [q, y + .04, .12], [q, y + h, .12], [p, y + h, .12]], [c.map(v => v * .8), c.map(v => v * .8), c, c]); if (i) face(k, p - .012, p + .012, y + .04, y + h, .126, c.map(v => v * .7)); });
    k.box(a, b, y + .04, y + h, .04, .118, hex, { skip: 'ns' });
    for (const v of [.06, .5, .94]) k.box(a, b, y + h * v - .04, y + h * v + .04, .12, .145, hex, { skip: 'n', amt: .02 });
    k.box(x + s * .16 - .03, x + s * .16 + .03, y + 1, y + 1.4, .12, .2, iron, { skip: 'n' });
  }
}

/** Thin sheet canopy held from above by rods with hooks: x0..x1, wall height y1, front y0, depth d. ragged: uneven front edge. */
export function hungCanopy(k, x0, x1, y1, y0, d, { hex = '#b3bbbd', under = '#5e564b', wood = '#6b2a20', rods = 4, reach = .55, ragged = .05 } = {}) {
  const n = round((x1 - x0) / .2), X = i => x0 + (x1 - x0) * i / n, sheet = i => (i / 4 | 0) % 2 ? .03 : 0;
  range(n, i => {
    const a = X(i), b = X(i + 1), z = d + sheet(i) + ragged * k.rng(), c = k.v(hex, .06), l = [-.4, .9, .3], r = [.4, .9, .3];
    k.poly([[a, y0, z], [b, y0, z], [b, y1, .02], [a, y1, .02]], c, 0, [l, r, r, l]); k.poly([[b, y0 - .03, z], [a, y0 - .03, z], [a, y1 - .03, .02], [b, y1 - .03, .02]], under);
    k.poly([[a, y0 - .03, z], [b, y0 - .03, z], [b, y0, z], [a, y0, z]], c.map(v => v * .7));
  });
  k.box(x0 + .05, x1 - .05, y1 - .02, y1 + .07, 0, .1, wood, { skip: 'n' }); k.box(x0 + .05, x1 - .05, y0 - .12, y0 - .035, d - .3, d - .2, wood);
  range(rods, i => { const x = x0 + (x1 - x0) * (i + .5) / rods; strut(k, [x, y1 + reach, .03], [x, y0 - .02, d - .25], .03, '#3d3a37'); k.box(x - .07, x + .07, y1 + reach - .08, y1 + reach + .08, 0, .06, '#3d3a37', { skip: 'n' }); });
}

/** Turret ventilator: tall pipe with collars under a round hood, foot at x, y, z. */
export function turret(k, x, y, z, { h = 1.5, r = .2, hex = '#8c2f28' } = {}) {
  const q = k.at(x, z, 0, y), cap = .52 * h; q.cyl(0, 0, -.5, cap, r, r, 9, hex); q.cyl(0, 0, cap * .55, cap * .55 + .08, r * 1.25, r * 1.25, 9, hex, { cap: true });
  for (const [a, b, p, s] of [[cap, cap + .06, 1.6, 1.6], [cap + .06, cap + .34 * h, 1.45, 1.45], [cap + .34 * h, cap + .42 * h, 1.7, 1.3], [cap + .42 * h, cap + .5 * h, 1.3, .35]]) q.cyl(0, 0, a, b, r * p, r * s, 9, hex, { cap: b > cap + .3 * h });
  range(6, i => { const a = i * PI / 3, c = cos(a), s = sin(a), R = r * 1.46, o = .05; q.poly([[s * R - c * o, cap + .12 * h, c * R + s * o], [s * R + c * o, cap + .12 * h, c * R - s * o], [s * R + c * o, cap + .28 * h, c * R - s * o], [s * R - c * o, cap + .28 * h, c * R + s * o]], '#2a1614'); });
}

/** Small gabled dormer on a slope falling towards +z of the frame: its foot at z 0, y 0, the roof rises by pitch behind it. */
export function dormer(k, x, { w = 1.1, h = .62, pitch = .5, cover, hex = '#a83a26', wood = '#d9d5c8' } = {}) {
  const f = k.at(x, 0), a = w / 2, top = h + a * .8, back = -(top + .1) / pitch, o = .2, E = h - o * .8;
  f.poly([[-a, -.3, 0], [a, -.3, 0], [a, h, 0], [0, top, 0], [-a, h, 0]], hex); slats(f, 0, .08, w * .62, h * .72, { hex: wood, n: 4, t: .05 });
  for (const s of [-1, 1]) { const q = [[s * a, 0, 0], [s * a, h, -h / pitch], [s * a, h, 0]]; f.poly(s > 0 ? q : q.reverse(), hex); }
  slope(f, [-a - o, E, back], [-a - o, E, .22], [0, top, back], [0, top, .22], cover, { t: .06 }); slope(f, [a + o, E, .22], [a + o, E, back], [0, top, .22], [0, top, back], cover, { t: .06 });
  for (const s of [-1, 1]) f.beam([0, top - .06, .24], [s * (a + o), E - .06, .24], .05, .12, wood, { ends: 'q' });
}

/** Floor of a ramp drawn on the front (local wall line z) for extendSite: x0..x1, from y1 at the wall down to y0 at depth d. */
export const rampFloor = (x0, x1, z, y1, y0, d) => ({ pts: [[x0, z], [x1, z], [x1, z + d], [x0, z + d]], slope: [y1, 0, z, 0, (y0 - y1) / d] });
/** Concrete ramp or stoop in front of an opening: level top y1 at the wall, y0 at depth d. */
export function ramp(k, x0, x1, y1, y0, d, hex = '#a19c91') {
  const c = k.v(hex, .03), lo = c.map(v => v * .78); k.poly([[x0, y0, d], [x1, y0, d], [x1, y1, 0], [x0, y1, 0]], c); k.poly([[x0, y0 - 1.5, d], [x1, y0 - 1.5, d], [x1, y0, d], [x0, y0, d]], lo);
  k.poly([[x1, y0 - 1.5, d], [x1, y0 - 1.5, 0], [x1, y1, 0], [x1, y0, d]], lo); k.poly([[x0, y0 - 1.5, 0], [x0, y0 - 1.5, d], [x0, y0, d], [x0, y1, 0]], lo);
}
