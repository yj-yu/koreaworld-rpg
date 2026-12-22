// The far crowd gate in the crowd tests (tests/helpers/crowd-budget.mjs) with synthetic timings: an isolated slow
// sample or window passes, a consistently doubled cost fails, and the near tier keeps its own budget.
import assert from 'node:assert/strict';
import { AMBIENT_MS, CITIZEN_MS, RETRIES, farCrowdSampler, median, settleFarCrowd } from './helpers/crowd-budget.mjs';

// windows: per-frame far crowd ms of each window of six 30-frame samples, as the scene would produce them in turn
const judge = async (near, windows) => {
  let spent = 0, w = 0, k = 0; const step = () => { spent += windows[Math.min(w, windows.length - 1)][k] * 30; if (++k === 6) { k = 0; w++; } };
  const ab = farCrowdSampler(() => spent);
  for (let i = 0; i < 6; i++) { step(); ab.mark(30); }
  await settleFarCrowd(ab, async () => step(), { get: () => [0, 0, 0], set() {} });
  return { pass: near < CITIZEN_MS && !(ab.ms() >= AMBIENT_MS), ms: ab.ms(), tries: ab.windows.length };
};
const avg = a => a.reduce((x, y) => x + y) / a.length;

assert.equal(median([3, 1, 2]), 2); assert.equal(median([4, 1, 2, 3]), 2.5);
const base = [.62, .64, .66, .63, .65, .64];
let r = await judge(.5, [base]);
assert.ok(r.pass && r.tries === 1, 'typical far crowd passes in one window');
// one sample four times slower: the window mean is over budget, the median is not
const spike = [.62, .64, 2.6, .63, .65, .64];
assert.ok(avg(spike) >= AMBIENT_MS);
r = await judge(.5, [spike]); assert.ok(r.pass && r.tries === 1, 'an isolated slow sample is handled');
// a whole slow window (a busy stretch on the runner, as measured at Seomyeon) is measured again and passes
r = await judge(.5, [base.map(v => v + .25), base]); assert.ok(r.pass && r.tries === 3, 'an isolated slow window is handled (two of three pass)');
// a doubled cost is slow in every window, retries included
r = await judge(.5, [base.map(v => v * 2)]); assert.ok(!r.pass && r.tries === 2, 'a consistently doubled far crowd cost is rejected (two windows over, no third)');
assert.equal(RETRIES, 2);
// a recurring slowdown (review on #487): two windows of six samples at 1.30, then four at .65 and two at 1.30.
// The medians are 1.30, 1.30 and .65; 420 of 540 frames ran at 1.30, so this must fail
const D = Array(6).fill(1.3);
r = await judge(.5, [D, D, [.65, 1.3, .65, .65, 1.3, .65]]); assert.ok(!r.pass, `a slowdown in most windows is rejected (${JSON.stringify(r)})`);
// the same with the good window second: slow, fast, slow still fails (one window of three passes)
r = await judge(.5, [D, base, D]); assert.ok(!r.pass && r.tries === 3, `slow, fast, slow is rejected (${JSON.stringify(r)})`);
// the counterexample from review: far tier .65 to 1.30 ms with the near tier at .5 ms
assert.ok((await judge(.5, [Array(6).fill(.65)])).pass && !(await judge(.5, [Array(6).fill(1.3)])).pass, '.65 to 1.30 ms is rejected');
// slow in four samples of six in every window: rejected
assert.ok(!(await judge(.5, [[.65, 1.3, 1.3, .65, 1.3, 1.3]])).pass, 'a doubling in most samples is rejected');
assert.ok(!(await judge(CITIZEN_MS, [base])).pass, 'near tier over its own budget fails');
// The near tier is read from the same frames whatever the far crowd does (review on #487): the crowd tests' own
// bookkeeping, frames() timing npc.update (near and far) into tNpc, the far share taken out by the far crowd clock.
const scene = async (nearWin, farWin) => {
  let tNpc = 0, nNpc = 0, aNpc = 0, spent = 0, w = 0;
  const frames = async n => { for (let k = 0; k < n; k++) { const i = Math.min(w, nearWin.length - 1), j = Math.min(w, farWin.length - 1); tNpc += nearWin[i] + farWin[j]; spent += farWin[j]; nNpc++; } };
  const ambT = () => spent;
  aNpc = ambT(); const ab = farCrowdSampler(ambT);
  for (let k = 0; k < 6; k++) { await frames(30); ab.mark(30); }
  w++;
  await settleFarCrowd(ab, async () => { await frames(30); }, { get: () => [tNpc, nNpc, aNpc], set: (t, n, a) => { tNpc = t; nNpc = n; aNpc = a; } });
  const ms = (tNpc - ambT() + aNpc) / nNpc, amb = ab.ms();
  return { ms: +ms.toFixed(3), amb, tries: ab.windows.length, pass: ms < CITIZEN_MS && !(amb >= AMBIENT_MS) };
};
// near 2.40 ms in the first window and 1.20 ms after it; the far crowd at .65 or .85 ms in its first window
const fast = await scene([2.4, 1.2], [.65, .65]), slow = await scene([2.4, 1.2], [.85, .65]);
assert.ok(fast.tries === 1 && fast.ms === 2.4 && !fast.pass, `near over budget fails (${JSON.stringify(fast)})`);
assert.ok(slow.tries === 3 && slow.ms === 2.4 && slow.amb < AMBIENT_MS && !slow.pass, `a far retry does not dilute the near cost (${JSON.stringify(slow)})`);
const ok = await scene([1.2], [.85, .65]);
assert.ok(ok.tries === 3 && ok.ms === 1.2 && ok.pass, `near unchanged by the far retry (${JSON.stringify(ok)})`);
console.log('[PASS] far crowd gate: isolated slow sample and window handled, doubled cost rejected, near cost independent of far retries');
