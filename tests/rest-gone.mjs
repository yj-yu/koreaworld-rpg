// public/lib/geometry-rest.js: a shape that rests on disk is disposed, so its numbers are read back in case it is drawn again.
// When the shape is then collected without anyone having read them, that copy is emptied on the spot. Numbers that a reader took
// stay as they are.
import assert from 'node:assert/strict';

const Real = globalThis.FinalizationRegistry, entries = [];
globalThis.FinalizationRegistry = class { constructor(f) { this.f = f; } register(_, held) { entries.push({ fire: this.f, held }); } unregister() {} };
let now = 30_000;
const callbacks = [], gl = { isContextLost: () => false, deleteBuffer() {} };
globalThis.__game = { renderer: { isWebGLRenderer: true, getContext: () => gl } };
globalThis.performance = { now: () => now };
globalThis.setTimeout = fn => { callbacks.push(fn); return {}; };
await import('../public/lib/geometry-rest.js');
globalThis.FinalizationRegistry = Real;
const R = globalThis.__koopRest;

const make = () => {
  const a = { _a: new Float32Array(16384), get array() { return this._a ?? R.wake(this); }, version: 0, usage: 35044 };
  a.array.fill(42);
  R.up(a, {}, gl);
  a._r.at -= 5000;
  return a;
};
const left = make(), read = make();
await callbacks.shift()(); // both go to disk and rest
assert.ok(left._r.asleep && read._r.asleep && entries.length === 2);
for (const a of [left, read]) { a._r.weak.deref().buffer.transfer(0); assert.ok(R.remove(a, a._r.buffer)); } // disposed: only the disk has the numbers
for (const f of callbacks.splice(0)) await f();
assert.equal(R.stats.loads, 2);
const back = left._r.mine, mine = read._r.mine;
assert.ok(back?.byteLength === 65536 && mine?.byteLength === 65536 && back[7] === 42, 'the numbers came back from disk');
const taken = read.array; // a reader asks: the copy is theirs now
assert.ok(taken === mine && read._r.mine === null);
for (const e of entries) e.fire(e.held); // the shapes are collected
assert.equal(back.byteLength, 0, 'the copy nobody read is emptied');
assert.equal(left._r.mine, null);
assert.ok(taken.byteLength === 65536 && taken[7] === 42, 'a copy that was read stays');
console.log('[PASS] rest-gone: a copy read back for a shape that is gone leaves memory at once');
