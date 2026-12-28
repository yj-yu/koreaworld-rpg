import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';

registerHooks({ load(url, ctx, next) {
  return url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx);
} });
const { createSearchManager } = await import('../src/search/index.js');
const elements = {};
const element = id => elements[id] ??= {
  value: '', textContent: '', dataset: { f: '', t: 'a', k: 'recent', nom: 'mock:' },
  focus() {}, className: '', innerHTML: '',
};
globalThis.document = { getElementById: element, exitPointerLock() {} };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const data = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
const manifest = { origin: JSON.parse(data('chunks/manifest.json')).origin, zones: [] };
const requests = [];
let hold = false;
globalThis.fetch = async (path, opts) => {
  if (!path.includes('nature-search/')) return new Response('[]');
  const response = new Response(data(path));
  const request = { signal: opts.signal };
  requests.push(request);
  if (hold) await new Promise(resolve => { request.release = resolve; });
  return response;
};
const visits = [];
const search = createSearchManager({
  manifest, st: { pos: { x: 0, z: 0 } }, bridges: [],
  map: { pool: [], ext: () => ['', ''] },
  teleport: (...args) => { visits.push(args); return true; },
});
const list = element('sw-list'), input = element('sw-inp');
function type(text) {
  input.value = text;
  input.oninput();
}
async function until(predicate) {
  for (let i = 0; i < 100 && !predicate(); i++) await wait(20);
  assert.ok(predicate());
}
search.openModal('');
type('국');
await wait(180);
assert.equal(requests.length, 0);
hold = true;
type('신안군 섬');
await until(() => requests[0]?.release);
hold = false;
type('임실군 국사봉');
assert.equal(requests[0].signal.aborted, true);
await until(() => list.innerHTML.includes('임실군'));
requests[0].release();
await wait(20);
assert.doesNotMatch(list.innerHTML, /신안군/);
assert.match(list.innerHTML, /국사봉/);
assert.equal(requests.length, 2);
input.onkeydown({ key: 'Enter', preventDefault() {} });
assert.equal(visits[0][2], '국사봉');
assert.ok(Math.abs(visits[0][3] - 35.64564) < 0.00001);
assert.equal(search.open, false);
assert.equal((await search.suggest('신안군 섬')).length, 14);
const result = await search.teleportByInput('임실군 국사봉');
assert.equal(result.label, '국사봉');
assert.equal(result.ok, true);
hold = true;
search.openModal('울릉군 섬');
await until(() => requests.at(-1)?.release);
search.close();
assert.ok(requests.at(-1).signal.aborted);
requests.at(-1).release();
console.log('Nature search modal, late responses, keyboard travel and lookup passed');
