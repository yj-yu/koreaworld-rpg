// Whether one can walk out of a yard. The land is read in squares of a metre: a barrier (with half a metre beside it) and a building cannot be passed, and whoever
// reaches a road or footpath of the game is out. A yard that is closed on all sides and holds a building gets a gate; where it really is, is ESTIMATED.
import { inPoly, segD } from '../../korea-cells.mjs';

const BLOCK = 64;            // metres of a block of squares
const BODY = .55;            // metres beside a barrier that nobody can walk on
const [HOUSE, BARRIER, ROAD] = [1, 2, 4];
const LARGEST = 6e4;       // square metres after which a place counts as open land
const SIGHT = 120;           // metres
const MOST = 6000;           // blocks kept at once
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const EIGHT = [...AROUND, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const key = (i, j) => i * 1e6 + j;

/** of(i, j): straight parts of the pieces in a block. at(x, z, r): pieces within r metres of a place, which lie in its own block */
export function createPieces(pieces) {
  const blocks = new Map();
  const each = (piece, f) => {
    for (let i = 1; i < piece.points.length; i++) {
      const [[ax, az], [bx, bz]] = [piece.points[i - 1], piece.points[i]];
      for (let a = Math.floor((Math.min(ax, bx) - 1) / BLOCK); a <= Math.floor((Math.max(ax, bx) + 1) / BLOCK); a++) {
        for (let b = Math.floor((Math.min(az, bz) - 1) / BLOCK); b <= Math.floor((Math.max(az, bz) + 1) / BLOCK); b++) f(key(a, b), { piece, ax, az, bx, bz });
      }
    }
  };
  for (const piece of pieces) {
    each(piece, (k, s) => {
      if (!blocks.has(k)) blocks.set(k, []);
      blocks.get(k).push(s);
    });
  }
  const of = (i, j) => blocks.get(key(i, j)) || [];
  return { of, at: (x, z, r) => of(Math.floor(x / BLOCK), Math.floor(z / BLOCK)).filter(s => segD(x, z, s.ax, s.az, s.bx, s.bz) < r).map(s => s.piece) };
}

export function createWalk(around, pieces) {
  const blocks = new Map(); // { land: what is in its squares, yard: number of the yard each belongs to }
  const shut = [false];     // by the number of a yard
  const squares = new Int32Array(2 * LARGEST + 16);

  function read(i, j) {
    const land = new Uint8Array(BLOCK * BLOCK);
    const [x0, z0] = [i * BLOCK, j * BLOCK];
    const fill = (ax, az, bx, bz, r, test, mark) => {
      for (let u = Math.max(0, Math.floor(Math.min(ax, bx) - r - x0)); u < BLOCK && u <= Math.max(ax, bx) + r - x0; u++) {
        for (let v = Math.max(0, Math.floor(Math.min(az, bz) - r - z0)); v < BLOCK && v <= Math.max(az, bz) + r - z0; v++) {
          if (!(land[u * BLOCK + v] & mark) && test(x0 + u + .5, z0 + v + .5)) land[u * BLOCK + v] |= mark;
        }
      }
    };
    const half = BLOCK / 2;
    for (const q of around.near('roads', x0 + half, z0 + half, half)) {
      if (!q.bridge) fill(q.ax, q.az, q.bx, q.bz, q.half, (x, z) => segD(x, z, q.ax, q.az, q.bx, q.bz) < Math.max(.75, q.half), ROAD);
    }
    for (const { P } of around.near('houses', x0 + half, z0 + half, half)) {
      const [xs, zs] = [P.filter((_, n) => n % 2 === 0), P.filter((_, n) => n % 2)];
      fill(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), 0, (x, z) => inPoly(x, z, P), HOUSE);
    }
    for (const s of pieces.of(i, j)) fill(s.ax, s.az, s.bx, s.bz, BODY, (x, z) => segD(x, z, s.ax, s.az, s.bx, s.bz) < BODY, BARRIER);
    return { land, yard: new Uint32Array(BLOCK * BLOCK) };
  }
  // the block and the square in it of a place in whole metres. Asked many million times, so it makes no lists
  let [block, n, lastI, lastJ] = [null, 0, NaN, NaN];
  function find(x, z) {
    const i = Math.floor(x / BLOCK);
    const j = Math.floor(z / BLOCK);
    if (i !== lastI || j !== lastJ) {
      block = blocks.get(key(i, j));
      if (!block) blocks.set(key(i, j), block = read(i, j));
      lastI = i;
      lastJ = j;
    }
    n = (x - i * BLOCK) * BLOCK + z - j * BLOCK;
  }
  const wall = () => block.land[n] & (HOUSE | BARRIER);

  /** Straight on in one of eight directions lies a road or open ground: the quick answer for most places */
  function seesRoad(x, z) {
    for (const [a, b] of EIGHT) {
      for (let i = 1; i < SIGHT; i++) {
        if (a && b && (find(x + a * i, z + b * (i - 1)), wall())) break; // not between two corners
        find(x + a * i, z + b * i);
        if (wall()) break;
        if (block.land[n] & ROAD || (block.yard[n] && !shut[block.yard[n]])) return true;
      }
    }
    return false;
  }

  /** From a free place: null if the way is open or the yard was found before, else
   *  { list: its squares x, z, x, z ..., has(x, z), fenced: whether a barrier is among what closes it } */
  function yardAt(px, pz) {
    const [x, z] = [Math.floor(px), Math.floor(pz)];
    find(x, z);
    if (wall() || block.yard[n]) return null;
    const me = shut.push(true) - 1;
    if (seesRoad(x, z)) {
      shut[me] = false;
      find(x, z);
      block.yard[n] = me;
      return null;
    }
    let fenced = false;
    let count = 0;
    const take = (u, v) => {
      block.yard[n] = me;
      squares[count++] = u;
      squares[count++] = v;
    };
    find(x, z);
    take(x, z);
    for (let q = 0; q < count && shut[me]; q += 2) {
      find(squares[q], squares[q + 1]);
      if (block.land[n] & ROAD || count > 2 * LARGEST) shut[me] = false;
      for (let side = 0; side < 4; side++) {
        const u = squares[q] + AROUND[side][0];
        const v = squares[q + 1] + AROUND[side][1];
        find(u, v);
        if (block.land[n] & BARRIER) fenced = true;
        if (wall() || block.yard[n] === me) continue;
        if (block.yard[n]) {
          shut[me] = false; // a part of open land that was looked at before
          break;
        }
        take(u, v);
      }
    }
    const has = (u, v) => (find(Math.floor(u), Math.floor(v)), block.yard[n] === me);
    return shut[me] ? { list: squares.slice(0, count), has, fenced } : null;
  }

  return {
    yardAt,
    /** Free ground, shut or not */
    free: (x, z) => (find(Math.floor(x), Math.floor(z)), !wall()),
    shut: (x, z) => (find(Math.floor(x), Math.floor(z)), shut[block.yard[n]]),
    /** Between two questions: forgets the blocks when they are many */
    rest() {
      if (blocks.size < MOST) return;
      blocks.clear();
      lastI = NaN;
    },
  };
}

/** Free squares beside the walls of a house */
function* besideHouse({ P }) {
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const l = Math.hypot(P[i] - P[j], P[i + 1] - P[j + 1]);
    if (l < .5) continue;
    const [ux, uz] = [(P[i] - P[j]) / l, (P[i + 1] - P[j + 1]) / l];
    for (let t = .5; t < l; t++) for (const e of [-1.2, 1.2]) yield [P[j] + ux * t - uz * e, P[j + 1] + uz * t + ux * e];
  }
}

/** Houses that cannot be left, one for each shut yard that a barrier closes, not only other houses: [{ house, yard, piece }] */
export function* shutHouses(pieces, walk, around) {
  for (const piece of pieces) {
    walk.rest();
    const yards = [];
    const look = (x, z) => {
      const yard = walk.yardAt(x, z);
      if (yard) yards.push(yard);
    };
    for (let i = 1; i < piece.points.length; i++) {
      const [[ax, az], [bx, bz]] = [piece.points[i - 1], piece.points[i]];
      const l = Math.hypot(bx - ax, bz - az) || 1;
      for (const e of [-1.5, 1.5]) look((ax + bx) / 2 - (bz - az) / l * e, (az + bz) / 2 + (bx - ax) / l * e);
    }
    for (const yard of yards) { // grows while it is gone through: a house may stand between two yards
      if (!yard.fenced) continue;
      const houses = new Set();
      for (let n = 0; n < yard.list.length; n += 2) for (const h of around.at(yard.list[n], yard.list[n + 1]).houses) houses.add(h);
      for (const house of houses) {
        let [mine, out] = [false, false];
        for (const [x, z] of besideHouse(house)) {
          if (yard.has(x, z)) mine = true;
          else if (walk.free(x, z)) {
            look(x, z);
            if (!walk.shut(x, z)) out = true;
          }
        }
        if (mine && !out) {
          yield { house, yard, piece };
          break;
        }
      }
    }
  }
}
