// Rows of like windows and doors on a pierced wall. Outlines and walls come from ../churches-east/parts-walls.mjs.
import { box, fill, pierce, surround } from '../churches-east/parts-walls.mjs';
import { glaze, leaves, louvres, sill } from '../churches-east/parts-openings.mjs';

const { abs, max, min } = Math;
const span = P => { const u = P.map(p => p[0]), y = P.map(p => p[1]); return [min(...u), max(...u), min(...y), max(...y)]; };
const round = P => abs(P[0][1] - P[1][1]) > 1e-3; // a disc has no level foot

/**
 * Dress openings that a wall already has: surround tw wide standing td out, glass with bars, a sill.
 * flat leaves out the edges of a surround that hardly stands out. lit = every how manieth window glows at night, 0 for none. kind 'louvre' puts slats instead of glass.
 */
export function dress(f, holes, { trim = '#f2f1ec', tw = .16, td = .06, frame = '#5a4232', glass = '#36434a', warm = '#8a6f4a', nv = 2, nh = 4, d = .22, lit = 2, sillHex = trim, sillW = .3, sillOut = .12, kind = 'glass', slat = '#5d646a', step = .24, edge = .06, bar = .05, flat = false } = {}) {
  holes.forEach((P, i) => {
    const eye = round(P), [a, b, y] = span(P);
    if (tw) surround(f, P, tw, td, trim, { closed: eye, flat });
    if (kind === 'louvre') louvres(f, P, { hex: slat, d: d + .08, step });
    else { const on = lit > 0 && i % lit === 0; glaze(f, P, { frame, glass: on ? warm : glass, nv, nh, d, lit: on, edge: eye ? 0 : edge, bar }); }
    if (sillHex && !eye) sill(f, (a + b) / 2, y, b - a + sillW, sillHex, { out: sillOut });
  });
}
/** Wall P with openings dressed in one go. */
export function wall(f, P, holes, hex, { t = .3, ...o } = {}) { pierce(f, P, holes, hex, { t }); dress(f, holes, o); }

/** Door in an arched opening H: leaves up to h, above them the arch head as glass or board. */
export function archDoor(f, H, h, { d = .35, hex = '#6d4a35', n = 2, panels, head = '#3b4a52', headLit = false, spokes = 3, rail = hex, trim = null, tw = .2, td = .07 } = {}) {
  const [a, b, y, top] = span(H), u = (a + b) / 2;
  if (trim) surround(f, H, tw, td, trim);
  fill(f, H, -d - .03, head, headLit ? 2 : 1); leaves(f, u, y, b - a, h, { d, n, hex, ...(panels && { panels }) });
  f.box(a, b, y + h, y + h + .12, -d, -d + .1, rail, { skip: 'nb' });
  for (let i = 1; i <= spokes; i++) { const x = a + (b - a) * i / (spokes + 1), k = 1 - abs(2 * i / (spokes + 1) - 1), s = top - (y + h), v = y + h + .1 + s * (.5 + .4 * k); f.poly([[x - .03, y + h + .1, -d + .02], [x + .03, y + h + .1, -d + .02], [x + .03, v - .1, -d + .02], [x - .03, v - .1, -d + .02]], rail); }
}
/** Sash window in a flat opening with a slab lintel. */
export const sash = (f, list, o = {}) => dress(f, list.map(([u, y, w, h]) => box(u, y, w, h)), { nv: 2, nh: 2, ...o });
