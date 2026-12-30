import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const { origin } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const element = () => ({ classList: { add() {}, remove() {} }, setAttribute() {}, style: {}, innerHTML: '' });
globalThis.document = { createElement: element, head: { appendChild() {} }, body: { appendChild() {} } };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');

test('city pages only format requested cards, with the same stamps, hints and arrival targets', () => {
  const cd = createCityDiscovery({ G: {}, toXZ, teleport: (...args) => args });
  const { core } = cd;
  const { x, z } = core.cities.at(-1).spots[0];
  core.step(x, z);
  for (const city of core.cities.filter((_, i) => i % 4 === 1)) {
    core.saved.cities[city.id] = 1;
    for (const spot of city.spots) core.saved.spots[spot.id] = 1;
  }
  const describe = ({ go, ...card }) => ({ ...card, to: go() });
  const all = cd.cards(x, z).map(describe);
  let formatted = 0;
  const progress = core.progress;
  core.progress = c => { formatted++; return progress(c); };
  const pages = cd.cards(x, z, true);
  assert.equal(formatted, 0);
  assert.equal(pages.length, all.length);
  const rows = [];
  for (let start = 0; start < all.length; start += 18) {
    rows.push(...pages.slice(start, start + 18).map(describe));
    assert.equal(formatted, rows.length);
  }
  assert.deepEqual(rows, all);
  assert.deepEqual(pages.slice(rows.length, rows.length + 18), []);
  // A new stamp between page turns cannot move a hidden city into the
  // already displayed prefix. Reopening the panel should reflect the stamp.
  const [a, b] = all.at(-1).to;
  const last = core.cities.find(c => c.regions[0].x === a && c.regions[0].z === b);
  core.saved.cities[last.id] = 1;
  assert.deepEqual(pages.slice(all.length - 1)[0].go(), all.at(-1).to);
  assert.notDeepEqual(cd.cards(x, z, true).slice(all.length - 1)[0].go(), all.at(-1).to);
});
