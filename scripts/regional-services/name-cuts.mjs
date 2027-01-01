import { MAX_ROWS, PAGE_BYTES } from '../../public/app-ext/regional/indexing.js';

// A cut through a common prefix adds another page to that search.
// Weight an exact homonym like a full 100-character label.
function penalty(a, b) {
  if (a === b) return 100;
  let shared = 0;
  while (a[shared] === b[shared]) shared++;
  return shared;
}

// For each end position prefer the fewest pages, then the lowest total
// prefix penalty. Both limits move forward. A later cut with equal or
// lower cost dominates an earlier one for every remaining end position.
export function nameCuts(pairs) {
  const n = pairs.length;
  // An identical name that fits on one page must not incur a second
  // download just to save one leaf in the entire national index.
  const bytesAt = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    bytesAt[i + 1] = bytesAt[i] + Buffer.byteLength(JSON.stringify(pairs[i].row)) + 1;
  }
  const fits = (start, end) => end - start <= MAX_ROWS && bytesAt[end] - bytesAt[start] + 2 <= PAGE_BYTES;
  const parent = new Uint32Array(n + 1);
  const queue = [{ at: 0, pages: 0, loss: 0 }];
  let head = 0, groupEnd = 0, whole = false;
  for (let end = 1; end <= n; end++) {
    if (end > groupEnd) {
      groupEnd = end;
      while (groupEnd < n && pairs[groupEnd].key === pairs[end - 1].key) groupEnd++;
      whole = fits(end - 1, groupEnd);
    }
    if (whole && end < groupEnd) continue;
    while (head < queue.length && !fits(queue[head].at, end)) head++;
    const best = queue[head];
    if (!best) throw Error('Oversize name');
    parent[end] = best.at;
    if (end === n) break;
    const pages = best.pages + 1;
    const loss = best.loss + penalty(pairs[end - 1].key, pairs[end].key);
    while (queue.length > head) {
      const last = queue.at(-1);
      if (last.pages < pages || (last.pages === pages && last.loss < loss)) break;
      queue.pop();
    }
    queue.push({ at: end, pages, loss });
  }
  const cuts = [];
  for (let end = n; end; end = parent[end]) cuts.push(end);
  return cuts.reverse();
}
