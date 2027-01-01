import { commissions, location } from '../commissions.js';
import { patterns, pigments } from '../ornament.js';

export const themes = [
  ['새벽 장터', 'Dawn market'],
  ['정오의 정원', 'Noon garden'],
  ['밤의 서재', 'Evening study'],
];

// Every requested label actually occurs in the local catalogue. The same
// show must be available if the directory reorders venues by player distance.
export function catalogue(rows) {
  return rows.flatMap((row, index) => commissions(row).map(order => ({
    row, index, order, key: location(row) + '/' + order.shift,
    labels: [order.form.title, pigments[order.glaze].name, patterns[order.sign].name],
  }))).sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
}

export function showPlan(items, theme, owned) {
  const labels = [];
  for (let group = 0; group < 3; group++) {
    const pool = [...new Set(items.map(item => item.labels[group]))];
    const offset = (theme * (group + 2)) % pool.length;
    labels.push(...pool.slice(offset).concat(pool.slice(0, offset)).slice(0, 3));
  }
  const full = (1 << labels.length) - 1;
  const pieces = items.map(item => ({
    ...item, ready: owned(item),
    mask: labels.reduce((bits, tag, i) => item.labels.includes(tag) ? bits | (1 << i) : bits, 0),
  })).filter(p => p.mask);
  const cover = selected => selected.reduce((bits, p) => bits | p.mask, 0);

  // Each step covers at least one new label. Of equally small sets prefer
  // pieces already fired, including a later venue with the same label mask.
  const memo = new Map([[full, { plan: [], missing: 0 }]]);
  function finish(bits) {
    if (memo.has(bits)) return memo.get(bits);
    const first = (~bits) & (bits + 1);
    let best;
    for (const piece of pieces) {
      if (!(piece.mask & first)) continue;
      const tail = finish(bits | piece.mask);
      const missing = tail.missing + Number(!piece.ready);
      if (!best || tail.plan.length + 1 < best.plan.length ||
          (tail.plan.length + 1 === best.plan.length && missing < best.missing)) {
        best = { plan: [piece, ...tail.plan], missing };
      }
    }
    memo.set(bits, best);
    return best;
  }
  const par = finish(0).plan.length;
  function inspect(line) {
    const bits = cover(line);
    const rest = finish(bits);
    let keep = line.length;
    while (keep && keep + finish(cover(line.slice(0, keep))).plan.length > par) keep--;
    return {
      bits, complete: bits === full, ready: bits === full && line.every(p => p.ready),
      remove: line.length - keep, hint: finish(cover(line.slice(0, keep))).plan[0],
      extra: line.length + rest.plan.length - par,
    };
  }
  return { labels, pieces, par, inspect, best: finish(0) };
}
