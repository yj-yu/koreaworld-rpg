import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { modelledSites } from '../scripts/regional-services/modelled-sites.mjs';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';
import { romanizeKo } from '../src/road-name-roman.js';

const read = p => JSON.parse(readFileSync(new URL('../public/' + p, import.meta.url)));
const index = read('app-ext/regional-index.json');

test('registered names near models remain reachable in both scripts and nearby lists', async t => {
  const cache = new Map();
  const get = key => {
    if (!cache.has(key)) cache.set(key, read('korea/regional-pages/' + key + '.json'));
    return cache.get(key);
  };
  const pins = new Map();
  for (const box of index.nearby.monument) {
    for (const pin of get(box.at(-1))) pins.set(JSON.stringify(pin.slice(0, 3)), pin);
  }
  const signal = new AbortController().signal;
  const ids = new Set();
  let covered = 0, reads = 0;
  for (const site of modelledSites()) {
    const pin = pins.get(JSON.stringify([site.name, Math.round(site.x), Math.round(site.z)]));
    if (!pin) continue; // Nearby duplicate or outside a uniquely assigned district.
    const [name, x, z, , id] = pin;
    assert.ok(id && index.areas[id]);
    ids.add(id);
    covered++;
    for (const plan of [{ kind: 'monument', query: '' }, { query: name }, { query: romanizeKo(name) }]) {
      const result = await lookup(index, { ...plan, pos: { x, z }, signal, romanize: romanizeKo }, get);
      assert.ok(result.count <= MAX_PAGES);
      assert.ok(result.rows.some(row => row.every((v, i) => v === pin[i])), name + ' ' + plan.query);
      reads += result.count;
    }
  }
  assert.ok(covered >= 700 && ids.size >= 150);
  t.diagnostic(JSON.stringify({ covered, districts: ids.size, reads }));
});
