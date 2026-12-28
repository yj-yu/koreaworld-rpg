// Brick details of small waterworks buildings: barred windows in reveals, flat arches of upright bricks, stepped bands under an eave.
// Openings are outlines as in ../churches-east/parts-walls.mjs, frames are Kit frames with the wall at z 0.
import { glaze, sill } from '../churches-east/parts-openings.mjs';
import { range } from '../works/parts-site.mjs';

const { max, min, round } = Math;
const ends = P => { const u = P.map(p => p[0]), v = P.map(p => p[1]); return [min(...u), max(...u), min(...v), max(...v)]; };

/** Sash window d deep in the wall behind upright iron bars with two cross rails, on a sill. */
export function barredWindow(f, P, { rows = 3, cols = 2, d = .2, bars = 7, frame = '#d8d5c9', iron = '#4b4a47', lit = false, stone = '#a59d8e' } = {}) {
  const [a, b, c, e] = ends(P); glaze(f, P, { d, nv: cols, nh: rows, frame, glass: '#51646c', bar: .045, edge: .06, lit });
  range(bars, i => { const x = a + (b - a) * (i + .5) / bars; f.box(x - .012, x + .012, c, e, -.07, -.045, iron, { skip: 'nbt' }); });
  for (const t of [.25, .75]) f.box(a, b, c + (e - c) * t - .015, c + (e - c) * t + .015, -.075, -.04, iron, { skip: 'new' });
  sill(f, (a + b) / 2, c, b - a + .16, stone, { h: .1, out: .07 });
}
/** Flat arch: upright bricks that lean outwards from the middle, h high, over the head of the opening. */
export function flatArch(f, P, { h = .3, tones, d = .022, splay = .1 } = {}) {
  const [a, b, , y] = ends(P), n = max(5, round((b - a + .16) / .1) | 1), L = a - .06, W = (b - a + .12) / n;
  f.poly([[a - .06, y, d - .006], [b + .06, y, d - .006], [b + .06 + splay, y + h, d - .006], [a - .06 - splay, y + h, d - .006]], '#a08271');
  range(n, i => { const u = L + i * W, s = v => ((v - (a + b) / 2) / (b - a)) * splay * 2; f.poly([[u + .008, y, d], [u + W - .008, y, d], [u + W - .008 + s(u + W), y + h, d], [u + .008 + s(u), y + h, d]], f.v(tones[(i * 5) % tones.length], .04)); });
}
/** Band of stepped courses that grows out of the wall from y upwards, a row of headers in the middle course. */
export function brickCap(f, x0, x1, y, tones, { h = .1, out = .045, steps = 3 } = {}) {
  range(steps, i => f.box(x0 - (i ? .02 * i : 0), x1 + (i ? .02 * i : 0), y + i * h, y + (i + 1) * h - .01, 0, .03 + out * (i + 1), tones[(i * 2 + 1) % tones.length], { skip: 'n' + (i ? '' : 'b') }));
  const n = round((x1 - x0) / .24); if (n > 3) range(n, i => { const x = x0 + (i + .5) * (x1 - x0) / n; f.box(x - .055, x + .055, y - .1, y, 0, .06, tones[i % 3], { skip: 'nt' }); });
}
