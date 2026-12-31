// The surveyed decks of one place: which ones a chunk needs (page), and which one a drawn road is (worker).
import { REACH } from './level.js';
export { TILE, tileOf, encodeDecks, decodeDecks } from './codec.js';
export { REACH, levelDeck, shiftAt } from './level.js';
const { hypot, floor, max, min, abs } = Math;
const CHUNK = 500, ON = 1.2;
const PAST = 240; // a chunk owns whole road records, and the longest reaches this far over its edge (tests/regional-decks.mjs)

// Pack signed country cells into exact integers. Out-of-range and
// fractional queries must not alias a real cell.
const cellKey = (x, z) => Number.isInteger(x) && Number.isInteger(z) &&
  x >= -8192 && x < 8192 && z >= -8192 && z < 8192 ? x * 16384 + z : x + ',' + z;

// Page: decks by the chunks they run through, anchors by 500 m cell.
export function deckIndex({ decks, anchors }) {
  const D = new Map(), A = new Map();
  const push = (m, k, v) => {
    const list = m.get(k);
    if (!list) m.set(k, [v]);
    else if (list[list.length - 1] !== v) list.push(v);
  };
  for (const d of decks) {
    let left, right, top, bottom;
    for (let i = 1; i < d.Q.length; i++) {
      const [ax, az] = d.Q[i - 1], [bx, bz] = d.Q[i], n = max(1, Math.ceil(hypot(bx - ax, bz - az) / 60));
      for (let k = 0; k <= n; k++) {
        const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
        const x0 = floor((x - PAST) / CHUNK), x1 = floor((x + PAST) / CHUNK);
        const z0 = floor((z - PAST) / CHUNK), z1 = floor((z + PAST) / CHUNK);
        // Consecutive samples of the same deck often cover the same cells.
        if (x0 === left && x1 === right && z0 === top && z1 === bottom) continue;
        left = x0; right = x1; top = z0; bottom = z1;
        for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) push(D, cellKey(a, b), d);
      }
    }
  }
  for (const a of anchors) push(A, cellKey(floor(a[0] / CHUNK), floor(a[1] / CHUNK)), a);
  return { decks: (tx, tz) => D.get(cellKey(tx, tz)) || [], anchors: (tx, tz) => A.get(cellKey(tx, tz)) || [] };
}

// What travels to the worker with one chunk: its decks and the anchors within reach of them.
function anchorBounds(decks) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const d of decks) for (const [x, z] of d.Q) { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); }
  return [x0 - REACH, z0 - REACH, x1 + REACH, z1 + REACH];
}

export function handOver(decks, anchors) {
  if (!decks.length) return null;
  const [west, north, east, south] = anchorBounds(decks);
  const near = anchors.filter(([x, z]) => x > west && x < east && z > north && z < south);
  return near.length ? { decks, anchors: near } : null;
}

// Preserve the original cell and tile order: equal distance anchors depend
// on that order. Intersect the survey reach with the old chunk window.
export function handoffWindow(decks, tiles, tx, tz, radius) {
  if (!decks.length) return null;
  const [west, north, east, south] = anchorBounds(decks);
  const right = min(tx + radius, floor(east / CHUNK));
  const bottom = min(tz + radius, floor(south / CHUNK));
  const near = [];
  for (let x = max(tx - radius, floor(west / CHUNK)); x <= right; x++) {
    for (let z = max(tz - radius, floor(north / CHUNK)); z <= bottom; z++) {
      for (const tile of tiles) {
        for (const p of tile.anchors(x, z)) {
          if (p[0] > west && p[0] < east && p[1] > north && p[1] < south) near.push(p);
        }
      }
    }
  }
  return near.length ? { decks, anchors: near } : null;
}

// Worker: the surveyed deck a drawn line follows, with survey(x, z) and which ends come to the ground. A line cut short at a
// tunnel or a tile still lies on its deck, but an end that is not the deck's own is no landing.
export function findDeck(decks, P) {
  const A = P[0], B = P.at(-1), M = P[P.length >> 1];
  for (const d of decks) {
    const on = q => place(d.Q, q[0], q[1]);
    if (!d.box) { d.box = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, z] of d.Q) { d.box = [min(d.box[0], x), min(d.box[1], z), max(d.box[2], x), max(d.box[3], z)]; } }
    if (A[0] < d.box[0] - ON || A[0] > d.box[2] + ON || A[1] < d.box[1] - ON || A[1] > d.box[3] + ON) continue;
    if (on(A)[1] > ON || on(B)[1] > ON || on(M)[1] > ON) continue;
    const end = q => [d.Q[0], d.Q.at(-1)].findIndex(e => abs(e[0] - q[0]) < 1.5 && abs(e[1] - q[1]) < 1.5);
    return { land: [A, B].map(q => { const e = end(q); return e >= 0 && d.land[e]; }), survey: (x, z) => { const [y, off] = place(d.Q, x, z); return off < 3 ? y : null; } };
  }
  return null;
}
function place(Q, x, z) {
  let best = Infinity, y = 0;
  for (let i = 1; i < Q.length; i++) {
    const a = Q[i - 1], b = Q[i], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, t = l ? max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)) : 0, d = hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < best) { best = d; y = a[2] + (b[2] - a[2]) * t; }
  }
  return [y, best];
}
