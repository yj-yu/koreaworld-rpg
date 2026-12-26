// Doors carved with flowers. Frames as in ../halls-chungcheong/parts-doors.mjs: x along the wall, +z out of it, the wall face at z 0.
import { LIT } from '../../../lib/modern-kit.mjs';
import { bar, quad } from '../halls-chungcheong/parts-doors.mjs';

const { PI, sin, cos, min, max } = Math;
const flower = (k, x, y, r, z, c, n = 6, a0 = 0) => k.poly(Array.from({ length: n }, (_, i) => [x + r * cos(a0 + i / n * 2 * PI), y + r * sin(a0 + i / n * 2 * PI), z]), c);

/** Slanting bars at 60 degrees over a pane, both ways, m bars across it. */
function net(k, x0, x1, y0, y1, z, hex, m = 4, t = .03) {
  const w = x1 - x0, h = y1 - y0, s = w / m, q = 1.732;
  for (const d of [1, -1]) for (let u = -h / q + s / 2; u < w; u += s) {
    const a = max(0, u), b = min(w, u + h / q); if (b - a < .04) continue;
    const X = v => (d > 0 ? x0 + v : x1 - v); bar(k, X(a), y0 + (a - u) * q, X(b), y0 + (b - u) * q, t, z + (d > 0 ? 0 : .005), hex);
  }
}
/** One leaf: 'net' has bare bars, 'bloom' a flower on every crossing in the given colours. A plain board fills the foot. */
function leaf(k, x0, x1, y0, y1, kind, { wood, back, colours, foot = .2, m = 4, lit = false }) {
  const e = .07, s = y0 + (y1 - y0) * foot, c = k.v(wood, .06), a = x0 + e, b = x1 - e, top = y1 - e;
  quad(k, x0, x1, y0, y1, 0, lit ? '#d9b878' : back, lit ? LIT : 0); quad(k, a, b, y0 + e, s - e / 2, .012, k.v(wood, .05).map(v => v * .75));
  net(k, a, b, s + e / 2, top, .014, c.map(v => v * .85), m);
  if (kind === 'bloom') {
    const step = (b - a) / m, rise = step * .866;
    for (let j = 0; s + e / 2 + rise * (j + .5) < top; j++) for (let i = 0; i < m + j % 2; i++) {
      const x = a + step * (i + (j % 2 ? 0 : .5)), y = s + e / 2 + rise * (j + .5); if (x < a + .03 || x > b - .03) continue;
      flower(k, x, y, step * .4, .03, k.v(colours[(i + 2 * j) % colours.length], .1), 5, j); flower(k, x, y, step * .15, .036, '#d8b45c', 4);
    }
  }
  for (const [p, q, r, t] of [[x0, a, y0, y1], [b, x1, y0, y1], [a, b, y0, y0 + e], [a, b, s - e / 2, s + e / 2], [a, b, top, y1]]) quad(k, p, q, r, t, .04, c);
}
/** Bay of flower doors. leaves: 'net', 'bloom' or 'open' (dark room behind) from left to right. trim: painted line round the opening. */
export const bloomDoor = ({ leaves, trim = '#e4e2d6', lit = [], sill = .24, head = .12, ...o }) => ({
  draw(k, w, y0, y1, p) {
    const x = w / 2, a = x - .13, top = y1 - head - .04, W = 2 * a / leaves.length, opt = { wood: p.door, back: p.paper, colours: ['#b8543f', '#d9b9a0', '#4f7fa0', '#e2dcc6'], ...o };
    quad(k, -x, x, y0, y1, 0, p.beam); k.box(-x, x, y0, y0 + sill - .03, -.08, .1, p.beam, { skip: 'new' });
    leaves.forEach((t, i) => {
      const u = -a + W * i;
      if (t !== 'open') { leaf(k.at(0, .012), u + .008, u + W - .008, y0 + sill, top, t, { ...opt, lit: lit.includes(i) }); return; }
      quad(k, u, u + W, y0 + sill, top, .008, '#17130f');
    });
    const n = leaves.filter(t => t === 'open').length, m = -a + W * (leaves.indexOf('open') + n / 2), h = y0 + sill + .7; // the altar behind the open leaves
    if (n) { quad(k, m - W * n * .34, m + W * n * .34, h, h + .5, .012, '#a9762f', LIT); quad(k, m - .24, m + .24, h + .5, h + 1.05, .012, '#c79a48', LIT); }
    for (const [p0, p1, q0, q1] of [[-a - .07, a + .07, top, top + .07], [-a - .07, -a, y0 + sill, top], [a, a + .07, y0 + sill, top]]) k.box(p0, p1, q0, q1, 0, .075, trim, { skip: 'n', low: .9 });
  },
});

const PETALS = ['#c2694f', '#d9b06a', '#cfc6b2', '#9c5a63', '#c98a5c'], LEAF = ['#5f8a6c', '#4d7a68', '#7c9a70'];
/** Leaf with a carved vase from which a flowering plant fills the whole pane. side mirrors its lean, seed of the kit decides the flowers. */
export function vaseLeaf(k, x0, x1, y0, y1, { wood = '#a98a60', back = '#6a5a49', vase = '#b98c56', petals = PETALS, side = 1, foot = .1 } = {}) {
  const e = .06, a = x0 + e, b = x1 - e, w = b - a, m = (a + b) / 2, lo = y0 + (y1 - y0) * foot, H = y1 - e - lo;
  quad(k, x0, x1, y0, y1, 0, back);
  k.poly([[-.1, 0], [.1, 0], [.17, .16], [.16, .3], [.07, .4], [.11, .47], [-.11, .47], [-.07, .4], [-.16, .3], [-.17, .16]].map(([u, v]) => [m + u * w * 1.7, lo + v * H * .5, .03]), k.v(vase, .05));
  flower(k, m, lo + H * .11, w * .1, .036, petals[0], 6);
  const stem = v => m + side * sin(v * 9) * w * .13, y = v => lo + H * (.22 + .78 * v);
  for (let i = 0; i < 6; i++) bar(k, stem(i / 6), y(i / 6), stem((i + 1) / 6), y((i + 1) / 6), .035, .02, LEAF[1]);
  for (let i = 0; i < 11; i++) {
    const v = .07 + i * .087, q = (i % 2 ? 1 : -1) * side, X = stem(v), Y = y(v), u = X + q * w * (.2 + .09 * (i % 3 === 0)), r = w * (i % 3 === 0 ? .15 : .125);
    if (Y > y1 - e - r) break;
    bar(k, X, Y - r * .6, u, Y, .024, .021, LEAF[0]);
    for (const t of [-1, 1]) { const lx = X - q * w * (.2 + .06 * t), ly = Y + t * r * .7; k.poly([[lx - w * .1, ly, .026], [lx, ly - r * .42, .026], [lx + w * .1, ly, .026], [lx, ly + r * .42, .026]], k.v(LEAF[(i + (t > 0)) % 3], .12)); }
    const c = petals[i % petals.length]; flower(k, u, Y, r, .034, k.v(c, .08), 6, i); flower(k, u, Y, r * .55, .04, k.v(c, .05).map(z => min(1, z * 1.5)), 6, i + .5); flower(k, u, Y, r * .2, .045, '#e0b95c', 4);
  }
  for (const [p, q, r, t] of [[x0, a, y0, y1], [b, x1, y0, y1], [a, b, y0, lo], [a, b, y1 - e, y1]]) quad(k, p, q, r, t, .05, k.v(wood, .05));
}
