// Frame budget for the near citizens (public/npc/npc.js update, the far crowd taken out) in the crowd tests.
// Wall-clock on shared machines: the same commit and the same street measured 0.5 to 1.6 ms from one run to the
// next on a 4-core container, with every citizen in the same place (fixed clock and random, December 2026), and
// 0.6 to 1.12 ms on the Full regression runner. A 1 ms gate failed on machine speed, not on code, so the gate is
// 2 ms: it still catches a doubled cost.
export const CITIZEN_MS = 2;
// The far crowd (public/npc/ambient-crowd.js) keeps its .7 ms budget. It holds itself near .5 ms by real time
// (capN), so on a shared runner one window of a scene can read .6 to .9 ms while the next reads .6 (Seomyeon, Saturday
// 14:00, December 2026: slow stretches last a few seconds). A scene is therefore judged on repeated windows on the
// same runner: each window is the median of its short samples. A first window under budget passes at once. After a
// window over budget the scene is measured up to RETRIES more times and must pass two windows of the three (the
// median window), stopping early once two are over. An isolated slow sample or window passes; a slowdown in most
// windows, or for good, fails. tests/crowd-budget-gate.mjs checks these with synthetic timings.
export const AMBIENT_MS = 0.7;
export const RETRIES = 2;

export const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length & 1 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };

// spent: running total of far crowd ms. mark(frames) closes one sample of the current window; again() opens a new
// window of the same scene; ms() is the median of the window medians, in ms a frame (with two windows, their mean).
export function farCrowdSampler(spent) {
  const windows = [[]]; let t = spent();
  return {
    windows, spent,
    mark(frames) { const u = spent(); windows.at(-1).push((u - t) / frames); t = u; },
    again() { windows.push([]); t = spent(); },
    ms: () => +median(windows.map(median)).toFixed(3),
    over: (budget = AMBIENT_MS) => windows.filter(w => median(w) >= budget).length,
  };
}

// Measures the scene again while it reads over budget: block() runs one sample's frames (n of them), six a window.
// The retries are for the far crowd only. near = { get, set } holds the test's near tier counters [time, frames,
// far time at the start]: they are put back after the retries (the far time spent in them moved into the start
// value), so the near cost is read from the same frames whether or not the far crowd was measured again.
export async function settleFarCrowd(ab, block, near, n = 30, budget = AMBIENT_MS) {
  if (!(ab.ms() >= budget)) return;
  const keep = near.get(), a0 = ab.spent();
  for (let i = 0; i < RETRIES && ab.over(budget) < 2; i++) { ab.again(); for (let k = 0; k < 6; k++) { await block(); ab.mark(n); } }
  near.set(keep[0], keep[1], keep[2] + ab.spent() - a0);
}
