// Two-page venue lists straddle coastlines, so a median cut can put an
// entire cluster just across the page edge. Estimate the cost of looking
// up the closest fourteen venues from towns as well as the sites themselves.
import { MAX_ROWS, PAGE_BYTES } from '../../public/app-ext/regional/indexing.js';
import { spatialLeaves } from './partition.mjs';

function footprint(rows) {
  const a = [];
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity, bytes = 2;
  for (const row of rows) {
    left = Math.min(left, row[1]);
    top = Math.min(top, row[2]);
    right = Math.max(right, row[1]);
    bottom = Math.max(bottom, row[2]);
    bytes += Buffer.byteLength(JSON.stringify(row)) + 1;
    a.push({ box: [left, top, right, bottom], bytes });
  }
  return a;
}

function demand(points, anchors) {
  return anchors.map(([,x,z]) => {
    const distances = points.map(([,a,b]) => (a-x)**2 + (b-z)**2);
    distances.sort((a,b) => a-b);
    return { x, z, radius2: distances[13] ?? Infinity };
  });
}

function hitsFor(sample, page) {
  const [left, top, right, bottom] = page.box;
  let hits = 0;
  for (const {x,z,radius2} of sample) {
    const dx = Math.max(left - x, 0, x - right);
    const dz = Math.max(top - z, 0, z - bottom);
    if (dx * dx + dz * dz <= radius2) hits++;
  }
  return hits;
}

function bestCut(rows, sample, sites, maxHits = Infinity) {
  let best;
  for (const axis of [1, 2]) {
    const sorted = rows.slice().sort((a,b) => a[axis] - b[axis]);
    const start = footprint(sorted);
    const end = footprint(sorted.slice().reverse());
    const min = Math.max(14, rows.length - MAX_ROWS);
    for (let i = min; i <= rows.length - min; i++) {
      const a = start[i-1], b = end[rows.length-i-1];
      if (a.bytes > PAGE_BYTES || b.bytes > PAGE_BYTES) continue;
      const first = hitsFor(sample,a), second = hitsFor(sample,b);
      if (sites && hitsFor(sites,a) + hitsFor(sites,b) > maxHits) continue;
      // Penalize serial fetches as well as bytes on the wire.
      const score = first * (PAGE_BYTES + a.bytes) + second * (PAGE_BYTES + b.bytes);
      if (!best || score < best.score) best = { score, sorted, i, a, b };
    }
  }
  if (!best) return;
  return [
    { rows: best.sorted.slice(0,best.i), page: best.a },
    { rows: best.sorted.slice(best.i), page: best.b }
  ];
}

export function venueLeaves(rows, emit, towns = []) {
  if (rows.length <= MAX_ROWS || rows.length > 2 * MAX_ROWS) return spatialLeaves(rows,emit);
  const sites = demand(rows, rows);
  const sample = sites.concat(demand(rows, towns));
  const halves = bestCut(rows,sample);
  if (!halves) return spatialLeaves(rows,emit);
  // Isolated clusters can get a smaller page with at most two extra
  // page requests per hundred sampled sites. Never exceed the three-page query budget.
  let saving = 0, pages = halves;
  for (const half of halves) {
    const hits = hitsFor(sample,half.page);
    const children = bestCut(half.rows, sample, sites, hitsFor(sites,half.page) + Math.ceil(sites.length * .02));
    if (!children) continue;
    const bytes = children.reduce((n,c) => n + hitsFor(sample,c.page) * c.page.bytes, 0);
    const gain = hits * half.page.bytes - bytes - PAGE_BYTES * (children.reduce((n,c) => n + hitsFor(sample,c.page), 0) - hits);
    if (gain > saving) {
      saving = gain;
      pages = halves.flatMap(item => item === half ? children : [item]);
    }
  }
  return pages.map(({ rows, page }, i) => {
    emit(i,rows);
    return page.box;
  });
}
