import { MAX_ROWS, PAGE_BYTES } from '../../public/app-ext/regional/indexing.js';

// Account for the newline plus brackets and delimiters exactly as in build.mjs.
function measure(rows) {
  const sizes = new Map();
  for (const row of rows) sizes.set(row, Buffer.byteLength(JSON.stringify(row)) + 1);
  return sizes;
}

function extend(box, [, x, z]) {
  box[0] = Math.min(box[0], x);
  box[1] = Math.min(box[1], z);
  box[2] = Math.max(box[2], x);
  box[3] = Math.max(box[3], z);
  return box;
}
const empty = () => [Infinity, Infinity, -Infinity, -Infinity];

// Expected area from which a search could intersect this child, excluding
// the constant corner term. A wide thin strip is costly near the coast too.
function area([left, top, right, bottom], radius) {
  return (right - left + 2 * radius) * (bottom - top + 2 * radius);
}

function cut(points, radius, weight) {
  const total = new Map();
  for (const row of points) {
    const id = row[4];
    if (id) total.set(id, (total.get(id) || 0) + 1);
  }
  const n = points.length;
  // Keep the tree shallow even if islands and mainland have very different densities.
  const min = Math.ceil(n * 0.35);
  const scale = area(points.reduce(extend, empty()), radius);
  let best = Infinity, offset, order;
  for (const axis of [1, 2]) {
    const other = 3 - axis;
    const sorted = points.slice().sort((a, b) => a[axis] - b[axis] || a[other] - b[other]);
    const suffix = new Float64Array(n);
    const right = empty();
    for (let i = n - 1; i >= min; --i) suffix[i] = area(extend(right, sorted[i]), radius);
    const left = empty(), seen = new Map();
    let shared = 0;
    for (let i = 1; i <= n - min; i++) {
      const row = sorted[i - 1], id = row[4];
      extend(left, row);
      if (id) {
        const count = (seen.get(id) || 0) + 1;
        seen.set(id, count);
        if (count === 1) shared++;
        if (count === total.get(id)) shared--;
      }
      if (i < min) continue;
      const balance = (2 * i - n) / n;
      // Fraction of districts cut by this line, combined with normalized
      // spatial cost and a penalty for unbalanced splits.
      const cost = area(left, radius) + suffix[i] +
        scale * (balance * balance * 0.5 + weight * shared / Math.max(1, total.size));
      if (cost < best) {
        best = cost;
        offset = i;
        order = sorted;
      }
    }
  }
  return [order.slice(0, offset), order.slice(offset)];
}

// Nearby searches in the countryside often cross town boundaries for
// clinics, schools and restrooms. Compare larger catchments for these two categories.
// Allow tightly clustered clinics to split near district boundaries
// more often than schools, where district membership has greater weight.
const layout = {
  restroom: { radius: 20000, weight: 2 },
  school: { radius: 20000, weight: 0.5 },
  clinic: { radius: 20000, weight: 0.3 },
  pharmacy: { radius: 5000, weight: 0.6 },
};

export function localLeaves(rows, emit, kind) {
  const { radius, weight } = layout[kind] ?? { radius: 5000, weight: 1 };
  const limit = Math.min(MAX_ROWS, 512);
  const sizes = measure(rows), boxes = [];
  function visit(points) {
    if (points.length <= limit && 2 + points.reduce((n, row) => n + sizes.get(row), 0) <= PAGE_BYTES) {
      emit(boxes.length, points);
      boxes.push(points.reduce(extend, empty()));
      return;
    }
    if (points.length < 2) throw Error('Oversize point');
    const [a, b] = cut(points, radius, weight);
    visit(a);
    visit(b);
  }
  if (rows.length) visit(rows);
  return boxes;
}
