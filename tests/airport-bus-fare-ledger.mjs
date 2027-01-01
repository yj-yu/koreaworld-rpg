import assert from 'node:assert/strict';
import test from 'node:test';
import { createAirportFareLedger } from '../public/traffic-ext/airport-fare-ledger.js';

function harness(seed = null) {
  const saved = { value: seed };
  const calls = [], refunds = [];
  const ledger = createAirportFareLedger({
    load: () => saved.value,
    save: value => { saved.value = structuredClone(value); },
    charge: (amount, key) => { calls.push([amount, key]); return true; },
    refund: (amount, key) => { refunds.push([amount, key]); return true; },
    now: () => 0,
  });
  return { ledger, saved, calls, refunds };
}

test('one airport boarding charges once, survives reload, and records an intermediate exit', () => {
  const h = harness();
  assert.deepEqual(h.ledger.begin({ id: 'pus-307-a', route: '307', fare: 8800, time: 600, from: '김해국제공항', to: '울산' }).state, 'open');
  assert.equal(h.ledger.board('pus-307-a').charged, true);
  assert.equal(h.ledger.board('pus-307-a').charged, false);
  assert.equal(h.calls.length, 1);
  const exit = h.ledger.alight('pus-307-a', { time: 625, stop: '양산' });
  assert.equal(exit.ok, true);
  assert.equal(exit.transferUntil, 630);
  assert.equal(h.ledger.alight('pus-307-a').duplicate, true);

  const reloaded = createAirportFareLedger({ load: () => h.saved.value, charge: () => { throw Error('double charge'); } });
  assert.equal(reloaded.trip('pus-307-a').state, 'alighted');
  assert.equal(reloaded.board('pus-307-a').duplicate, true);
  assert.equal(reloaded.history().filter(e => e.type === 'charge').length, 1);
});

test('transfer validity changes by service time and expires without another charge', () => {
  const h = harness();
  h.ledger.begin({ id: 'day', route: 'airport-day', fare: 6500, time: 600 });
  h.ledger.board('day');
  h.ledger.alight('day', { time: 610, stop: '환승센터' });
  assert.deepEqual(h.ledger.transfer({ time: 629, fare: 1500 }), { eligible: true, fare: 0, sourceUntil: 630, sourceRoute: 'airport-day' });
  h.ledger.begin({ id: 'day-transfer', route: 'local-12', fare: 1500, time: 620, transferFrom: 'day' });
  assert.equal(h.ledger.board('day-transfer').charged, false);
  assert.equal(h.calls.length, 1, 'a transfer never calls the wallet');
  assert.equal(h.ledger.history().filter(e => e.type === 'transfer').length, 2);
  assert.equal(h.ledger.transfer({ time: 631, fare: 1500 }).eligible, false);

  h.ledger.begin({ id: 'night', route: 'airport-night', fare: 9000, time: 1320 });
  h.ledger.board('night');
  h.ledger.alight('night', { time: 1330, stop: '환승센터' });
  assert.equal(h.ledger.transfer({ time: 1379, fare: 1500 }).eligible, true);
  assert.equal(h.ledger.transfer({ time: 1381, fare: 1500 }).eligible, false);
});

test('cancellation before boarding is refundable and idempotent, after boarding is protected', () => {
  const h = harness();
  h.ledger.begin({ id: 'cancel-before', route: 'airport', fare: 11600, time: 400 });
  const cancelled = h.ledger.cancel('cancel-before', 410);
  assert.equal(cancelled.refunded, false);
  assert.equal(h.ledger.cancel('cancel-before').duplicate, true);

  h.ledger.begin({ id: 'cancel-after', route: 'airport', fare: 11600, time: 400, departAt: 420 });
  h.ledger.board('cancel-after');
  assert.equal(h.ledger.cancel('cancel-after', 410).refunded, true);
  assert.equal(h.ledger.cancel('cancel-after').duplicate, true);
  assert.equal(h.refunds.length, 1);
  assert.equal(h.calls.length, 1);

  h.ledger.begin({ id: 'cancel-too-late', route: 'airport', fare: 11600, time: 400, departAt: 420 });
  h.ledger.board('cancel-too-late');
  assert.equal(h.ledger.cancel('cancel-too-late', 420).reason, 'already-boarded');
});

test('a malformed saved ledger is discarded instead of charging from partial state', () => {
  const h = harness({ version: 1, balance: 0, entries: [{ id: 'airport:bad', type: 'charge', time: 1, amount: -1 }], trips: { bad: { state: 'boarded', boardedAt: 1, fare: -1 } } });
  assert.equal(h.ledger.trip('bad'), null);
  const trip = h.ledger.begin({ id: 'fresh', route: 'airport', fare: 5000, time: 100 });
  assert.equal(trip.state, 'open');
  assert.equal(h.ledger.board('fresh').charged, true);
  assert.equal(h.calls.length, 1);
});

console.log('[PASS] airport bus fare settlement, idempotent boarding, timed transfer, cancellation and reload');

