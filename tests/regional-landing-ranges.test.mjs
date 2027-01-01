import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { landingRanges } from '../scripts/regional-services/landing-ranges.mjs';
import { PORTS, LINES } from '../public/harbours/ports.js';
import { categories, emptyLanding, nearbyAt } from '../public/app-ext/regional/access/nearby.js';
import { labels } from '../public/app-ext/regional/place.js';
import { boxDistance } from '../public/app-ext/regional/indexing.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url)));
const index = read('app-ext/regional-index.json');
const page = hash => read('korea/regional-pages/' + hash + '.json');
const berths = [...new Set(LINES.flatMap(line => [line.a, line.b]))].map(id => PORTS[id].at);

test('the 2 km walking boundary is inclusive at the exact berth', () => {
  const groups = new Map([
    ['hamlet', [['gate', 1200, 1600]]],
    ['bus', [['sign', 1200, 1600.01]]],
  ]);
  const landings = landingRanges(groups, 2000, { port: { at: [0, 0] } }, [{ a: 'port', b: 'port' }]);
  const sample = { nearby: { hamlet: [], bus: [] }, landings };
  assert.equal(emptyLanding(sample, 'hamlet', 0, 0, 2000), false);
  assert.equal(emptyLanding(sample, 'bus', 0, 0, 2000), true);
  assert.equal(emptyLanding(sample, 'bus', .1, 0, 2000), false);
  assert.equal(emptyLanding(sample, 'bus', 0, 0, 30000), false);
  for (const stale of [
    undefined, {}, { ...landings, order: 'bus hamlet' },
    ...['0', '00x', '?0', 10].map(flags => ({ ...landings, ranges: { '0,0': flags } }))
  ]) assert.equal(emptyLanding({ ...sample, landings: stale }, 'bus', 0, 0, 2000), false);
});

test('every ferry destination and menu category agrees with exhaustive pin distances', () => {
  for (const kind of categories) {
    const rows = index.nearby[kind].flatMap(box => page(box.at(-1)));
    for (const [x, z] of berths) {
      const present = rows.some(([, u, v]) => Math.hypot(u - x, v - z) <= 2000);
      assert.equal(emptyLanding(index, kind, x, z, 2000), !present, kind + ' at ' + [x, z]);
    }
  }
});

test('an empty village search skips the leaf but an old catalog uses ordinary lookup', async t => {
  const [x, z] = berths.find(([x, z]) => index.nearby.hamlet.some(box => boxDistance(box, { x, z }) <= 2000) &&
    emptyLanding(index, 'hamlet', x, z, 2000));
  const { landings, ...legacy } = index;
  let catalog = index, pages = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.pathname.endsWith('/regional-index.json')) return Response.json(catalog);
    pages++;
    return new Response(readFileSync(url));
  });
  const search = () => nearbyAt({ x, z }, 'hamlet', { labels, signal: new AbortController().signal }, undefined, 2000);
  assert.deepEqual(await search(), { rows: [], partial: false, count: 0 });
  assert.equal(pages, 0);
  catalog = legacy;
  const fallback = await search();
  assert.ok(pages > 0);
  assert.ok(fallback.rows.every(row => Math.hypot(row[3] - x, row[4] - z) > 2000));
});
