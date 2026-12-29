import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate as settle } from 'node:timers/promises';
import { loadCountry, THEMES } from '../public/countryside/index.js';

// Imports cannot be interrupted, but only a theme's own turn may start its
// JSON, initialise its state or take ownership of its scene callbacks.
function visit(t, themes, json = async () => []) {
  const original = THEMES.splice(0, THEMES.length, ...themes);
  const controller = new AbortController();
  t.after(() => {
    controller.abort();
    THEMES.splice(0, THEMES.length, ...original);
  });
  const registered = [], errors = [];
  const done = loadCountry({ json }, ({ m }) => registered.push(m.id), e => errors.push(e), controller.signal);
  return { registered, errors, done, controller };
}

test('village, yard and field retain exclusive priority, then only one import can run ahead', async t => {
  const started = [], loaded = [];
  const hillData = Promise.withResolvers();
  const gates = Array.from({ length: 7 }, () => Promise.withResolvers());
  const imports = gates.map(({ promise }, id) => () => {
    started.push(id);
    return promise.then(() => ({ id, load: () => { loaded.push(id); if (id === 3) return hillData.promise; } }));
  });
  const { registered, errors, done } = visit(t, imports);
  for (let i = 0; i < 3; i++) {
    await settle();
    assert.deepEqual(started, [0, 1, 2].slice(0, i + 1));
    assert.deepEqual(registered, [0, 1, 2].slice(0, i));
    gates[i].resolve();
  }
  await settle();
  assert.deepEqual(started, [0, 1, 2, 3]);
  gates[3].resolve();
  await settle();
  assert.deepEqual(started, [0, 1, 2, 3, 4]);
  gates[4].resolve();
  await settle();
  assert.deepEqual(started, [0, 1, 2, 3, 4]);
  assert.deepEqual(loaded, [0, 1, 2, 3]);
  assert.deepEqual(registered, [0, 1, 2]);
  hillData.resolve();
  gates[6].resolve();
  gates[5].resolve();
  await done;
  assert.deepEqual(registered, [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(started, registered);
  assert.deepEqual(loaded, registered);
  assert.deepEqual(errors, []);
});

const first = [0, 1, 2].map(id => async () => ({ id }));

test('an early import failure waits for its turn, and a failed data load does not skip the next theme', async t => {
  const data = Promise.withResolvers();
  const network = new Error('data');
  const module = new Error('import');
  const { registered, errors, done } = visit(t, [...first,
    async () => ({ id: 3, load: () => data.promise }),
    () => Promise.reject(module),
    async () => ({ id: 5 }),
  ]);
  await settle();
  assert.deepEqual(errors, []);
  data.reject(network);
  await done;
  assert.deepEqual(errors, [network, module]);
  assert.deepEqual(registered, [0, 1, 2, 5]);
});

test('ending a visit aborts current JSON without starting data or callbacks for a prepared module', async t => {
  const calls = [], signals = [];
  const { registered, errors, done, controller } = visit(t, [...first,
    async () => ({ id: 3, load: env => env.json('country/harbours.json') }),
    async () => ({ id: 4, load: env => env.json('country/towns.json') }),
    () => { calls.push('unexpected import'); },
  ], (name, signal) => {
    calls.push(name);
    signals.push(signal);
    if (name === 'nature/farmland.json') return Promise.resolve([]);
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
  });
  await settle();
  controller.abort();
  await done;
  assert.deepEqual(calls, ['nature/farmland.json', 'country/harbours.json']);
  assert.equal(signals[0], controller.signal);
  assert.notEqual(signals[1], controller.signal);
  assert.ok(signals.every(signal => signal.aborted && signal.reason === controller.signal.reason));
  assert.deepEqual(registered, [0, 1, 2]);
  assert.deepEqual(errors, []);
});

test('a late import cannot start a request after an abort, or leak a rejected neighbour', async t => {
  const late = Promise.withResolvers();
  const { registered, errors, done, controller } = visit(t, [...first,
    () => late.promise,
    () => Promise.reject(new Error('ignored after cancellation')),
  ]);
  await settle();
  controller.abort();
  let loaded = false;
  late.resolve({ id: 3, load: () => { loaded = true; } });
  await done;
  assert.equal(loaded, false);
  assert.deepEqual(registered, [0, 1, 2]);
  assert.deepEqual(errors, []);
});

test('a visit recovers missing country data and imports without reloading a healthy theme', async t => {
  const harbour = Promise.withResolvers();
  let imports = 0, loads = 0, healthy = 0, releases = 0;
  const { controller, registered, errors, done } = visit(t, [
    async () => ({ id: 'village', load: () => healthy++ }),
    async () => {
      imports++;
      return {
        id: 'harbour',
        load() {
          if (++loads === 1) throw Error('temporary outage');
          return harbour.promise;
        },
        away(value) { assert.equal(value, 'quay'); releases++; },
      };
    },
    (() => {
      let offline = true;
      return async () => {
        if (offline) { offline = false; throw Error('offline'); }
        return { id: 'hill' };
      };
    })(),
    () => import('../public/countryside/works/index.js'),
  ], async () => ({ works: [] }));
  const retry = await done;
  assert.deepEqual(registered, ['village', 'works']);
  const later = performance.now() + 6000;
  await retry(20000, 0, 0);
  await retry(0, 0, later);
  assert.equal(loads, 1);
  const pending = retry(20000, 0, later);
  await retry(20000, 0, later);
  assert.equal(loads, 2);
  assert.equal(registered.length, 2, 'one request at a time');
  harbour.resolve('quay');
  await pending;
  await retry(20000, 0, later);
  await retry(20000, 0, later + 300000);
  assert.deepEqual(registered, ['village', 'works', 'harbour', 'hill']);
  assert.deepEqual([healthy, imports, loads, errors.length], [1, 1, 2, 2]);
  controller.abort();
  assert.equal(releases, 1);
});

test('failed files back off independently and a late retry cannot install after disposal', async t => {
  let tries = 0;
  const late = Promise.withResolvers();
  const { controller, registered, errors, done } = visit(t, [
    () => import('../public/countryside/works/index.js'),
    async () => ({ id: 'next' }),
  ], async (name, signal) => {
    if (name !== 'country/works.json') return [];
    if (++tries < 3) throw Error('works unavailable');
    assert.equal(signal.aborted, false);
    return late.promise;
  });
  const retry = await done;
  const due = performance.now() + 6000;
  await retry(20000, 0, due);
  for (let i = 0; i < 20; i++) await retry(20000, 0, due + i * 500);
  assert.equal(tries, 2);
  const pending = retry(20000, 0, due + 10000);
  assert.equal(tries, 3);
  controller.abort();
  late.resolve({ works: [] });
  await pending;
  await retry(20000, 0, due + 300000);
  assert.deepEqual(registered, ['next']);
  assert.deepEqual([tries, errors.length], [3, 1]);
});

test('a stalled file cannot block later themes or publish stale data after recovery', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const stale = Promise.withResolvers();
  const requests = [];
  const { registered, errors, done, controller } = visit(t, [
    async () => ({ id: 'harbour', load: env => env.json('country/harbours.json') }),
    ...first,
    async () => ({ id: 'shops' }),
  ], async (name, signal) => {
    if (name !== 'country/harbours.json') return [];
    requests.push(signal);
    return requests.length === 1 ? stale.promise : [];
  });
  await settle();
  t.mock.timers.tick(29999);
  assert.deepEqual(registered, []);
  t.mock.timers.tick(1);
  const retry = await done;
  assert.deepEqual(registered, [0, 1, 2, 'shops']);
  assert.equal(errors.length, 1);
  assert.ok(requests[0].aborted);
  assert.ok(!controller.signal.aborted);
  await retry(20000, 0, performance.now() + 6000);
  stale.resolve([]);
  await settle();
  assert.deepEqual(registered, [0, 1, 2, 'shops', 'harbour']);
  assert.equal(requests.length, 2);
});

test('a stalled import and stalled retry release the queue without duplicate registration', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const late = Promise.withResolvers();
  let calls = 0;
  const { registered, done } = visit(t, [...first, () => ++calls < 3 ? late.promise : { id: 'hill' },
    async () => ({ id: 'ponds' })]);
  await settle();
  t.mock.timers.tick(30000);
  const retry = await done;
  const due = performance.now() + 6000;
  const stuck = retry(20000, 0, due);
  t.mock.timers.tick(30000);
  await stuck;
  await retry(20000, 0, due + 11000);
  late.resolve({ id: 'obsolete' });
  await settle();
  assert.deepEqual(registered, [0, 1, 2, 'ponds', 'hill']);
});

test('a shared loader may finish after timeout but never registers twice', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const shared = Promise.withResolvers();
  const { registered, errors, done } = visit(t, [
    async () => ({ id: 'coast', load: env => env.json('nature/tides.json') }),
    async () => ({ id: 'inland' }),
  ], async (name, signal) => {
    if (name !== 'nature/tides.json') return [];
    assert.equal(signal, undefined);
    return shared.promise;
  });
  await settle();
  t.mock.timers.tick(30000);
  const retry = await done;
  assert.deepEqual(registered, ['inland']);
  assert.equal(errors.length, 1);
  shared.resolve([]);
  await settle();
  assert.deepEqual(registered, ['inland']);
  await retry(20000, 0, performance.now() + 6000);
  assert.deepEqual(registered, ['inland', 'coast']);
});
