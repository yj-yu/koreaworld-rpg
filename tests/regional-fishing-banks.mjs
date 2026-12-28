// Run with node tests/regional-fishing-banks.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { outdoorRows } from '../scripts/regional-services/outdoors.mjs';
import { bankCell, BANK_RADIUS, createBankAccess } from '../public/journey/fish-core.js';

const source = JSON.parse(readFileSync(new URL('../data/places/regional-fishing.json', import.meta.url)));
const file = new URL('../public/journey/fishing-banks.bin', import.meta.url);
const binary = readFileSync(file);
const rows = [...outdoorRows('fishery', source)];
const points = [...new Set(rows.map(({ x, z }) => [Math.round(x), Math.round(z)].join(',')))]
  .map(pair => pair.split(',').map(Number)).sort(([a, b], [c, d]) => a - c || b - d);
assert.equal(binary.length, 8 + 8 * points.length);
for (const [n, [x, z]] of points.entries()) {
  assert.equal(binary.readInt32LE(8 + n * 8), x);
  assert.equal(binary.readInt32LE(12 + n * 8), z);
  for (const dx of [-BANK_RADIUS, 0, BANK_RADIUS]) {
    for (const dz of [-BANK_RADIUS, 0, BANK_RADIUS]) {
      assert.ok(bankCell(x + dx, z + dz), 'all touched cells including cross-border banks');
    }
  }
}
for (const x of [NaN, -Infinity, Infinity, -80001, 240000]) {
  assert.equal(bankCell(x, 0), false);
  assert.equal(bankCell(0, x === 240000 ? 352000 : x), false);
}

const next = () => new Promise(setImmediate);
const pending = [];
globalThis.fetch = (url, { signal }) => new Promise(resolve => pending.push({ url, signal, resolve }));
const b = createBankAccess();
const [x, z] = points[0];
assert.equal(pending.length, 0);
for (let i = 0; i < 40; i++) assert.equal(b.near(x, z), false);
assert.equal(pending.length, 1);
assert.equal(pending[0].url.href, file.href);
b.leave();
assert.equal(pending[0].signal.aborted, true);
assert.equal(b.near(x, z), false);
pending[0].resolve(new Response(binary));
await next();
assert.equal(b.near(x, z), false, 'late previous visit cannot satisfy a new visit');
assert.equal(pending.length, 2);
let finish;
pending[1].resolve({ ok: true, arrayBuffer: () => new Promise(resolve => { finish = resolve; }) });
await next();
b.leave();
finish(new Response(binary).arrayBuffer());
await next();
assert.equal(b.near(x, z), false, 'discard a late response body too');
pending[2].resolve(new Response(binary));
await next();
assert.equal(b.near(x - BANK_RADIUS, z), true);
assert.equal(b.near(x - BANK_RADIUS - .01, z), false);
assert.equal(b.near(x - BANK_RADIUS, z + 1), false, 'distance is circular');
for (const [a, c] of points) {
  assert.ok(b.near(a, c));
  for (const dx of [-195, 140, 420]) {
    const expected = points.some(([u, v]) => Math.hypot(u - a - dx, v - c - 35) <= BANK_RADIUS);
    assert.equal(b.near(a + dx, c + 35), expected, 'binary search agrees with direct distance');
  }
}
assert.equal(pending.length, 3);
b.leave();
let now = 1e6, skew = 0;
Date.now = () => now;
globalThis.dispatchEvent = event => { if (event.type === 'koop:skew') skew++; };
for (const bad of [new Response('', { status: 503 }), new Response(binary.subarray(0, -1)), new Response(new Uint8Array(binary.length))]) {
  const before = pending.length;
  assert.equal(b.near(x, z), false);
  assert.equal(pending.length, before + 1);
  pending.at(-1).resolve(bad);
  await next();
  for (let i = 0; i < 10; i++, now += 500) assert.equal(b.near(x, z), false);
  assert.equal(pending.length, before + 1, 'no repeated request per poll on failure');
  now += 15000;
}
assert.equal(skew, 2);
assert.equal(b.near(x, z), false);
pending.at(-1).resolve(new Response(binary));
await next();
assert.ok(b.near(x, z), 'recovery on the same visit');
console.log('[PASS]', rows.length, 'historical markers,', points.length, 'unique metres, edges, lookup, abort, retry and re-entry');
