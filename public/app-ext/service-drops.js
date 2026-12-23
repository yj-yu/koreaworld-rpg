// Service drops: the wires from an alley pole to the houses round it. src/street-poles.js calls this for each pole and draws the result
// with the street wires (one mesh). p: { x, y, z, at(x, z) = buildings near a point: { x0, z0, x1, z1, top, pts } }.
// From the low voltage rack (7.6 m) to the walls of the three nearest buildings within 14 m. Buildings over seven floors take their power
// underground. How many, and where each wire meets the wall, are estimates (추정).
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
function inside(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c;
  return c;
}

/** p.drop: 3 wires of 4 straight pieces, 72 numbers; a wire that is missing stays folded at the origin */
export function serviceDrop(p) {
  const near = new Set(), hits = [], out = p.drop = new Float32Array(72);
  for (let i = 0; i < 9; i++) for (const b of p.at(p.x + (i % 3 - 1) * 14, p.z + Math.floor(i / 3) * 14 - 14)) near.add(b);
  for (const { pts, top } of near) {
    if (top <= p.y + 3 || top >= p.y + 24) continue;
    let m = [14];
    for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
      const ex = pts[i] - pts[j], ez = pts[i + 1] - pts[j + 1], t = Math.max(0, Math.min(1, ((p.x - pts[j]) * ex + (p.z - pts[j + 1]) * ez) / (ex * ex + ez * ez || 1)));
      const x = pts[j] + ex * t - p.x, z = pts[j + 1] + ez * t - p.z, d = Math.hypot(x, z);
      if (d < m[0]) m = [d, x, z, Math.min(top - .4, p.y + 4.6 + hash(x, z) * 1.8) - p.y - 7.6];
    }
    if (m[0] > 1 && m[0] < 14) hits.push(m);
  }
  hits.sort((a, b) => a[0] - b[0]).slice(0, 3).forEach(([, x, z, h], n) => {
    const at = t => [p.x + x * t, p.y + 7.6 + h * t - 1.2 * t * (1 - t), p.z + z * t];
    // a house in between, higher than the wire
    if ([.2, .4, .6, .8, .95].some(t => { const [a, y, c] = at(t); return p.at(a, c).some(b => b.top > y && a > b.x0 && a < b.x1 && c > b.z0 && c < b.z1 && inside(a, c, b.pts)); })) return;
    for (let k = 0; k < 8; k++) out.set(at((k + 1 >> 1) / 4), n * 24 + k * 3);
  });
  return out;
}
