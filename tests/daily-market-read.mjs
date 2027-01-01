import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { test } from 'node:test';
import { readPage } from '../public/journey/daily-markets/read-page.js';

for (const stage of ['headers', 'body']) {
  for (const end of ['timeout', 'leave']) {
    test(end + ' while waiting for market ' + stage, async t => {
      const owner = new AbortController();
      let expire, resolve, request, parsed = 0;
      const pending = new Promise(done => { resolve = done; });
      const headers = { ok: true, json() { parsed++; return pending; } };
      const clock = t.mock.method(globalThis, 'setTimeout', (fn, ms) => {
        assert.equal(ms, 15000);
        expire = fn;
        return fn;
      });
      const clear = t.mock.method(globalThis, 'clearTimeout', () => {});
      const fetcher = t.mock.method(globalThis, 'fetch', (url, { signal }) => {
        request = signal;
        return stage === 'headers' ? pending : headers;
      });
      const result = readPage('markets', owner.signal);
      await Promise.resolve();
      assert.equal(parsed, stage === 'headers' ? 0 : 1);
      if (end === 'timeout') expire();
      else owner.abort();
      await assert.rejects(result, end === 'timeout' ? /timeout/ : { name: 'AbortError' });
      assert(request.aborted);
      assert.equal(getEventListeners(owner.signal, 'abort').length, 0);
      assert.equal(clear.mock.calls[0].arguments[0], expire);
      resolve(stage === 'headers' ? headers : {});
      await Promise.resolve();
      assert.equal(parsed, stage === 'headers' ? 0 : 1);
      if (end === 'leave') {
        await assert.rejects(readPage('markets', owner.signal), { name: 'AbortError' });
        assert.equal(fetcher.mock.callCount(), 1);
        assert.equal(clock.mock.callCount(), 1);
      } else {
        fetcher.mock.mockImplementation(() => ({ ok: true, json: () => ['retry'] }));
        assert.deepEqual(await readPage('markets', owner.signal), ['retry']);
        assert.equal(clear.mock.callCount(), 2);
        assert.equal(getEventListeners(owner.signal, 'abort').length, 0);
      }
    });
  }
}

test('bad pages do not poison subsequent parking or market loads', async t => {
  const owner = new AbortController();
  const responses = [
    { ok: false, json: assert.fail },
    { ok: true, json() { throw new SyntaxError('Malformed data'); } },
    { ok: true, json: () => ({ rows: [] }) },
  ];
  t.mock.method(globalThis, 'fetch', () => responses.shift());
  await assert.rejects(readPage('lots', owner.signal), /unavailable/);
  await assert.rejects(readPage('lots', owner.signal), SyntaxError);
  assert.deepEqual(await readPage('lots', owner.signal), { rows: [] });
  assert.equal(getEventListeners(owner.signal, 'abort').length, 0);
});
