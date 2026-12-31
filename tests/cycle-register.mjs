import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { readRegister } from '../public/journey/cycle-atlas/register.js';

const saved = { fetch, setTimeout, clearTimeout };
const owner = new AbortController();
const read = (current = () => true) => readRegister(owner.signal, current);
let timer;
globalThis.setTimeout = (fn, ms) => {
  assert.ok(ms > 0 && ms <= 30000);
  return timer = fn;
};
globalThis.clearTimeout = id => {
  assert.equal(id, timer);
  timer = undefined;
};
function clean() {
  assert.equal(timer, undefined);
  assert.equal(getEventListeners(owner.signal, 'abort').length, 0);
}

try {
  for (const stage of ['headers', 'body']) {
    let signal, finish, reads = 0;
    const stalled = new Promise(resolve => { finish = resolve; });
    const response = { ok: true, text() { reads++; return stalled; } };
    globalThis.fetch = (url, options) => {
      assert.ok(url.pathname.endsWith('/data/cycle-atlas/sites.json'));
      signal = options.signal;
      return stage === 'headers' ? stalled : response;
    };
    const pending = read();
    await Promise.resolve();
    timer();
    await assert.rejects(pending, /cancelled/);
    assert.equal(signal.aborted, true);
    assert.equal(owner.signal.aborted, false);
    finish(stage === 'headers' ? response : 'invalid JSON');
    await Promise.resolve();
    assert.equal(reads, stage === 'headers' ? 0 : 1);
    clean();
  }

  let active = true;
  globalThis.fetch = () => ({ ok: true, text: assert.fail });
  const stale = read(() => active);
  active = false;
  await assert.rejects(stale, /Inactive/);
  globalThis.fetch = () => ({ ok: false, text: assert.fail });
  await assert.rejects(read(), /unavailable/);
  globalThis.fetch = () => ({ ok: true, text: () => '{' });
  await assert.rejects(read(), SyntaxError);
  clean();

  // The limit counts decoded UTF-16 units, not bytes on the wire.
  let value = '길'.repeat(31999);
  globalThis.fetch = () => new Response(JSON.stringify(value));
  await assert.rejects(read(), /size/);
  value = value.slice(1);
  assert.equal(await read(), value);
  clean();

  let child;
  globalThis.fetch = (_, { signal }) => {
    child = signal;
    return { ok: true, text: () => new Promise(() => {}) };
  };
  const pending = read();
  await Promise.resolve();
  owner.abort();
  await assert.rejects(pending, /cancelled/);
  assert.equal(child.aborted, true);
  globalThis.fetch = assert.fail;
  await assert.rejects(read(), /Inactive/);
  clean();
} finally {
  Object.assign(globalThis, saved);
}
