import { MAX_ROWS, PAGE_BYTES, compact } from '../../public/app-ext/regional/indexing.js';
import { romanizeKo } from '../../src/road-name-roman.js';
import { nameCuts } from './name-cuts.mjs';
import { nameBounds } from './name-bounds.mjs';

function bounds(rows) {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const [, x, z] of rows) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, z);
    bottom = Math.max(bottom, z);
  }
  return [left, top, right, bottom];
}

function fits(rows) {
  return rows.length <= MAX_ROWS && Buffer.byteLength(JSON.stringify(rows)) + 1 <= PAGE_BYTES;
}

// Median splits bound memory even in dense cities. Actual bounding boxes
// also let offshore searches discard empty ocean without a grid walk.
export function spatialLeaves(rows, emit, radius = 0, compareBelow = Infinity, rejected) {
  const boxes = [];
  function split(points) {
    const box = bounds(points);
    if (fits(points)) {
      const visible = rejected ? points.filter(row => !rejected.has(row)) : points;
      if (visible.length) {
        emit(boxes.length, visible);
        boxes.push(visible.length === points.length ? box : bounds(visible));
      }
      return;
    }
    if (points.length === 1) throw Error('Oversize point');
    const axis = box[2] - box[0] > box[3] - box[1] ? 1 : 2;
    const pivot = points.length >> 1;
    points.sort((a, b) => a[axis] - b[axis]);
    if (radius > 0 && points.length <= compareBelow) {
      // Count possible query centres in a radius-wide band around each
      // child. The corner term cancels when comparing two pairs of boxes.
      const reach = set => {
        const [x, z, right, bottom] = bounds(set);
        return (right - x + 2 * radius) * (bottom - z + 2 * radius);
      };
      const cost = set => reach(set.slice(0, pivot)) + reach(set.slice(pivot));
      const alt = 3 - axis;
      const other = points.slice().sort((a, b) => a[alt] - b[alt]);
      if (cost(other) < cost(points)) points = other;
    }
    split(points.slice(0, pivot));
    split(points.slice(pivot));
  }
  if (rows.length) split(rows.slice());
  return boxes;
}

export function nameLeaves(rows, latin, emit, rejected) {
  return sortedLeaves(rows, name => {
    const key = compact(latin ? romanizeKo(name) : name);
    return latin || /[가-힣]/.test(key) ? key : '';
  }, emit, rejected);
}

export function sortedLeaves(rows, project, emit, rejected) {
  const pairs = [];
  for (const row of rows) {
    const key = project(row[0]);
    if (!key) continue;
    pairs.push({ key, row });
  }
  pairs.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  const ranges = [];
  let i = 0;
  for (const end of nameCuts(pairs)) {
    const page = pairs.slice(i, end);
    const visible = rejected ? page.filter(pair => !rejected.has(pair.row)) : page;
    if (visible.length) {
      emit(ranges.length, visible.map(pair => pair.row));
      ranges.push([visible[0].key, visible.at(-1).key]);
    }
    i = end;
  }
  return nameBounds(ranges);
}
