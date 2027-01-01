// The buildings, roads and rails of the game round one pitch, so that its many points are not each looked up in whole cells. Same rules as ../clear.mjs.
import { cellOf, inPoly, railOf, segD } from '../../korea-cells.mjs';

const CELL = 500;
const SCHOOL = 4; // kind of building in the tiles of the game
const ROADS = 6;  // classes above are footpaths
const RAIL = 2.5;

function* cells(x, z, r, of) {
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) yield of(i, j);
}

const touches = (P, x, z, r) => {
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 2) {
    x0 = Math.min(x0, P[i]);
    x1 = Math.max(x1, P[i]);
    z0 = Math.min(z0, P[i + 1]);
    z1 = Math.max(z1, P[i + 1]);
  }
  return x1 > x - r && x0 < x + r && z1 > z - r && z0 < z + r;
};

const edgeOf = (x, z, P) => {
  let d = Infinity;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = Math.min(d, segD(x, z, P[j], P[j + 1], P[i], P[i + 1]));
  return d;
};

/** blocked(x, z): something of the game is there. models: circles { x, z, r } kept by models of whole places */
export function round(x, z, r, models = []) {
  const built = [];
  const ways = [];
  for (const c of cells(x, z, r + 60, cellOf)) for (const P of c.b) if (touches(P, x, z, r + 1)) built.push(P);
  for (const c of cells(x, z, r + 40, cellOf)) {
    for (const [half, P, kind, bridge] of c.r) {
      if (bridge || kind > ROADS) continue;
      for (let i = 0; i + 3 < P.length; i += 2) if (segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]) < half + r + 1) ways.push([half, P[i], P[i + 1], P[i + 2], P[i + 3]]);
    }
  }
  for (const lines of cells(x, z, r + 20, railOf)) for (const [ax, az, bx, bz] of lines) if (segD(x, z, ax, az, bx, bz) < RAIL + r + 1) ways.push([RAIL, ax, az, bx, bz]);
  const circles = models.filter(c => Math.hypot(c.x - x, c.z - z) < c.r + r);
  return {
    built,
    /** Corners of buildings, for what is thinner than the steps of a grid */
    corners: built.flatMap(P => Array.from({ length: P.length / 2 }, (_, i) => [P[2 * i], P[2 * i + 1]])),
    blocked: (a, b, gap = .6) => built.some(P => inPoly(a, b, P) || edgeOf(a, b, P) < gap) || ways.some(([half, ...s]) => segD(a, b, ...s) < half + gap) || circles.some(c => Math.hypot(c.x - a, c.z - b) < c.r),
  };
}

/** Metres from the edge of a circle to the nearest long building of a school, up to 80 */
export function schoolBy(x, z, r) {
  let best = 80;
  for (const c of cells(x, z, r + 80, cellOf)) {
    c.b.forEach((P, i) => {
      if (c.bm[i]?.[0] !== SCHOOL || Math.hypot(P[4] - P[0], P[5] - P[1]) < 25 || !touches(P, x, z, r + 80)) return;
      best = Math.min(best, edgeOf(x, z, P) - r);
    });
  }
  return best;
}
