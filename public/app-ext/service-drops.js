// Service drops: the wires from an alley pole to the houses round it. src/street-poles.js calls this for each pole and draws the result
// with the street wires (one mesh). p: { x, y, z, at(x, z) = buildings near a point: { x0, z0, x1, z1, top, pts } }.
// From the low voltage rack (7.6 m) to the walls of the three nearest buildings within 15 m. Buildings over seven floors take their power
// underground. How many, and where each wire meets the wall, are estimates (추정).
function inside(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c;
  return c;
}
// The wire is fixed to the wall like the real ones: to a bracket CORNER m from the end of a wall that faces the pole, level with a floor slab,
// where no window is. public/props-ext/drop-fittings.js draws the bracket and what hangs from it.
const CORNER = .12, ARM = .3;

/**
 * p.drop: 3 wires of 4 straight pieces, 72 numbers; a wire that is missing stays folded at the origin.
 * p.ends: where the power wires end: { x, y, z: foot of the bracket on the wall, ux, uz: along the wall away from its near end, nx, nz: out of it, L: length of the wall, b: the building }.
 * With fewer than three houses the free places take the telephone line that runs below the power line to the same bracket.
 */
export function serviceDrop(p) {
  const near = new Set(), hits = [], out = p.drop = new Float32Array(72), ends = p.ends = [], H = globalThis.__game?.heightAt;
  const within = (x, z, b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && inside(x, z, b.pts);
  for (let i = 0; i < 9; i++) for (const b of p.at(p.x + (i % 3 - 1) * 14, p.z + Math.floor(i / 3) * 14 - 14)) near.add(b);
  for (const b of near) {
    const { pts, top } = b, n = pts.length;
    if (top <= p.y + 3 || top >= p.y + 24 || n < 6 || b.tank || b.ledge || b.bx !== undefined) continue;
    let s = 0;
    const spots = [];
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) s += pts[j] * pts[i + 1] - pts[i] * pts[j + 1];
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
      const ex = pts[i] - pts[j], ez = pts[i + 1] - pts[j + 1], L = Math.hypot(ex, ez);
      if (L < 1.6) continue;
      const nx = (s < 0 ? -ez : ez) / L, nz = (s < 0 ? ex : -ex) / L;
      // the pole stands in front of this wall
      if ((p.x - pts[j]) * nx + (p.z - pts[j + 1]) * nz < 1) continue;
      for (const [k, e] of [[j, 1], [i, -1]]) {
        const ux = ex / L * e, uz = ez / L * e, x = pts[k] + ux * CORNER, z = pts[k + 1] + uz * CORNER, d = Math.hypot(x - p.x, z - p.z);
        if (d < 15 && !p.at(x + nx * .3, z + nz * .3).some(q => q !== b && within(x + nx * .3, z + nz * .3, q))) spots.push([d, { x, z, y: 0, ux, uz, nx, nz, L, b }]);
      }
    }
    if (!spots.length) continue;
    // height of a slab between two rows of windows, 4 to 7 m above the street
    let g = H ? H((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) : p.y;
    if (!(g > -1e4)) g = p.y;
    const h = top - .9 - g, fh = h / Math.max(1, Math.round(h / 3.1));
    let up = top - .45;
    for (let y = g + fh; y < top - .8; y += fh) if (y > p.y + 4 && y < p.y + 7) { up = y; break; }
    if (up < p.y + 2.6) continue;
    for (const q of spots) { q[1].y = Math.min(up, p.y + 7.2); hits.push(q); }
  }
  let n = 0;
  const hang = (m, h0, dy, sag) => {
    const x = m.x + m.nx * ARM - p.x, z = m.z + m.nz * ARM - p.z, h = m.y + dy - p.y - h0;
    const slack = sag * Math.min(1, Math.hypot(x, z) / 8), at = t => [p.x + x * t, p.y + h0 + h * t - slack * t * (1 - t), p.z + z * t];
    // a house in between, higher than the wire
    if ([.2, .4, .6, .8, .95].some(t => { const [a, y, c] = at(t); return p.at(a, c).some(b => b.top > y && within(a, c, b)); })) return false;
    for (let k = 0; k < 8; k++) out.set(at((k + 1 >> 1) / 4), n * 24 + k * 3);
    n++;
    return true;
  };
  hits.sort((a, b) => a[0] - b[0]);
  for (const [, m] of hits) if (n < 3 && !ends.some(q => q.b === m.b) && hang(m, 7.6, .06, 1.2)) ends.push(m);
  for (const m of ends.slice(0, 3 - n)) hang(m, 6.7, -.1, 1.7);
  return out;
}
