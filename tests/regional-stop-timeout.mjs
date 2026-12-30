// node tests/regional-stop-timeout.mjs
// 신안군 이흑암 정류장. 이동 없이도 멈춘 요청을 다시 받고, 늦은 응답은 무시한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { createKoreaStops } from '../public/props-ext/korea-stops.js';

const json = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url)));
const index = json('data/korea-bus-stops.json');
const rows = json('korea/bs_-5_17.json');
const [sx, sz, , , name, ref] = rows.find(row => row[5] === '3451016');
const x = sx / 10, z = sz / 10;
const requests = [], timers = new Set();
const saved = { document: globalThis.document, fetch, setTimeout, clearTimeout };
const hadDocument = 'document' in globalThis;
const response = data => ({ ok: true, json: async () => data });

function fire(ms) {
  assert.equal(timers.size, 1, 'one deadline or one retry for this isolated tile');
  const [timer] = timers;
  assert.equal(timer.ms, ms);
  timers.delete(timer);
  timer.fn();
}

Object.assign(globalThis, {
  document: { baseURI: 'https://example.test/' },
  fetch: (url, { signal }) => new Promise((resolve, reject) => {
    requests.push({ path: url.pathname, resolve, reject, signal });
  }),
  setTimeout(fn, ms) {
    const timer = { fn, ms };
    timers.add(timer);
    return timer;
  },
  clearTimeout(timer) { timers.delete(timer); },
});

const userData = {};
const layer = createKoreaStops({ userData });
try {
  layer.update(x, z);
  const stalled = requests.shift();
  assert.equal(stalled.path, '/data/korea-bus-stops.json');
  fire(15000);
  assert(stalled.signal.aborted);
  for (let i = 0; i < 100; i++) layer.update(x, z);
  assert.equal(requests.length, 0, 'no retries driven by frame rate');
  fire(1000);
  const second = requests.shift();
  stalled.resolve(response({ k: [] }));
  await flush();
  assert.equal(requests.length, 0);
  second.resolve(response(index));
  await flush();

  // A transport may deliver headers yet leave the body blocked past abort.
  const body = requests.shift();
  assert.equal(body.path, '/korea/bs_-5_17.json');
  let late;
  body.resolve({ ok: true, json: () => new Promise(resolve => { late = resolve; }) });
  await flush();
  fire(15000);
  assert(body.signal.aborted);
  fire(1000);
  requests.shift().reject(new Error('offline'));
  await flush();
  fire(4000);
  const fresh = requests.shift();
  assert.equal(fresh.path, body.path);
  fresh.resolve(response(rows));
  await flush();
  assert.equal(timers.size, 0);
  assert(userData.xs.some(s => s.x === x && s.z === z && s.name === name && s.ref === ref && s.v));
  const snapshot = structuredClone(userData);
  late([]);
  await flush();
  assert.deepEqual(userData, snapshot, 'no stale shelter removal or version bump');

  layer.update(1e7, 1e7);
  layer.update(x, z);
  const returning = requests.shift();
  assert.equal(returning.path, body.path);
  layer.update(1e7, 1e7);
  assert(returning.signal.aborted);
  assert.equal(timers.size, 0);
  layer.update(x, z);
  const last = requests.shift();
  returning.resolve(response(rows));
  await flush();
  assert.deepEqual(userData.xs, []);
  layer.dispose();
  assert(last.signal.aborted);
  last.reject(new Error('late abort'));
  await flush();
  assert.equal(timers.size, 0);
  assert.equal(requests.length, 0);
  console.log('Regional stop deadline, recovery, departure and disposal passed', name);
} finally {
  layer.dispose();
  Object.assign(globalThis, saved);
  if (!hadDocument) delete globalThis.document;
}
