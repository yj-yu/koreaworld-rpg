import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegionalGuidance } from '../public/traffic-ext/regional-guidance-control.js';
import { PAIR } from '../public/traffic-ext/turn-rules/resolve.js';

const edge = (id, u, v) => ({ id, u, v });
const incoming = edge(1, 0, 2);
const straight = edge(2, 2, 3);
const right = edge(3, 2, 4);
const left = edge(4, 2, 5);

test('construction control is active only inside its declared window', () => {
  let now = Date.parse('2027-01-02T03:00:00Z');
  const g = createRegionalGuidance({ graph: { tb: new Set() }, now: () => now });
  g.publish({ id: 'bridge-a', start: '2027-01-02T02:00:00Z', end: '2027-01-02T04:00:00Z', turns: [[1, 3]] });
  assert.equal(g.isBlocked(incoming, right), true);
  now = Date.parse('2027-01-02T05:00:00Z');
  assert.equal(g.isBlocked(incoming, right), false);
  assert.equal(g.snapshot().activeControls.length, 0);
});

test('surveyed and temporary restrictions remain independent', () => {
  const graph = { tb: new Set([1 * PAIR + 2]) };
  const g = createRegionalGuidance({ graph, now: () => Date.parse('2027-01-02T03:00:00Z') });
  g.publish({ id: 'works', active: true, turns: [[1, 3]] });
  assert.equal(g.isBlocked(incoming, straight), true);
  assert.equal(g.isBlocked(incoming, right), true);
  g.remove('works');
  assert.equal(g.isBlocked(incoming, straight), true);
  assert.equal(g.isBlocked(incoming, right), false);
});

test('no legal turn asks the route planner for one legal detour', async () => {
  const calls = [];
  const g = createRegionalGuidance({
    graph: { tb: new Set([1 * PAIR + 2, 1 * PAIR + 3, 1 * PAIR + 4]) },
    reroute: async ctx => { calls.push(ctx); return { routeId: 'detour-7', legs: [4, 5] }; },
  });
  const result = await g.chooseRoute({ routeId: 'route-1', arriving: incoming }, [straight, right, left]);
  assert.equal(result.status, 'rerouted');
  assert.equal(result.rerouted, true);
  assert.equal(result.route.routeId, 'detour-7');
  assert.equal(calls[0].reason, 'temporary-control');
});

test('route deviation re-routes once and then returns to normal guidance', async () => {
  const g = createRegionalGuidance({
    graph: { tb: new Set() },
    reroute: async ctx => ({ routeId: ctx.routeId + '-recovered' }),
  });
  const first = await g.recover({ routeId: 'route-1', arriving: incoming }, [straight]);
  assert.equal(first.rerouted, false);
  const second = await g.recover({ routeId: 'route-2', arriving: incoming }, [straight]);
  assert.equal(second.deviation.reason, 'route-deviation');
  assert.equal(second.rerouted, true);
  assert.equal(g.state.routeId, 'route-2');
  assert.equal(g.state.phase, 'rerouted');
});

test('state persists only route identity and revision, not stale temporary controls', () => {
  const store = new Map();
  const storage = { getItem: key => store.get(key) || null, setItem: (key, value) => store.set(key, value) };
  const g = createRegionalGuidance({ storage });
  g.publish({ id: 'short-work', active: true, turns: [[1, 4]] });
  g.persist();
  const restored = createRegionalGuidance({ storage });
  assert.equal(restored.restore(), true);
  assert.equal(restored.state.routeId, null);
  assert.equal(restored.snapshot().activeControls.length, 0);
});
test('control removal restores normal guidance after a reroute', async () => {
  const g = createRegionalGuidance({ graph: { tb: new Set() }, reroute: async () => ({ routeId: 'detour' }) });
  g.publish({ id: 'works', active: true, turns: [[1, 2]] });
  const diverted = await g.chooseRoute({ routeId: 'main', arriving: incoming }, [straight]);
  assert.equal(diverted.status, 'rerouted');
  g.remove('works');
  const restored = await g.chooseRoute({ routeId: 'main', arriving: incoming }, [straight]);
  assert.equal(restored.status, 'restored');
  assert.equal(restored.restored, true);
  assert.equal(g.state.reason, 'control-cleared');
});

console.log('[PASS] regional guidance control: time windows, legal detours, deviation recovery, persistence and restore');


test('normalises object turn records without changing the stable pair key', () => {
  const g = createRegionalGuidance({ now: () => Date.parse('2027-01-02T03:00:00Z') });
  g.publish({ id: 'object-work', active: true, turns: [{ from: 1, to: 3 }, { in: 1, out: 4 }] });
  assert.equal(g.isBlocked(incoming, right), true);
  assert.equal(g.isBlocked(incoming, left), true);
  assert.deepEqual(g.snapshot().activeControls[0].turns, [[1, 3], [1, 4]]);
});


test('control feed accepts scheduled controls, rejects malformed rows, and localises the live state', () => {
  let now = Date.parse('2027-01-02T03:00:00Z');
  const g = createRegionalGuidance({ now: () => now });
  const result = g.applyControlFeed({ controls: [
    { id: 'roadwork-hampyeong', kind: 'construction', label: '함평 농촌 교차로', active: true, turns: [[1, 2]] },
    { label: 'missing-id', active: true, turns: [[1, 2]] },
    { id: 'future-market', kind: 'market', start: '2027-01-02T05:00:00Z', turns: [[1, 3]] },
  ] });
  assert.equal(result.accepted.length, 2);
  assert.equal(result.rejected.length, 1);
  assert.equal(g.describeControl(result.accepted[0]).messageKo, '함평 농촌 교차로: 통제 중, 합법 우회 안내');
  assert.equal(g.describeControl({ id: 'future-market', start: '2027-01-02T05:00:00Z', turns: [] }).phase, 'scheduled');
});

test('decisionFor returns a user-facing result for reroute and restore transitions', async () => {
  const g = createRegionalGuidance({
    graph: { tb: new Set([1 * PAIR + 2]) },
    reroute: async () => ({ routeId: 'legal-detour' }),
  });
  g.publish({ id: 'works', label: '지방 공사', active: true, turns: [[1, 2]] });
  const rerouted = await g.decisionFor({ routeId: 'main', arriving: incoming }, [straight]);
  assert.equal(rerouted.status, 'rerouted');
  assert.match(rerouted.messageKo, /합법 우회/);
  g.remove('works');
  const restored = await g.decisionFor({ routeId: 'main', arriving: incoming }, [straight]);
  assert.equal(restored.status, 'restored');
  assert.equal(restored.messageKo, '통제 해제: 기존 안내가 복구됨');
});
