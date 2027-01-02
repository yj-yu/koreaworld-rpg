import assert from 'node:assert/strict';
import { attachRailExpeditionArrivals } from '../public/journey/rail-expedition-bridge.js';

const records = new Map();
const storage = {
  getItem: key => records.get(key) ?? null,
  setItem: (key, value) => records.set(key, String(value)),
};
const route = { id: 'bridge', stops: [{ name: '역A' }, { name: '역B' }] };
const listeners = new Set();
const rail = {
  saved: { 역A: 101 },
  subscribeStamp(listener) { listeners.add(listener); return () => listeners.delete(listener); },
};
const bridge = attachRailExpeditionArrivals(rail, [route], storage);
const prefix = 'kw.railExpedition.observe.v1.';
const read = () => JSON.parse(records.get(prefix + route.id));
assert.equal(read().visits['bridge:0'], 1);
assert.equal(read().visits['bridge:1'] || 0, 0);
rail.saved.역B = 202;
listeners.forEach(listener => listener({ stamped: [{ name: '역B' }] }));
assert.equal(read().visits['bridge:1'], 1);
listeners.forEach(listener => listener({ stamped: [{ name: '역B' }] }));
assert.equal(read().visits['bridge:1'], 1);
bridge.dispose();
rail.saved.역A = 303;
listeners.forEach(listener => listener({ stamped: [{ name: '역A' }] }));
assert.equal(read().visits['bridge:0'], 1);
console.log('[PASS] rail arrival bridge: live stamp → journal visit, idempotent replay, dispose');
