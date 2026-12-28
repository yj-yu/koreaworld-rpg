// The roads, rails and houses of the game at a dam: the road that runs along its crest, and how far down its slopes nothing is in the way
import { rights } from '../../../../public/grounds/dams/line.js';
import { cellOf, railOf, segD } from '../../korea-cells.mjs';
import { onBuilding } from '../clear.mjs';

const CELL = 500;
const PATH = 6;      // the last class that carries cars. Footpaths over a dam are its own track
const PARALLEL = .9; // cosine between a crest and the road on it
const ROOM = .8;     // metres kept beside a road

/** Road pieces near a line of stations: [ax, az, bx, bz, half width, class, bridge] */
function pieces(P, reach) {
  const [xs, zs] = [0, 1].map(k => P.map(p => p[k]));
  const [x0, x1, z0, z1] = [Math.min(...xs) - reach, Math.max(...xs) + reach, Math.min(...zs) - reach, Math.max(...zs) + reach];
  const out = [];
  for (let i = Math.floor(x0 / CELL) - 1; i <= Math.floor(x1 / CELL) + 1; i++) {
    for (let j = Math.floor(z0 / CELL) - 1; j <= Math.floor(z1 / CELL) + 1; j++) {
      for (const [half, Q, kind, bridge] of cellOf(i, j).r) {
        for (let k = 0; k + 3 < Q.length; k += 2) {
          const [ax, az, bx, bz] = Q.slice(k, k + 4);
          if (Math.max(ax, bx) > x0 && Math.min(ax, bx) < x1 && Math.max(az, bz) > z0 && Math.min(az, bz) < z1) out.push([ax, az, bx, bz, half, kind, bridge]);
        }
      }
      for (const [ax, az, bx, bz] of railOf(i, j)) {
        if (Math.max(ax, bx) > x0 && Math.min(ax, bx) < x1 && Math.max(az, bz) > z0 && Math.min(az, bz) < z1) out.push([ax, az, bx, bz, 2.5, 0, 0]);
      }
    }
  }
  return out;
}

/** Metres along a ray from p in direction r to a piece of road, or null */
function crossing(p, r, [ax, az, bx, bz]) {
  const [dx, dz] = [bx - ax, bz - az];
  const det = r[0] * dz - r[1] * dx;
  if (Math.abs(det) < 1e-9) return null;
  const [ux, uz] = [ax - p[0], az - p[1]];
  const t = (ux * dz - uz * dx) / det;
  const s = (ux * r[1] - uz * r[0]) / det;
  return s >= 0 && s <= 1 ? t : null;
}

const median = a => [...a].sort((p, q) => p - q)[a.length >> 1];

/**
 * The road along a crest: { off: [metres to the right of each station], half, share } or null.
 * within: metres at each station in which it has to run
 */
export function roadOn(P, within) {
  const R = rights(P);
  const all = pieces(P, Math.max(...within) + 10).filter(q => q[5] <= PATH && q[5] > 0);
  const found = P.map((p, i) => {
    let best = null;
    for (const q of all) {
      const t = crossing(p, R[i], q);
      if (t === null || Math.abs(t) > within[i]) continue;
      const l = Math.hypot(q[2] - q[0], q[3] - q[1]) || 1;
      if (Math.abs((q[2] - q[0]) * R[i][1] - (q[3] - q[1]) * R[i][0]) / l < PARALLEL) continue;
      if (!best || Math.abs(t) < Math.abs(best.t)) best = { t, half: q[4], bridge: q[6] };
    }
    return best;
  });
  const there = found.filter(Boolean);
  if (there.length < P.length * .55) return null;
  const middle = median(there.map(f => f.t));
  const same = there.filter(f => Math.abs(f.t - middle) < 8);
  if (same.length < P.length * .5) return null;
  // stations without the road take its place from their neighbours
  const off = found.map(f => (f && Math.abs(f.t - middle) < 8 ? f.t : null));
  for (let i = 0; i < off.length; i++) if (off[i] === null) off[i] = i ? off[i - 1] : off.find(v => v !== null);
  return { off, half: median(same.map(f => f.half)), bridge: same.filter(f => f.bridge).length > same.length / 2 };
}

/**
 * Metres on one side of each station (side 1 to the right, -1 to the left) that are free of roads and houses, at most `most`. 0: something crosses the crest itself.
 * own: half the width of the road that is the crest, which does not count
 */
export function freeOn(P, side, half, most, own = 0) {
  const R = rights(P);
  const all = pieces(P, most + 10).filter(q => !q[6]);
  const along = (q, r) => Math.abs((q[2] - q[0]) * r[1] - (q[3] - q[1]) * r[0]) / (Math.hypot(q[2] - q[0], q[3] - q[1]) || 1);
  return P.map((p, i) => {
    const others = own ? all.filter(q => along(q, R[i]) < PARALLEL) : all;
    let far = most;
    // at the station and a third of the way to its neighbours
    for (const e of [-.33, 0, .33]) {
      const o = P[Math.max(0, Math.min(P.length - 1, i + Math.sign(e)))];
      const from = [0, 1].map(k => p[k] + (o[k] - p[k]) * Math.abs(e));
      for (let d = 0; d < far; d += 2) {
        const [x, z] = [0, 1].map(k => from[k] + R[i][k] * side * d);
        const near = (d < own + 2 ? others : all).some(([ax, az, bx, bz, w]) => segD(x, z, ax, az, bx, bz) < w + ROOM);
        if (near || (d % 4 === 0 && onBuilding(x, z, 1))) far = Math.max(0, d - 1);
      }
    }
    return far < half ? 0 : far;
  });
}
