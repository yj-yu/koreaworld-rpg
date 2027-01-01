import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { provinceLoader } from '../public/journey/province-loader.js';

const sources = [['강원', 'Gangwon', 'gw.json'], ['전남', 'Jeonnam', 'jn.json']];
const response = value => ({ ok: true, json: () => value });
const owner = new AbortController();
const timers = new Set();
const clock = { setTimeout, clearTimeout };
globalThis.setTimeout = (fn, ms) => {
  assert.equal(ms, 15000);
  timers.add(fn);
  return fn;
};
globalThis.clearTimeout = fn => timers.delete(fn);

function clean() {
  assert.equal(timers.size, 0);
  assert.equal(getEventListeners(owner.signal, 'abort').length, 0);
}

try {
  for (const stage of ['headers', 'body']) {
    const calls = [];
    let child, finish;
    const stalled = new Promise(resolve => { finish = resolve; });
    const load = provinceLoader(owner.signal, (url, { signal }) => {
      if (url === 'jn.json') return response('전남');
      child = signal;
      return stage === 'headers' ? stalled : response(stalled);
    }, sources);
    const pending = load('강원', assert.fail, error => calls.push(error.message));
    await Promise.resolve();
    const [expire] = timers;
    expire();
    assert.ok(child.aborted);
    await pending;
    clean();
    await load('전남', value => calls.push(value), assert.fail);
    finish(stage === 'headers' ? { ok: true, json: () => calls.push('stale') } : '강원');
    await Promise.resolve();
    assert.deepEqual(calls, ['Regional directory timeout', '전남']);
    clean();
  }

  const load = provinceLoader(owner.signal, url => {
    if (url === 'gw.json') return { ok: false, status: 503, json: assert.fail };
    return response('전남');
  }, sources);
  await load('없는 지역', assert.fail, error => assert.match(error.message, /Unknown/));
  await load('강원', assert.fail, error => assert.match(error.message, /503/));
  const invalid = Error('Invalid tree rows');
  await load('전남', () => { throw invalid; }, error => assert.equal(error, invalid));
  await assert.rejects(load('강원', assert.fail, () => { throw invalid; }), invalid);
  clean();

  // The water register also has an empty selection. Clearing it must
  // cancel outstanding work without closing the directory or fetching ''.
  let finish;
  const urls = [];
  const water = provinceLoader(owner.signal, url => {
    urls.push(url);
    return urls.length === 1 ? new Promise(resolve => { finish = resolve; }) : response('new');
  }, key => '/irrigation/' + key + '.json');
  const pending = water('jn', assert.fail, assert.fail);
  water.cancel();
  water.cancel();
  await pending;
  clean();
  let delivered;
  await water('jn', value => { delivered = value; }, assert.fail);
  finish(response('old'));
  await Promise.resolve();
  assert.equal(delivered, 'new');
  assert.deepEqual(urls, ['/irrigation/jn.json', '/irrigation/jn.json']);
  clean();

  const requests = [];
  const switchRegion = provinceLoader(owner.signal, (_, { signal }) => {
    requests.push(signal);
    return new Promise(() => {});
  }, sources);
  const first = switchRegion('강원', assert.fail, assert.fail);
  const second = switchRegion('전남', assert.fail, assert.fail);
  assert.equal(timers.size, 1);
  assert.ok(requests[0].aborted);
  await first;
  assert.equal(requests[1].aborted, false);
  owner.abort();
  assert.equal(timers.size, 0);
  await second;
  assert.ok(requests[1].aborted);
  await switchRegion('강원', assert.fail, assert.fail);
  assert.equal(requests.length, 2);
  clean();
} finally {
  Object.assign(globalThis, clock);
}
