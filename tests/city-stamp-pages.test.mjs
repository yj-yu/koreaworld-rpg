import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const { origin } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const element = () => ({ classList: { add() {}, remove() {} }, setAttribute() {}, style: {}, innerHTML: '' });
globalThis.document = { createElement: element, head: { appendChild() {} }, body: { appendChild() {} } };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { createCityDiscovery, discoveryPay } = await import('../public/journey/city-discovery.js');

test('the active northern province grid wins over Incheon stamps and current town', () => {
  const korea = {}, paid = [];
  const cd = createCityDiscovery({ G: { streamer: { korea } }, toXZ,
    reward: (xp, won) => paid.push([xp, won]) });
  const { core } = cd;
  const [x, z] = toXZ(37.785895, 126.592040); // field below Jogang-ri
  core.cityAt(x, z); // seed the cache before streaming the province grid
  korea.north = { codeAt: (a, b) => Math.hypot(a - x, b - z) < 100 ? 1 : 0 };
  assert.equal(core.cityAt(x, z), null);
  assert.equal(core.nearestCentre(x, z), null);
  cd.tick(x, z);
  assert.equal(core.current, null);
  assert.equal(core.stampCount(), 0);
  assert.deepEqual(paid, []);

  const [a, b] = toXZ(37.4563, 126.7052);
  const first = core.step(a, b, 101);
  assert.equal(first.arrive?.id, '인천');
  assert.ok(first.first);
  const { xp, won } = discoveryPay(first);
  assert.equal(xp, 120);
  assert.equal(won, 1000);
  assert.equal(core.cityAt(x, z), null);
  assert.equal(core.current, first.arrive);
  cd.tick(x, z);
  assert.equal(core.current, null);
  assert.equal(core.stampCount(), 1);
  assert.equal(core.saved.cities['인천'], 101);
  assert.deepEqual(paid, []);

  korea.north = null;
  const back = core.step(a, b, 103);
  assert.equal(back.arrive, first.arrive);
  assert.equal(back.first, false);
  assert.equal(discoveryPay(back).xp + discoveryPay(back).won, 0);
  assert.equal(core.saved.cities['인천'], 101);
});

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
