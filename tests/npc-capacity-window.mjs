// node --test tests/npc-capacity-window.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateRawSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { setTimeout as pause } from 'node:timers/promises';
import { capacityWindow } from '../public/npc/capacity-window.js';
import { create } from '../public/npc/npc-sim.js';

const buffer = readFileSync(new URL('../public/data/citizens/capacity.bin', import.meta.url));
const cap = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
const origin = { lat: 35.1, lon: 129, kx: 90000, kz: 111000 };
const toLL = (x, z) => [origin.lat - z / origin.kz, origin.lon + x / origin.kx];
const region = (i, seq = i) => ({
  t: 'region', seq, k: (16 + 32 * i) + ',16', cx: 16 + 32 * i, cz: 16, RW: 28, O: origin,
});

function response(residents = 1200) {
  const raw = Buffer.alloc(24);
  raw.writeUInt32LE(0x5041434b);
  raw.writeUInt16LE(1, 4);
  raw.writeUInt16LE(16 * 32 + 16, 8);
  raw.writeUInt32LE(residents, 10);
  raw.writeUInt32LE(500, 14);
  raw.writeUInt16LE(100, 18);
  return new Response(deflateRawSync(raw));
}

function network(t, serve = () => response()) {
  const calls = [];
  const files = {
    'korea-capacity.json': { tiles: Array.from({ length: 40 }, (_, i) => [i, 0]).flat() },
    'korea-gov.json': { units: [{ short: '부산', name: '중구', lat: 35.05, lon: 129.1, pop: 12000, area: 30 }] },
    'national.json': { gus: ['부산'], sectors: ['FOOD'], gu: [{ residents: 12000 }], E0: [5000] },
    'korea-demography.json': { provinces: ['부산'] },
  };
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const name = url.pathname.split('/').pop();
    calls.push(name);
    if (name.startsWith('cp_')) return serve(name, options.signal);
    return files[name] ? Response.json(files[name]) : new Response(null, { status: 503 });
  });
  return { files, calls, tiles: () => calls.filter(name => name.startsWith('cp_')) };
}

async function waitFor(check) {
  for (let i = 0; i < 500; i++) {
    if (check()) return;
    await pause(4);
  }
  assert.fail('No population response');
}

test('overlapping windows share a request and the latest one owns the result', async t => {
  let finish;
  const { tiles } = network(t, () => new Promise(resolve => { finish = resolve; }));
  const reader = capacityWindow(12);
  const waiting = [reader.prepare(region(0))];
  await waitFor(() => finish);
  for (let i = 1; i < 32; i++) waiting.push(reader.prepare(region(0, i)));
  finish(response());
  const results = await Promise.all(waiting);
  assert.equal(results.filter(Boolean).length, 1);
  assert.equal(results.at(-1).tile('0_0').size, 1);
  assert.deepEqual(tiles(), ['cp_0_0.bin']);
});

test('late network replies cannot evict current tiles even when abort is ignored', async t => {
  const deferred = [];
  const { tiles } = network(t, (name, signal) => name === 'cp_0_0.bin' && !deferred.length
    ? new Promise(resolve => deferred.push({ signal, resolve })) : response());
  const reader = capacityWindow(12);
  const stale = reader.prepare(region(0));
  await waitFor(() => deferred.length);
  for (let i = 1; i <= 24; i++) await reader.prepare(region(i));
  assert.equal(deferred[0].signal.aborted, true);
  const now = await reader.prepare(region(0, 25));
  deferred[0].resolve(response(9));
  assert.equal(await stale, null);
  assert.equal(now.tile('0_0').get(528)[0], 1200);
  assert.equal(now.tile('13_0'), undefined);
  assert.ok(now.tile('14_0'));
  await reader.prepare(region(14));
  assert.equal(tiles().length, 26);
});

test('bad responses and rejected metadata recover without an idle retry timer', async t => {
  let now = 0, attempt = 0;
  t.mock.method(performance, 'now', () => now);
  const { calls, files, tiles } = network(t, () => {
    if (++attempt === 1) throw Error('offline');
    if (attempt === 2) return new Response(null, { status: 503 });
    if (attempt === 3) return new Response(deflateRawSync(Buffer.alloc(8)));
    return response();
  });
  const reader = capacityWindow(16);
  const gov = files['korea-gov.json'], index = files['korea-capacity.json'];
  delete files['korea-gov.json'];
  await assert.rejects(reader.prepare(region(0)));
  files['korea-gov.json'] = gov;
  delete files['korea-capacity.json'];
  now += 20000;
  const fallback = await reader.prepare(region(0));
  assert.equal(fallback.KR.tiles, null);
  assert.equal(fallback.retry, true);
  files['korea-capacity.json'] = { tiles: [null, 0] };
  now += 20000;
  assert.equal((await reader.prepare(region(0))).retry, true);
  files['korea-capacity.json'] = index;
  now += 20000;
  for (let i = 1; i <= 3; i++) {
    const failed = await reader.prepare(region(0));
    assert.equal(failed.retry, true);
    assert.equal(failed.tile('0_0'), undefined);
    now += 19999;
    await reader.prepare(region(0));
    assert.equal(tiles().length, i);
    now++;
  }
  assert.equal((await reader.prepare(region(0))).retry, false);
  assert.equal(calls.filter(x => x === 'korea-gov.json').length, 2);
  assert.equal(tiles().length, 4);
});

test('worker skips the old population build and posts only the latest window', async t => {
  let finish;
  const { tiles } = network(t, () => new Promise(resolve => { finish = resolve; }));
  const sent = [];
  globalThis.self = { postMessage: message => sent.push(message) };
  t.after(() => { delete globalThis.self; });
  await import('../public/npc/pop-worker.js');
  const first = self.onmessage({ data: region(0, 1) });
  await waitFor(() => finish);
  const next = self.onmessage({ data: region(0, 2) });
  finish(response());
  await Promise.all([first, next]);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].seq, 2);
  assert.equal(sent[0].P.region.real, true);
  assert.equal(tiles().length, 1);
});

test('main fallback never fetches unindexed neighbours during cell lookups', async t => {
  const { files, tiles } = network(t);
  files['korea-capacity.json'].tiles = [10, 0];
  // Keep the synthetic tile clear of actual Seoul cells in capacity.bin.
  const sim = create(cap, { sync: true, count: 10, econ: false, toLL: (x, z) => toLL(x - 160000, z) });
  t.after(() => sim.dispose());
  assert.equal(sim.region(328, 8), null);
  await waitFor(() => sim.gen);
  assert.equal(sim.region(328, 8).P.region.real, true);
  assert.deepEqual(tiles(), ['cp_10_0.bin']);
});

test('returning to the same key rejects an older generation and retries transient nulls', t => {
  let now = 0, worker;
  t.mock.method(performance, 'now', () => now);
  network(t);
  const messages = [];
  globalThis.Worker = class {
    constructor() { worker = this; }
    postMessage(m) { if (m.t === 'region') messages.push(m); }
    terminate() {}
  };
  const sim = create(cap, { census: false, econ: false, toLL });
  t.after(() => { sim.dispose(); delete globalThis.Worker; });
  const visit = i => sim.region(region(i).cx, 16);
  visit(0); visit(1); visit(0);
  worker.onmessage({ data: { ...messages[0], P: { stale: true } } });
  assert.equal(visit(0), null);
  worker.onmessage({ data: { ...messages[2], P: null, retry: true } });
  visit(0);
  assert.equal(messages.length, 3);
  now += 20000;
  visit(0);
  worker.onmessage({ data: { ...messages[3], P: { label: '부산' }, retry: true } });
  worker.onmessage({ data: { ...messages[1], P: null } });
  assert.equal(visit(0).P.label, '부산');
  assert.equal(sim.gen, 1);
  now += 20000;
  assert.equal(visit(0).P.label, '부산');
  worker.onmessage({ data: { ...messages[4], P: null, retry: true } });
  assert.equal(visit(0).P.label, '부산');
  assert.equal(sim.gen, 1);
  now += 20000;
  visit(0);
  worker.onmessage({ data: { ...messages[5], P: null, retry: false } });
  assert.equal(visit(0), null);
  assert.equal(sim.gen, 2);
  now += 20000;
  visit(0);
  assert.equal(messages.length, 6);
});
