// Follows the line between sand and open sea along the edges of the land cover cells, from the place of a beach outwards to both ends of its sand.
import { CELL, SAND, SEA, classOf } from './cover.mjs';

// The four sides of a cell as [neighbour, start corner, end corner]. Walked from start to end the cell itself, the land, is on the left (x east, z south).
const SIDES = [
  { to: [0, -1], from: [1, 0], end: [0, 0] },
  { to: [-1, 0], from: [0, 0], end: [0, 1] },
  { to: [0, 1], from: [0, 1], end: [1, 1] },
  { to: [1, 0], from: [1, 1], end: [1, 0] },
];
const BARE = 1; // cells in a row without sand beside them that do not end a beach: a stream, a group of rocks
const STEP = 20;

const isSea = (i, j) => classOf(i, j) === SEA;
/** The shore edges that begin (or end) at a corner */
function edgesAt(ci, cj, key) {
  const out = [];
  for (const s of SIDES) {
    const i = ci - s[key][0];
    const j = cj - s[key][1];
    if (!isSea(i, j) && isSea(i + s.to[0], j + s.to[1])) out.push({ i, j, s });
  }
  return out;
}
function sandy({ i, j }) {
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (classOf(i + a, j + b) === SAND) return true;
  return false;
}
const middle = ({ i, j, s }) => [(i + (s.from[0] + s.end[0]) / 2) * CELL, (j + (s.from[1] + s.end[1]) / 2) * CELL];

/** The shore edge with sand nearest to a point, or null */
export function nearestShore(x, z, reach) {
  const n = Math.ceil(reach / CELL);
  const ci = Math.floor(x / CELL);
  const cj = Math.floor(z / CELL);
  let best = null;
  let far = reach;
  for (let j = cj - n; j <= cj + n; j++) {
    for (let i = ci - n; i <= ci + n; i++) {
      if (classOf(i, j) !== SAND) continue;
      for (const s of SIDES) {
        if (!isSea(i + s.to[0], j + s.to[1])) continue;
        const [a, b] = middle({ i, j, s });
        const d = Math.hypot(a - x, b - z);
        if (d < far) [far, best] = [d, { i, j, s }];
      }
    }
  }
  return best;
}

/** Edges from a first one onwards (dir 1) or backwards (-1) while there is sand. keep(x, z): whether a place still belongs to this beach */
function walk(first, dir, most, keep) {
  const out = [];
  const seen = new Set([[first.i, first.j, SIDES.indexOf(first.s)].join()]);
  let at = first;
  let bare = 0;
  while (out.length < most / CELL) {
    const corner = dir > 0 ? at.s.end : at.s.from;
    const next = edgesAt(at.i + corner[0], at.j + corner[1], dir > 0 ? 'from' : 'end').find(e => !seen.has([e.i, e.j, SIDES.indexOf(e.s)].join()));
    if (!next || !keep(...middle(next))) break;
    bare = sandy(next) ? 0 : bare + 1;
    if (bare > BARE) break;
    seen.add([next.i, next.j, SIDES.indexOf(next.s)].join());
    out.push(next);
    at = next;
  }
  return bare ? out.slice(0, -bare) : out;
}

const lengthOf = L => L.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0), 0);

/** The stairs of the cells made smooth, with a point every STEP metres */
export function smooth(points) {
  let L = points;
  for (let k = 0; k < 6; k++) L = L.map((p, i) => (i && i < L.length - 1 ? [0, 1].map(a => (L[i - 1][a] + 2 * p[a] + L[i + 1][a]) / 4) : p));
  const total = lengthOf(L);
  const n = Math.max(1, Math.round(total / STEP));
  const out = [];
  let i = 0;
  let done = 0;
  for (let k = 0; k <= n; k++) {
    const goal = total * k / n;
    let step = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]);
    while (done + step < goal && i < L.length - 2) {
      done += step;
      i++;
      step = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]);
    }
    const t = step ? Math.min(1, (goal - done) / step) : 0;
    out.push([0, 1].map(a => Math.round(L[i][a] + (L[i + 1][a] - L[i][a]) * t)));
  }
  return out;
}

/** The water line of a beach, sand on the left: { line: [[x, z], ...], off: metres from the given place }, or null. long: documented length */
export function trace(x, z, { reach, long, most, keep }) {
  const first = nearestShore(x, z, reach);
  if (!first) return null;
  const back = walk(first, -1, most, keep).reverse();
  const on = walk(first, 1, most, keep);
  let edges = [...back, first, ...on];
  if (long && edges.length * CELL > long * 1.25) {
    // stairs are longer than the shore they follow, by up to a quarter
    const n = Math.round(long * 1.2 / CELL);
    const start = Math.max(0, Math.min(edges.length - n, back.length - (n >> 1)));
    edges = edges.slice(start, start + n);
  }
  const [a, b] = middle(first);
  return { line: edges.length > 2 ? smooth(edges.map(middle)) : null, off: Math.round(Math.hypot(a - x, b - z)) };
}

/** Metres of sand behind a point of the line, straight inland along (nx, nz), at most 400 */
export function widthAt(x, z, nx, nz) {
  let last = 0;
  for (let d = 10; d <= 400; d += 10) {
    const c = classOf(Math.floor((x + nx * d) / CELL), Math.floor((z + nz * d) / CELL));
    if (c === SAND) last = d;
    else if (d - last > CELL) break;
  }
  return last;
}
