import test from 'node:test';
import assert from 'node:assert/strict';
import make from '../public/app-ext/search.js';

test('translated regional DOM is released after close, without loading a dictionary', async t => {
  const elements = new Map();
  const getElementById = key => {
    if (!elements.has(key)) elements.set(key, { dataset: { f: '' }, value: '', querySelector() {} });
    return elements.get(key);
  };
  const old = { document: globalThis.document, window: globalThis.window };
  t.after(() => {
    for (const [k, v] of Object.entries(old)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  });
  globalThis.document = { getElementById };
  globalThis.window = {};
  const srch = { ids: 'srch,inp,list,c,nv,kk,a' };
  const { createSearchManager } = make({
    getSh: () => ({ ui: { srch } }), ldJ: () => [], svJ() {},
    parseExternalMapInput: () => null, QUICK_JUMPS: [], KOREA_QUICK_JUMPS: [], NORTH_JUMPS: []
  });
  const manager = createSearchManager({
    manifest: { origin: {}, zones: [] }, st: { pos: { x: 0, z: 0 } }, bridges: [], map: { pool: [] }
  });
  const list = getElementById('sw-list');
  const enter = () => getElementById('sw-srch').onclick({ target: {
    closest: () => ({ dataset: { region: 'menu' } })
  } });
  await enter();
  manager.close();
  await Promise.resolve();
  assert.equal(window.__i18n, undefined);
  let calls = 0;
  window.__i18n = { on: false, releaseDetached() { calls++; } };
  await enter();
  manager.close();
  await Promise.resolve();
  assert.equal(calls, 0);
  window.__i18n.on = true;
  manager.close();
  await Promise.resolve();
  assert.equal(calls, 0);
  await enter();
  assert.match(list.innerHTML, /data-region/);
  manager.close();
  assert.equal(list.innerHTML, '');
  assert.equal(calls, 0);
  await Promise.resolve();
  assert.equal(calls, 1);
  manager.close();
  await Promise.resolve();
  assert.equal(calls, 1);
});
