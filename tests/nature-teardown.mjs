import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createNature } from '../public/nature/index.js';
import { catalogue, tileReader } from '../public/heritage-kr/tiles.js';

test('disposing a nature scene twice does not repeat frame or resource cleanup', async t => {
  function temporary(key, value) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before);
      else delete globalThis[key];
    });
    globalThis[key] = value;
  }
  let cancelled = 0;
  temporary('__game', { st: {}, manifest: { origin: { lat: 37, lon: 127, kx: 88000, kz: 111000 } } });
  temporary('document', { baseURI: 'https://local.invalid/' });
  temporary('fetch', async () => { throw Error('offline'); });
  temporary('cancelAnimationFrame', () => cancelled++);

  const nature = createNature({ THREE }, new THREE.Scene());
  nature.dispose();
  const first = cancelled;
  assert.ok(first > 0);
  nature.dispose();
  assert.equal(cancelled, first);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(nature.stats.failed, []);
});

const index = { tile: 16000, s: ['0_0', '1_0'], t: ['0_0', '1_0'] };

for (const prefix of ['s', 't']) {
  test(prefix + ' ignores late success and failure on teardown without disturbing the new scene', async () => {
    const decoded = [];
    function open(label) {
      const controller = new AbortController();
      const requests = [];
      const reader = tileReader(index, prefix, (row, x, z) => {
        decoded.push(label);
        return { x, z, r: 1 };
      });
      const env = {
        signal: controller.signal,
        json: (path, signal) => new Promise((resolve, reject) => requests.push({ path, signal, resolve, reject }))
      };
      const scan = () => reader.near(env, 16000, 8000, 100, []);
      scan();
      assert.equal(requests.length, 2);
      const ready = Promise.all([...reader.held.values()].map(slot => slot.ready));
      return { close: () => controller.abort(), requests, scan, reader, ready };
    }

    const old = open('old');
    const current = open('current');
    old.close();
    assert.equal(old.reader.held.size, 0);
    assert.ok(old.requests.every(request => request.signal.aborted));
    assert.ok(current.requests.every(request => !request.signal.aborted));
    // These stand-ins deliberately ignore abort to exercise the identity check.
    old.requests[0].resolve([[0, 15990, 8000]]);
    old.requests[1].reject(new Error('late failure'));
    await old.ready;
    assert.deepEqual(old.scan(), []);
    assert.equal(old.requests.length, 2);
    assert.deepEqual(decoded, []);

    current.requests[0].resolve([[0, 15990, 8000]]);
    current.requests[1].resolve([[0, 10, 8000]]);
    await current.ready;
    assert.deepEqual(current.scan().map(s => s.x), [15990, 16010]);
    assert.deepEqual(decoded, ['current', 'current']);
    current.close();
    assert.equal(current.reader.held.size, 0);
  });
}

test('the shared heritage catalogue survives disposal of the scene that requested it', async () => {
  const controller = new AbortController();
  let complete;
  const first = catalogue({
    signal: controller.signal,
    json(path, signal) {
      assert.equal(signal, undefined);
      return new Promise(resolve => { complete = resolve; });
    }
  });
  controller.abort();
  const second = catalogue({ json: () => assert.fail('duplicate catalogue request') });
  complete(index);
  assert.equal(await first, index);
  assert.equal(await second, index);
});
