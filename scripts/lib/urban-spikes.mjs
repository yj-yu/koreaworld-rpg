// fix-dem-roads can protect a summit above 105 m even when it is only
// a few forest samples surrounded by level city ground. A 2 by 2 block
// defeats the opposite-neighbour test on both axes. Read a complete
// eight-neighbour ring before proposing any repair. Heights are in dm.
export function urbanSpikes(height, cover, dx, dz, locked) {
  const steps = [-dx, dx, -dz, dz], ring = [...steps, -dx-dz, dx-dz, -dx+dz, dx+dz];
  const seen = new Set(), changes = [];
  for (const [k, h] of height) {
    // Start only at the high side of a 20 m step. Do not flood-fill hills.
    if (h <= 1050 || cover.get(k) !== 1 || cover.get(k - dx) !== 0 ||
        !(h > height.get(k - dx) + 200) || seen.has(k)) continue;
    const patch = new Set([k]), rim = new Set();
    let valid = true;
    for (const p of patch) {
      seen.add(p);
      if (patch.size > 9 || locked.has(p) || !(height.get(p) > 1050)) { valid = false; break; }
      for (const d of ring) {
        const q = p + d, c = cover.get(q);
        if (c === 1) patch.add(q);
        else if (c === 0 && height.has(q)) rim.add(q);
        else { valid = false; break; }
      }
      if (!valid) break;
    }
    if (!valid || patch.size < 2 || !rim.size) continue;
    const outside = Array.from(rim, q => height.get(q));
    const top = Math.max(...outside);
    if (top - Math.min(...outside) > 10 ||
        Array.from(patch).some(q => height.get(q) - top <= 200)) continue;

    // Interpolate between the unchanged edges, rounding just once.
    // Leave the cover mask intact. No new tree or road classifications.
    let values = new Map(Array.from(patch, q => [q, top]));
    for (let i = 0; i < 64; i++) {
      const next = new Map();
      let delta = 0;
      for (const p of patch) {
        let sum = 0;
        for (const d of steps) sum += values.get(p + d) ?? height.get(p + d);
        next.set(p, sum / 4);
        delta = Math.max(delta, Math.abs(values.get(p) - sum / 4));
      }
      values = next;
      if (delta < 1e-6) break;
    }
    for (const [p, value] of values) changes.push([p, Math.round(value), cover.get(p), 'urban-high']);
  }
  return changes;
}
