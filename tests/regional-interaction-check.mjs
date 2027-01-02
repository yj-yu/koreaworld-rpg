import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegionalGuidance } from '../public/traffic-ext/regional-guidance-control.js';
import { PAIR } from '../public/traffic-ext/turn-rules/resolve.js';

const edge = (id, u, v, dx1, dz1, dx0 = dx1, dz0 = dz1) => ({ id, u, v, dx1, dz1, dx0, dz0, L: 80 });
const arriving = edge(21, 0, 2, 0, -1);
const straight = edge(22, 2, 3, 0, -1);
const right = edge(23, 2, 4, 1, 0);
const left = edge(24, 2, 5, -1, 0);

test('junction verdict combines surveyed turn limits, temporary works and U-turn safety', async () => {
  const now = Date.parse('2027-01-02T05:00:00Z');
  const guidance = createRegionalGuidance({
    graph: { tb: new Set([arriving.id * PAIR + straight.id]) },
    now: () => now,
  });
  guidance.publish({
    id: 'hamyang-junction', label: '함평 장날 교차로', active: true,
    turns: [[arriving.id, right.id]],
  });
  const verdict = await guidance.decisionFor({ routeId: 'route-a', arriving }, [straight, right, left]);
  assert.equal(verdict.status, 'ok');
  assert.deepEqual(verdict.legal.map(x => x.id), [24]);
  assert.deepEqual(verdict.blockedReasons.map(x => x.reason), ['turn-restriction', 'temporary-control']);
  assert.deepEqual(verdict.blockedBy, [{ id: 'hamyang-junction', label: '함평 장날 교차로' }]);
});

test('scheduled work changes the shared instruction only at its active window', () => {
  let now = Date.parse('2027-01-02T05:00:00Z');
  const guidance = createRegionalGuidance({ now: () => now });
  guidance.publish({ id: 'market-window', label: '함평 오일장 통제', start: '2027-01-02T06:00:00Z', end: '2027-01-02T08:00:00Z', turns: [[21, 23]] });
  assert.equal(guidance.snapshot().scheduledControls.length, 1);
  assert.equal(guidance.snapshot().instruction.action, 'follow');
  now = Date.parse('2027-01-02T06:30:00Z');
  assert.equal(guidance.snapshot().activeControls.length, 1);
  assert.equal(guidance.snapshot().instruction.action, 'reroute');
  assert.equal(guidance.snapshot().nextTransition, '2027-01-02T08:00:00.000Z');
});

test('deviation triggers exactly one legal reroute and clear restores the next instruction', async () => {
  let calls = 0;
  const guidance = createRegionalGuidance({ reroute: async context => {
    calls++;
    assert.equal(context.reason, 'route-deviation');
    return { routeId: 'legal-detour-1' };
  } });
  guidance.publish({ id: 'roadworks', label: '지방 교차로 공사', active: true, turns: [[21, 23]] });
  guidance.acceptRoute('main-route');
  const rerouted = await guidance.recover({ routeId: 'off-route', arriving }, [left]);
  assert.equal(rerouted.status, 'rerouted');
  assert.equal(calls, 1);
  assert.equal(guidance.snapshot().instruction.action, 'reroute');
  guidance.clear();
  assert.equal(guidance.snapshot().instruction.action, 'resume');
  assert.equal(guidance.snapshot().messageKo, '통제 해제: 기존 안내가 복구됨');
});

test('control persistence keeps the interaction state across a fresh vehicle session', () => {
  const data = new Map();
  const storage = { getItem: key => data.get(key) || null, setItem: (key, value) => data.set(key, value) };
  const first = createRegionalGuidance({ storage });
  first.publish({ id: 'saved-work', active: true, turns: [[21, 23]] });
  first.acceptRoute('detour-1');
  first.persist();
  const second = createRegionalGuidance({ storage });
  assert.equal(second.restore(), true);
  assert.equal(second.state.routeId, 'detour-1');
  assert.equal(second.snapshot().activeControls[0].id, 'saved-work');
  assert.equal(second.snapshot().instruction.action, 'reroute');
});

console.log('[PASS] regional interaction: junction verdict, timed controls, deviation reroute, restore and persistence');


test('repeated deviation reports with the same key invoke one reroute until a route completes', async () => {
  let calls = 0;
  const guidance = createRegionalGuidance({
    reroute: async () => { calls++; return { routeId: 'detour-once' }; },
  });
  guidance.acceptRoute('main-route');
  const first = await guidance.recover({ routeId: 'off-route', deviationKey: 'frame-1' }, []);
  const second = await guidance.recover({ routeId: 'off-route', deviationKey: 'frame-1' }, []);
  assert.equal(first.status, 'rerouted');
  assert.equal(second.deviation.suppressed, true);
  assert.equal(guidance.state.rerouteCount, 1);
  assert.equal(calls, 1);
  guidance.completeRoute('detour-once');
  assert.equal(guidance.state.deviationKey, null);
  void calls;
});
