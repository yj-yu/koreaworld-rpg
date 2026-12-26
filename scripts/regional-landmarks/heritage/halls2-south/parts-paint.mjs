// Painted surfaces: wall bays with picture panels, the emblem on a gable, a painted figure in a landscape.
import { bar, quad } from '../halls-chungcheong/parts-doors.mjs';
import { LIT } from '../../../lib/modern-kit.mjs';

const { PI, sin, cos, max, round } = Math;
const disc = (k, x, y, r, z, hex, n = 14, a0 = 0, a1 = 2 * PI) => k.poly(Array.from({ length: n + (a1 - a0 < 6 ? 1 : 0) }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + r * cos(a), y + r * sin(a), z]; }), hex);

/** Hills, a cloud and one or two robed figures on a coloured ground. The composition is free. */
export function scene(k, x0, x1, y0, y1, z, { sky = '#5f86a8', hill = '#4f7a62' } = {}) {
  const w = x1 - x0, h = y1 - y0, X = u => x0 + w * u, Y = v => y0 + h * v;
  quad(k, x0, x1, y0, y1, z, k.v(sky, .06));
  k.poly([[X(0), Y(0), z + .006], [X(1), Y(0), z + .006], [X(1), Y(.3), z + .006], [X(.7), Y(.52), z + .006], [X(.4), Y(.28), z + .006], [X(.15), Y(.4), z + .006], [X(0), Y(.25), z + .006]], k.v(hill, .1));
  for (const u of [.3 + k.rng() * .1, .7].slice(0, max(1, round(w / .9)))) {
    k.poly([[X(u) - h * .16, Y(.08), z + .012], [X(u) + h * .16, Y(.08), z + .012], [X(u) + h * .08, Y(.5), z + .012], [X(u) - h * .08, Y(.5), z + .012]], k.v(k.rng() > .5 ? '#b5523a' : '#d0b277', .1));
    disc(k, X(u), Y(.6), h * .13, z + .012, '#cfe0d2', 8); disc(k, X(u), Y(.58), h * .065, z + .018, '#dcb58c', 6);
  }
  for (const [u, v] of [[.12, .8], [.86, .86]]) k.poly([[X(u) - w * .09, Y(v), z + .008], [X(u) + w * .09, Y(v), z + .008], [X(u) + w * .05, Y(v + .08), z + .008], [X(u) - w * .05, Y(v + .08), z + .008]], '#e4e6df');
}
/** Plaster that swells up between two bracket sets, on the plane z 0 around x 0, w half its width. flower: colour of a faint blossom. */
export function ogee(k, y, w, h, hex, flower) {
  k.poly([[-w, y, 0], [w, y, 0], [w * .8, y + h * .5, 0], [w * .3, y + h * .73, 0], [0, y + h, 0], [-w * .3, y + h * .73, 0], [-w * .8, y + h * .5, 0]], k.v(hex, .06));
  if (flower) for (let j = 0; j < 5; j++) { const a = j / 5 * 2 * PI + .3, u = .1 * cos(a), v = y + h * .4 + .1 * sin(a); k.poly([[u - .05, v, .008], [u, v - .05, .008], [u + .05, v, .008], [u, v + .05, .008]], flower); }
}
/** Bay of a side wall: `n` pictures above a rail, plain coloured panels between short posts below. For the draw field of a bay. */
export const pictureBay = ({ n = 1, share = .56, low = '#d8a955', ...o } = {}) => (k, w, y0, y1, p) => {
  const x = w / 2, m = y0 + (y1 - y0) * share, b = .09;
  quad(k, -x, x, y0, y1, 0, p.beam);
  for (let i = 0; i < n; i++) { const a = -x + w * i / n + b, c = -x + w * (i + 1) / n - b; quad(k, a - .04, c + .04, m + .1, y1 - .08, .012, '#e2dcc8'); scene(k, a, c, m + .14, y1 - .12, .02, o); }
  const c = max(2, round(w / .75)); for (let i = 0; i < c; i++) for (const [a, d] of [[.24, .52], [.56, 1]]) quad(k, -x + w * i / c + b * .6, -x + w * (i + 1) / c - b * .6, y0 + (m - y0) * a, y0 + (m - y0) * d - .05, .014, k.v(low, .05));
  for (const v of [y0 + .1, m]) k.box(-x, x, v - .08, v + .08, 0, .08, p.beam, { skip: 'new' });
};
/** Wide opening whose outer leaves are folded back and show their white papered side. For the draw field of a bay. */
export const foldedDoor = ({ share = .24, white = '#ece9df' } = {}) => (k, w, y0, y1, p) => {
  const x = w / 2, l = w * share, top = y1 - .3;
  quad(k, -x, x, y0, y1, -.06, '#1b1714'); quad(k, -x, x, top, y1, 0, p.transom);
  k.box(-x, x, top - .05, top + .06, -.05, .09, p.beam, { skip: 'new', low: .6 }); k.box(-x, x, y0, y0 + .2, -.09, .11, p.beam, { skip: 'newb' });
  quad(k, -w * .17, w * .17, y0 + .75, y0 + 1.15, -.05, '#a9762f', LIT); quad(k, -w * .08, w * .08, y0 + 1.15, y0 + 1.75, -.05, '#c79a48', LIT);
  for (const s of [-1, 1]) {
    const a = s < 0 ? -x : x - l; k.box(a, a + l, y0 + .2, top - .05, -.02, .05, p.door, { skip: 'n' });
    quad(k, a + .06, a + l - .06, y0 + .26, top - .11, .056, white); k.box(a + l * .1, a + l * .9, y0 + .7, y0 + .75, .05, .08, p.door, { skip: 'n' });
  }
};
/** Three commas in a ring on both gables of a hipped roof; h is what timberHall() returns. */
export function gableEmblem(k, h, { r = .55, up = .3, back = '#27477e', ring = '#d8d3c4', tones = ['#c03a2b', '#d9a43a', '#e8e4d8'] } = {}) {
  const y = h.eave + h.rise * up + r * .4 + h.rise * .22;
  for (const s of [-1, 1]) {
    const f = k.at(s * (h.GX - .45), 0, s * PI / 2, y);
    disc(f, 0, 0, r, .03, ring, 18); disc(f, 0, 0, r * .9, .038, back, 18);
    tones.forEach((c, i) => {
      const a = i / 3 * 2 * PI + .5, q = r * .4; disc(f, q * cos(a), q * sin(a), r * .27, .046, c, 10);
for (let j = 0; j < 4; j++) { const P = m => [r * (.5 + m * .055) * cos(a + m * .3), r * (.5 + m * .055) * sin(a + m * .3)]; bar(f, ...P(j), ...P(j + 1.2), r * (.34 - j * .085), .047 + j * .001, c); }
    });
  }
}
