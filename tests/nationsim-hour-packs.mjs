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

const saved = { fetch: globalThis.fetch, setInterval: globalThis.setInterval,
  setTimeout: globalThis.setTimeout, WebSocket: globalThis.WebSocket };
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

  // The PC offline policy rejects every attempt to reconnect. Retrying a socket
  // must not reset the local file budget or repeatedly replace the neighborhood.
  let retry;
  globalThis.WebSocket = class { constructor() { throw Error('offline'); } };
  globalThis.setTimeout = (f, ms) => { if (ms < 8000) retry = f; return 1; };
  requests = 0;
  feed = start({ wsUrl: 'ws://127.0.0.1:8765/ws', pack: true, staticBase: '/demo',
    reconnectBaseMs: 100, reconnectMaxMs: 500, getPlayerXZ: () => [x, 5500], nowMs: () => hour * 90000 });
  await settle();
  for (let i = 0; i < 12; i++) { retry(); await settle(); poll(); await settle(); }
  assert.equal(requests, 4, 'socket attempts must not restart static retries');
  globalThis.fetch = async () => ok(pack(11, [tile(-3, 11)]));
  hour++;
  poll();
  await settle();
  assert.equal(feed.status().tiles, 1, 'the next local hour still loads');
  retry();
  assert.equal(feed.status().tiles, 1, 'keep citizens visible while reconnecting');
  feed.stop();
  hour = 10;
  // A server at capacity can open the WebSocket, then close it before
  // admitting us. Keep the local outing and backoff through that window.
  let socket;
  globalThis.WebSocket = class {
    constructor() { socket = this; this.readyState = 0; }
    send(s) { this.requested = JSON.parse(s).sub; }
    close() {}
  };
  requests = 0;
  globalThis.fetch = async () => { requests++; return ok(morning); };
  feed = start({ wsUrl: 'ws://127.0.0.1:8765/ws', pack: true, staticBase: '/demo',
    reconnectBaseMs: 100, reconnectMaxMs: 500, getPlayerXZ: () => [x, 5500], nowMs: () => hour * 90000 });
  for (let i = 1; i <= 12; i++) {
    socket.readyState = 1;
    socket.onopen();
    assert.ok(socket.requested.includes('-3_5'));
    if (i > 1) assert.equal(feed.status().tiles, 2, 'no blank neighborhood while awaiting admission');
    socket.readyState = 3;
    socket.onclose({ code: 1013, reason: 'server full' });
    await settle();
    assert.equal(feed.status().retries, i, 'a rejected open must keep backing off');
    assert.equal(feed.status().tiles, 2);
    retry();
  }
  assert.equal(requests, 1);
  socket.readyState = 1;
  socket.onopen();
  x = 8500;
  poll();
  await settle();
  assert.ok(socket.requested.includes('8_5'), 'follow the player while admission is pending');
  assert.equal(requests, 1);
  socket.onmessage({ data: asBuffer(tile(8, 11)) });
  assert.equal(feed.status().lastSnapMs, 11 * 3600000, 'publish the first valid live tile');
  assert.equal(feed.status().tiles, 1);
  socket.readyState = 3;
  socket.onclose();
  assert.equal(feed.status().retries, 1, 'after a real admission restart backoff');
  feed.stop();
  x = -2500;
  globalThis.setTimeout = saved.setTimeout;
  globalThis.WebSocket = saved.WebSocket;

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
