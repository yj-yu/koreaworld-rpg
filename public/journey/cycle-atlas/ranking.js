import { distance } from '../trails/line.js';

// The register is capped at 900 points. Keep only source indices and
// exact distances between draws, materializing rows for the visible page.
export function rank(points, { road, required, origin }, matches) {
  // A narrow search should not retain a full register of distances.
  // Keep at most 32 indices before switching to the packed representation.
  let order = matches || road || required ? [] : new Uint16Array(points.length);
  let length = 0;
  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    if (road && road !== point.road) continue;
    if ((point.mask & required) !== required || (matches && !matches(point))) continue;
    if (length === 32 && Array.isArray(order)) {
      const packed = new Uint16Array(points.length);
      packed.set(order);
      order = packed;
    }
    order[length++] = i;
  }
  if (Array.isArray(order)) {
    for (let i = 0; i < length; i++) {
      const point = points[order[i]];
      order[i] = { point, metres: origin ? distance(origin, point) : null };
    }
    if (origin) order.sort((a, b) => a.metres - b.metres);
    return order;
  }
  const ranges = origin && length ? new Float64Array(points.length) : null;
  let pending = length;
  if (ranges) {
    // Snapshot the position once, even for pages visited after moving.
    for (let i = 0; i < length; i++) {
      const index = order[i];
      ranges[index] = distance(origin, points[index]);
    }
    for (let i = (length >> 1) - 1; i >= 0; i--) sift(i);
  }

  function nearer(a, b) {
    return ranges[a] < ranges[b] || (ranges[a] === ranges[b] && a < b);
  }

  function sift(i) {
    const value = order[i];
    while (2 * i + 1 < pending) {
      let child = 2 * i + 1;
      if (child + 1 < pending && nearer(order[child + 1], order[child])) child++;
      if (!nearer(order[child], value)) break;
      order[i] = order[child];
      i = child;
    }
    order[i] = value;
  }

  function slice(start = 0, end = length) {
    start = start < 0 ? Math.max(length + start, 0) : start;
    end = end < 0 ? length + end : Math.min(end, length);
    // The prefix is a min-heap. Its extracted rows stay at the opposite
    // end in reverse order, so going back requires no additional sorting.
    while (ranges && length - pending < end) {
      const first = order[0];
      order[0] = order[--pending];
      if (pending) sift(0);
      order[pending] = first;
    }
    const rows = [];
    for (let i = start; i < end; i++) {
      const index = order[ranges ? length - 1 - i : i];
      rows.push({ point: points[index], metres: ranges ? ranges[index] : null });
    }
    return rows;
  }
  return { length, slice };
}
