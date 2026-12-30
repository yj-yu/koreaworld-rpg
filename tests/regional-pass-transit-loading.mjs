import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeTransit, extraRoutes } from '../public/journey/regional-pass/transit-extra.js';

const file = new URL('../public/data/regional-pass/transit-bus.json', import.meta.url);
const data = JSON.parse(readFileSync(file, 'utf8'));
const original = globalThis.fetch;
let calls = 0;
try {
  const controller = new AbortController();
  const signal = controller.signal;
  globalThis.fetch = async (url, options) => {
    assert.equal(url.href, file.href);
    assert.equal(options.signal, signal);
    calls++;
    return {ok: true, json: async () => structuredClone(data)};
  };
  for (const category of ['trails', 'tourism', 'delivery', 'ferry']) {
    assert.deepEqual(await extraRoutes(category), []);
  }
  for (const id of [null, [], 'bus-chungju-dam', 'transit-extra-../../', 'transit-extra-']) {
    assert.deepEqual(await extraRoutes('bus', {id}), []);
  }
  await assert.rejects(extraRoutes('bus', {signal: AbortSignal.abort()}), {name: 'AbortError'});
  assert.equal(calls, 0);
  const all = await extraRoutes('bus', {signal});
  assert.equal(calls, 1);
  const id = 'transit-extra-pyeongchang-135';
  assert.deepEqual(await extraRoutes('bus', {signal, id}), [all.find(r => r.id === id)]);
  assert.deepEqual(await extraRoutes('bus', {signal, id: 'transit-extra-missing-1'}), []);
  assert.equal(calls, 3);

  globalThis.fetch = async () => ({ok: false, status: 503});
  await assert.rejects(extraRoutes('bus', {id}), /HTTP 503/);
  globalThis.fetch = async () => ({ok: true, json: async () => {
    controller.abort();
    return data;
  }});
  await assert.rejects(extraRoutes('bus', {signal}), {name: 'AbortError'});
} finally {
  globalThis.fetch = original;
}

for (const change of [
  d => { d.v = 2; },
  d => { d.lines = []; },
  d => d.lines.push(d.lines[0]),
  d => { d.lines[0][1] = '../escape'; },
  d => { d.lines[0][4][0][2] = NaN; },
  d => { d.lines[0][4][0][1] = '<bad>'; },
  d => { d.lines[0][4][0][3] = 0; },
  d => { d.lines[0][4] = []; },
  d => { delete d.areas.pyeongchang; },
]) {
  const copy = structuredClone(data);
  change(copy);
  assert.throws(() => decodeTransit(copy), /Invalid regional bus/);
}
console.log('Bus lazy loading, restore, cancellation and invalid snapshot checks passed');
