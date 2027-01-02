// From the ways of OpenStreetMap to what the game draws and drives on: even stations from the start line on, the racing line, and how far off the asphalt the barrier can stand.
import { corners, createLoop, even, nearestOn, placeAt } from '../../../public/raceways/loop.js';
import { inPoly, segD, xz } from '../korea-cells.mjs';
import { onRoad } from '../grounds/clear.mjs';
import { centroid, placer, smallestRect } from '../grounds/shapes.mjs';

const { abs, floor, hypot, max, min, round } = Math;
const STEP = { car: 6, kart: 3.5 };
const HALF = { car: .95, kart: .7 };      // half a vehicle, which stays on the asphalt
const RUN = { car: [7, 26], kart: [3, 8] }; // metres of run-off on a straight and at the outside of a fast corner. ESTIMATED
const GAP = 1.4;                          // from a barrier to a building or road

export const project = points => points.map(([lat, lon]) => xz(lon, lat));

/** One closed ring from ways that follow each other in driving order */
export function ringOf(ways) {
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const ring = [];
  for (const way of ways) {
    if (ring.length && !same(ring.at(-1), way[0])) throw Error('the ways of a course do not follow each other');
    ring.push(...way.slice(ring.length ? 1 : 0));
  }
  if (!same(ring[0], ring.at(-1))) throw Error('a course is not closed');
  return project(ring.slice(0, -1));
}

/** Where the start line lies: in front of a building, else at two thirds of the longest straight */
function startOf(T, building) {
  if (building) return nearestOn(T, ...centroid(building)).s;
  let [best, at] = [0, 0];
  for (let i = 0; i < T.n; i++) {
    let e = 0;
    while (e < T.n && abs(T.K[(i + e) % T.n]) < 1 / 260) e++;
    if (e > best) [best, at] = [e, i];
  }
  return T.S[at] + best * T.step * .66;
}

/**
 * Metres to the left of the middle at each station: the line of least bend that stays within `room` metres (least square of the bend over the whole lap, point by point).
 * Coarse stations first, then finer ones: long sweeps would need far too many rounds otherwise.
 */
export function racingLine(T, room) {
  const d = new Float64Array(T.n);
  for (const stride of [12, 6, 3, 1]) {
    const m = floor(T.n / stride);
    const at = q => (((q % m) + m) % m) * T.n / m | 0;
    const spot = q => { const i = at(q); return [T.X[i] + T.TZ[i] * d[i], T.Z[i] - T.TX[i] * d[i]]; };
    const P = Array.from({ length: m }, (_, q) => spot(q));
    for (let round = 0; round < 4000; round++) {
      let most = 0;
      for (let q = 0; q < m; q++) {
        const [c, a, p, b, e] = [-2, -1, 0, 1, 2].map(k => P[(q + k + m) % m]);
        const i = at(q);
        // three bends hang on this point; each counts by its square times its length, so one over the cube of the spacing
        let [x, z, all] = [0, 0, 0];
        for (const [u, v, w, share] of [[c, a, p, 1], [a, p, b, -2], [p, b, e, 1]]) {
          const weight = 1 / (hypot(w[0] - u[0], w[1] - u[1]) / 2) ** 3;
          x -= share * weight * (u[0] - 2 * v[0] + w[0]);
          z -= share * weight * (u[1] - 2 * v[1] + w[1]);
          all += share * share * weight;
        }
        x /= all;
        z /= all;
        const next = max(-room, min(room, d[i] + x * T.TZ[i] - z * T.TX[i]));
        most = max(most, abs(next - d[i]));
        d[i] = next;
        P[q] = spot(q);
      }
      if (most < 1e-3) break;
    }
    for (let q = 0; q < m; q++) { // stations between two of this level
      const [i, j] = [at(q), at(q + 1) || T.n];
      for (let k = i + 1; k < j; k++) d[k] = d[i] + (d[j % T.n] - d[i]) * (k - i) / (j - i);
    }
  }
  return d;
}

export function layTrack(kind, ring, width, startAt) {
  const rough = createLoop(even(ring, STEP[kind]));
  const from = startOf(rough, startAt);
  const o = {};
  const T = createLoop(Array.from({ length: rough.n }, (_, i) => { placeAt(rough, from + i * rough.step, 0, o); return [o.x, o.z]; }));
  const line = racingLine(T, width / 2 - HALF[kind]);
  return { T, line };
}

/** Free metres from the middle of the track to each side, no more than wanted: [left, right] by station. other: asphalt beside it [{ points, half }], walls: outlines */
export function roomBeside(kind, T, width, { other, walls, wet }) {
  const half = width / 2;
  const [near, far] = RUN[kind];
  const want = [1, -1].map(() => new Float64Array(T.n).fill(half + near));
  for (const c of corners(T)) {
    const out = c.turn > 0 ? 1 : 0; // the outside of a left hand corner is on the right
    const deep = near + (far - near) * min(1, abs(c.turn) / 1.2);
    const long = (c.to - c.from + T.n) % T.n;
    for (let q = -2; q <= long + 5; q++) {
      const i = (c.from + q + T.n) % T.n;
      want[out][i] = max(want[out][i], half + near + (deep - near) * min(1, (q + 3) / 4, (long + 6 - q) / 5));
    }
  }
  const o = {};
  const blocked = (i, d, x, z) => {
    if (walls.some(P => near2(P, x, z, GAP)) || onRoad(x, z, GAP) || wet(x, z)) return true;
    if (other.some(({ points, half: h }) => points.some((p, k) => k && segD(x, z, ...points[k - 1], ...p) < h + .9))) return true;
    // the same track further round: the barrier stands half way between the two
    for (let j = 0; j < T.n; j++) {
      const along = min((j - i + T.n) % T.n, (i - j + T.n) % T.n);
      if (along * T.step > 45 + d && hypot(T.X[j] - x, T.Z[j] - z) < d + .5) return true;
    }
    return false;
  };
  return want.map((w, side) => {
    const free = w.map((wanted, i) => {
      // inside a tight bend the barrier stays short of the middle of its circle, or the line of it would fold over
      const inner = T.K[i] * (side ? -1 : 1) > 0;
      const most = inner ? max(half, min(wanted, .8 / abs(T.K[i]))) : wanted;
      let d = half;
      while (d + .5 <= most) {
        placeAt(T, T.S[i], (side ? -1 : 1) * (d + .5), o);
        if (blocked(i, d + .5, o.x, o.z)) break;
        d += .5;
      }
      return d;
    });
    // no jumps: the smallest of the neighbours, then their mean
    const low = free.map((_, i) => min(...[-2, -1, 0, 1, 2].map(k => free[(i + k + T.n) % T.n])));
    return Array.from(low, (_, i) => [-2, -1, 0, 1, 2].reduce((a, k) => a + low[(i + k + T.n) % T.n], 0) / 5);
  });
}
function near2(P, x, z, gap) {
  if (inPoly(x, z, P)) return true;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (segD(x, z, P[j], P[j + 1], P[i], P[i + 1]) < gap) return true;
  return false;
}

/** The rectangle of a stand or garage, its front to the nearest asphalt: { x, z, yaw, long, deep } with z of the yaw looking there */
export function facing(ring, asphalt) {
  const r = smallestRect(ring);
  const at = placer(r);
  const gap = p => min(...asphalt.map(A => min(...A.map((q, k) => (k ? segD(...p, ...A[k - 1], ...q) : 1e9)))));
  const turned = gap(at(0, r.wide / 2)) > gap(at(0, -r.wide / 2));
  return { x: r.x, z: r.z, yaw: r.yaw + (turned ? Math.PI : 0), long: r.long, deep: r.wide, fill: r.fill };
}

/** Differences of whole decimetres, for a line that starts at the origin of the site */
export function packed(points, [ox, oz]) {
  let [px, pz] = [0, 0];
  return points.flatMap(([x, z]) => {
    const [a, b] = [round((x - ox) * 10), round((z - oz) * 10)];
    const d = [a - px, b - pz];
    [px, pz] = [a, b];
    return d;
  });
}
export const floorAll = a => Array.from(a, v => floor(v * 10));
