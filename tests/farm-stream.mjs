import assert from 'node:assert/strict';
import {farmStream} from '../public/traffic-ext/farm-stream.js';

const index = new DataView(new ArrayBuffer(2 + 12 * 4));
index.setUint16(0, 12, true);
for (let i = 0; i < 12; i++) index.setInt16(2 + i * 4, i, true);
const turn = () => new Promise(resolve => setImmediate(resolve));
let now = 0, indexReads = 0;
Object.defineProperty(performance, 'now', {value: () => now});
const requests = [];
globalThis.fetch = async (url, {signal}) => {
  if (url.endsWith('index.bin')) {
    if (++indexReads === 1) throw Error('offline');
    return {ok: true, arrayBuffer: () => index.buffer};
  }
  // Simulate a transport which can deliver a response even after abort.
  const pending = Promise.withResolvers();
  requests.push({url, signal, ...pending});
  return pending.promise;
};
const tile = id => {
  const bytes = new DataView(new ArrayBuffer(8));
  bytes.setUint32(0, 0x544d5246, true);
  bytes.setUint32(4, id, true);
  return {ok: true, arrayBuffer: () => bytes.buffer};
};
const api = {tiles: 0};
const loaded = [];
const stream = farmStream(x => x, view => {
  const id = view.getUint32(4, true);
  loaded.push(id);
  return {id};
}, api);
const visit = i => [...stream.select(i * 16000 + 8000, 8000)];
await turn();
for (let i = 0; i < 300; i++) assert(!stream.ready());
assert.equal(indexReads, 1);
now = 5000;
assert(!stream.ready());
await turn();
assert(stream.ready());
visit(0);
requests[0].resolve({ok:false});
await turn();
visit(0);
assert.equal(requests.length, 1);
now += 5000;
visit(0);
visit(0);
assert.equal(requests.length, 2);
for (let i = 1; i <= 10; i++) assert(visit(i).length <= 9);
assert(requests[1].signal.aborted);
visit(0);
requests.at(-1).resolve(tile(100));
for (let i = 1; i < requests.length - 1; i++) requests[i].resolve(tile(i));
await turn();
assert.equal(api.tiles, 9);
assert.equal(loaded.length, 9);
assert.equal(visit(0).find(t => t.a === 0).data.id, 100);
visit(11);
assert.equal(api.tiles, 8);
stream.dispose();
assert(requests.at(-1).signal.aborted);
requests.at(-1).resolve(tile(101));
await turn();
assert.equal(loaded.length, 9);
assert.equal(api.tiles, 0);
assert(!stream.ready());
console.log('[PASS] farm index, retries, travel, late responses, disposal');
