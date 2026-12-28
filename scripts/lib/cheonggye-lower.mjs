// The cycle path from Gosanja Bridge to Ttukseom Hangang Park: its line, resampled, and the terrace it runs on beside the lower Cheonggyecheon.
import fs from 'node:fs';
export const LOWER = JSON.parse(fs.readFileSync(new URL('../../data/cheonggye-ttukseom-cycle.json', import.meta.url), 'utf8'));
// [x, z, metres along] every `step` metres
export function lowerLine(step = 5, P = LOWER.pts) {
  const out = []; let s = 0, next = 0;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az);
    for (; next <= s + L; next += step) { const t = (next - s) / L; out.push([ax + (bx - ax) * t, az + (bz - az) * t, next]); }
    s += L;
  }
  return out;
}
export function benchAt(s) {
  const A = LOWER.bench.at.find(a => s >= a[0][0] && s <= a.at(-1)[0]); if (!A) return null;
  const i = A.findIndex((a, k) => k && a[0] >= s), [s0, y0] = A[i - 1], [s1, y1] = A[i], t = (s - s0) / (s1 - s0);
  return y0 + (y1 - y0) * t;
}
