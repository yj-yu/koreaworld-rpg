// src/frame-work.js: one shared allowance per frame for work that can wait.
import assert from 'node:assert/strict';
import { createFrameWork, runAll } from '../src/frame-work.js';

// The clock of this test: only the work itself takes time, so a busy machine cannot change what a frame gets.
let clock = 1000; performance.now = () => clock;
const busy = ms => { clock += ms; };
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
  assert.equal(w.extra, 0, 'layers with their own allowance get nothing on top in play');
  w.cover(8); assert.equal(w.extra, 0, 'nor behind the start screen, whose cards must scroll'); w.cover(30); assert.equal(w.extra, 30);
  w.pump(50); assert.ok(n - slow - quick >= 15, 'behind the loading screen pieces are longer');
  w.cover(0); assert.equal(w.extra, 0); while (w.pending) w.pump(0);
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
// Behind the loading screen the gaps between two pictures are used as well.
{
  const timers = [], w = createFrameWork({ later: (f, ms) => timers.push([f, ms]) });
  let n = 0;
  w.cover(24); w.pump(0); void w.run((function* () { for (; n < 40; n++) { busy(1); yield; } })());
  timers.shift()[0](); assert.ok(n >= 10, 'the gap is used, took ' + n); assert.equal(timers[0][1], 0);
  w.cover(0); w.pump(0); const had = n; timers.shift()[0](); assert.equal(n, had, 'in play only frames move the work on');
}
console.log('frame work ok');
