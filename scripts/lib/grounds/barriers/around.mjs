// What stands and runs round a place, in small squares, so that a bake can ask at every half metre of a line. Seeded from the national tiles
// (scripts/lib/korea-cells.mjs); the squares of far places are forgotten.
import { standing } from '../../country/town-ground.mjs';
import { cellOf, inPoly, railOf, segD } from '../../korea-cells.mjs';

const CELL = 500;
const SQUARE = 20;
const OVER = 1;      // cells a road goes on beyond the cell that lists it (scripts/lib/country/ground.mjs: at most 160 m)
const MOST = 500;    // cells kept at once
const REACH = 8;     // metres round a square that belong to it

const key = (i, j) => i * 1e6 + j;

export function createAround() {
  const squares = new Map();
  const loaded = new Set(); // cells whose neighbours are read too
  const done = new Set();   // cells that are read
  const NONE = [];
  const NOTHING = { houses: NONE, roads: NONE, rails: NONE, spots: NONE };

  function put(what, thing, x0, z0, x1, z1) {
    for (let i = Math.floor((x0 - REACH) / SQUARE); i <= Math.floor((x1 + REACH) / SQUARE); i++) {
      for (let j = Math.floor((z0 - REACH) / SQUARE); j <= Math.floor((z1 + REACH) / SQUARE); j++) {
        const k = key(i, j);
        let s = squares.get(k);
        if (!s) squares.set(k, s = { ...NOTHING });
        if (s[what] === NONE) s[what] = [thing];
        else s[what].push(thing);
      }
    }
  }
  const line = (what, thing, half) => put(what, thing, Math.min(thing.ax, thing.bx) - half, Math.min(thing.az, thing.bz) - half, Math.max(thing.ax, thing.bx) + half, Math.max(thing.az, thing.bz) + half);

  function load(tx, tz) {
    const cell = cellOf(tx, tz);
    cell.b.forEach((P, n) => {
      const [xs, zs] = [P.filter((_, i) => i % 2 === 0), P.filter((_, i) => i % 2)];
      const house = { P, use: cell.bm[n]?.[0] ?? -1, high: cell.bm[n]?.[1] ?? 0, x: xs.reduce((s, v) => s + v, 0) / xs.length, z: zs.reduce((s, v) => s + v, 0) / zs.length };
      put('houses', house, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
    });
    for (const [half, P, c, bridge] of cell.r) {
      for (let i = 0; i + 3 < P.length; i += 2) line('roads', { ax: P[i], az: P[i + 1], bx: P[i + 2], bz: P[i + 3], half, c, bridge }, half);
    }
    for (const [ax, az, bx, bz, state] of railOf(tx, tz)) line('rails', { ax, az, bx, bz, state }, 0);
    for (const [x, z, r] of standing((tx + .5) * CELL, (tz + .5) * CELL, CELL / 2)) {
      if (Math.floor(x / CELL) === tx && Math.floor(z / CELL) === tz) put('spots', { x, z, r }, x - r, z - r, x + r, z + r);
    }
  }

  /** The square at a place: { houses: [{ P, use, high, x, z }], roads, rails, spots: [{ x, z, r }] } within REACH metres of it */
  function at(x, z) {
    const [cx, cz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
    const here = key(cx, cz);
    if (!loaded.has(here)) {
      if (loaded.size > MOST) {
        loaded.clear();
        squares.clear();
        done.clear();
      }
      loaded.add(here);
      for (let i = cx - OVER; i <= cx + OVER; i++) {
        for (let j = cz - OVER; j <= cz + OVER; j++) {
          if (done.has(key(i, j))) continue;
          done.add(key(i, j));
          load(i, j);
        }
      }
    }
    return squares.get(key(Math.floor(x / SQUARE), Math.floor(z / SQUARE))) || NOTHING;
  }
  /** Things of the squares within r metres, each once */
  function near(what, x, z, r) {
    const out = new Set();
    for (let u = x - r; u < x + r + SQUARE; u += SQUARE) for (let v = z - r; v < z + r + SQUARE; v += SQUARE) for (const t of at(u, v)[what]) out.add(t);
    return out;
  }
  return { at, near };
}

export const fromRoad = (q, x, z) => segD(x, z, q.ax, q.az, q.bx, q.bz);

/** { inside, d, along } of the nearest wall of a house: d in metres, along: direction of that wall */
export function fromHouse({ P }, x, z) {
  const best = { inside: inPoly(x, z, P), d: Infinity, along: [1, 0] };
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const d = segD(x, z, P[j], P[j + 1], P[i], P[i + 1]);
    if (d >= best.d) continue;
    const l = Math.hypot(P[i] - P[j], P[i + 1] - P[j + 1]) || 1;
    best.d = d;
    best.along = [(P[i] - P[j]) / l, (P[i + 1] - P[j + 1]) / l];
  }
  return best;
}
