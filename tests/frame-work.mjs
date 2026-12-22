// src/frame-work.js: one shared allowance per frame for work that can wait.
import assert from 'node:assert/strict';
import { createFrameWork, runAll } from '../src/frame-work.js';

const busy = ms => { const t = performance.now(); while (performance.now() - t < ms); };
const tick = () => new Promise(r => setImmediate(r));

// All at once: same value, every step taken.
{ let n = 0; const v = runAll((function* () { for (; n < 5; n++) yield; return 'done'; })()); assert.equal(v, 'done'); assert.equal(n, 5); }

// A frame that is already long still moves the work on, and a short one does not take more than its share.
{
  const timers = [], w = createFrameWork({ later: f => timers.push(f) });
  let n = 0;
  const p = w.run((function* () { for (; n < 60; n++) { busy(1); yield; } return n; })());
  w.pump(40); const slow = n; assert.ok(slow >= 1 && slow <= 5, 'a long frame gives about 4 ms, took ' + slow);
  w.pump(0); const quick = n - slow; assert.ok(quick > slow && quick <= 9, 'a short frame gives at most 8 ms, took ' + quick);
  w.cover(30); w.pump(50); assert.ok(n - slow - quick >= 15, 'behind the loading screen pieces are longer');
  w.cover(0); while (w.pending) w.pump(0);
  assert.equal(await p, 60);
}

// Two modules asking at once share the same allowance and keep their order; awaited turns go one per frame.
{
  const w = createFrameWork({ later: () => {} }), log = [];
  const a = w.run((function* () { for (let i = 0; i < 6; i++) { busy(1); log.push('a'); yield; } })());
  const b = w.run((function* () { for (let i = 0; i < 6; i++) { busy(1); log.push('b'); yield; } })());
  const t0 = performance.now(); w.pump(20); assert.ok(performance.now() - t0 < 9, 'both together stay within one allowance');
  while (w.pending) w.pump(0);
  await a; await b; assert.equal(log.join(''), 'aaaaaabbbbbb');
  const got = []; for (let i = 0; i < 3; i++) w.turn().then(() => got.push(i));
  for (let i = 1; i <= 3; i++) { w.pump(0); await tick(); assert.equal(got.length, i, 'one turn a frame'); }
  assert.deepEqual(got, [0, 1, 2]);
}

// A piece that fails rejects its own promise only.
{
  const w = createFrameWork({ later: () => {} });
  const bad = w.run((function* () { yield; throw new Error('broken'); })()), good = w.run((function* () { return 7; })());
  bad.catch(() => {}); while (w.pending) w.pump(0);
  await assert.rejects(bad, /broken/); assert.equal(await good, 7);
}

// Nobody draws (hidden tab, start screen): a timer finishes the work.
{ const w = createFrameWork(); assert.equal(await w.run((function* () { for (let i = 0; i < 50; i++) yield; return 'timer'; })()), 'timer'); await w.turn(); }
console.log('frame work ok');
