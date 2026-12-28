// Sites on a grid of the land: each cell holds at most one, chosen by a fixed draw, and what was found out about a cell is remembered while it is near.
import { hash } from '../nature/kit.js';

const KEPT = 900; // cells

// Every Korean site fits in a signed 15-bit cell per axis. Avoid building
// strings on cache hits, but keep distant coordinates distinct in tools.
function cellKey(i, j) {
  return i >= -16384 && i < 16384 && j >= -16384 && j < 16384
    ? i * 32768 + j
    : i + ',' + j;
}

/**
 * cell: metres. pick(i, j, env) answers a site { k, x, z, r, ... }, null for a cell that never has one, or undefined while the ground is not known yet.
 * cornersFirst: for sites anchored to grid intersections, try the four around the player before distant cells.
 * ready: optional cheap readiness check before spending a normal scan pick.
 * A pick may look at cover, height and distance to roads, but has to answer the same for the same place.
 */
export function createGrid({ cell, pick, cornersFirst = false, ready }) {
  const known = new Map();
  let resumeI, resumeJ;
  return {
    known,
    near(x, z, r, env, budget = 6) {
      const out = [];
      const left = Math.floor((x - r) / cell), right = Math.floor((x + r) / cell);
      const top = Math.floor((z - r) / cell), bottom = Math.floor((z + r) / cell);
      let cx, cz;
      // Spend the same budget. Keep at least two picks for the normal scan
      // so a corner waiting for terrain cannot starve the rest of the grid.
      const focus = cornersFirst && budget >= 6;
      if (focus) {
        cx = Math.floor(x / cell);
        cz = Math.floor(z / cell);
        for (let i = cx; i <= Math.min(cx + 1, right); i++) {
          for (let j = cz; j <= Math.min(cz + 1, bottom); j++) {
            const k = cellKey(i, j);
            if (known.has(k) || ready && !ready(i, j)) continue;
            budget--;
            const s = pick(i, j, env);
            if (s !== undefined) known.set(k, s);
          }
        }
      }
      // If a normal scan spent its budget on missing terrain, give the
      // remaining cells a turn before retrying. Still emit cached sites
      // from the skipped prefix. A jump outside the old area starts fresh.
      const resume = resumeI >= left && resumeI <= right && resumeJ >= top && resumeJ <= bottom;
      const startI = resumeI, startJ = resumeJ;
      resumeI = resumeJ = undefined;
      let pending = false;
      // Emit in the original order for equal-distance drawing and collisions.
      for (let i = left; i <= right; i++) {
        for (let j = top; j <= bottom; j++) {
          const k = cellKey(i, j);
          let s = known.get(k);
          if (s === undefined && budget > 0 &&
              !(resume && (i < startI || i === startI && j < startJ)) &&
              !(focus && i >= cx && i <= cx + 1 && j >= cz && j <= cz + 1)) {
            if (ready && !ready(i, j)) continue;
            budget--;
            s = pick(i, j, env);
            if (s !== undefined) known.set(k, s);
            else pending = true;
            if (!budget && (pending || resume) && (i < right || j < bottom)) {
              resumeI = j < bottom ? i : i + 1;
              resumeJ = j < bottom ? j + 1 : top;
            }
          }
          if (s && Math.hypot(s.x - x, s.z - z) < r + (s.r || 0)) out.push(s);
        }
      }
      while (known.size > KEPT) known.delete(known.keys().next().value);
      return out;
    },
  };
}

/** A fixed place in a cell, away from its edges */
export function spot(i, j, cell, seed, margin = .15) {
  const at = q => margin + (1 - 2 * margin) * q;
  return [(i + at(hash(i, j, seed))) * cell, (j + at(hash(i, j, seed + 1))) * cell];
}

/** Direction and size of the slope: { rise (m per m), yaw: where it goes down, as sculpt() turns +z } */
export function slopeAt(env, x, z, r = 6) {
  const dx = (env.H(x + r, z) - env.H(x - r, z)) / (2 * r);
  const dz = (env.H(x, z + r) - env.H(x, z - r)) / (2 * r);
  return { rise: Math.hypot(dx, dz), yaw: Math.atan2(-dx, -dz) };
}
