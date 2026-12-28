// Sites on a grid of the land: each cell holds at most one, chosen by a fixed draw, and what was found out about a cell is remembered while it is near.
import { hash } from '../nature/kit.js';

const KEPT = 900; // cells

/**
 * cell: metres. pick(i, j, env) answers a site { k, x, z, r, ... }, null for a cell that never has one, or undefined while the ground is not known yet.
 * cornersFirst: for sites anchored to grid intersections, try the four around the player before distant cells.
 * A pick may look at cover, height and distance to roads, but has to answer the same for the same place.
 */
export function createGrid({ cell, pick, cornersFirst = false }) {
  const known = new Map();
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
            const k = i + ',' + j;
            if (known.has(k)) continue;
            budget--;
            const s = pick(i, j, env);
            if (s !== undefined) known.set(k, s);
          }
        }
      }
      // Emit in the original order for equal-distance drawing and collisions.
      for (let i = left; i <= right; i++) {
        for (let j = top; j <= bottom; j++) {
          const k = i + ',' + j;
          let s = known.get(k);
          if (s === undefined && budget > 0 &&
              !(focus && i >= cx && i <= cx + 1 && j >= cz && j <= cz + 1)) {
            budget--;
            s = pick(i, j, env);
            if (s !== undefined) known.set(k, s);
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
