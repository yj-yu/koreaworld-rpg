// Seoul extra car slots: the share in service follows the traffic module's own update time, not the whole frame
// (public/traffic-ext/regional.js extraShare; src/traffic/index.js TR_X, ag.xtra, updTimed)
import assert from 'node:assert';
import fs from 'node:fs';
import { extraShare } from '../public/traffic-ext/regional.js';

const g = globalThis, had = 'document' in g;
g.document = {};
const run = (f, ms, secs, devK = 1, low = false, frame = 12) => { let k; for (let i = 0; i < secs * 10; i++) k = f(.1, ms, devK, low, () => frame); return k; };
try {
  let f = extraShare();
  assert.equal(run(f, 1.5, .5), 0, 'starts off');
  assert.equal(run(f, 1.5, 11), 1, 'grows while the frame and traffic are cheap');
  assert.ok(run(f, 5, 2) <= .61, 'steps down while traffic costs over 3.5 ms');
  const held = run(f, 1, 10);
  assert.ok(held <= .61, 'no growth for 15 s after a step down');
  assert.equal(run(f, 1, 12), 1, 'grows back after the hold');
  f = extraShare(); assert.equal(run(f, 1, 12, 1, false, 23), 0, 'a 23 ms frame (reference Mac, 2026-12-22) keeps the base fleet');
  f = extraShare(); run(f, 1, 12); assert.ok(run(f, 1, 2, 1, false, 20) <= .61, 'a frame over 18 ms steps down');
  assert.equal(run(extraShare(), 1, 2, .8), 0, 'a device slow-down keeps the base fleet');
  assert.equal(run(extraShare(), 1, 2, 1, true, 33), 0, 'a phone at 30 frames a second keeps the base fleet');
  g.__koopTrafficX = .3; assert.equal(run(extraShare(), 9, 2), .3, '__koopTrafficX sets the share'); delete g.__koopTrafficX;
} finally { if (!had) delete g.document; }
const tr = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
assert.ok(/\(trF \|\|= RX\.extraShare\(\)\)\(dt, trMs, devK, lowSpec, devF\?\.ema\)/.test(tr), 'traffic passes its own update ms to extraShare');
assert.ok(/update: updTimed/.test(tr), 'the exported update is timed');
console.log('[PASS] Seoul extra cars stay off unless the frame and traffic both have room');
