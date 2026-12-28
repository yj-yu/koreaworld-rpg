// How high the bed lies. The terrain of the game is a 30 m survey: it knows the hills and dips a line runs through, but not
// the banks that level them, so a track laid on it climbs like a road over a pass. Here the bed never lies under the ground
// and falls away from every high place no steeper than GRADE: earth is only added, never dug.
import { createHeap } from './heap.js';
export const GRADE = .02, HIGHEST = 8, RAMP = .035; // RAMP: down to a road, a platform or a cutting that stays where it is
const { max, min } = Math, SHARE = 1500;

// base: Float64Array, bed on the ground at each place (NaN where no terrain is loaded). fixed: Float64Array, the height a
// place has to keep, NaN elsewhere. E: links [other, metres, ...]. Returns the bed heights.
// Yields now and then, the caller looks at the clock.
export function* raise(base, fixed, E) {
  const n = base.length, top = new Float64Array(n).fill(Infinity), Y = Float64Array.from(base), heap = createHeap(n + 16);
  let work = 0;
  // Ceilings first: no higher than a ramp away from what stays.
  for (let i = 0; i < n; i++) if (fixed[i] === fixed[i]) { top[i] = fixed[i]; Y[i] = fixed[i]; heap.push(-top[i], i); }
  while (heap.size) {
    if (++work % SHARE === 0) yield;
    const i = heap.pop(), v = -heap.value; if (v > top[i]) continue;
    for (let k = 0, L = E[i]; k < L.length; k += 2) { const j = L[k], c = v + RAMP * L[k + 1]; if (c < top[j] && c < (base[j] === base[j] ? base[j] + HIGHEST : Infinity)) { top[j] = c; heap.push(-c, j); } }
  }
  const lid = i => min(base[i] + HIGHEST, max(base[i], top[i]));
  for (let i = 0; i < n; i++) if (Y[i] === Y[i]) heap.push(Y[i], i);
  while (heap.size) {
    if (++work % SHARE === 0) yield;
    const i = heap.pop(), v = heap.value; if (v < Y[i]) continue;
    for (let k = 0, L = E[i]; k < L.length; k += 2) {
      const j = L[k]; if (fixed[j] === fixed[j] || base[j] !== base[j]) continue;
      const c = min(v - GRADE * L[k + 1], lid(j));
      if (c > Y[j] + .001) { Y[j] = c; heap.push(c, j); }
    }
  }
  return Y;
}
