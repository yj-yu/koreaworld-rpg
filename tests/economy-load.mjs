// A transient network failure must not leave the phone with an empty economy
// until reload. Run the actual data readers with controlled responses.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.document = { baseURI: 'https://economy.test/' };
const { createEconomy } = await import('../public/economy/economy.js');
const shop = { name: '한식당', cat: 1, x: 20, z: 30 };
const chunk = 'data/economy/chunks.bin', national = 'data/economy/national.json', stores = 'chunks/s_0_0.json';
const base = 'data/economy/base.json';
const bytes = path => readFileSync(new URL('../public/' + path, import.meta.url));
const calls = new Map(), next = new Map(), timers = new Map();
let time = 0, writes = 0;
Date.now = () => Date.parse('2026-12-15T12:00:00+09:00') + time;
globalThis.performance = { now: () => time };
globalThis.localStorage = { getItem: () => null, setItem: () => { writes++; } };
globalThis.setTimeout = (fn, ms) => { timers.set(fn, ms); return fn; };
globalThis.clearTimeout = fn => timers.delete(fn);
globalThis.fetch = async url => {
  const path = new URL(url).pathname.slice(1);
  calls.set(path, (calls.get(path) || 0) + 1);
  if (next.has(path)) return next.get(path)();
  if (path.startsWith('chunks/') && path !== stores) return new Response(null, { status: 404 });
  return new Response(bytes(path));
};
const tick = () => new Promise(resolve => setImmediate(resolve));
const start = () => createEconomy({ G: { st: { pos: { x: 0, z: 0 } } } });
const body = data => () => new Response(data);
const offline = async () => { throw Error('offline'); };
const problems = [];
process.on('unhandledRejection', error => problems.push(error));

// HTTP errors can carry a JSON body. Do not install it or seed the timers.
next.set(base, () => new Response(bytes(base), { status: 503 }));
await assert.rejects(start, /503/);
assert.equal(timers.size, 0);
next.clear();
next.set(national, offline);
next.set(chunk, body('short'));
next.set(stores, body('{'));
const app = await start();
try {
  const read = async () => {
    for (let i = 0; i < 6; i++) { app.shop(shop); app.offers(); }
    const models = await Promise.all([app.korea(), app.korea()]);
    await tick();
    return models;
  };
  const totals = () => [national, chunk, stores].map(k => calls.get(k));
  assert.deepEqual(await read(), [null, null]);
  assert.deepEqual(await read(), [null, null]);
  assert.deepEqual(totals(), [1, 1, 1], 'one request per resource while offline');
  assert.equal(app.shop(shop), null);
  assert.deepEqual(app.offers(), []);

  time += 60000;
  const wrong = bytes(chunk);
  wrong.writeUInt16LE(99, 4);
  next.set(chunk, body(wrong));
  next.set(national, body(JSON.stringify({ ...JSON.parse(bytes(national)), trade: [] })));
  next.set(stores, body('[null]'));
  assert.deepEqual(await read(), [null, null]);
  assert.deepEqual(totals(), [2, 2, 2]);
  assert.equal(app.shop(shop), null, 'incompatible table was discarded');
  assert.deepEqual(app.offers(), []);

  time += 60000;
  next.clear();
  const [first, second] = await read();
  assert.equal(first.B, second.B);
  assert.equal(first.region('부산').id, '부산');
  assert.ok(Number.isFinite(first.now().cpi));
  assert.ok(app.shop(shop).revMonth > 0);
  assert.ok(app.offers().length > 0);
  time += 60000;
  await read();
  assert.deepEqual(totals(), [3, 3, 3], 'healthy data stays cached');
  assert.equal(calls.get('chunks/s_-1_-1.json'), 1, 'missing tiles are normal');
  assert.deepEqual(problems, []);
} finally {
  app.dispose();
}
for (const fn of timers.keys()) fn();
assert.equal(writes, 0, 'the delayed news callback must not save after disposal');
console.log('[PASS] Economy data retries, concurrent readers, missing tiles and cleanup');
