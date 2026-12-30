// Exercise lazy category loading, failed deployments, cancellation and a retry.
// This fixture replaces HTTP only. It runs the same decoder as the web menu.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const packFile = kind => new URL('../public/data/regional-pass/heritage-' + kind + '.json', import.meta.url);
const read = kind => readFileSync(packFile(kind), 'utf8');
const requests = [];
const original = globalThis.fetch;
const ok = payload => ({ ok: true, json: async () => payload });
const serve = async (url, opts) => {
  requests.push({ url, opts });
  return ok(JSON.parse(readFileSync(url, 'utf8')));
};

globalThis.fetch = serve;
try {
  const { extraRoutes } = await import('../public/journey/regional-pass/heritage-extra.js');
  const { readPack } = await import('../public/journey/regional-pass/heritage-pack.js');
  assert.equal(requests.length, 0, 'importing the API should not fetch a route pack');
  for (const category of ['bus', 'ferry', 'delivery', undefined, '__proto__']) {
    assert.deepEqual(await extraRoutes(category), []);
  }
  for (const id of ['trails-damyang', 'heritage-tourism-gurye', null, 123, 'heritage-trails-../bad']) {
    assert.deepEqual(await extraRoutes('trails', { id }), []);
  }
  assert.equal(requests.length, 0, 'other route families must stay offline');

  const controller = new AbortController();
  controller.abort();
  await assert.rejects(extraRoutes('tourism', { signal: controller.signal }), { name: 'AbortError' });
  assert.equal(requests.length, 0);

  for (const category of ['trails', 'tourism']) {
    const initial = requests.length;
    const signal = new AbortController().signal;
    const routes = await extraRoutes(category, { signal });
    assert.equal(requests.length, initial + 1);
    assert.equal(requests.at(-1).url.href, packFile(category).href);
    assert.equal(requests.at(-1).opts.signal, signal);
    assert.ok(gzipSync(read(category)).length < 8192);
    assert.ok(routes.length >= 25);
    const last = routes.at(-1);
    const restored = await extraRoutes(category, { id: last.id });
    assert.deepEqual(restored, [last]);
    assert.notEqual(restored[0].stops, last.stops);
    assert.deepEqual(await extraRoutes(category, { id: 'heritage-' + category + '-retired' }), []);
    // No mutable global data survives an abandoned dialog.
    routes[0].stops[0][0] = 'test mutation';
    assert.notEqual((await extraRoutes(category))[0].stops[0][0], 'test mutation');

    const doc = JSON.parse(read(category));
    // A valid offline batch isn't a complete HTTP catalogue, even when
    // the requested trip happens to be present in that batch.
    const batch = {...doc, rows:doc.rows.slice(-1)};
    assert.deepEqual(readPack(batch, category), [last]);
    globalThis.fetch = async () => ok(batch);
    await assert.rejects(extraRoutes(category, {id:last.id}), /Incomplete/);
    globalThis.fetch = serve;
    const bad = change => {
      const value = structuredClone(doc);
      change(value);
      assert.throws(() => readPack(value, category), /Invalid regional heritage pack/);
    };
    bad(d => d.category = 'bus');
    bad(d => d.version = 0);
    bad(d => d.rows = []);
    bad(d => d.rows.push(d.rows[0]));
    bad(d => d.rows[0] = null);
    bad(d => d.rows[0][0] = '/unsafe');
    bad(d => d.rows[0][1] = null);
    bad(d => d.rows[0][3] = '');
    bad(d => d.rows[0][5].pop());
    bad(d => d.rows[0][5] = null);
    bad(d => d.rows[0][5][0] = []);
    bad(d => d.rows[0][5][0][0] = null);
    bad(d => d.rows[0][5][0][2] = NaN);
    bad(d => d.rows[0][5][0][3] = 0);
  }

  globalThis.fetch = async () => ({ ok: false, status: 503 });
  await assert.rejects(extraRoutes('trails'), /503/);
  globalThis.fetch = async () => { throw new TypeError('offline'); };
  await assert.rejects(extraRoutes('tourism'), /offline/);
  globalThis.fetch = async () => ({ ok: true, json: async () => JSON.parse('{') });
  await assert.rejects(extraRoutes('trails'), SyntaxError);

  // A close between response arrival and parsing must cancel even if
  // the underlying fetch implementation does not support AbortSignal.
  const early = new AbortController();
  let parsed = false;
  globalThis.fetch = async () => {
    early.abort();
    return { ok: true, json() { parsed = true; } };
  };
  await assert.rejects(extraRoutes('trails', { signal: early.signal }), { name: 'AbortError' });
  assert.equal(parsed, false);
  const late = new AbortController();
  globalThis.fetch = async () => ({
    ok: true,
    json() {
      late.abort();
      return JSON.parse(read('trails'));
    },
  });
  await assert.rejects(extraRoutes('trails', { signal: late.signal }), { name: 'AbortError' });
  globalThis.fetch = serve;
  assert.ok((await extraRoutes('trails')).length, 'retry after cancelled load');
  console.log('[PASS] Regional heritage requests, deployment checks, cancellation and retry');
} finally {
  globalThis.fetch = original;
}
