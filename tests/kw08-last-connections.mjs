import assert from 'node:assert/strict';
import { clockLabel, recoverConnections, recoveryHint } from '../public/phone/transit/last-connections.js';

assert.equal(clockLabel(0), '00:00');
assert.equal(clockLabel(1455), '+ 00:15');
assert.equal(clockLabel(2880), '++ 00:00');

const calls = [];
const journey = (start, transfers) => ({
  status: 'ok',
  arrive: start + 42 + transfers,
  legs: [{ type: 'bus', route: transfers, from: 1, to: 2, depart: start + 3, arrive: start + 42 + transfers }]
});
const results = await recoverConnections(async (start, options) => {
  calls.push([start, options.maxTransfers]);
  if (start === 1385 && options.maxTransfers < 2) return { status: 'ended', legs: [] };
  return journey(start, options.maxTransfers);
}, { now: 1385, maxTransfers: 4, maxResults: 4 });
assert.ok(calls.some(([start]) => start === 1620), 'queries next service-day after midnight');
assert.equal(results.length, 4);
assert.ok(results.every(x => x.journey.status === 'ok'));
assert.ok(results.some(x => x.overnight));
assert.match(recoveryHint(results.at(-1)), /·/);

const duplicate = await recoverConnections(async () => journey(100, 0), { now: 100, maxResults: 4 });
assert.equal(duplicate.length, 1, 'same journey is not duplicated across windows');
console.log('KW08 last-connection recovery: ok');
