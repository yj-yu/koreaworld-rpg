import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegionalGuidance } from '../public/traffic-ext/regional-guidance-control.js';
import { vehicleGuidance } from '../public/traffic-ext/regional-guidance-runtime.js';
import { PAIR } from '../public/traffic-ext/turn-rules/resolve.js';

const edge = (id, u, v, dx1 = 0, dz1 = -1) => ({
  id, u, v, dx1, dz1, dx0: dx1, dz0: dz1, L: 80,
});
const incoming = edge(101, 0, 2);
const straight = edge(102, 2, 3);
const right = edge(103, 2, 4, 1, 0);
const left = edge(104, 2, 5, -1, 0);

test('multiple active works explain the blocked transition and choose the legal exit', async () => {
  let now = Date.parse('2027-01-02T06:00:00Z');
  const g = createRegionalGuidance({
    now: () => now,
    graph: { tb: new Set() },
  });
  g.applyControlFeed({ controls: [
    { id: 'market-turn', label: '함평 오일장', start: '2027-01-02T05:00:00Z', end: '2027-01-02T07:00:00Z', turns: [[101, 103]] },
    { id: 'bridge-turn', label: '나주 공사', active: true, turns: [{ from: 101, to: 102 }] },
  ] });
  const result = await g.decisionFor({ routeId: 'regional-main', arriving: incoming }, [straight, right, left]);
  assert.equal(result.status, 'ok');
  assert.deepEqual(result.legal.map(edge => edge.id), [104]);
  assert.deepEqual(result.blockedBy.map(control => control.id).sort(), ['bridge-turn', 'market-turn']);
  assert.deepEqual(result.decision.legalExitIds, [104]);
  assert.equal(result.decision.rerouteCount, 0);
});

test('successful deviation publishes and persists the reroute state before the worker returns', async () => {
  const saved = new Map();
  const updates = [];
  const g = createRegionalGuidance({
    storage: { getItem: key => saved.get(key) || null, setItem: (key, value) => saved.set(key, value) },
    onStatus: snapshot => updates.push(snapshot),
    reroute: async () => ({ routeId: 'legal-detour' }),
  });
  g.acceptRoute('main-route');
  const result = await g.recover({ routeId: 'off-route', deviationKey: 'frame-17' }, []);
  assert.equal(result.status, 'rerouted');
  assert.equal(result.decision.rerouteCount, 1);
  assert.equal(updates.at(-1).state.phase, 'rerouted');
  const fresh = createRegionalGuidance({
    storage: { getItem: key => saved.get(key) || null, setItem: (key, value) => saved.set(key, value) },
  });
  assert.equal(fresh.restore(), true);
  assert.equal(fresh.state.rerouteCount, 1);
  assert.equal(fresh.state.reason, 'route-deviation');
});

test('failed deviation leaves a legal local turn and exposes a retry-safe payload', async () => {
  const g = createRegionalGuidance({ reroute: async () => null });
  g.acceptRoute('main-route');
  const result = await g.recover({ routeId: 'off-route', deviationKey: 'frame-18', arriving: incoming }, [right]);
  assert.equal(result.status, 'ok');
  assert.equal(result.rerouteFailed, true);
  assert.deepEqual(result.decision.legalExitIds, [103]);
  const payload = vehicleGuidance(g.snapshot());
  assert.equal(payload.canResume, true);
  assert.deepEqual(payload.decision.legalExitIds, [103]);
});

test('scheduled work disappears from the active payload after an authoritative empty feed', () => {
  const now = Date.parse('2027-01-02T06:00:00Z');
  const g = createRegionalGuidance({ now: () => now });
  g.applyControlFeed([{ id: 'scheduled', start: '2027-01-02T07:00:00Z', end: '2027-01-02T08:00:00Z', turns: [[101, 103]] }]);
  assert.deepEqual(g.snapshot().scheduledControls.map(control => control.id), ['scheduled']);
  const refreshed = g.replaceControlFeed([]);
  assert.deepEqual(refreshed.removed, ['scheduled']);
  assert.deepEqual(g.snapshot().scheduledControls, []);
  assert.equal(g.snapshot().messageKo, null);
});

test('turn policy keys stay compatible with the worker contract', () => {
  assert.equal(101 * PAIR + 102, 101000102);
});

console.log('[PASS] regional recovery lifecycle: multi-control legality, live persistence, local fallback and schedule reconciliation');
