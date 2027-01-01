import assert from 'node:assert/strict';
import test from 'node:test';
import { loadIndex, loadPage, lookup } from '../public/app-ext/regional/lookup.js';
import { MAX_PAGES, PAGE_BYTES } from '../public/app-ext/regional/indexing.js';

const hash = 'a'.repeat(20);
const encode = text => new TextEncoder().encode(text);
const page = () => loadPage(hash);

function stream(t, chunks, headers, beforeRead) {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const stats = { calls: 0, pulls: 0, cancelled: 0 };
  globalThis.fetch = async () => {
    stats.calls++;
    let next = 0;
    const body = new ReadableStream({
      pull(controller) {
        stats.pulls++;
        const i = next++;
        beforeRead?.(i);
        if (i < chunks.length) controller.enqueue(chunks[i]);
        else controller.close();
      },
      cancel() { stats.cancelled++; }
    }, { highWaterMark: 0 });
    const response = new Response(body, { headers });
    response.arrayBuffer = () => assert.fail('whole-body reads bypass the size check');
    stats.body = response.body;
    return response;
  };
  return stats;
}

test('split Hangul and zero-length chunks decode once at the exact page limit', async t => {
  const rows = [['연천군 미산면 느티나무', -440, -50728, 'tree', 3]];
  const bytes = new Uint8Array(PAGE_BYTES).fill(32);
  bytes.set(encode(JSON.stringify(rows)));
  const stats = stream(t, [bytes.subarray(0, 4), new Uint8Array(0), bytes.subarray(4, 5),
    bytes.subarray(5, -1), bytes.subarray(-1)]);
  assert.deepEqual(await page(), rows);
  assert.equal(stats.cancelled, 0);
  assert.equal(stats.body.locked, false);
});

test('oversized declared response is cancelled without pulling the body', async t => {
  const stats = stream(t, [encode('[]')], { 'Content-Length': String(PAGE_BYTES + 1) });
  await assert.rejects(page(), /Oversize/);
  assert.equal(stats.pulls, 0);
  assert.equal(stats.cancelled, 1);
});

for (const [label, bytes, get, headers] of [
  ['unadvertised page', PAGE_BYTES, page, {}],
  ['compressed index', 65536, loadIndex, { 'Content-Encoding': 'gzip', 'Content-Length': '128' }]
]) {
  test(label + ' stops at the first oversized decoded chunk', async t => {
    const stats = stream(t, [new Uint8Array(bytes - 1), new Uint8Array(2), encode('unread')], headers);
    await assert.rejects(get(), /Oversize regional payload/);
    assert.equal(stats.calls, 1);
    assert.equal(stats.pulls, 2);
    assert.equal(stats.cancelled, 1);
    assert.equal(stats.body.locked, false);
  });
}

test('a late cancellation stops parsing and suppresses the next page', async t => {
  const controller = new AbortController();
  const stats = stream(t, [encode('['), encode(']'), encode('unread')], {}, i => {
    if (i === 1) controller.abort();
  });
  const index = { ko: Array(5).fill(['산', '산', hash]), sources: { tree: 'kfs' } };
  await assert.rejects(lookup(index, {
    query: '산', pos: { x: 0, z: 0 }, signal: controller.signal
  }), { name: 'AbortError' });
  assert.equal(stats.calls, 1);
  assert.equal(stats.pulls, 2);
  assert.equal(stats.cancelled, 1);
});

test('three successful pages retain the existing partial-results limit', async t => {
  const stats = stream(t, [encode('[["산",1,2,"tree",1]]')]);
  const index = { ko: Array.from({ length: 5 }, (_, i) => ['산', '산', i.toString().repeat(20)]),
    sources: { tree: 'kfs' } };
  const result = await lookup(index, {
    query: '산', pos: { x: 0, z: 0 }, signal: new AbortController().signal
  });
  assert.equal(result.count, MAX_PAGES);
  assert.equal(result.partial, true);
  assert.equal(stats.calls, MAX_PAGES);
  assert.equal(stats.cancelled, 0);
});
