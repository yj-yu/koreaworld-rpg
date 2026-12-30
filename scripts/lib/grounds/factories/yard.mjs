// The ground of one part of an industrial district as squares of 1 m: what stands there, where a lorry gets to from the road, and what is kept open for it.
//   A lorry needs a lane of 6 m (LANE of public/grounds/factories/real.js). It comes from the roads of the game, and only over ground that is 3 m from everything
//   that stands. Whatever is put down keeps a lane of that width before its front, and nothing is put on a lane later.
import { LANE } from '../../../../public/grounds/factories/real.js';
import { placer } from '../shapes.mjs';

export const MARGIN = 45;      // metres round a part that are read too
const STEP = .8;               // metres between the places looked at in a box
const BESIDE = .85;            // metres round what stands that count as part of it: more than from the middle of a square to its corner
const RAIL = 2.6;              // metres to each side of a track that stay free
export const FREE = 0;
export const PATH = 1;         // footpath or track: nothing stands on it, lorries may cross
export const ROAD = 2;
export const BUILT = 3;        // building, rail, fence, parked car, anything another module draws
export const THING = 4;        // put down by this bake

const { ceil, floor, max, min } = Math;

// parts are asked for one after the other and share their arrays: a new one ends the one before it
const kept = new Map();
function squares(name, Type, size) {
  if (!(kept.get(name)?.length >= size)) kept.set(name, new Type(size));
  return kept.get(name).subarray(0, size).fill(0);
}

/** box: [x0, z0, x1, z1] in metres. rings: the ground that belongs to the yard, holes: outlines in it that do not */
export function createYard([bx0, bz0, bx1, bz1], ring, holes = []) {
  const [x0, z0] = [floor(bx0) - MARGIN, floor(bz0) - MARGIN];
  const [n, m] = [ceil(bx1) + MARGIN - x0, ceil(bz1) + MARGIN - z0];
  const code = squares('code', Uint8Array, n * m);
  const lane = squares('lane', Uint8Array, n * m);
  const own = squares('own', Uint8Array, n * m);
  const reached = squares('reached', Uint8Array, n * m);
  const at = (x, z) => {
    const [i, j] = [floor(x - x0), floor(z - z0)];
    return i < 0 || j < 0 || i >= n || j >= m ? -1 : j * n + i;
  };

  const put = (q, value) => { if (code[q] < value) code[q] = value; };
  /** Squares whose middle lies in an outline */
  function fill(P, act) {
    const zs = P.map(p => p[1]);
    for (let j = max(0, floor(min(...zs) - z0)); j <= min(m - 1, floor(max(...zs) - z0)); j++) {
      const z = z0 + j + .5;
      const cuts = [];
      for (let i = 0, k = P.length - 1; i < P.length; k = i++) if ((P[i][1] > z) !== (P[k][1] > z)) cuts.push((P[k][0] - P[i][0]) * (z - P[i][1]) / (P[k][1] - P[i][1]) + P[i][0]);
      cuts.sort((a, b) => a - b);
      for (let c = 0; c + 1 < cuts.length; c += 2) for (let i = max(0, ceil(cuts[c] - x0 - .5)); i < n && x0 + i + .5 < cuts[c + 1]; i++) act(j * n + i);
    }
  }
  /** Squares whose middle lies within r of the line from a to b */
  function stroke([ax, az], [bx, bz], r, act) {
    const [dx, dz] = [bx - ax, bz - az];
    const l = dx * dx + dz * dz || 1;
    const [i0, i1] = [max(0, floor(min(ax, bx) - r - x0)), min(n - 1, floor(max(ax, bx) + r - x0))];
    for (let j = max(0, floor(min(az, bz) - r - z0)); j <= min(m - 1, floor(max(az, bz) + r - z0)); j++) {
      const v = z0 + j + .5 - az;
      for (let i = i0; i <= i1; i++) {
        const u = x0 + i + .5 - ax;
        const t = max(0, min(1, (u * dx + v * dz) / l));
        if ((u - dx * t) ** 2 + (v - dz * t) ** 2 < r * r) act(j * n + i);
      }
    }
  }
  const outline = (P, value) => {
    fill(P, q => put(q, value));
    P.forEach((p, i) => stroke(p, P[(i + 1) % P.length], BESIDE, q => put(q, value)));
  };
  fill(ring, q => { own[q] = 1; });
  for (const P of holes) fill(P, q => { own[q] = 0; });

  /** Every place of a box from v = from to v = to answers to ok(square), which is -1 outside */
  function every(b, from, to, ok) {
    const [s, c] = [Math.sin(b.yaw), Math.cos(b.yaw)];
    const [nu, nv] = [max(1, ceil(b.w / STEP)), max(1, ceil((to - from) / STEP))];
    for (let i = 0; i <= nu; i++) {
      const u = (i / nu - .5) * b.w;
      for (let j = 0; j <= nv; j++) {
        const v = from + (to - from) * j / nv;
        const x = floor(b.x + c * u + s * v - x0);
        const z = floor(b.z - s * u + c * v - z0);
        if (!ok(x < 0 || z < 0 || x >= n || z >= m ? -1 : z * n + x)) return false;
      }
    }
    return true;
  }
  const passes = q => q >= 0 && code[q] < BUILT;

  return {
    empty: !own.includes(1),
    inside: (x, z) => own[at(x, z)] === 1,
    codeAt: (x, z) => code[at(x, z)] ?? BUILT,
    outline,
    /** Paints what the national tiles have there: groundIn() of halls.mjs */
    map({ buildings, roads, rails }) {
      for (const { P } of buildings) outline(P, BUILT);
      for (const { half, P, kind } of roads) P.forEach((p, i) => i && stroke(P[i - 1], p, half + BESIDE, q => put(q, kind > 6 ? PATH : ROAD)));
      for (const [a, b] of rails) stroke(a, b, RAIL + BESIDE, q => put(q, BUILT));
    },
    spot: (x, z, r, value = BUILT) => stroke([x, z], [x, z], r, q => put(q, value)),

    /** On a lane that something keeps */
    kept: (x, z) => lane[at(x, z)] === 1,
    /** Nothing stands in a box, roads and lanes may run there */
    open: b => every(b, -b.d / 2, b.d / 2, passes),

    /** Looks where a lorry gets to: over ground 3 m from everything that stands, from the roads and from the edge of what was read */
    reach() {
      const far = squares('far', Uint8Array, n * m); // 1 where the middle of a lorry may not go
      const half = floor(LANE / 2);
      const across = squares('across', Uint8Array, n * m);
      const shut = q => code[q] >= BUILT;
      // widened by half a lane, along the rows and then across them
      for (let j = 0; j < m; j++) {
        let last = -1e9;
        for (let i = 0; i < n; i++) {
          if (shut(j * n + i)) last = i;
          if (i - last < half) across[j * n + i] = 1;
        }
        last = 1e9;
        for (let i = n - 1; i >= 0; i--) {
          if (shut(j * n + i)) last = i;
          if (last - i < half) across[j * n + i] = 1;
        }
      }
      for (let i = 0; i < n; i++) {
        let last = -1e9;
        for (let j = 0; j < m; j++) {
          if (across[j * n + i]) last = j;
          if (j - last < half) far[j * n + i] = 1;
        }
        last = 1e9;
        for (let j = m - 1; j >= 0; j--) {
          if (across[j * n + i]) last = j;
          if (last - j < half) far[j * n + i] = 1;
        }
      }
      reached.fill(0);
      const queue = squares('queue', Int32Array, n * m);
      let [head, tail] = [0, 0];
      for (let q = 0; q < n * m; q++) if (code[q] === ROAD) { reached[q] = 1; queue[tail++] = q; }
      const go = q => { if (!reached[q] && !far[q]) { reached[q] = 1; queue[tail++] = q; } };
      while (head < tail) {
        const q = queue[head++];
        const i = q % n;
        if (i) go(q - 1);
        if (i < n - 1) go(q + 1);
        if (q >= n) go(q - n);
        if (q < n * (m - 1)) go(q + n);
      }
    },
    /** A lorry comes before the front of a box */
    comes(b, ahead = LANE / 2) {
      const place = placer(b);
      return [-.3, 0, .3].some(k => reached[at(...place(k * b.w, b.d / 2 + ahead))] === 1);
    },
    /** The box lies on free ground of the yard, the lane before it is open. ahead: metres of lane, sides: metres of it at the other sides too */
    fits(b, { ahead = LANE, sides = 0, over = false } = {}) {
      if (own[at(b.x, b.z)] !== 1) return false;
      return every(b, -b.d / 2, b.d / 2, q => q >= 0 && own[q] === 1 && code[q] === FREE && (over || !lane[q]))
        && (!ahead || every(b, b.d / 2 + STEP, b.d / 2 + ahead, passes))
        && (!sides || every({ ...b, w: b.w + 2 * sides }, -b.d / 2 - sides, b.d / 2 + sides, passes));
    },
    /** Only the ground of a box, as it is */
    fill(b) {
      const place = placer(b);
      fill([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => place(i * b.w / 2, j * b.d / 2)), q => put(q, THING));
    },
    /** Puts a box down and keeps its lanes. over: lorries pass below it, lane: it is one */
    take(b, { ahead = LANE, sides = 0, over = false, noted = false, lane: way = false } = {}) {
      if (noted) return; // its ground is taken with that of its neighbours

      const mark = (box, act) => {
        const place = placer(box);
        fill([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => place(i * box.w / 2, j * box.d / 2)), act);
      };
      if (ahead) {
        const place = placer(b);
        const [x, z] = place(0, (b.d + ahead) / 2);
        mark({ ...b, x, z, d: ahead }, q => { lane[q] = 1; });
      }
      if (sides) mark({ ...b, w: b.w + 2 * sides, d: b.d + 2 * sides }, q => { lane[q] = 1; });
      if (way) mark(b, q => { lane[q] = 1; });
      else if (!over) mark({ ...b, w: b.w + 1.4, d: b.d + 1.4 }, q => put(q, THING));
    },
  };
}
