import { heights, recipe, unpack } from '../blueprint.js';

// A thin clay shell with a closed foot. Treat each interval as the
// lateral surface of a frustum. Numbers below are game weights, not kg.
export function weight(model) {
  const radii = model.shape.map(r => 8.7 * r);
  const rise = heights[model.size] / (radii.length - 1);
  let area = radii[0] ** 2;
  for (let i = 1; i < radii.length; i++) {
    const a = radii[i - 1], b = radii[i];
    area += (a + b) * Math.hypot(rise, a - b);
  }
  return Math.round(area / 1250);
}

// Room plans list joints from bottom to top. Negative references -1,
// -2, ... are hooks, nonnegative references are previously built joints.
// Weights can be clipped one arm unit from the pivot on either side.
export const halls = [
  [[-1,-2,1,2], [-3,-4,2,1], [0,1,1,1]],
  [[-1,-2,1,1], [0,-3,1,2], [-5,-6,2,1], [-4,2,3,1], [1,3,1,1]],
  [[-1,-2,1,2], [-3,-4,1,1], [-5,-6,2,1], [-7,-8,1,2],
    [0,1,2,3], [2,3,1,1], [4,5,1,1]],
];

export function collection(draft, items, size, offset = 0) {
  if (![4, 6, 8].includes(size)) throw RangeError('Invalid display size');
  const code = recipe(draft);
  const rows = [{ model: unpack(code), code, source: -1 }];
  const known = new Set([code]);
  for (let j = 0; j < items.length && rows.length < size; j++) {
    const source = (offset + j) % items.length;
    const key = items[source].code;
    if (known.has(key)) continue;
    rows.push({ model: unpack(key), code: key, source });
    known.add(key);
  }
  // Loan works vary the height and glaze of the active drawing. Never
  // add a loan to the player's shelf or alter the original pattern.
  for (let j = 1; rows.length < size; j++) {
    const model = unpack(code);
    model.size = (model.size + 2 * j) % heights.length;
    model.paint = (model.paint + j + Math.floor(j / heights.length)) % 5;
    const key = recipe(model);
    if (known.has(key)) continue;
    rows.push({ model, code: key, source: null });
    known.add(key);
  }
  return rows.map(item => ({ ...item, mass: weight(item.model) }));
}

function evaluate(plan, weights, places, totals, detail) {
  const load = ref => ref < 0 ? weights[places[-1 - ref]] : totals[ref];
  let cost = 0;
  for (let k = 0; k < plan.length; k++) {
    const [a, b, l, r] = plan[k];
    const left = load(a), right = load(b);
    const moment = left * l - right * r;
    // Include the clips, not just the two pieces, in the joint above.
    totals[k] = left + right + Math.abs(moment);
    cost += Math.abs(moment);
    if (detail) detail.push({ left, right, moment, total: totals[k] });
  }
  return cost;
}

export function measure(plan, weights, places) {
  const joints = [];
  const cost = evaluate(plan, weights, places, [], joints);
  return { cost, joints };
}

export function exchange(places, a, b) {
  if (a === b || !Number.isInteger(a) || !Number.isInteger(b) ||
      places[a] === undefined || places[b] === undefined) return null;
  const next = places.slice();
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

// Visit unique weight sequences, retaining only optimal arrangements.
// Equal mass pieces stay interchangeable, even if their glazes differ.
export function curator(plan, weights) {
  const ids = weights.map((_, i) => i);
  const order = ids.slice(), totals = [];
  let minimum = Infinity, targets = [];
  function visit(first) {
    if (first === order.length) {
      const cost = evaluate(plan, weights, order, totals);
      if (cost < minimum) {
        minimum = cost;
        targets = [];
      }
      if (cost === minimum) targets.push(order.map(id => weights[id]));
      return;
    }
    const tried = new Set();
    for (let i = first; i < order.length; i++) {
      const w = weights[order[i]];
      if (tried.has(w)) continue;
      tried.add(w);
      [order[i], order[first]] = [order[first], order[i]];
      visit(first + 1);
      [order[i], order[first]] = [order[first], order[i]];
    }
  }
  visit(0);
  function hint(places) {
    const now = places.map(id => weights[id]);
    let target, best = Infinity;
    for (const goal of targets) {
      let mismatch = 0;
      for (let i = 0; i < now.length; i++) mismatch += Number(now[i] !== goal[i]);
      if (mismatch < best) {
        best = mismatch;
        target = goal;
      }
    }
    if (!best) return null;
    const a = now.findIndex((value, i) => value !== target[i]);
    // Never displace an already matching piece. Every hint reduces the
    // minimum Hamming distance to the set of optimal displays.
    const b = now.findIndex((value, i) => value === target[a] && value !== target[i]);
    return [a, b];
  }
  // A sorted display is sometimes optimal. Use a demonstrably nonoptimal
  // opening when possible without forcing extra moves for equal pieces.
  let opening = ids;
  if (evaluate(plan, weights, ids, totals) === minimum) {
    outer: for (const i of ids) for (const j of ids) {
      if (i >= j) continue;
      const next = exchange(ids, i, j);
      if (evaluate(plan, weights, next, totals) > minimum) {
        opening = next;
        break outer;
      }
    }
  }
  return { minimum, opening, hint };
}
