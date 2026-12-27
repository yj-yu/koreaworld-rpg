// One list of plazas out of the mapped booth clusters (data/korea-highway.json, lanes estimated) and the surveyed gates
// (data/toll-gates.bin). A surveyed gate takes the place of the cluster it names in `was`, and keeps that cluster's key: the fees
// of single bridges and tunnels (toll-flat.js) and the plazas with a landmark model of their own go by it.
export const keyOf = t => t.key ?? t.x + ',' + t.z;

export function mergeTolls(rows, gates, own) {
  const out = [], gone = new Set();
  for (const g of gates || []) {
    // Where a landmark model stands, its own lanes and position stay.
    if (own.has(g.was)) continue;
    if (g.was) gone.add(g.was);
    out.push({ name: g.name, x: g.x, z: g.z, angle: g.angle, lo: g.lo, hi: g.hi, posts: [], gate: g, key: g.was || g.x + ',' + g.z,
      // Off the expressways a plaza charges its own sum. Where that sum is not known nothing is charged.
      free: !g.express && !g.was });
  }
  for (const [name, x, z, angle, lo, hi, road, posts] of rows) {
    if (![x, z, angle, lo, hi, road].every(Number.isFinite) || !(hi > lo) || !Array.isArray(posts) || gone.has(x + ',' + z)) continue;
    out.push({ name, x, z, angle, lo, hi, posts });
  }
  for (const t of out) { t.sin = Math.sin(t.angle); t.cos = Math.cos(t.angle); }
  return out;
}
