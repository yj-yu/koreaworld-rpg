// The Seoul City Wall between Naksan-gil and Heunginjimun Park (data/naksan/wall.json) as a ruler:
// s = metres along the wall from the north, d = metres across it, inside the city below 0, outside above 0.
import { readFileSync } from 'node:fs';

export const { line: LINE, gates: GATES } = JSON.parse(readFileSync(new URL('../../data/naksan/wall.json', import.meta.url), 'utf8'));
const S = [0]; for (let i = 1; i < LINE.length; i++) S.push(S[i - 1] + Math.hypot(LINE[i][0] - LINE[i - 1][0], LINE[i][1] - LINE[i - 1][1]));
export const LENGTH = S.at(-1);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), step = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
/** Direction at a metre of the wall, turned evenly round the corners so that offsets stay smooth */
const dir = i => { const a = LINE[Math.max(0, i - 1)], b = LINE[i], c = LINE[Math.min(LINE.length - 1, i + 1)]; let x = 0, z = 0;
  for (const [p, q] of [[a, b], [b, c]]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l) { x += (q[0] - p[0]) / l; z += (q[1] - p[1]) / l; } } const l = Math.hypot(x, z); return [x / l, z / l]; };
const DIR = LINE.map((_, i) => dir(i));
/** World point at s, d */
export function at(s, d = 0) {
  let i = 0; while (i < LINE.length - 2 && S[i + 1] < s) i++;
  const t = clamp((s - S[i]) / (S[i + 1] - S[i]), 0, 1), k = j => LINE[i][j] + (LINE[i + 1][j] - LINE[i][j]) * t;
  let ux = DIR[i][0] + (DIR[i + 1][0] - DIR[i][0]) * t, uz = DIR[i][1] + (DIR[i + 1][1] - DIR[i][1]) * t; const l = Math.hypot(ux, uz); ux /= l; uz /= l;
  return { x: k(0) + uz * d, z: k(1) - ux * d, ux, uz };
}
/** Nearest metre of the wall and the signed distance to it */
export function where(x, z) {
  let best = { d: Infinity, s: 0 }, D = Infinity;
  for (let i = 0; i + 1 < LINE.length; i++) {
    const [ax, az] = LINE[i], dx = LINE[i + 1][0] - ax, dz = LINE[i + 1][1] - az, L = S[i + 1] - S[i], t = clamp(((x - ax) * dx + (z - az) * dz) / (L * L), 0, 1);
    const h = Math.hypot(x - ax - t * dx, z - az - t * dz); if (h >= D) continue;
    D = h; best = { s: S[i] + t * L, d: ((x - ax) * dz - (z - az) * dx > 0 ? 1 : -1) * h };
  }
  return best;
}
/** A value given at some metres of the wall, straight in between */
export const along = rows => s => { let i = 0; while (i < rows.length - 2 && rows[i + 1][0] < s) i++; const [a, b] = [rows[i], rows[i + 1]]; return a[1] + (b[1] - a[1]) * clamp((s - a[0]) / (b[0] - a[0]), 0, 1); };
