// Smooth ground under a site outside Seoul. The elevation model there is partly a surface model, so a row of houses can
// stand on a false hump. Inside `reach` metres round the outline the 10 m nodes take the calmest surface that meets the
// untouched nodes around it (each node the mean of its four neighbours), so nothing tears at the edge and a second run
// changes nothing. keep: [x, z, r] circles that stay as they are. All in world metres.
// Returns { at(x, z), pads } with pads for a file in regional-landmarks/bespoke.
// Map tiles: set MVT_DIR where the live host is not reachable (see korea-ground.mjs).
import { koreaGround } from './korea-ground.mjs';

// flat: { level, edge } makes a flat terrace instead: `level` metres above the sea up to `edge` metres round the outline, then an
// even slope back to the ground at `reach`.
export async function levelGround(outline, reach, keep = [], flat = null) {
  const xs = outline.map(p => p[0]), zs = outline.map(p => p[1]), low = v => Math.floor((Math.min(...v) - reach - 20) / 10), high = v => Math.ceil((Math.max(...v) + reach + 20) / 10);
  const i0 = low(xs), j0 = low(zs), n = high(xs) - i0 + 1, m = high(zs) - j0 + 1, { H } = await koreaGround(i0 * 10 - 20, j0 * 10 - 20, (i0 + n) * 10 + 20, (j0 + m) * 10 + 20, { natural: !!flat });
  const away = (x, z) => {
    let d = Infinity, hit = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [a, b] = outline[i], [c, e] = outline[j], u = c - a, v = e - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
      if ((b > z) !== (e > z) && x < u * (z - b) / v + a) hit = !hit;
      d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t));
    }
    return hit ? 0 : d;
  };
  const h = [], free = [], far = [];
  for (let q = 0; q < n * m; q++) {
    const x = (i0 + q % n) * 10, z = (j0 + Math.floor(q / n)) * 10;
    h.push(H(x, z));
    far.push(away(x, z));
    if (far[q] < reach && !keep.some(c => Math.hypot(x - c[0], z - c[1]) < c[2])) free.push(q);
  }
  if (flat) for (const q of free) { const t = Math.max(0, (far[q] - flat.edge) / (reach - flat.edge)); h[q] = flat.level + (h[q] - flat.level) * t * t * (3 - 2 * t); }
  else for (let k = 0; k < 4000; k++) for (const q of free) h[q] = (h[q - 1] + h[q + 1] + h[q - n] + h[q + n]) / 4;
  const level = +h[free[0]].toFixed(1);
  for (const q of free) h[q] = level + Math.round((h[q] - level) * 10) / 10;       // the game keeps decimetres
  const at = (x, z) => {
    const a = x / 10 - i0, b = z / 10 - j0, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, g = (p, r) => h[(j + r) * n + i + p];
    return u + v <= 1 ? g(0, 0) + (g(1, 0) - g(0, 0)) * u + (g(0, 1) - g(0, 0)) * v : g(1, 1) + (g(0, 1) - g(1, 1)) * (1 - u) + (g(1, 0) - g(1, 1)) * (1 - v);
  };
  return { at, pads: [{ level, nodes: free.map(q => [(i0 + q % n) * 10, (j0 + Math.floor(q / n)) * 10, Math.round((h[q] - level) * 10)]) }] };
}
