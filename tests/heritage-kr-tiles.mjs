// node --test tests/heritage-kr-tiles.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { tileReader } from '../public/heritage-kr/tiles.js';

const tile = 16000;
const site = (row, x, z, k) => row[0] && { x, z, k, r: 1, name: row[0] };
const center = name => [name, tile / 2, tile / 2];
function route(prefix, json, unpack = site) {
  const keys = Array.from({ length: 32 }, (_, i) => i + '_-1');
  const reader = tileReader({ tile, [prefix]: keys }, prefix, unpack);
  const env = { json };
  const near = i => reader.near(env, (i + .5) * tile, -tile / 2, 200, []);
  const slot = i => reader.held.get(keys[i]);
  return { near, slot, held: reader.held };
}

for (const prefix of ['s', 't']) {
  test(prefix + ' only unpacks the retained end of a moving route', async () => {
    const pending = [], decoded = [];
    const { near, slot, held } = route(prefix,
      path => new Promise(resolve => pending.push({ resolve, path })),
      (...args) => { decoded.push(args[3]); return site(...args); });
    const promises = [];
    for (let i = 0; i < 32; i++) {
      near(i);
      near(i);
      assert.ok(held.size <= 6);
      promises.push(slot(i).ready);
    }
    assert.equal(pending.length, 32);
    for (const { resolve, path } of pending.reverse()) resolve([center(path)]);
    await Promise.all(promises);
    assert.equal(decoded.length, 6);
    const last = near(31)[0];
    assert.deepEqual(last, {
      name: 'heritage-kr/' + prefix + '_31_-1.json',
      x: 31.5 * tile, z: -tile / 2, k: '31_-1:0', r: 1,
    });
    assert.equal(near(31)[0], last);
    near(33);
    assert.equal(pending.length, 32);
  });

  test(prefix + ' a late success or failure cannot replace a fresh visit', async t => {
    const timers = t.mock.method(globalThis, 'setTimeout', () => {});
    const pending = [];
    const { near, slot } = route(prefix, path => path.endsWith('_0_-1.json')
      ? new Promise((resolve, reject) => pending.push({ resolve, reject }))
      : Promise.resolve([]));
    const depart = () => { for (let i = 1; i <= 6; i++) near(i); };
    near(0);
    const old = slot(0);
    depart();
    near(0);
    const offline = slot(0);
    depart();
    near(0);
    pending[2].resolve([center('new')]);
    await slot(0).ready;
    pending[0].resolve([center('stale')]);
    pending[1].reject(Error('offline'));
    await Promise.all([old.ready, offline.ready]);
    assert.deepEqual(old.rows, []);
    assert.equal(near(0)[0].name, 'new');
    assert.equal(timers.mock.callCount(), 0);
  });

  test(prefix + ' backoff is bounded, demand driven and single flight', async t => {
    let now = 0, requests = 0, recover;
    t.mock.method(performance, 'now', () => now);
    const timers = t.mock.method(globalThis, 'setTimeout', () => {});
    const { near, slot } = route(prefix, () => {
      if (++requests <= 5) return Promise.reject(Error('offline'));
      return new Promise(resolve => { recover = resolve; });
    });
    near(0);
    for (const [i, delay] of [20, 40, 80, 120, 120].entries()) {
      await slot(0).ready;
      now += delay * 1000 - 1;
      near(0);
      now++;
      near(50); // time passed, the failed tile is no longer in view
      assert.equal(requests, i + 1);
      near(0);
      near(0);
      assert.equal(requests, i + 2);
    }
    recover([center(''), center('restored')]);
    await slot(0).ready;
    now += 240000;
    assert.equal(near(0)[0].k, '0_-1:1');
    assert.equal(requests, 6);
    assert.equal(timers.mock.callCount(), 0);
  });
}

test('invalid responses never expose partial tiles and a later valid visit recovers', async t => {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const replies = [{ error: 'bad gateway' }, [center('first'), ['bad', null, 0]], [center('ok')]];
  const { near, slot } = route('s', async () => replies.shift());
  for (let i = 0; i < 2; i++) {
    near(0);
    await slot(0).ready;
    assert.deepEqual(near(0), []);
    now += 120000;
  }
  near(0);
  await slot(0).ready;
  assert.equal(near(0)[0].name, 'ok');
});
