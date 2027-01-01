// Side wings and stair towers are lots of their own in the building data. Each takes the kind, age and colours of the school, church or
//   office it leans on. row: data/annexes.json, [step, parent, step, parent, ...] (scripts/bake-annexes.mjs).
// b.q: index of that building. b.mid: its centre, from which the chunk worker draws the colours and window spacing.
export function joinAnnexes(buildings, row = []) {
  for (let r = 0, i = -1; r < row.length; r += 2) {
    const b = buildings[i += row[r]], q = i + row[r + 1], parent = buildings[q];
    if (!b || !parent) return;
    let x = 0, z = 0;
    for (let p = 0; p < parent.pts.length; p += 2) { x += parent.pts[p]; z += parent.pts[p + 1]; }
    const n = parent.pts.length / 2;
    b.k = parent.k; b.q = q; b.mid = [x / n, z / n];
  }
}
