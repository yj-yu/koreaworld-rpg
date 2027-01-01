import test from 'node:test';
import assert from 'node:assert/strict';
import { addressBook } from '../public/journey/move/open.js';
import { encode } from '../public/journey/save-code.js';

test('street work in two tabs respects the latest SWJ1 snapshot, stamps and separate library journal', async t => {
  const memory = new Map();
  const key = 'koreaCityStamps';
  const read = () => JSON.parse(memory.get(key));
  const write = data => memory.set(key, JSON.stringify(data));
  const old = ['localStorage', 'document'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  t.after(() => {
    for (const [k, desc] of old) {
      if (desc) Object.defineProperty(globalThis, k, desc);
      else delete globalThis[k];
    }
  });
  let full = false;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: k => memory.get(k) ?? null,
    setItem(k, v) {
      if (full) throw Error('Quota');
      memory.set(k, v);
    },
  } });
  globalThis.document = {
    createElement: () => ({ style: {}, classList: { add() {}, contains() { return false; } }, dataset: {}, setAttribute() {} }),
    head: { appendChild() {} }, body: { appendChild() {} },
  };
  const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
  const city = () => createCityDiscovery({ toXZ: (lat, lon) => [lon * 8e4, lat * 1e5], G: {} });
  const a = city(), b = city(), oldTab = city();
  const first = addressBook(a).get(0);
  const stale = addressBook(b).get(1);
  const other = { libraryRelay: { revision: 12 }, cities: { 대전: 123 } };
  write(other);
  first.startShift();
  first.lift(129);
  assert.equal(first.saved, true);
  assert.deepEqual(read().cities, other.cities);
  assert.deepEqual(read().libraryRelay, other.libraryRelay);
  const homes = read().movingHomes;
  stale.startShift();
  assert.equal(stale.saved, false);
  assert.deepEqual(read().movingHomes, homes);
  assert.equal(addressBook(b).get(0).state.shift.pos.mask, 129);
  oldTab.stampMarketCalendar('대전/시장', 1);
  assert.deepEqual(read().movingHomes, homes);
  assert.equal(read().marketPassport['대전/시장'], 1);
  full = true;
  first.lift(0);
  assert.equal(first.saved, false);
  assert.deepEqual(read().movingHomes, homes);
  full = false;
  first.lift(0);
  assert.equal(first.saved, true);
  assert.equal(read().marketPassport['대전/시장'], 1);
  assert.deepEqual(read().movingHomes.radio.current.lift, [129, 0, 0]);
  const plain = await encode({ cities: { 대전: 456 } });
  assert.ok((await oldTab.importCode(plain, 'replace')).ok);
  assert.deepEqual(read().movingHomes.radio.current.lift, [129, 0, 0]);
  const restored = await encode({ movingHomes: homes });
  assert.ok((await oldTab.importCode(restored, 'replace')).ok);
  assert.deepEqual(read().movingHomes, homes);
  assert.deepEqual(read().libraryRelay, other.libraryRelay);
  assert.equal(addressBook(oldTab).get(0).state.shift.pos.tick, 1);
  memory.set(key, '{');
  const current = addressBook(oldTab).get(0);
  current.lift(0);
  assert.equal(current.saved, false);
  assert.equal(memory.get(key), '{');
});
