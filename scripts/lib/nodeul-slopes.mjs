// Screened Laplacian on the bank, alternating with slope limits along the
// walking routes. All heights in metres until the last pass on the cm grid.
import { keyOf } from './nodeul-lattice.mjs';
import { pathPoints } from './nodeul-plan.mjs';

const directions = [-1, 1, -16384, 16384];
const { abs, max, min } = Math;

function difference(a, b) {
  const terms = new Map();
  for (const [i, t] of a.terms) terms.set(i, (terms.get(i) || 0) + t);
  for (const [i, t] of b.terms) terms.set(i, (terms.get(i) || 0) - t);
  return terms;
}

export function grade({ points, ids, joins, weights }, chunks) {
  const y = Float64Array.from(points, p => p.y), next = y.slice();
  const active = [], rates = new Float64Array(points.length);
  const adj = new Int32Array(points.length * 4).fill(-1);
  const boundary = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.fixed || p.level) continue;
    active.push(i);
    rates[i] = p.base >= 0 ? .45 : 1;
    for (let j = 0; j < 4; j++) {
      const k = keyOf(p.x, p.z) + directions[j] * (p.fine ? 1 : 10);
      if (ids.has(k)) adj[4 * i + j] = ids.get(k);
      else if (p.fine && joins.has(k)) adj[4 * i + j] = -1 - boundary.push(joins.get(k));
    }
  }
  function height(i) {
    if (i >= 0) return y[i];
    const { a, b, t } = boundary[-2 - i];
    return y[a] * (1 - t) + y[b] * t;
  }

  // Project the difference between two surface samples onto the allowed
  // grade. Vertices on 10 m edges move more slowly than interior vertices.
  const constraints = [];
  function constrain(a, b, limit) {
    let offset = a.fixed - b.fixed, norm = 0;
    const terms = [];
    for (const [i, w] of difference(a, b)) {
      if (!rates[i]) offset += w * y[i];
      else if (abs(w) > 1e-8) {
        norm += w * w * rates[i];
        terms.push([i, w, w * rates[i]]);
      }
    }
    if (norm > 1e-7) constraints.push({ offset, limit, terms, step: 1 / max(norm, .001) });
  }
  for (const { x, z, u, v, w, tx, tz } of pathPoints(chunks, .65)) {
    const west = x < -1700 && v < 129 && v > -73 && u < 23 && u > -248;
    const east = x > -1630 && u > 127 && u < 330 && v < -12 && v > -96;
    if (!west && !east) continue;
    const probe = (l, s) => weights(x + l * tx - tz * s, z + l * tz + s * tx);
    const center = probe(0, 0), slope = .077;
    for (const d of [1, -1]) {
      constrain(center, probe(d, 0), slope);
      constrain(center, probe(0, d), slope);
    }
    if (w < 8) {
      const half = min(1.7, w * .35);
      for (const s of [half, -half]) {
        constrain(center, probe(0, s), abs(s) * slope);
        constrain(probe(-1, s), probe(1, s), 2 * slope);
      }
    }
  }

  function smooth() {
    for (const i of active) {
      if (points[i].base >= 0) continue;
      let sum = 0, count = 0;
      for (let j = 0; j < 4; j++) {
        const k = adj[4 * i + j];
        if (k === -1) continue;
        sum += height(k);
        count++;
      }
      if (count) {
        const aim = (.009 * points[i].y + sum) / (count + .009);
        next[i] = max(3.56, y[i] + .92 * (aim - y[i]));
      }
    }
    for (const i of active) if (points[i].base < 0) y[i] = next[i];
  }

  function settleBank() {
    for (const i of active) {
      if (!points[i].fine || points[i].base >= 0) continue;
      for (let j = 0; j < 4; j++) {
        const k = adj[4 * i + j];
        if (k === -1) continue;
        const free = k >= 0 && rates[k] && points[k].base < 0;
        if (free && k < i) continue;
        const d = y[i] - height(k);
        if (abs(d) < .51) continue;
        const change = (d > 0 ? d - .51 : d + .51) * (free ? .5 : .9);
        y[i] = max(3.56, y[i] - change);
        if (free) y[k] = max(3.56, y[k] + change);
      }
    }
  }

  // Relax the terrain first. Finish with path constraints in alternating
  // directions so neither end of a path always gets the last adjustment.
  for (let pass = 0; pass < 142; pass++) {
    if (pass < 124) smooth();
    settleBank();
    for (let j = 0; j < constraints.length; j++) {
      const c = constraints[pass % 2 ? constraints.length - j - 1 : j];
      let d = c.offset;
      for (const [i, w] of c.terms) d += y[i] * w;
      const excess = abs(d) - c.limit;
      if (excess <= .0001) continue;
      const move = (d > 0 ? excess : -excess) * c.step * .72;
      for (const [i, , w] of c.terms) {
        const p = points[i];
        y[i] = max(p.low, min(p.high, y[i] - w * move));
      }
    }
  }
  for (const i of active) points[i].y = y[i];
}

// Check the triangle edges as well as the regularly spaced road samples.
// Adjust these six high or low corners by 1 to 3 cm on the quantized grid.
// Guard the source elevations so a new survey cannot inherit stale edits.
export function trim({ ids, points }) {
  for (const [x, z, before, after] of [
    [-1851, 5420, 1062, 1064], [-1885, 5432, 795, 792], [-1884, 5432, 817, 815],
    [-1466, 5465, 888, 887], [-1751, 5316, 445, 444], [-1751, 5318, 431, 428]
  ]) {
    const p = points[ids.get(keyOf(x, z))];
    if (p.base >= 0 || !p.copies.length) throw Error('Expected a fine path vertex');
    for (const [grid, i] of p.copies) {
      if (grid[i] !== before) throw Error('Unexpected path height at ' + x + ',' + z);
      grid[i] = after;
    }
  }
}
