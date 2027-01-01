// An outline cut into pieces small enough for a site each, without what buildings, roads and footpaths of the game take of it
import { simple } from '../../../bake-grounds-playgrounds.mjs';
import { cut, trim } from '../playgrounds/place.mjs';
import { area, fromSegment } from '../shapes.mjs';

const SPLIT = .8; // a piece that keeps less than this share of itself is tried again in quarters
const TOUCH = .12;

const quarter = (P, [u0, u1, v0, v1]) => [[[u0, 0], [1, 0]], [[u1, 0], [-1, 0]], [[0, v0], [0, 1]], [[0, v1], [0, -1]]].reduce((Q, [p, n]) => (Q.length > 2 ? cut(Q, p, n) : Q), P);

/**
 * local: the outline in the frame of the plot, blocks: { buildings, lines } in the same frame, size: metres of a cell, least: square metres of a piece.
 * Answers [{ P, edges }] with a bit set in edges for every side that lies on the outline
 */
export function cellsOf(local, blocks, { size, least, depth = 2 }) {
  const all = { buildings: blocks.buildings, lines: blocks.lines.map(l => ({ ...l, kind: Math.min(l.kind, 6) })) }; // trim() leaves footpaths alone
  const [us, vs] = [0, 1].map(k => local.map(p => p[k]));
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  const [n, m] = [Math.ceil((u1 - u0) / size), Math.ceil((v1 - v0) / size)];
  const out = [];
  function add(P, box, left) {
    const Q = quarter(P, box);
    const whole = Q.length > 2 ? Math.abs(area(Q)) : 0;
    if (whole < least) return;
    const kept = trim(Q, all);
    const share = kept ? Math.abs(area(kept)) / whole : 0;
    if (share < SPLIT && left) {
      const [a, b, c, d] = box;
      const [p, q] = [(a + b) / 2, (c + d) / 2];
      for (const part of [[a, p, c, q], [p, b, c, q], [a, p, q, d], [p, b, q, d]]) add(Q, part, left - 1);
      return;
    }
    const R = kept && simple(kept.map(p => p.map(v => Math.round(v * 10) / 10)), .08);
    if (!R || R.length < 3 || Math.abs(area(R)) < least) return;
    const on = p => local.some((a, i) => fromSegment(...p, a, local[(i + 1) % local.length]) < TOUCH);
    const edges = R.reduce((bits, a, i) => {
      const b = R[(i + 1) % R.length];
      return on(a) && on(b) && on([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) ? bits + 2 ** i : bits;
    }, 0);
    out.push({ P: R, edges });
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) add(local, [u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n, v0 + (v1 - v0) * j / m, v0 + (v1 - v0) * (j + 1) / m], depth);
  }
  return out;
}
