// Exercise both NSIM file layouts with the existing client fixtures and a deterministic clock.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as settle } from 'node:timers/promises';
import { decodeTile, start, unpackHour } from '../public/nationsim/nationsim-feed.js';

const fixture = name => readFileSync(new URL('../research/nationsim/client/fixture-tile' + name + '.bin', import.meta.url));
const asBuffer = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
function tile(tx = -3, hour = 10) {
  const b = fixture('');
  b.writeInt32LE(tx, 8);
  b.writeDoubleLE(hour * 3_600_000, 16);
  return b;
}

function pack(hour, tiles, size = 16) {
  const head = Buffer.alloc(16 + size * tiles.length);
  head.write('NSPK');
  head[4] = 1;
  head.writeUInt16LE(size, 6);
  head.writeUInt32LE(tiles.length, 8);
  head.writeUInt32LE(hour, 12);
  let off = head.length;
  tiles.forEach((b, i) => {
    const o = 16 + i * size;
    b.copy(head, o, 8, 16);
    head.writeUInt32LE(off, o + 8);
    head.writeUInt32LE(b.length, o + 12);
    off += b.length;
  });
  return asBuffer(Buffer.concat([head, ...tiles]));
}

const morning = pack(10, [tile(), tile(-2), tile(8)]);
assert.equal(unpackHour(morning, 10).size, 3);
assert.deepEqual(unpackHour(pack(10, [tile()], 20)).get('-3_5'), asBuffer(tile()));
for (const bad of [
  morning.slice(0, -1), morning.slice(0, 20), pack(24, []), pack(10, [tile(), tile()]),
  pack(10, [tile(-3, 11)]), pack(10, [tile(), tile(-2, 34)]),
]) assert.throws(() => unpackHour(bad), /NSPK/);
assert.throws(() => unpackHour(morning, 9), /hour/);
for (const [offset, value] of [[6, 8], [24, 16], [40, 64], [16, 3]]) {
  const bad = morning.slice(0);
  new DataView(bad).setUint32(offset, value, true);
  assert.throws(() => unpackHour(bad), /NSPK/);
}
for (const suffix of ['', '-ident', '-path', '-dpath', '-under']) {
  const b = asBuffer(fixture(suffix));
  decodeTile(b);
  assert.throws(() => decodeTile(b.slice(0, -1)), /NSIM/);
}
function compact(bytes) {
  const b = Buffer.concat([tile().subarray(0, 76), Buffer.from(bytes)]);
  b[5] = 64 | 32;
  b.writeUInt32LE(1, 24);
  return b;
}
for (const codes of [[1], [128, 128, 128, 128, 128, 0], [8, 2, 0], [8, 0, 0], [8, 1, 0, 1], [6, 2], [6, 0, 0, 1]]) {
  assert.throws(() => decodeTile(asBuffer(compact(codes))), /NSIM/);
}
assert.deepEqual(decodeTile(asBuffer(compact([6, 0, 1]))).recs[0].ug, [1]);

const saved = { fetch: globalThis.fetch, setInterval: globalThis.setInterval };
const ok = data => ({ ok: true, arrayBuffer: async () => data });
let poll, hour = 10, x = -2500, feed;
const open = pack => start({ pack, staticBase: '/demo', getPlayerXZ: () => [x, 5500], nowMs: () => hour * 90000 });
try {
  globalThis.setInterval = f => { poll = f; return 0; };
  let release, requests = 0;
  globalThis.fetch = () => {
    requests++;
    return new Promise(resolve => { release = resolve; });
  };
  feed = open(true);
  assert.ok(feed.busy());
  x = 8500;
  poll();
  release(ok(morning));
  await settle();
  assert.equal(feed.status().tiles, 1, 'late result for the previous position must not add its tiles');
  assert.equal(feed.busy(), false);
  x = -2500;
  poll();
  await settle();
  assert.equal(feed.status().tiles, 2);
  const id = decodeTile(asBuffer(tile())).recs[0].id;
  const dayZero = feed.agent(id).t0;
  hour += 24;
  poll();
  await settle();
  assert.equal(feed.agent(id).t0, dayZero + 86_400_000);
  assert.equal(requests, 1, 'same hour can reuse the pack on the next day');
  hour++;
  poll();
  release(ok(pack(11, [])));
  await settle();
  assert.equal(feed.status().tiles, 0);
  assert.equal(feed.status().lastSnapMs, null);
  assert.equal(feed.agent(id), null);
  feed.stop();

  // A bad second tile must leave the first unpublished. Retry without a position change.
  hour = 10;
  const bad = compact([6, 2]);
  bad.writeInt32LE(-2, 8);
  const replies = [pack(10, [tile(), bad]), pack(11, []), morning];
  globalThis.fetch = async () => ok(replies.shift());
  feed = open(true);
  await settle();
  assert.equal(feed.status().tiles, 0);
  assert.equal(feed.busy(), false);
  for (let i = 0; i < 5; i++) { poll(); await settle(); }
  assert.equal(feed.status().tiles, 2);
  assert.equal(replies.length, 0);
  feed.stop();

  requests = 0;
  globalThis.fetch = async () => { requests++; return { ok: false, status: 503 }; };
  feed = open(true);
  for (let i = 0; i < 16; i++) { await settle(); poll(); }
  assert.equal(requests, 4, 'limited retries for a persistent outage');
  feed.stop();

  requests = 0;
  let busy = true;
  globalThis.fetch = async url => {
    requests++;
    if (!url.endsWith('_-3_5_10.bin')) return { ok: false, status: 404 };
    if (busy) return { ok: false, status: 503 };
    return ok(asBuffer(tile()));
  };
  feed = open(false);
  await settle();
  assert.equal(feed.status().tiles, 0);
  busy = false;
  poll();
  await settle();
  assert.equal(requests, 10, 'only retry the unavailable file');
  assert.equal(feed.status().tiles, 1);
  hour++;
  globalThis.fetch = async () => ok(asBuffer(tile()));
  poll();
  await settle();
  assert.equal(feed.status().tiles, 0, 'do not keep an earlier individual tile');
  assert.equal(feed.status().lastSnapMs, null);
  feed.stop();
  hour = 10;
  globalThis.fetch = () => new Promise(resolve => { release = resolve; });
  feed = open(true);
  feed.stop();
  release(ok(morning));
  await settle();
  assert.equal(feed.busy(), false);
  assert.equal(feed.status().tiles, 0);
} finally {
  feed?.stop();
  Object.assign(globalThis, saved);
}
console.log('[PASS] NSIM hour packs, legacy tiles, late responses and recovery');
