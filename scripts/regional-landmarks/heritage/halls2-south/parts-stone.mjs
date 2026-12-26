// Stone work of single places: posts that carry timber columns clear of the rain, sea creatures on a terrace, a lantern on a turtle.
import { LIT } from '../../../lib/modern-kit.mjs';
import { bar } from '../halls-chungcheong/parts-doors.mjs';
import { loft } from '../halls-south/parts-brackets.mjs';

const { PI, sin, cos } = Math;

/** Stone post under a corner column: slightly wider than the timber above, on a square plinth, with a chamfered top. */
export function stonePost(k, x, z, { r = .27, h = 1.3, hex = '#d3c6a8', sides = 10, foot = .42 } = {}) {
  const c = k.v(hex, .05), n = i => { const t = i / sides * 2 * PI; return [sin(t), 0, cos(t)]; };
  if (foot) k.box(x - foot, x + foot, -.12, .1, z - foot, z + foot, hex, { amt: .08, low: .8 });
  for (const [y0, y1, r0, r1, f] of [[.08, h - .05, r * 1.06, r, 1], [h - .05, h, r, r * .8, 1.08]]) for (let i = 0; i < sides; i++) {
    const a = n(i), b = n(i + 1), P = (q, w, y) => [x + q[0] * w, y, z + q[2] * w], lo = c.map(v => v * f * (y0 < .1 ? .82 : 1)), hi = c.map(v => v * f);
    k.poly([P(a, r0, y0), P(b, r0, y0), P(b, r1, y1), P(a, r1, y1)], [lo, lo, hi, hi], 0, [a, b, b, a]);
  }
}

const oval = (k, x, y, rx, ry, z, hex, n = 10) => k.poly(Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI; return [x + rx * cos(t), y + ry * sin(t), z]; }), hex);
/** Sea creature in low relief on the plane z 0 of a wall frame: 'turtle' or 'crab', s is its length. */
export function seaRelief(k, x, y, s, kind, hex = '#c9c0ac') {
  const dark = k.v(hex, .03).map(v => v * .55), c = k.v(hex, .05), limb = (a, r0, r1, w, z = .04) => bar(k, x + r0 * s * cos(a), y + r0 * s * sin(a) * .8, x + r1 * s * cos(a), y + r1 * s * sin(a) * .8, s * w, z, c);
  if (kind === 'turtle') {
    for (const a of [.7, 2.44, 3.84, 5.58]) limb(a, .25, .5, .13); limb(0, .2, .56, .17, .05); limb(PI, .3, .5, .05);
    oval(k, x, y, s * .36, s * .27, .05, dark, 10); oval(k, x, y, s * .32, s * .235, .06, c, 10);
    for (const a of [0, PI / 3, 2 * PI / 3]) bar(k, x - s * .28 * cos(a), y - s * .2 * sin(a), x + s * .28 * cos(a), y + s * .2 * sin(a), s * .03, .066, dark);
    return;
  }
  for (const q of [0, PI]) for (const a of [-.55, -.2, .12]) limb(q + (q ? -a : a), .24, .52, .05);
  for (const q of [-1, 1]) { bar(k, x + q * s * .2, y + s * .1, x + q * s * .38, y + s * .3, s * .1, .045, c); oval(k, x + q * s * .32, y + s * .36, s * .11, s * .075, .05, c, 6); }
  oval(k, x, y, s * .29, s * .2, .05, dark, 10); oval(k, x, y, s * .255, s * .165, .06, c, 10);
}
/** Stone lantern that rides on a turtle, its fire box held by four seated figures under a tiled stone roof. */
export function turtleLantern(k, x, z, y, { hex = '#b2ab9b', turn = 0 } = {}) {
  const f = k.at(x, z, turn, y), dome = [[.62, -.5, .5], [.66, .16, .52], [.5, .4, .4], [.24, .5, .2]];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 10; i++) { const P = ([a, h, b], t) => [a * sin(t), h, b * cos(t) * 1.5], [t, u] = [i / 5 * PI, (i + 1) / 5 * PI]; f.poly([P(dome[j], t), P(dome[j], u), P(dome[j + 1], u), P(dome[j + 1], t)], f.v(hex, .1)); }
  loft(f, 0, [[.6, .2, .3, .26], [.86, .42, .26, .26], [1.05, .56, .3, .28], [1.3, .54, .2, .16]], hex);
  for (const s of [-1, 1]) for (const t of [-.5, .45]) f.box(s * .52 - .16, s * .52 + .16, -.4, .12, t - .18, t + .2, hex);
  f.cyl(0, 0, .42, 1.32, .17, .15, 8, hex); f.cyl(0, 0, 1.3, 1.44, .2, .38, 4, hex, { low: .7 }); f.box(-.3, .3, 1.42, 1.52, -.3, .3, hex, { skip: '' });
  f.box(-.13, .13, 1.52, 1.98, -.13, .13, '#d8b46a', { bucket: LIT, skip: 'tb' });
  for (const a of [-1, 1]) for (const b of [-1, 1]) { f.cyl(a * .21, b * .21, 1.52, 1.82, .095, .06, 6, hex); f.cyl(a * .21, b * .21, 1.82, 2, .07, .055, 6, hex); }
  f.box(-.5, .5, 1.98, 2.08, -.5, .5, hex, { skip: '', low: .7 });
  for (let i = 0; i < 4; i++) f.at(0, 0, i * PI / 2).poly([[-.54, 2.06, .54], [0, 2.03, .52], [.54, 2.06, .54], [.1, 2.42, .1], [-.1, 2.42, .1]], f.v(hex, .08));
  f.cyl(0, 0, 2.4, 2.52, .08, .13, 6, hex); f.cyl(0, 0, 2.52, 2.74, .13, .02, 6, hex);
}
/** Dark round stone bowl on a waisted foot. */
export function stoneBowl(k, x, z, y, { r = .75, hex = '#4b4a49' } = {}) {
  const f = k.at(x, z, 0, y), S = [[-.4, .42], [.12, .4], [.2, .26], [.62, .25], [.74, .4], [.95, .66], [1.18, r], [1.3, r]];
  for (let i = 0; i + 1 < S.length; i++) f.cyl(0, 0, S[i][0], S[i + 1][0], S[i][1], S[i + 1][1], 12, hex);
  f.cyl(0, 0, 1.2, 1.301, r * .84, r * .84, 12, '#8f98a0', { cap: true });
}
/** Notice board of a heritage site: white face between two red posts with small caps. */
export function infoBoard(k, x, z, y, { w = 1.15, post = '#8c3428', face = '#e9e7df', turn = 0 } = {}) {
  const f = k.at(x, z, turn, y);
  for (const s of [-1, 1]) { f.box(s * w / 2 - .07, s * w / 2 + .07, -.8, 1.75, -.07, .07, post); f.box(s * w / 2 - .11, s * w / 2 + .11, 1.75, 1.83, -.11, .11, post, { skip: '' }); }
  f.box(-w / 2 + .07, w / 2 - .07, .8, 1.55, -.03, .03, face, { skip: 'ew' });
  for (let i = 0; i < 5; i++) bar(f, -w * .36, 1.43 - i * .12, w * (i % 2 ? .22 : .35), 1.43 - i * .12, .035, .035, '#8b8983');
}
