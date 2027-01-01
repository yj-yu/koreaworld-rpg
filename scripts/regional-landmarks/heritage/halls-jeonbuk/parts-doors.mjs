// Doors and walls between two posts. Frames: x across the clear width, plane z = 0, facing +z. Lattice bars are single faces
// a little in front of the paper. bar: '' leaves out the lattice behind close-set flowers, heart: null shades the petals harder instead of drawing a centre.
import { C } from '../../gangwon/wonju-hanok.mjs';

const { max, min, round, hypot, sin, cos, PI } = Math;
export const face = (k, x0, x1, y0, y1, z, c, bucket = 0) => k.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c, bucket);
export function line(k, a, b, w, z, c) {
  const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, ex = -(b[1] - a[1]) / l * w / 2, ey = (b[0] - a[0]) / l * w / 2;
  k.poly([[a[0] - ex, a[1] - ey, z], [b[0] - ex, b[1] - ey, z], [b[0] + ex, b[1] + ey, z], [a[0] + ex, a[1] + ey, z]], c);
}
// Diagonals of a rectangle at 45 or 60 degrees, clipped to it.
function diagonals(k, x0, x1, y0, y1, s, w, z, c, m = 1) {
  const H = (y1 - y0) / m, W = x1 - x0;
  for (const d of [1, -1]) for (let u = s / 2 - H; u < W; u += s) {
    const a = max(0, u), b = min(W, u + H); if (b - a < .03) continue;
    const X = v => (d > 0 ? x0 + v : x1 - v), p = [X(a), y0 + (a - u) * m], q = [X(b), y0 + (b - u) * m]; line(k, d > 0 ? p : q, d > 0 ? q : p, w, z + (d > 0 ? 0 : .006), c);
  }
}
function blossom(k, x, y, r, z, c, heart, n = 6) {
  const t = k.v(c, .1), g = t.map(v => v * (heart === null ? .5 : .72));
  k.poly(Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return [x + cos(a) * r, y + sin(a) * r, z]; }), Array.from({ length: n }, (_, i) => (i % 2 ? t : g)));
  if (heart) k.poly([[x - r * .3, y - r * .3, z + .012], [x + r * .3, y - r * .3, z + .012], [x, y + r * .42, z + .012]], heart);
}
const LATTICE = {
  // diagonal bars (bitsal)
  diagonal: (k, a, b, y0, y1, o) => diagonals(k, a, b, y0, y1, o.pitch || .2, .024, .03, o.bar),
  // square grid (jeongja)
  grid: (k, a, b, y0, y1, o) => { const p = o.pitch || .13, n = max(2, round((b - a) / p)), m = max(3, round((y1 - y0) / p)); for (let i = 1; i < n; i++) face(k, a + (b - a) * i / n - .013, a + (b - a) * i / n + .013, y0, y1, .03, o.bar); for (let j = 1; j < m; j++) face(k, a, b, y0 + (y1 - y0) * j / m - .013, y0 + (y1 - y0) * j / m + .013, .036, o.bar); },
  // close uprights crossed by three groups of rails (ttisal)
  stripe: (k, a, b, y0, y1, o) => { const n = max(4, round((b - a) / (o.pitch || .1))); for (let i = 1; i < n; i++) face(k, a + (b - a) * i / n - .012, a + (b - a) * i / n + .012, y0, y1, .03, o.bar); for (const [t, m] of [[.1, 3], [.5, 4], [.9, 3]]) for (let j = 0; j < m; j++) { const y = y0 + (y1 - y0) * t + (j - (m - 1) / 2) * .075; face(k, a, b, y - .011, y + .011, .036, o.bar); } },
  // carved flowers on every crossing of a diagonal lattice (kkotsal)
  flower: (k, a, b, y0, y1, o) => {
    const p = o.pitch || .17, n = max(2, round((b - a) / p)), dx = (b - a) / n, dy = dx * .87, m = round((y1 - y0) / dy);
    if (o.bar) diagonals(k, a, b, y0, y1, dx * 2, .02, .024, o.bar, 1.74);
    for (let j = 0; j < m; j++) for (let i = 0; i < n + (j % 2 ? -1 : 0); i++) blossom(k, a + dx * (i + (j % 2 ? 1 : .5)), y0 + (y1 - y0) * (j + .5) / m, dx * (o.bar ? .4 : .5), .04, o.petals[(j >> (o.mixed ? 0 : 9)) % o.petals.length], o.heart, o.sides);
  },
};
/** One leaf. foot: height of the solid lower panel. relief gives the frame real depth. */
export function leaf(k, x0, x1, y0, y1, o) {
  const { pattern = 'stripe', frame = C.timber, foot = .5, paper = C.paper, glow = false, relief = true, f = .075 } = o, a = x0 + .012, b = x1 - .012, lo = y0 + foot, t = k.v(frame, .06);
  const bar = (p, q, r, s) => (relief ? k.box(p, q, r, s, 0, .06, t, { skip: q - p > s - r ? 'nbew' : 'nbt' }) : face(k, p, q, r, s, .05, t));
  if (pattern === 'board') { const n = max(2, round((b - a) / .24)); for (let i = 0; i < n; i++) face(k, a + (b - a) * i / n, a + (b - a) * (i + 1) / n - .01, y0, y1, .02, k.v(frame, .14)); for (const y of [.12, .5, .88]) bar(a, b, y0 + (y1 - y0) * y - .05, y0 + (y1 - y0) * y + .05); return; }
  face(k, a, b, lo, y1, 0, glow ? paper : k.v(paper, .04), glow ? 2 : 0);
  bar(a, a + f, y0, y1); bar(b - f, b, y0, y1); bar(a + f, b - f, y1 - f, y1); bar(a + f, b - f, y0, y0 + f);
  if (foot) { bar(a + f, b - f, lo - f / 2, lo + f / 2); face(k, a + f, b - f, y0 + f, lo - f / 2, .012, t.map(v => v * .72)); if (o.panel) { const m = (y0 + lo) / 2 + .02; blossom(k, (a + b) / 2, m, min(.15, foot * .28), .03, o.panel, C.ochre, 8); } }
  LATTICE[pattern](k, a + f, b - f, lo + (foot ? f / 2 : f), y1 - f, { ...o, bar: o.bar ?? t.map(v => v * .85) });
  if (o.iron) for (const y of [y0 + .1, lo, y1 - .12]) for (const x of [a, b - .1]) face(k, x, x + .1, y - .045, y + .045, .066, o.iron); // black iron straps
}
/** Leaves in a bay. open: height of the opening, above: what fills the wall over it. */
export function doorBay(k, w, y0, y1, o = {}) {
  const { leaves = 4, sill = .24, open = 2.3, wood = C.red, jamb = .14, above = {}, plaster = C.plaster } = o, x = w / 2, top = min(y1 - .1, y0 + sill + open), j = x - jamb;
  k.box(-x, x, y0, y0 + sill, -.1, .13, wood, { skip: 'nbew' }); k.box(-x, x, top, top + .17, -.1, .12, wood, { skip: 'new' });
  for (const s of [1, -1]) k.box(min(s * j, s * x), max(s * j, s * x), y0 + sill, top, -.1, .11, wood, { skip: 'nbt' });
  const lw = 2 * j / leaves; for (let i = 0; i < leaves; i++) leaf(k, -j + i * lw, -j + (i + 1) * lw, y0 + sill, top, { ...o, glow: o.glow && i === (leaves >> 1) });
  const h0 = top + .17; if (y1 - h0 < .06) return;
  face(k, -x, x, h0, y1, -.02, k.v(plaster, .04));
  if (above.murals) { const n = above.murals; for (let i = 0; i < n; i++) mural(k, -x + 2 * x * i / n + .08, -x + 2 * x * (i + 1) / n - .08, h0 + .07, y1 - .07, above); }
  if (above.vent) { const n = round(2 * x / .16); for (let i = 1; i < n; i++) face(k, -x + 2 * x * i / n - .02, -x + 2 * x * i / n + .02, h0, y1, .01, wood); }
}
// A painted panel: pale ground, red border, a seated or standing figure as plain shapes. Subjects are not copied.
function mural(k, a, b, y0, y1, { ground = '#cfc8dc', border = C.red } = {}) {
  const m = (a + b) / 2, h = y1 - y0, r = h * .15, robe = k.rng() < .5 ? '#7d4a55' : '#4e6f7c';
  face(k, a - .05, b + .05, y0 - .05, y1 + .05, .0, border); face(k, a, b, y0, y1, .02, k.v(ground, .05));
  k.poly([[m - r * 1.7, y0 + .04, .035], [m + r * 1.7, y0 + .04, .035], [m + r * .8, y0 + h * .6, .035], [m - r * .8, y0 + h * .6, .035]], robe);
  k.poly(Array.from({ length: 6 }, (_, i) => [m + cos(i * PI / 3) * r * .7, y0 + h * .72 + sin(i * PI / 3) * r * .8, .045]), '#e0c3a4');
  line(k, [a + .05, y0 + h * .3], [m - r * 2, y0 + h * .55], .03, .03, '#74886a');
}
/** Plastered wall with rails at the given heights (0..1) and uprights; board: planks instead of plaster below the first rail. */
export function wallBay(k, w, y0, y1, { panel = C.plaster, wood = C.red, rails = [.42], posts = 0, board = null, sill = .2 } = {}) {
  const x = w / 2, H = y1 - y0, c = k.v(panel, .04), d = c.map(v => v * .72);
  k.poly([[-x, y0, 0], [x, y0, 0], [x, y1, 0], [-x, y1, 0]], [c, c, d, d]);
  if (board) { const n = max(3, round(w / .32)), t = y0 + H * rails[0]; for (let i = 0; i < n; i++) face(k, -x + w * i / n, -x + w * (i + 1) / n - .012, y0, t, .03, k.v(board, .14)); }
  k.box(-x, x, y0, y0 + sill, -.05, .1, wood, { skip: 'nbew' });
  for (const t of rails) k.box(-x, x, y0 + H * t - .08, y0 + H * t + .08, 0, .08, wood, { skip: 'new' });
  for (let i = 1; i <= posts; i++) { const p = -x + w * i / (posts + 1); k.box(p - .08, p + .08, y0 + sill, y1, 0, .07, wood, { skip: 'nbt' }); }
}
// A single leaf beside a plastered strip, as on the side of most halls.
export function sideDoor(k, w, y0, y1, { at = 0, lw = .95, open = 2.1, wood = C.red, ...o } = {}) {
  wallBay(k, w, y0, y1, { wood, ...o, rails: [(open + .3) / (y1 - y0)] });
  const f = k.at(at, .04); for (const s of [-1, 1]) f.box(s * lw / 2 - .06, s * lw / 2 + .06, y0 + .2, y0 + .24 + open, 0, .1, wood, { skip: 'nbt' });
  leaf(f, -lw / 2 + .06, lw / 2 - .06, y0 + .22, y0 + .22 + open, { ...o, pattern: o.pattern || 'stripe', relief: false });
}
