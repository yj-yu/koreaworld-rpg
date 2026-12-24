// Circles for public/data/landmark-tree-clear.json that keep the forest off a mapped area: the one that covers most of what is left goes
// first, until 6 percent is left. P: ring of [x, z] in metres. room(x, z): distance to something the circles must stay off (optional)
export const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
export const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
export function clearCircles(P, room = () => Infinity) {
  const xs = P.map(p => p[0]), zs = P.map(p => p[1]), pts = [], out = [];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 5) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 5) {
    if (!inside(P, x, z)) continue;
    let d = room(x, z); P.forEach((p, i) => { d = Math.min(d, segD(x, z, p, P[(i + 1) % P.length])); });
    if (d > 0) pts.push({ x, z, d: d + 4 });
  }
  let left = pts;
  while (left.length > pts.length * 0.06) {
    let best = null, most = 0;
    for (const p of pts) { if (p.d * p.d * Math.PI / 25 < most) continue; const k = left.reduce((s, q) => s + ((q.x - p.x) ** 2 + (q.z - p.z) ** 2 < p.d * p.d), 0); if (k > most) { most = k; best = p; } }
    if (most < 5) break;
    out.push([best.x, best.z, best.d]);
    left = left.filter(q => (q.x - best.x) ** 2 + (q.z - best.z) ** 2 >= best.d * best.d);
  }
  return out;
}
