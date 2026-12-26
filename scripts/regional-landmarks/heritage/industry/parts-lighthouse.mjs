// Lighthouse parts: brackets under a gallery, glazed lantern with its lens, ribbed dome with ball and vane, pedimented porch.
import { dome, lathe } from '../../../lib/modern-kit.mjs';
import { lerp, range } from '../works/parts-site.mjs';
import { strut } from '../works/parts-steel.mjs';
import { fan, leaves } from '../churches-east/parts-openings.mjs';
import { box, pierce, round_ } from '../churches-east/parts-walls.mjs';

const { PI, cos, sin } = Math;
const round = (k, profile, hex, o) => { const [x, y, z] = k.w([0, 0, 0]); lathe(k.b, x, z, profile.map(([r, h]) => [r, h + y]), hex, o); };
export { round };

/** Row of small brackets below a deck: they start at radius r on the wall and reach r + out at the top y1. */
export function brackets(k, n, r, out, y0, y1, hex) {
  range(n, i => { const f = k.at(0, 0, i / n * 2 * PI).at(0, r), w = .09, c = f.v(hex, .02), lo = c.map(v => v * .78);
    f.poly([[-w, y0, 0], [w, y0, 0], [w, y1 - .14, out], [-w, y1 - .14, out]], [lo, lo, c, c]); f.poly([[-w, y1 - .14, out], [w, y1 - .14, out], [w, y1, out], [-w, y1, out]], c);
    f.poly([[w, y0, 0], [w, y1, 0], [w, y1, out], [w, y1 - .14, out]], lo); f.poly([[-w, y0, 0], [-w, y1 - .14, out], [-w, y1, out], [-w, y1, 0]], lo); });
}

/** Lantern: glass drum with uprights and two rings, a lens on a pedestal that glows at night. */
export function lantern(k, r, y0, y1, { n = 12, frame = '#a63a31', glass = '#aebfc6' } = {}) {
  const P = (i, q) => [q * sin(i / n * 2 * PI), q * cos(i / n * 2 * PI)];
  range(n, i => {
    const [a, b] = P(i, r), [c, d] = P(i + 1, r); strut(k, [a, y0, b], [a, y1, b], .06, frame);
    for (const t of [.36, .7]) { const y = lerp(y0, y1, t); strut(k, [a, y, b], [c, y, d], .035, frame); }
    // Every third pane is drawn, so that the lens shows between them.
    if (i % 3 === 0) k.poly([[a * .985, y0, b * .985], [c * .985, y0, d * .985], [c * .985, y1, d * .985], [a * .985, y1, b * .985]], glass, 1);
  });
  round(k, [[.3, y0], [.3, y0 + .3], [.46, y0 + .42], [.58, y0 + .8], [.6, y0 + 1.05], [.5, y0 + 1.4], [.24, y0 + 1.62], [.01, y0 + 1.66]], i => (i < 2 ? '#5c6163' : i % 2 ? '#f1e3b2' : '#dfe6df'), { sides: 14, bucket: i => (i > 1 ? 2 : 0) });
}

/** Ribbed dome on an overhanging rim, ball and wind vane. */
export function cap(k, r, y, h, { hex = '#b23a30', ribs = 8, metal = '#4b4a46' } = {}) {
  round(k, [[r * .9, y - .02], [r * 1.13, y], [r * 1.13, y + .12], [r, y + .18]], hex, { sides: 24, smooth: false }); round(k, dome(r, h, y + .18, 6), hex, { sides: 24 });
  range(ribs, i => { const f = k.at(0, 0, i / ribs * 2 * PI); range(5, j => { const [a, b] = [j / 5 * PI / 2 * .96, (j + 1) / 5 * PI / 2 * .96]; strut(f, [0, y + .18 + h * sin(a), r * cos(a) * 1.01], [0, y + .18 + h * sin(b), r * cos(b) * 1.01], .05, '#8e2d26'); }); });
  const t = y + .18 + h; round(k, [[.16, t - .06], [.13, t + .06], [.2, t + .16], [.2, t + .28], [.11, t + .38], [.03, t + .42]], hex, { sides: 10 });
  strut(k, [0, t + .38, 0], [0, t + 1.45, 0], .04, metal); for (const [a, b] of [[[-.32, 0], [.32, 0]], [[0, -.32], [0, .32]]]) strut(k, [a[0], t + .85, a[1]], [b[0], t + .85, b[1]], .03, metal);
  for (const s of [1, -1]) { const q = [[-.42, t + 1.12, 0], [-.1, t + 1.18, 0], [.4, t + 1.18, 0], [-.1, t + 1.24, 0], [-.42, t + 1.34, 0]]; k.poly(s > 0 ? q : q.reverse(), metal); }
}

/** Entrance: arched doorway with a glazed fan between pilasters, entablature and a low gable carrying a flower relief.
 *  The face is z 0 of the frame, w wide, h up to the entablature, d deep back to the tower. */
export function porch(k, w, h, d, { hex = '#ebe8e0', shade = '#d3cfc5', door = '#e6e3da' } = {}) {
  const X = w / 2, P = round_(0, 0, 1.9, h - .3, { n: 13 }); pierce(k, box(0, -.02, w, h + .02), [P], hex, { t: .3 });
  for (const [x, s] of [[-X, -1], [X, 1]]) { const q = [[x, -.02, -d], [x, -.02, 0], [x, h, 0], [x, h, -d]]; k.poly(s < 0 ? q : q.reverse(), shade); }
  const spring = h - .3 - .95; leaves(k, 0, 0, 1.9, spring, { d: .28, hex: door, panels: [[.05, .42, 'panel'], [.48, .96, 'grid']], glass: '#39454a', stile: .13 }); fan(k, P, spring, { d: .28, glass: '#5a4634', frame: '#e6e3da', spokes: 6, lit: true, ring: .45 });
  for (const s of [-1, 1]) { // pilasters that narrow upwards on a block, with cushion capitals
    const x = s * (X - .22), c = k.v(hex, .01), lo = c.map(v => v * .84); k.box(x - .24, x + .24, -.02, .3, 0, .3, hex, { skip: 'n' });
    k.poly([[x - .18, .3, .23], [x + .18, .3, .23], [x + .135, h - .3, .18], [x - .135, h - .3, .18]], c); k.poly([[x + .18, .3, .23], [x + .18, .3, 0], [x + .135, h - .3, 0], [x + .135, h - .3, .18]], lo); k.poly([[x - .18, .3, 0], [x - .18, .3, .23], [x - .135, h - .3, .18], [x - .135, h - .3, 0]], lo);
    k.box(x - .18, x + .18, h - .3, h - .2, 0, .24, hex, { skip: 'n' }); k.box(x - .24, x + .24, h - .2, h, 0, .3, hex, { skip: 'n' });
  }
  const e = X + .24, top = h + .3; k.box(-e + .1, e - .1, h, h + .16, -d, .3, hex, { skip: 'n' }); k.box(-e, e, h + .16, top, -d, .42, shade, { skip: 'n' });
  // Gable: raking cornice, sunk field, flower bud with leaves spreading to both sides.
  const peak = top + .62; k.poly([[-e + .1, top, .28], [e - .1, top, .28], [0, peak, .28]], shade);
  for (const s of [-1, 1]) { k.beam([0, peak, .3], [s * e, top + .06, .3], .26, .12, hex, { ends: 'both' }); const q = [[0, peak + .06, .42], [s * e, top + .12, .42], [s * e, top + .12, -d], [0, peak + .06, -d]]; k.poly(s < 0 ? q : [...q].reverse(), hex); range(3, i => { const x = s * (.24 + i * .3), v = top + .1, t = .3 - i * .08; k.poly((s > 0 ? [[x - .1, v, .3], [x + .13, v, .3], [x + .2, v + t * .6, .33], [x, v + t, .33]] : [[x - .13, v, .3], [x + .1, v, .3], [x, v + t, .33], [x - .2, v + t * .6, .33]]), hex); }); }
  k.poly(range(8, i => [.13 * cos(i / 4 * PI), top + .3 + .2 * sin(i / 4 * PI), .35]), hex);
}
