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
  assert.ok(signals.every(signal => signal === controller.signal && signal.aborted));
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
