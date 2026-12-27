// Review candidates, never a deletion list. School buildings, clinic
// complexes and opposite bus platforms may legitimately share a point.
const normalize = value => value.normalize('NFC').toLowerCase().replace(/[\s.,_()\-]+/g, '');
const sampleLimit = 12;

export function duplicateReview() {
  const cells = new Map();
  const review = { closePairs: 0, samePositionPairs: 0, crowdedPoints: 0, pairs: [], crowds: [] };
  const positions = new Map();
  const side = 30;
  const key = (a, b) => a + ',' + b;

  function add(row) {
    const [name, x, z, kind] = row;
    const label = normalize(name);
    if (!label) return;
    const point = key(x, z);
    // Most coordinates occur once. Allocate a set only where names collide.
    const known = positions.get(point);
    if (!known) positions.set(point, label);
    else if (typeof known === 'string') {
      if (known !== label) positions.set(point, new Set([known, label]));
    } else known.add(label);

    const a = Math.floor(x / side), b = Math.floor(z / side);
    // Keep cells for repeated names only. Include other districts in the
    // neighbourhood, since inaccurate location data can cross a border.
    const group = kind + '/' + label;
    const previous = cells.get(group);
    if (!previous) {
      cells.set(group, row);
      return;
    }
    let grid = previous;
    if (Array.isArray(previous)) {
      const [, px, pz] = previous;
      grid = new Map([[key(Math.floor(px / side), Math.floor(pz / side)), [previous]]]);
      cells.set(group, grid);
    }
    for (let i = a - 1; i <= a + 1; i++) {
      for (let j = b - 1; j <= b + 1; j++) {
        const bucket = grid.get(key(i, j));
        if (!bucket) continue;
        for (const other of bucket) {
          const d = Math.hypot(other[1] - x, other[2] - z);
          if (d > side) continue;
          review.closePairs++;
          if (d === 0) review.samePositionPairs++;
          if (review.pairs.length < sampleLimit) {
            review.pairs.push({ metres: Math.round(d * 10) / 10, first: other, second: row });
          }
        }
      }
    }
    const cell = key(a, b);
    if (!grid.has(cell)) grid.set(cell, []);
    grid.get(cell).push(row);
  }

  function result() {
    const crowds = [];
    let crowdedPoints = 0;
    for (const [point, labels] of positions) {
      if (typeof labels === 'string' || labels.size < 3) continue;
      crowdedPoints++;
      crowds.push({ xz: point.split(',').map(Number), distinctNames: labels.size,
        sample: [...labels].sort().slice(0, 5) });
      crowds.sort((a, b) => b.distinctNames - a.distinctNames);
      if (crowds.length > sampleLimit) crowds.length = sampleLimit;
    }
    return { ...review, crowdedPoints, crowds };
  }
  return { add, result };
}
