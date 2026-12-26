// Fronts shared by the schools-east group: rows of windows in a tall brick or stone wall, entrances and the parapets above them.
import { addBox, bar, panel, shade, steps } from '../../../lib/honam-kit.mjs';
import { slab } from '../schools-west/parts-walls.mjs';

// Windows of several storeys at the centres U. rows: [[y, h], ...], skip(u, row) leaves one out.
export const storeys = (U, rows, o, skip = () => false) => rows.flatMap(([y, h], r) => U.filter(u => !skip(u, r)).map(u => ({ u, y, h, ...o })));

// Stone sills under openings, a little wider than the opening.
export function sills(b, f, openings, hex, { h = .14, out = .12, lap = .1, d = 0 } = {}) {
  for (const o of openings) slab(b, f, o.u - o.w / 2 - lap, o.u + o.w / 2 + lap, o.y - h, o.y, out, hex, { d });
}

/**
 * Glazed doors in a deep recess of width w and height h round u, the leaves between side lights below a row of top lights.
 * The hole in the wall has to be cut with an opening of kind 'none' or left out of the wall.
 */
export function deepDoor(b, f, u, y0, w, h, { depth = 1.1, wall, frame = 0x2f2a28, leaves = 4, top = .55, glass = 0x46545c, open = 0, floor = 0x9c988e } = {}) {
  const a = u - w / 2, c = u + w / 2, y1 = y0 + h, side = shade(wall, .75), quad = (hex, ...P) => b.pushQuad(0, ...P.map(p => f(...p)), hex);
  quad(side, [a, y0, 0], [a, y0, -depth], [a, y1, -depth], [a, y1, 0]); quad(side, [c, y0, -depth], [c, y0, 0], [c, y1, 0], [c, y1, -depth]);
  quad(shade(wall, .6), [a, y1, -depth], [c, y1, -depth], [c, y1, 0], [a, y1, 0]); quad(floor, [a, y0, 0], [c, y0, 0], [c, y0, -depth], [a, y0, -depth]);
  const W = w / leaves, split = y1 - top, dark = i => open && Math.abs(i - (leaves - 1) / 2) < open;
  for (let i = 0; i < leaves; i++) {
    const p = a + W * i, r = p + W;
    panel(b, f, p + .06, r - .06, y0 + .1, split - .06, -depth + .02, dark(i) ? 0x1d1a18 : glass, dark(i) ? 0 : 2);
    if (!dark(i)) { bar(b, f, p + .06, r - .06, y0, y0 + .45, -depth, -depth + .07, frame); bar(b, f, p + .06, r - .06, y0 + 1.15, y0 + 1.22, -depth, -depth + .08, frame); }
    panel(b, f, p + .06, r - .06, split + .06, y1 - .06, -depth + .02, glass, 2);
  }
  for (let i = 0; i <= leaves; i++) bar(b, f, Math.max(a, a + W * i - .06), Math.min(c, a + W * i + .06), y0, y1, -depth, -depth + .1, frame);
  bar(b, f, a, c, split - .06, split + .06, -depth, -depth + .1, frame); bar(b, f, a, c, y1 - .06, y1, -depth, -depth + .1, frame);
}

// Broad flight of stone steps in front of a door, with the landing that the door stands on.
export function landing(b, u, w, wall, out, y, hex, { n = 3, tread = .36 } = {}) {
  addBox(b, u - w / 2, u + w / 2, -3.2, y, wall - .05, wall + out, hex); steps(b, { u, w, edge: wall + out, y0: 0, y1: y, n, tread, hex, cheek: false });
}

// Coping stones along a wall head, each with its own tone.
export function coping(b, f, u0, u1, y, hex, { h = .16, out = .1, back = -.4, len = 2.4 } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / len)), w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w, c = a + w, tone = shade(hex, .95 + b.rng() * .1);
    slab(b, f, a, c, y, y + h, out, tone, { under: true }); b.pushQuad(0, f(a, y + h, 0), f(c, y + h, 0), f(c, y + h, back), f(a, y + h, back), tone);
    b.pushQuad(0, f(c, y, back), f(a, y, back), f(a, y + h, back), f(c, y + h, back), shade(tone, .8));
  }
}
