// Boarded timber walls and glazed sashes of Japanese style houses. Every part lies in the plane z 0 of its Kit frame, facing +z.
import { range } from './parts-site.mjs';

const { max, min, round, ceil } = Math;
export const TARRED = ['#3b332c', '#453a31', '#322b26', '#4e4238', '#2c2723'];

// Overlapping weatherboards from y0 to y1, x0 to x1. span(y) narrows the row (gables), holes [x0, x1, y0, y1] stay open.
export function weatherboards(k, x0, x1, y0, y1, { row = .24, tones = TARRED, holes = [], span = () => [x0, x1], board = 2.6 } = {}) {
  const n = max(1, round((y1 - y0) / row)), h = (y1 - y0) / n;
  for (let r = 0; r < n; r++) {
    const y = y0 + r * h, [a, c] = span(y + h), cuts = holes.filter(o => o[3] > y + h * .5 && o[2] < y + h * .5).sort((p, q) => p[0] - q[0]);
    let from = a; const runs = [];
    for (const o of cuts) { if (o[0] > from) runs.push([from, min(o[0], c)]); from = max(from, o[1]); }
    if (from < c) runs.push([from, c]);
    for (const [u, v] of runs) {
      const m = ceil((v - u) / board - .01), w = (v - u) / m;
      for (let i = 0; i < m; i++) { const p = u + i * w, q = p + w - .012, t = k.v(tones[k.rng() * tones.length | 0], .14); k.poly([[p, y, .05], [q, y, .05], [q, y + h, .012], [p, y + h, .012]], t); }
      k.poly([[u, y, 0], [v, y, 0], [v, y, .05], [u, y, .05]].reverse(), '#17130f');
    }
  }
}
// Upright boards with cover strips under a top line high(x).
export function uprightBoards(k, x0, x1, y0, high, { width = .3, tones = TARRED, holes = [], strips = true } = {}) {
  const n = round((x1 - x0) / width), w = (x1 - x0) / n;
  range(n, i => {
    const a = x0 + i * w, c = a + w, m = (a + c) / 2, t = k.v(tones[k.rng() * tones.length | 0], .14), o = holes.find(q => m > q[0] && m < q[1]);
    const piece = (lo, ha, hc) => max(ha, hc) - lo > .03 && k.poly([[a, lo, 0], [c, lo, 0], [c, hc, 0], [a, ha, 0]], t);
    if (!o) piece(y0, high(a), high(c)); else { if (o[2] > y0) piece(y0, o[2], o[2]); piece(o[3], high(a), high(c)); }
    if (strips && !o && i) k.box(a - .025, a + .025, y0, min(high(a), high(a - .02)), 0, .025, t, { skip: 'nbt' });
  });
}
// Window or glazed sliding doors in a wall opening: panes, white bars, frame that stands proud. leaves across, grid [columns, rows] a leaf.
export function sash(k, x0, x1, y0, y1, { leaves = 2, grid = [3, 3], bar = '#dcdbd3', frame = '#5a4a3c', lit = false, glass = '#46535a', panel = 0, deep = .1 } = {}) {
  const Y = y0 + (y1 - y0) * panel, w = (x1 - x0) / leaves, z = .02, q = (a, c, b, d, e, hex, bk = 0) => k.poly([[a, b, e], [c, b, e], [c, d, e], [a, d, e]], hex, bk);
  q(x0, x1, Y, y1, z, lit ? '#8f8a78' : glass, lit ? 2 : 1); if (panel) q(x0, x1, y0, Y, z + .015, bar);
  range(leaves, i => {
    const a = x0 + i * w, c = a + w, e = z + .02 + (i % 2) * .015;
    for (const x of [a + .035, c - .035]) q(x - .035, x + .035, y0, y1, e, bar); for (const y of [Y + .035, y1 - .035]) q(a, c, y - .035, y + .035, e, bar);
    range(grid[0] - 1, j => { const x = a + w * (j + 1) / grid[0]; q(x - .014, x + .014, Y, y1, e - .004, bar); });
    range(grid[1] - 1, j => { const y = Y + (y1 - Y) * (j + 1) / grid[1]; q(a, c, y - .014, y + .014, e - .004, bar); });
  });
  for (const x of [x0 - .05, x1 + .05]) k.box(x - .05, x + .05, y0 - .05, y1 + .05, -.02, deep, frame, { skip: 'nb' });
  k.box(x0 - .16, x1 + .16, y1, y1 + .1, -.02, deep + .04, frame, { skip: 'n' }); k.box(x0 - .16, x1 + .16, y0 - .1, y0, -.02, deep + .06, frame, { skip: 'n' });
}
// Board leaf that covers a window or a door, with two battens.
export function leaf(k, x0, x1, y0, y1, hex, { z = .06, n = 4 } = {}) {
  range(n, i => { const w = (x1 - x0) / n, a = x0 + i * w; k.box(a, a + w - .012, y0, y1, 0, z, k.v(hex, .1), { skip: 'nb' }); });
  for (const f of [.18, .8]) { const y = y0 + (y1 - y0) * f; k.box(x0, x1, y - .05, y + .05, z, z + .03, k.v(hex, .1).map(v => v * .8), { skip: 'n' }); }
}
