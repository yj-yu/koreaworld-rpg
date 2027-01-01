// Doors, windows, plastered bays, signboards and pillar boards of the halls. Local frame of a bay: x along the wall,
// +z out of it, the wall face at z 0. Colours come from the palette of the hall (see parts-hall.mjs).
import { LIT, WALL } from '../../../lib/modern-kit.mjs';

const { abs, max, min, round, sin, cos } = Math;
export const quad = (k, x0, x1, y0, y1, z, hex, bucket = WALL) => k.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], hex, bucket);
// Thin bar between two points of a wall plane.
export function bar(k, ax, ay, bx, by, w, z, hex) {
  const L = Math.hypot(bx - ax, by - ay) || 1, u = -(by - ay) / L * w / 2, v = (bx - ax) / L * w / 2;
  k.poly([[ax - u, ay - v, z], [bx - u, by - v, z], [bx + u, by + v, z], [ax + u, ay + v, z]], hex);
}

// Lattice of a door leaf. 'slat' upright bars with three groups of cross bars, 'grid' square, 'diag' at 45 degrees,
// 'flower' the diagonal one with a blossom on every second crossing.
function lattice(k, x0, x1, y0, y1, z, kind, hex, step = .17) {
  const w = x1 - x0, h = y1 - y0, t = .024;
  if (kind === 'slat' || kind === 'grid') {
    const n = max(3, round(w / (kind === 'grid' ? step : step * .75)));
    for (let i = 1; i < n; i++) quad(k, x0 + w * i / n - t / 2, x0 + w * i / n + t / 2, y0, y1, z, hex);
    const m = max(3, round(h / step)), rows = kind === 'grid' ? Array.from({ length: m - 1 }, (_, i) => (i + 1) / m) : [.05, .11, .17, .44, .5, .56, .83, .89, .95];
    for (const v of rows) quad(k, x0, x1, y0 + h * v - t / 2, y0 + h * v + t / 2, z + .004, hex);
    return;
  }
  const s = step * 1.35;
  for (let c = s / 2; c < w + h; c += s) {
    const a = max(0, c - h), e = min(w, c);
    bar(k, x0 + a, y0 + c - a, x0 + e, y0 + c - e, t, z, hex); bar(k, x1 - e, y0 + c - e, x1 - a, y0 + c - a, t, z + .004, hex);
  }
  if (kind === 'flower') for (let v = s; v < h - .05; v += s) for (let u = s / 2; u < w; u += s) {
    const x = x0 + u, y = y0 + v, r = .045; k.poly([[x - r, y, z + .012], [x, y - r, z + .012], [x + r, y, z + .012], [x, y + r, z + .012]], k.v('#b8543f', .2));
  }
}

// One leaf in x 0..w, both faces, turned round its left edge by the caller. back is what shows when it stands open.
function leaf(k, w, y0, y1, p, { lattice: kind = 'grid', foot = .24, lit = false, thick = .05, back = p.paper, step } = {}) {
  const f = .065, s = y0 + (y1 - y0) * foot, q = (a, c, d, e, z, h, b) => quad(k, a, c, d, e, z, h, b);
  q(0, w, y0, y1, 0, lit ? '#d9b878' : p.paper, lit ? LIT : WALL);
  if (foot) { q(f, w - f, y0 + f, s - f / 2, .012, p.panel); q(w * .3, w * .7, y0 + (s - y0) * .35, y0 + (s - y0) * .68, .02, p.motif); }
  lattice(k, f, w - f, s + f / 2, y1 - f, .014, kind, p.lattice, step);
  for (const [a, c, d, e] of [[0, f, y0, y1], [w - f, w, y0, y1], [f, w - f, y0, y0 + f], [f, w - f, y1 - f, y1], ...(foot ? [[f, w - f, s - f / 2, s + f / 2]] : [])]) q(a, c, d, e, .03, p.door);
  if (back) { k.poly([[w, y0, -thick], [0, y0, -thick], [0, y1, -thick], [w, y1, -thick]], back); k.poly([[w, y0, .03], [w, y0, -thick], [w, y1, -thick], [w, y1, .03]], p.door); }
}

/**
 * Fill one bay of width w between y0 and y1.
 * spec: { t: 'door' | 'window' | 'wall' | 'open', draw(k, w, y0, y1, p) for anything else, leaves, lattice, open: [leaf numbers standing open], lit, sill, rails: [shares], colour, step: lattice spacing }
 */
export function bay(k, w, y0, y1, p, spec) {
  const x = w / 2, { t, leaves = 4, lattice: kind = 'grid', open = [], lit = [], sill = 0, rails = [.36], foot, head = .16, swing = 1.75 } = spec;
  if (t === 'open') return;
  if (spec.draw) return spec.draw(k, w, y0, y1, p);
  k.box(-x, x, y0, y0 + .2, -.09, .11, p.beam, { skip: 'newb' });
  if (t === 'wall') {
    quad(k, -x, x, y0 + .2, y1, 0, spec.colour ?? p.plaster);
    for (const v of rails) k.box(-x, x, y0 + (y1 - y0) * v - .08, y0 + (y1 - y0) * v + .08, 0, .07, p.beam, { skip: 'new' });
    for (const v of spec.posts ?? []) k.box(x * v - .07, x * v + .07, y0 + .2, y1, 0, .055, p.beam, { skip: 'ntb' });
    return;
  }
  const a = y0 + .2 + sill, top = y1 - (y1 - y0) * head;
  if (sill) { quad(k, -x, x, y0 + .2, a, 0, p.plaster); k.box(-x, x, a - .1, a, 0, .09, p.beam, { skip: 'new' }); }
  quad(k, -x, x, top, y1, 0, p.transom); k.box(-x, x, top, top + .11, 0, .1, p.beam, { skip: 'new' });
  for (const s of [-1, 1]) k.box(min(s * x, s * (x - .1)), max(s * x, s * (x - .1)), a, top, 0, .09, p.beam, { skip: 'ntb' });
  const W = w - .2, l = W / leaves, dark = '#1d1814';
  for (let i = 0; i < leaves; i++) {
    const u = -W / 2 + i * l, o = { lattice: kind, foot: foot ?? (sill ? 0 : .24), lit: lit.includes(i), step: spec.step };
    if (!open.includes(i)) { leaf(k.at(u, .015), l - .015, a, top, p, { ...o, back: null }); continue; }
    // An open leaf stands out from the wall on its own hinge, the dark room behind it.
    quad(k, u, u + l, a, top, -.02, dark); quad(k, u + l * .2, u + l * .8, a + .7, a + 1.15, -.01, '#a9762f', LIT);
    const left = i < leaves / 2, f = left ? k.at(u, .05, -swing) : k.at(u + l, .05, Math.PI + swing);
    if (left) leaf(f, l - .02, a, top, p, o); else leaf(f, l - .02, a, top, p, o);
  }
}

// Strokes that read as brushed characters from a distance. They copy no real text.
export function strokes(k, n, x, y, z, size, hex, { down = false, weight = .1 } = {}) {
  for (let i = 0; i < n; i++) {
    const cx = down ? x : x + (i - (n - 1) / 2) * size * 1.18, cy = down ? y - i * size * 1.2 : y, s = size / 2, r = () => (k.rng() - .5) * size * .16;
    const b = (a, c, d, e) => bar(k, cx + a * s, cy + c * s, cx + d * s, cy + e * s, size * weight, z + k.rng() * .004, hex);
    b(-.8, .5 + r(), .8, .6); b(-.08 + r(), .95, -.1, -.1); b(-.1, .2, -.85, -.85); b(.05, .2, .85, -.8 + r()); if (!down) { b(-.62, -.02 + r(), .66, .06); if (i % 2 === 0) b(-.5, -.45, .5, -.42); }
  }
}
// Framed board under the eaves, leaning out at the top. lean in radians.
export function signboard(k, y, z, w, h, { bg = '#25211d', ink = '#e3ddce', rim = '#6d3a2c', lean = .3, n = 3 } = {}) {
  const c = cos(lean), s = sin(lean), g = Object.create(k);
  g.w = q => k.w([q[0], y + q[1] * c - q[2] * s, z + q[1] * s + q[2] * c]);
  g.box(-w / 2, w / 2, 0, h, -.05, .02, rim, { skip: '' }); quad(g, -w / 2 + .08, w / 2 - .08, .08, h - .08, .032, bg);
  strokes(g, n, 0, h / 2, .044, min(h * .62, (w - .3) / n / 1.2), ink, { weight: .14 });
}
// Pillar board with a vertical line of strokes.
export function pillarBoard(k, x, y0, y1, z, { bg = '#ece7da', ink = '#26221f', w = .26, n = 7 } = {}) {
  k.box(x - w / 2, x + w / 2, y0, y1, z - .04, z, bg, { skip: 'n', amt: .02 });
  strokes(k, n, x, y1 - (y1 - y0) / n * .55, z + .012, min(w * .72, (y1 - y0) / n / 1.25), ink, { down: true, weight: .15 });
}
// Two board leaves of a gate, folded inwards. open in radians.
export function gateLeaves(k, w, y0, y1, hex, open = 1.3) {
  for (const s of [-1, 1]) {
    const f = k.at(s * w / 2, -.05, s < 0 ? open : Math.PI - open), l = w / 2 - .03;
    f.box(0, l, y0, y1, -.035, .035, hex, { skip: 'b' });
    for (const v of [.2, .8]) f.box(.04, l - .04, y0 + (y1 - y0) * v - .06, y0 + (y1 - y0) * v + .06, -.07, .07, hex, { skip: 'be', low: .7 });
  }
}
