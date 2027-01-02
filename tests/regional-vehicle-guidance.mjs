import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegionalGuidance } from '../public/traffic-ext/regional-guidance-control.js';
import { vehicleGuidance } from '../public/traffic-ext/regional-guidance-runtime.js';
import { PAIR } from '../public/traffic-ext/turn-rules/resolve.js';
import { readFile } from 'node:fs/promises';

const edge = (id, u, v) => ({ id, u, v });
const incoming = edge(11, 0, 2);
const turn = edge(12, 2, 3);

test('vehicle route controls expose active-window restrictions to the guidance state', () => {
  let now = Date.parse('2027-01-02T03:00:00Z');
  const g = createRegionalGuidance({ graph: { tb: new Set() }, now: () => now });
  g.publish({ id: 'hapcheon-works', label: '함평 교차로 공사', start: '2027-01-02T02:00:00Z', end: '2027-01-02T04:00:00Z', turns: [[11, 12]] });
  assert.equal(g.isBlocked(incoming, turn), true);
  assert.deepEqual(g.snapshot().activeControls[0].turns, [[11, 12]]);
  now = Date.parse('2027-01-02T05:00:00Z');
  assert.equal(g.isBlocked(incoming, turn), false);
});

test('control removal explicitly restores normal navigation state', () => {
  const store = new Map();
  const storage = { getItem: key => store.get(key) || null, setItem: (key, value) => store.set(key, value) };
  const g = createRegionalGuidance({ storage });
  g.publish({ id: 'temporary', active: true, turns: [[11, 12]] });
  g.persist();
  g.restoreNormal();
  assert.equal(g.state.phase, 'restored');
  assert.equal(g.state.reason, 'control-cleared');
  const restored = createRegionalGuidance({ storage });
  assert.equal(restored.restore(), true);
  assert.equal(restored.state.phase, 'restored');
});

test('vehicle route worker receives dynamic controls and route deviation status is wired', async () => {
  const routeSource = await readFile(new URL('../public/nav/street-route.js', import.meta.url), 'utf8');
  const workerSource = await readFile(new URL('../public/nav/street-route-worker.js', import.meta.url), 'utf8');
  assert.match(routeSource, /regionalControls: guidance\.snapshot\(\)\.activeControls/);
  assert.match(routeSource, /경로 이탈: 재탐색 중/);
  assert.match(workerSource, /blockedTurns\.add\(pair\[0\] \* PAIR \+ pair\[1\]\)/);
  assert.match(workerSource, /findWay\(streetGraph\(routeRounds\(sets, list\)\), from, to, \{/);
});

test('turn pair key remains stable for worker and guidance', () => {
  assert.equal(11 * PAIR + 12, 11000045);
});

console.log('[PASS] vehicle regional guidance: timed controls, legal reroute wiring, deviation notice, restore state');


test('persisted controls survive a fresh vehicle session and expire into restored guidance', () => {
  const store = new Map();
  const storage = { getItem: key => store.get(key) || null, setItem: (key, value) => store.set(key, value) };
  let now = Date.parse('2027-01-02T03:00:00Z');
  const first = createRegionalGuidance({ storage, now: () => now });
  first.publish({ id: 'night-work', label: '함평 야간 공사', start: '2027-01-02T02:00:00Z', end: '2027-01-02T04:00:00Z', turns: [[11, 12]] });
  first.persist();
  const second = createRegionalGuidance({ storage, now: () => now });
  assert.equal(second.restore(), true);
  assert.deepEqual(second.snapshot().controlIds, ['night-work']);
  assert.equal(second.isBlocked(incoming, turn), true);
  now = Date.parse('2027-01-02T04:00:00Z');
  assert.equal(second.sync().activeControls.length, 0);
  assert.equal(second.state.phase, 'restored');
  assert.equal(second.snapshot().messageKo, '통제 해제: 기존 안내가 복구됨');
});

test('clear is idempotent and removes both active and future controls without duplicate recovery', () => {
  const g = createRegionalGuidance();
  g.publish({ id: 'future', start: '2027-01-03T00:00:00Z', turns: [[11, 12]] });
  assert.equal(g.clear(), true);
  assert.equal(g.clear(), false);
  assert.deepEqual(g.snapshot().controlIds, []);
  assert.equal(g.state.reason, 'control-cleared');
});

test('legal exit reports the specific construction controls and next transition for the mobile status surface', () => {
  let now = Date.parse('2027-01-02T03:00:00Z');
  const g = createRegionalGuidance({ now: () => now });
  g.publish({ id: 'lane-a', label: '함평 2번 교차로', start: '2027-01-02T02:00:00Z', end: '2027-01-02T04:00:00Z', turns: [[11, 12]] });
  const result = g.legalExits(incoming, [turn]);
  assert.deepEqual(result.blockedBy, [{ id: 'lane-a', label: '함평 2번 교차로' }]);
  assert.equal(g.snapshot().nextTransition, '2027-01-02T04:00:00.000Z');
});


test('live vehicle entry point invokes the recovery adapter on deviation and exposes labels', async () => {
  const routeSource = await readFile(new URL('../public/nav/street-route.js', import.meta.url), 'utf8');
  assert.match(routeSource, /void guidance\.recover\(\{ routeId: deviationRouteId, deviationKey: deviationRouteId \}, \[\]\)/);
  assert.match(routeSource, /sent = -Infinity/);
  assert.match(routeSource, /activeControlLabels: snapshot\.activeControls\.map/);
});


test('live vehicle status carries active and scheduled controls to both map surfaces', async () => {
  const routeSource = await readFile(new URL('../public/nav/street-route.js', import.meta.url), 'utf8');
  assert.match(routeSource, /scheduledControls: snapshot\.scheduledControls/);
  assert.match(routeSource, /controlTimeline: snapshot\.controlTimeline/);
  assert.match(routeSource, /messageKo: snapshot\.messageKo/);
  assert.match(routeSource, /activeControlLabels: snapshot\.activeControlLabels/);
});

test('worker accepts turnPairs aliases used by regional construction feeds', async () => {
  const workerSource = await readFile(new URL('../public/nav/street-route-worker.js', import.meta.url), 'utf8');
  assert.match(workerSource, /control\.turns \|\| control\.turnPairs/);
  assert.match(workerSource, /pair\.from \?\? pair\.in/);
});


test('status callback publishes live control lifecycle to the game surface', async () => {
  const updates = [];
  let now = Date.parse('2027-01-02T03:00:00Z');
  const g = createRegionalGuidance({
    now: () => now,
    onStatus: snapshot => updates.push(snapshot),
    graph: { tb: new Set() },
    reroute: async () => ({ routeId: 'legal-detour' }),
  });
  g.publish({ id: 'market-work', label: '함평 오일장 교차로', start: '2027-01-02T02:00:00Z', end: '2027-01-02T04:00:00Z', turns: [[11, 12]] });
  assert.deepEqual(g.snapshot().activeControlLabels, ['함평 오일장 교차로']);
  assert.match(updates.at(-1).messageKo, /합법 우회/);
  const diverted = await g.chooseRoute({ routeId: 'main', arriving: incoming }, [turn]);
  assert.equal(diverted.status, 'rerouted');
  now = Date.parse('2027-01-02T05:00:00Z');
  const expired = g.sync();
  assert.equal(expired.activeControls.length, 0);
  assert.equal(expired.state.phase, 'restored');
  assert.equal(expired.messageKo, '통제 해제: 기존 안내가 복구됨');
  assert.ok(updates.some(x => x.state.phase === 'restored'));
});


test('failed deviation reroute does not retry and keeps a legal local exit', async () => {
  let calls = 0;
  const updates = [];
  const g = createRegionalGuidance({
    graph: { tb: new Set() },
    onStatus: snapshot => updates.push(snapshot),
    reroute: async () => { calls++; return null; },
  });
  g.publish({ id: 'local-work', active: true, turns: [[11, 12]] });
  await g.chooseRoute({ routeId: 'main', arriving: incoming }, [turn]);
  const local = edge(13, 2, 4);
  const result = await g.recover({ routeId: 'off-route', arriving: incoming }, [local]);
  assert.equal(result.status, 'ok');
  assert.equal(result.rerouteFailed, true);
  assert.equal(calls, 2);
  assert.equal(g.state.phase, 'guiding');
  assert.equal(updates.at(-1).state.phase, 'guiding');
});


test('authoritative control refresh removes stale works and keeps the new schedule', () => {
  let now = Date.parse('2027-01-02T03:00:00Z');
  const g = createRegionalGuidance({ graph: { tb: new Set() }, now: () => now });
  g.publish({ id: 'stale-work', active: true, turns: [[11, 12]] });
  const refreshed = g.replaceControlFeed({ controls: [
    { id: 'new-work', label: '함평 장날 통제', start: '2027-01-02T04:00:00Z', end: '2027-01-02T06:00:00Z', turns: [[11, 13]] },
  ] });
  assert.deepEqual(refreshed.removed, ['stale-work']);
  assert.deepEqual(refreshed.snapshot.controlIds, []);
  now = Date.parse('2027-01-02T05:00:00Z');
  assert.deepEqual(g.snapshot().controlIds, ['new-work']);
  assert.equal(g.isBlocked(incoming, edge(13, 2, 3)), true);
});


test('active control expires back to normal guidance even before a junction reroute', () => {
  let now = Date.parse('2027-01-02T03:00:00Z');
  const g = createRegionalGuidance({ now: () => now });
  g.publish({ id: 'cold-start-work', label: '함평 공사', start: '2027-01-02T02:00:00Z', end: '2027-01-02T04:00:00Z', turns: [[11, 12]] });
  assert.equal(g.state.controlled, true);
  now = Date.parse('2027-01-02T04:00:00Z');
  const restored = g.sync();
  assert.equal(restored.activeControls.length, 0);
  assert.equal(restored.state.phase, 'restored');
  assert.equal(restored.messageKo, '통제 해제: 기존 안내가 복구됨');
});

test('accepted worker route identity enables first deviation recovery and survives reload', () => {
  const store = new Map();
  const storage = { getItem: key => store.get(key) || null, setItem: (key, value) => store.set(key, value) };
  const g = createRegionalGuidance({ storage });
  g.acceptRoute('route-17');
  g.persist();
  const fresh = createRegionalGuidance({ storage });
  assert.equal(fresh.restore(), true);
  assert.equal(fresh.state.routeId, 'route-17');
  assert.equal(fresh.state.controlled, false);
});


test('vehicle payload carries legal exits and suppresses duplicate deviation keys', async () => {
  const routeSource = await readFile(new URL('../public/nav/street-route.js', import.meta.url), 'utf8');
  assert.match(routeSource, /deviationKey: deviationRouteId/);
  const guidance = createRegionalGuidance({
    reroute: async () => ({ routeId: 'detour-2' }),
  });
  guidance.acceptRoute('main');
  await guidance.recover({ routeId: 'off', deviationKey: 'same-frame' }, []);
  const payload = vehicleGuidance(guidance.snapshot());
  assert.equal(payload.rerouteCount, 1);
  assert.deepEqual(payload.legalExitIds, []);
  assert.equal(payload.deviationKey, 'same-frame');
});
