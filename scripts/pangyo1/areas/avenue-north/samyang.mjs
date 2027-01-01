// Samyang Discovery Center, Pangyo-ro 295 (2016): 9 storeys. The street front and the east front are a deep white grid with splayed cells
// of one to four windows, its edges bent in long waves; glass on the other two sides and at the west end; a lobby behind round columns.
// South front after a photograph, cell by cell. The east front follows the same picture language, the north and west sides are estimates.
import { edge, groundSpan, rect, fin, GLASS, GLOW } from '../../site.mjs';
import { roof, beds } from '../../../lib/district/offices.mjs';
import { finned, shopfront, columns } from '../../../lib/district/facades.mjs';

const plan = rect(11351.5, 11411.6, 18045, 18095.2), white = rect(11361, 11411.6, 18045, 18095.2);
export const lot = [[11346, 18040], [11416, 18040], [11416, 18101], [11346, 18101]];
const WHITE = 0xdfe2e4, SOFFIT = 0xb7bcc0;
// Cells as column, row from the top, columns wide, rows high. All others are single.
const SOUTH = [[2, 0, 1, 2], [4, 0, 2, 2], [6, 1, 2, 1], [8, 0, 1, 2], [1, 2, 2, 1], [3, 2, 2, 1], [5, 2, 1, 2], [7, 2, 2, 2], [2, 3, 2, 1], [4, 3, 1, 2], [2, 4, 2, 2], [5, 4, 2, 1], [8, 4, 2, 1], [5, 5, 1, 2], [0, 6, 2, 1], [7, 6, 1, 2], [4, 7, 1, 2]];
const EAST = [[0, 2, 2, 1], [3, 0, 2, 2], [5, 0, 2, 1], [2, 3, 2, 1], [4, 2, 1, 2], [5, 3, 2, 1], [0, 4, 1, 1], [3, 4, 2, 1], [0, 6, 2, 1], [4, 5, 1, 2], [2, 6, 1, 2], [6, 5, 1, 2]];

/** One splayed front, s from left to right. `open`: the end without a cheek, where the window runs on to the corner. */
function grid(a, e, { y0, rows, h, top, cols, merged, open, phase }) {
  const w = e.len / cols, line = r => r === 0 ? top : y0 + (rows - r) * h, lo = v => a.up(v), back = -1.7;
  const wave = (s, y) => Math.abs(s - (open === 'left' ? 0 : e.len)) < .1 ? .7 : .35 + .55 * Math.sin(s / 7.4 + phase + y * .11);
  const at = (s, y, o) => e.p(s, lo(y), o), taken = new Set();
  const cell = (c, r, cw, rh) => {
    for (let i = c; i < c + cw; i++) for (let j = r; j < r + rh; j++) taken.add(i + ',' + j);
    const s0 = c * w, s1 = (c + cw) * w, y1 = line(r), yb = line(r + rh), corner = open === 'left' ? c === 0 : c + cw === cols;
    const g0 = s0 + .12, g1 = corner && open === 'right' ? s1 : s1 - w * .4, gt = y1 - (r === 0 ? 2 : h * .4), f = (s, y) => wave(s, y);
    a.b.pushQuad(GLASS, at(g0, yb, back), at(g0, gt, back), at(g1, gt, back), at(g1, yb, back), 0x61807c, [e.dz, 0, -e.dx].map(v => -v));
    if (a.rnd() < .22) e.quad(a.b, g0 + .2, g1 - .2, lo(yb) + .5, lo(gt) - .2, back + .03, 0x7f8a80, GLOW);
    if (rh > 1) e.quad(a.b, g0, g1, lo(yb + h * .72), lo(yb + h * 1.12), back + .04, 0x85a89f);
    a.b.pushQuad(0, at(s0, y1, f(s0, y1)), at(s1, y1, f(s1, y1)), at(g1, gt, back), at(g0, gt, back), SOFFIT, [0, -1, 0]);
    if (!(corner && open === 'right')) a.b.pushQuad(0, at(s1, yb, f(s1, yb)), at(s1, y1, f(s1, y1)), at(g1, gt, back), at(g1, yb, back), WHITE, [-e.dx, 0, -e.dz]);
    a.b.pushQuad(0, at(s0, yb, f(s0, yb)), at(s1, yb, f(s1, yb)), at(g1, yb, back), at(g0, yb, back), 0xc6cacc, [0, 1, 0]);
    // The bright front edges of the grid.
    a.b.pushQuad(0, at(s0, yb - .16, f(s0, yb) + .03), at(s0, yb + .16, f(s0, yb) + .03), at(s1, yb + .16, f(s1, yb) + .03), at(s1, yb - .16, f(s1, yb) + .03), 0xf1f3f4, at(0, 0, 1).map((v, i) => v - at(0, 0, 0)[i]));
    if (c + cw < cols || open === 'left') a.b.pushQuad(0, at(s1 - .14, yb, f(s1, yb) + .02), at(s1 - .14, y1, f(s1, y1) + .02), at(s1 + .14, y1, f(s1, y1) + .02), at(s1 + .14, yb, f(s1, yb) + .02), 0xf1f3f4, at(0, 0, 1).map((v, i) => v - at(0, 0, 0)[i]));
    const n = Math.max(2, Math.round((g1 - g0) / 1.4)); for (let i = 1; i < n; i++) { const s = g0 + (g1 - g0) * i / n; e.quad(a.d, s - .04, s + .04, lo(yb), lo(gt), back + .05, 0x39434a); }
    fin(a.d, e, g0, g1 + .4, lo(gt) - .5, lo(gt) - .42, back, back + .7, 0xdde1e2);
  };
  for (const m of merged) cell(...m);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!taken.has(c + ',' + r)) cell(c, r, 1, 1);
  e.quad(a.b, 0, e.len, lo(top) - .16, lo(top) + .16, .75, 0xf1f3f4);
}
export function build(a) {
  const [low, base] = groundSpan(plan), lo = low - 2, G = 48.4, h = 4.3, y0 = G + 5.6, rows = 9, top = y0 + 8 * h + 3.8, deck = top - .5;
  const [NW, NE, SE, SW] = white, spec = { y0, rows, h, top };
  grid(a, edge(a.at(SW), a.at(SE), -1), { ...spec, cols: 10, merged: SOUTH, open: 'right', phase: 0 });
  grid(a, edge(a.at(SE), a.at(NE), -1), { ...spec, cols: 9, merged: EAST, open: 'left', phase: 2.1 });
  // Glass: the west end with its stair, a strip at the north end and the back.
  const west = rect(11351.9, 11361, 18045.6, 18094.4), wt = y0 + 8 * h + 1.6;
  a.walls(west, (e, i) => { if (i !== 1) finned(a, e, { y0: y0 - .4, floors: 8, h: h + .25, bay: 2.3, band: .3, wall: 0xcfd6d6, dark: 0x55666a, glass: 0x61807c, proud: .1, fins: e.len > 20 }); });
  roof(a, west, wt, { hex: 0xcfd6d6, core: null, h: .6 });
  const n = edge(a.at(NW), a.at(NE), 1); n.quad(a.b, 0, n.len, a.up(y0), a.up(top), -.8, 0x61807c, GLASS); for (let f = 0; f <= 9; f++) fin(a.b, n, 0, n.len, a.up(Math.min(top - .5, y0 + f * h)), a.up(Math.min(top, y0 + f * h + 1.1)), -.8, 0, 0xcfd6d6);
  a.slab(white, deck, 0x9d9c96); a.slab(rect(11366, 11406, 18084, 18090), deck + .05, 0x66794a); a.slab(plan, y0, SOFFIT, { down: true });
  a.walls(rect(11372, 11401, 18061, 18082), e => e.quad(a.b, 0, e.len, a.up(deck), a.up(deck + 3.6), 0, 0xb9c4c4)); a.slab(rect(11372, 11401, 18061, 18082), deck + 3.6, 0x7f979f);
  a.walls(rect(11355, 11406.5, 18047, 18089.5), e => shopfront(a, e, { low: lo, top: y0, bay: 2.8, lit: .8, glow: 0x8f7f5e, wall: SOFFIT }));
  columns(a, [[11352.8, 18093.6], ...[0, 1, 2, 3, 4, 5].map(i => [11362 + i * 9.8, 18093.4]), ...[0, 1, 2, 3].map(i => [11410, 18083 - i * 10.5])], lo, y0, .62, 0xc9cac8);
  beds(a, plan, 2, 4.4, [[.06, .3], [.45, .62], [.7, .93]]);
  a.mass(plan, lo, top, 0xbcc6c8, { roof: wt });
  a.cap(white, wt, deck);
  a.lip(n, deck, top, -.8, 0);
  a.cap(rect(11372, 11401, 18061, 18082), deck, deck + 3.6);
  return { h: top - base };
}
