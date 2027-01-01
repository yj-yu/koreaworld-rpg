// Nodes of the 10 m terrain grid inside a polygon of world metres, for `lawn` in a file of regional-landmarks/bespoke.
// The game blends the ground between nodes, so the edge of the grass is good to about 5 m.
export function lawnNodes(poly) {
  const out = [], [xs, zs] = [0, 1].map(k => poly.map(p => p[k]));
  for (let z = Math.ceil(Math.min(...zs) / 10) * 10; z <= Math.max(...zs); z += 10) for (let x = Math.ceil(Math.min(...xs) / 10) * 10; x <= Math.max(...xs); x += 10) {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [a, b] = poly[i], [c, d] = poly[j];
      if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) hit = !hit;
    }
    if (hit) out.push([x, z]);
  }
  return out;
}
