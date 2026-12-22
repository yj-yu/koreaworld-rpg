// Seoul extra car slots: the share in service follows the traffic module's own update time, not the whole frame
// (public/traffic-ext/regional.js extraShare; src/traffic/index.js TR_X, ag.xtra, updTimed)
import assert from 'node:assert';
import fs from 'node:fs';
import { extraShare } from '../public/traffic-ext/regional.js';

const g = globalThis, had = 'document' in g;
g.document = {};
const run = (f, ms, secs, devK = 1, low = false) => { let k; for (let i = 0; i < secs * 10; i++) k = f(.1, ms, devK, low); return k; };
try {
  let f = extraShare();
  assert.equal(run(f, 1.5, 3), 1, 'starts full while traffic is cheap');
  assert.ok(run(f, 5, 2) <= .61, 'steps down while traffic costs over 4 ms');
  const held = run(f, 1, 10);
  assert.ok(held <= .61, 'no growth for 15 s after a step down');
  assert.equal(run(f, 1, 12), 1, 'grows back under 3 ms after the hold');
  assert.equal(run(extraShare(), 1, 2, .8), 0, 'a device slow-down keeps the base fleet');
  assert.equal(run(extraShare(), 1, 2, 1, true), 0, 'low spec keeps the base fleet');
  g.__koopTrafficX = .3; assert.equal(run(extraShare(), 9, 2), .3, '__koopTrafficX sets the share'); delete g.__koopTrafficX;
} finally { if (!had) delete g.document; }
const tr = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
assert.ok(/\(trF \|\|= RX\.extraShare\(\)\)\(dt, trMs, devK, lowSpec\)/.test(tr), 'traffic passes its own update ms to extraShare');
assert.ok(/update: updTimed/.test(tr), 'the exported update is timed');
console.log('[PASS] Seoul extra cars follow what traffic itself costs per frame');
