import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegionalGuidance } from '../public/traffic-ext/regional-guidance-control.js';

const edge = (id, u, v) => ({ id, u, v });
const incoming = edge(11, 0, 2);
const exit = edge(12, 2, 3);

test('scheduled controls are exposed without leaking into the worker active list', () => {
  let now = Date.parse('2027-01-02T03:00:00Z');
  const g = createRegionalGuidance({ now: () => now });
  g.publish({ id: 'market-window', label: '함평 장날 교차로', start: '2027-01-02T05:00:00Z', end: '2027-01-02T07:00:00Z', turns: [[11, 12]] });
  const s = g.snapshot();
  assert.deepEqual(s.activeControls, []);
  assert.deepEqual(s.scheduledControls.map(x => x.id), ['market-window']);
  assert.equal(s.controlTimeline[0].phase, 'scheduled');
  now = Date.parse('2027-01-02T05:30:00Z');
  const live = g.sync();
  assert.deepEqual(live.scheduledControls, []);
  assert.deepEqual(live.activeControlLabels, ['함평 장날 교차로']);
});

test('a delivered reroute returns the phone state to guiding exactly once', async () => {
  const updates = [];
  const g = createRegionalGuidance({
    onStatus: s => updates.push(s),
    reroute: async () => ({ routeId: 'legal-detour' }),
  });
  g.acceptRoute('main');
  g.publish({ id: 'works', active: true, turns: [[11, 12]] });
  const result = await g.recover({ routeId: 'off-route' }, []);
  assert.equal(result.status, 'rerouted');
  assert.equal(g.state.phase, 'rerouted');
  const completed = g.completeRoute('legal-detour', { from: 'rerouted' });
  assert.equal(completed.state.phase, 'guiding');
  assert.equal(completed.state.reason, null);
  assert.equal(g.completeRoute('legal-detour').state.phase, 'guiding');
  assert.ok(updates.some(s => s.state.phase === 'guiding'));
});

test('expiry and explicit removal both restore normal guidance without duplicate controls', () => {
  let now = Date.parse('2027-01-02T03:00:00Z');
  const g = createRegionalGuidance({ now: () => now });
  g.publish({ id: 'short', start: '2027-01-02T02:00:00Z', end: '2027-01-02T04:00:00Z', turns: [[11, 12]] });
  assert.equal(g.isBlocked(incoming, exit), true);
  now = Date.parse('2027-01-02T04:00:00Z');
  assert.equal(g.sync().messageKo, '통제 해제: 기존 안내가 복구됨');
  assert.equal(g.clear(), false);
  g.publish({ id: 'manual', active: true, turns: [[11, 12]] });
  assert.equal(g.remove('manual'), true);
  assert.equal(g.remove('manual'), false);
  assert.equal(g.snapshot().activeControls.length, 0);
});

test('removing a control persists the restored route state for a fresh session', () => {
  const store = new Map();
  const storage = { getItem: key => store.get(key) || null, setItem: (key, value) => store.set(key, value) };
  const g = createRegionalGuidance({ storage });
  g.publish({ id: 'persisted-work', active: true, turns: [[11, 12]] });
  assert.equal(g.remove('persisted-work'), true);
  const fresh = createRegionalGuidance({ storage });
  assert.equal(fresh.restore(), true);
  assert.deepEqual(fresh.snapshot().activeControls, []);
  assert.equal(fresh.state.phase, 'restored');
  assert.equal(fresh.state.reason, 'control-cleared');
});

console.log('[PASS] regional guidance lifecycle: scheduled surface, route completion, expiry, idempotent restore and persisted clear');
