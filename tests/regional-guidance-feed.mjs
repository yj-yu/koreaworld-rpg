import assert from 'node:assert/strict';
import { createRegionalGuidance } from '../public/traffic-ext/regional-guidance-control.js';
import { createRegionalControlFeedSync } from '../public/traffic-ext/regional-guidance-feed.js';

const store = new Map();
const storage = { getItem: key => store.get(key) || null, setItem: (key, value) => store.set(key, value) };
let now = Date.parse('2027-01-02T03:00:00Z');
const guidance = createRegionalGuidance({ storage, now: () => now });
const sync = createRegionalControlFeedSync(guidance, { now: () => now });
const map = { regionalControlFeed: { controls: [
  { id: 'hampyeong-market', label: '함평 오일장 교차로', start: '2027-01-02T02:00:00Z', end: '2027-01-02T04:00:00Z', turns: [[11, 12]] },
] } };

let result = sync({ map });
assert.equal(result.changed, true);
assert.deepEqual(guidance.snapshot().controlIds, ['hampyeong-market']);
assert.equal(guidance.snapshot().instruction.action, 'reroute');
assert.equal(sync({ map }).changed, false, 'unchanged feed is not replanned every 500 ms');

map.regionalControlFeed = { controls: [] };
result = sync({ map });
assert.equal(result.changed, true);
assert.deepEqual(result.removed, ['hampyeong-market']);
assert.equal(guidance.snapshot().state.phase, 'restored');
assert.equal(guidance.snapshot().instruction.action, 'resume');

sync.remember({ controls: [{ id: 'manual', active: true, turns: [[11, 13]] }] });
map.regionalControls = [{ id: 'manual', active: true, turns: [[11, 13]] }];
assert.equal(sync({ map }).changed, false, 'manual API and map feed share one fingerprint');
assert.deepEqual(sync.lastFeed(), { controls: [{ id: 'manual', active: true, turns: [[11, 13]] }] });
console.log('[PASS] regional control feed: live source sync, deduped replans, clear recovery, and persistence');
