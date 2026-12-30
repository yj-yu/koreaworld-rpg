// The room inside a mapped plot: what of the game stands in it, and rectangles in it that are free. u, v: metres in the frame of the plot (hill/frame.js).
import { around, from2, isClear } from '../playgrounds/place.mjs';

const SQUARE = 16; // metres
const REACH = 4;   // metres round a building or road in which it is looked at
const STEP = .8;   // metres between the places of a rectangle that are looked at
const EVERY = 9;   // last class of road that counts: footpaths too

/** Buildings and lines by squares, so that a look touches only those near by */
function squares({ buildings, lines }) {
  const of = new Map();
  const put = (xs, zs, m, name, value) => {
    for (let i = Math.floor((Math.min(...xs) - m) / SQUARE); i <= Math.floor((Math.max(...xs) + m) / SQUARE); i++) {
      for (let j = Math.floor((Math.min(...zs) - m) / SQUARE); j <= Math.floor((Math.max(...zs) + m) / SQUARE); j++) {
        const k = i + ',' + j;
        if (!of.has(k)) of.set(k, { buildings: [], lines: [] });
        of.get(k)[name].push(value);
      }
    }
  };
  for (const P of buildings) put(P.map(p => p[0]), P.map(p => p[1]), REACH, 'buildings', P);
  for (const l of lines) put([l.a[0], l.b[0]], [l.a[1], l.b[1]], l.half + REACH, 'lines', l);
  return of;
}
const NONE = { buildings: [], lines: [] };

/** inside() of shapes.mjs for one outline that is asked very often: only the sides in the same strip of the land are looked at */
export function insideOf(ring) {
  const strips = new Map();
  ring.forEach((a, i) => {
    const b = ring.at(i - 1);
    for (let k = Math.floor(Math.min(a[1], b[1]) / STEP); k <= Math.floor(Math.max(a[1], b[1]) / STEP); k++) {
      if (!strips.has(k)) strips.set(k, []);
      strips.get(k).push([a, b]);
    }
  });
  return (x, z) => {
    let c = false;
    for (const [[ax, az], [bx, bz]] of strips.get(Math.floor(z / STEP)) || []) if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
    return c;
  };
}

/** Places over a rectangle { u, v, yaw, long, wide } and on its edges, in the frame it lies in */
export function* over({ u = 0, v = 0, yaw = 0, long, wide }, step = STEP) {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const [n, m] = [Math.max(1, Math.ceil(long / step)), Math.max(1, Math.ceil(wide / step))];
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const [a, b] = [(i / n - .5) * long, (j / m - .5) * wide];
      yield [u + c * a + s * b, v - s * a + c * b];
    }
  }
}

const within = (u, v, r, gap) => {
  const [s, c] = [Math.sin(r.yaw || 0), Math.cos(r.yaw || 0)];
  const [du, dv] = [u - r.u, v - r.v];
  return Math.abs(c * du - s * dv) < r.long / 2 + gap && Math.abs(s * du + c * dv) < r.wide / 2 + gap;
};

/**
 * ring: outline of the plot in the world. avoid: outlines that belong to somebody else. drawn(x, z): something of the game is drawn there already.
 * at: { x, z, yaw } its frame
 */
export function createRoom(ring, at, avoid = [], drawn = () => null) {
  const near = around(ring);
  const of = squares({ buildings: [...near.buildings, ...avoid], lines: near.lines });
  const [s, c] = [Math.sin(at.yaw), Math.cos(at.yaw)];
  const world = (u, v) => [at.x + c * u + s * v, at.z - s * u + c * v];
  const local = ([x, z]) => [c * (x - at.x) - s * (z - at.z), s * (x - at.x) + c * (z - at.z)];
  const taken = [];
  const holds = insideOf(ring);
  const roomAt = (u, v, gap) => {
    const [x, z] = world(u, v);
    return holds(x, z) && isClear(of.get(Math.floor(x / SQUARE) + ',' + Math.floor(z / SQUARE)) || NONE, x, z, gap, EVERY) && !drawn(x, z);
  };
  const edgeFar = (u, v, gap) => {
    const [x, z] = world(u, v);
    return ring.every((p, i) => from2(x, z, ring.at(i - 1), p) >= gap * gap);
  };
  return {
    near, world, local, at, taken, ring,
    /** The rectangle lies in the plot, gap metres from all that the game has there, edge metres from the outline, and off what was put there before */
    free(r, gap = .3, edge = 0, apart = .3) {
      const P = [...over(r)];
      if (!P.every(p => roomAt(...p, gap) && (!edge || edgeFar(...p, edge)))) return false;
      const reach = Math.hypot(r.long, r.wide) / 2 + apart;
      const close = taken.filter(t => (t.u - r.u) ** 2 + (t.v - r.v) ** 2 < (reach + Math.hypot(t.long, t.wide) / 2 + apart) ** 2);
      return close.every(t => !P.some(p => within(...p, t, apart)) && ![...over(t, 1.2)].some(p => within(...p, r, apart)));
    },
    take(r) {
      taken.push(r);
      return r;
    },
  };
}
