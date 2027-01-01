import test from 'node:test';
import assert from 'node:assert/strict';
import { addressBook } from '../public/journey/move/open.js';
import { encode } from '../public/journey/save-code.js';
import { searches } from '../public/journey/alley/search-streets.js';
import { trail } from '../public/journey/alley/trail.js';
import { morning } from '../public/journey/alley/day.js';

test('an alley outing coexists with household deliveries, legacy imports and stale tabs', async t => {
  const descriptors = ['document', 'localStorage'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  t.after(() => {
    for (const [k, d] of descriptors) {
      if (d) Object.defineProperty(globalThis, k, d);
      else delete globalThis[k];
    }
  });
  const key = 'koreaCityStamps';
  const relay = { revision: 9 };
  const memory = new Map([[key, JSON.stringify({ libraryRelay: relay })]]);
  const read = () => JSON.parse(memory.get(key));
  let full = false;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: k => memory.get(k) ?? null,
      setItem(k, value) {
        if (full) throw Error('Quota');
        memory.set(k, value);
      },
    },
  });
  globalThis.document = {
    createElement: () => ({ style: {}, classList: { add() {}, contains() { return false; } }, dataset: {}, setAttribute() {} }),
    head: { appendChild() {} }, body: { appendChild() {} },
  };
  const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
  const tab = () => createCityDiscovery({ toXZ: (lat, lon) => [lon * 8e4, lat * 1e5], G: {} });
  const moving = tab(), walking = tab(), stale = tab();
  const path = trail(searches[0], morning(searches[0]));
  const part = { florist: { trail: path.slice(0, 2), best: null } };
  const complete = { florist: { trail: path, best: path } };
  const player = addressBook(moving).get(0);
  player.startShift();
  assert.ok(walking.storeAlleyBook(part, undefined));
  player.lift(129);
  assert.equal(player.saved, true);
  assert.deepEqual(read().alleyBook, part);
  const homes = read().movingHomes;
  assert.equal(stale.storeAlleyBook(complete, undefined), false);
  const restore = await encode({ alleyBook: complete });
  const before = memory.get(key);
  assert.equal((await stale.importCode(restore, 'replace')).ok, false);
  assert.equal(memory.get(key), before);
  full = true;
  assert.equal(walking.storeAlleyBook(complete, JSON.stringify(part)), false);
  assert.deepEqual(walking.core.saved.alleyBook, part);
  assert.equal(memory.get(key), before);
  full = false;
  assert.ok((await walking.importCode(restore, 'replace')).ok);
  assert.deepEqual(read().movingHomes, homes);
  assert.deepEqual(read().alleyBook, complete);
  assert.deepEqual(walking.core.saved.alleyBook, complete);
  const legacy = await encode({ cities: { 대전: 456 } });
  assert.ok((await stale.importCode(legacy, 'replace')).ok);
  assert.deepEqual(stale.core.saved.alleyBook, complete);
  stale.stampMarketCalendar('대전/시장', 1);
  assert.deepEqual(read().alleyBook, complete);
  assert.deepEqual(read().movingHomes, homes);
  assert.deepEqual(read().libraryRelay, relay);
  memory.set(key, '{');
  assert.equal(walking.storeAlleyBook(part, JSON.stringify(complete)), false);
  assert.equal(memory.get(key), '{');
});
