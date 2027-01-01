// B2 lines: joined where one piece ends and the next begins, thinned, and cut at the borders of the 500 m cells.
import { isKerb } from '../../../public/traffic-ext/road-marks/format.js';
const { ceil, floor, hypot, max, min } = Math;

// Douglas-Peucker in plan. The first and last point stay.
export function thin(P, tolerance) {
  const keep = new Uint8Array(P.length), stack = [[0, P.length - 1]];
  keep[0] = keep[P.length - 1] = 1;
  while (stack.length) {
    const [i, j] = stack.pop(), [x, z] = P[i], dx = P[j][0] - x, dz = P[j][1] - z, l = dx * dx + dz * dz;
    let at = 0, worst = tolerance * tolerance;
    for (let k = i + 1; k < j; k++) {
      const a = P[k][0] - x, b = P[k][1] - z, t = l ? max(0, min(1, (a * dx + b * dz) / l)) : 0;
      const d = (a - t * dx) ** 2 + (b - t * dz) ** 2;
      if (d > worst) { worst = d; at = k; }
    }
    if (at) { keep[at] = 1; stack.push([i, at], [at, j]); }
  }
  return P.filter((_, i) => keep[i]);
}
// Laid lines keep 5 cm. A kerb line only says which stretch of the road's own line it colours.
export const tolerance = code => isKerb(code) ? .25 : .05;

// Join lines of one code and survey date end to start. Where three meet, or directions differ by over 45 degrees, they stay apart.
export function chain(lines) {
  const key = (line, [x, z]) => line.code + ',' + line.date + ',' + Math.round(x * 20) + ',' + Math.round(z * 20);
  const starts = new Map(), ends = new Map(), next = new Array(lines.length), hasBefore = new Uint8Array(lines.length);
  const put = (map, k, i) => map.set(k, map.has(k) ? -1 : i);
  lines.forEach((line, i) => { put(starts, key(line, line.P[0]), i); put(ends, key(line, line.P.at(-1)), i); });
  for (const [k, i] of starts) {
    const j = ends.get(k);
    if (i < 0 || !(j >= 0) || i === j) continue;
    const [a, b] = lines[j].P.slice(-2), [c, d] = lines[i].P;
    const ux = b[0] - a[0], uz = b[1] - a[1], vx = d[0] - c[0], vz = d[1] - c[1];
    if (ux * vx + uz * vz < .707 * hypot(ux, uz) * hypot(vx, vz)) continue;
    next[j] = i; hasBefore[i] = 1;
  }
  const out = [], done = new Uint8Array(lines.length);
  // The second pass takes closed rings, which have no first line.
  for (const ring of [false, true]) for (let i = 0; i < lines.length; i++) {
    if (done[i] || !ring && hasBefore[i]) continue;
    const P = lines[i].P.slice();
    done[i] = 1;
    for (let k = next[i]; k !== undefined && !done[k]; k = next[k]) { P.push(...lines[k].P.slice(1)); done[k] = 1; }
    out.push({ code: lines[i].code, date: lines[i].date, P });
  }
  return out;
}

// Pieces inside single cells: calls emit(i, j, points). Both sides of a border get the same point on it.
export function cut(P, size, emit) {
  let piece = [P[0]], cell = null;
  const flush = () => { if (cell && piece.length > 1) emit(...cell, piece); };
  for (let k = 1; k < P.length; k++) {
    const [x, z] = P[k - 1], dx = P[k][0] - x, dz = P[k][1] - z, at = [0, 1];
    for (const [a, d] of [[x, dx], [z, dz]]) if (d) {
      const lo = min(a, a + d), hi = max(a, a + d);
      for (let q = ceil(lo / size) * size; q < hi; q += size) if (q > lo) at.push((q - a) / d);
    }
    at.sort((a, b) => a - b);
    for (let n = 1; n < at.length; n++) {
      const s = at[n - 1], t = at[n];
      if (t - s < 1e-9) continue;
      const mid = [x + dx * (s + t) / 2, z + dz * (s + t) / 2].map(v => floor(v / size));
      if (!cell || cell[0] !== mid[0] || cell[1] !== mid[1]) { flush(); piece = [[x + dx * s, z + dz * s]]; cell = mid; }
      piece.push([x + dx * t, z + dz * t]);
    }
  }
  flush();
}
export const lengthOf = P => P.reduce((s, p, i) => i ? s + hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0);
