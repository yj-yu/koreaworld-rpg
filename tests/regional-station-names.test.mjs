import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compact, namePlan } from '../public/app-ext/regional/indexing.js';
import { nameSearch } from '../public/app-ext/regional/district/query.js';
import { englishFacility } from '../public/app-ext/regional/place.js';
import { romanizeKo as romanize } from '../src/road-name-roman.js';

const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url)));
const index = read('public/app-ext/regional-index.json');
const signal = new AbortController().signal;
const args = query => ({ query, romanize, signal, pos: { x: 0, z: 0 } });
const leaf = { ...index, en: [['a', 'z', 'one']] };

test('English station names retain their original station and use the literal name page', async () => {
  const names = new Map(read('data/transit/regional-trains.json').stations.map(([name,,,en]) => [name + '역', en]));
  const seen = new Set();
  const hits = new Set();
  for (const [name, x, z] of read('public/korea/rail-links/direct.json').places) {
    const label = names.get(name);
    assert(label, name);
    const pages = [];
    const result = await nameSearch(index, args(label + ' Station'), hash => {
      pages.push(hash);
      return read('public/korea/regional-pages/' + hash + '.json');
    });
    seen.add(name);
    if (!result.rows.length) continue;
    assert.deepEqual(result.rows.map(r => r.slice(0, 4)), [[name, x, z, 'rail']], label);
    const plan = namePlan(index.en, compact(label + ' Station'));
    assert.equal(plan.length, 1, label);
    assert.deepEqual(pages, [index.en[plan[0].page].at(-1)], label);
    assert.equal(result.count, 1, label);
    hits.add(name);
  }
  assert.equal(seen.size, 264);
  assert(hits.size >= 225);
  for (const station of ['아우라지역', '정선역', '강진역', '신보성역']) assert(hits.has(station), station);
});

test('a literal name wins and an exact station cannot be replaced by a longer name or a bus stop', async () => {
  const id = index.areas.indexOf('강원 정선군');
  const other = index.areas.indexOf('전남광주 강진군');
  assert(id >= 0 && other >= 0);
  const local = ['정선역', 10, 20, 'rail', id];
  const remote = ['정선역', 1, 2, 'rail', other];
  const literal = ['Jeongseon Station', 50, 60, 'bus', id];
  const page = [remote, local, ['정선역', 2, 3, 'bus', id], ['정선역앞', 1, 1, 'rail', id]];
  const find = async (query, rows) => (await nameSearch(leaf, args(query), () => rows)).rows;
  assert.deepEqual(await find('Jeongseon Station', [literal, ...page]), [literal]);
  assert.deepEqual(await find('Jeongseon Station', page), [remote, local]);
  assert.deepEqual(await find('강원 정선군 / JEONGSEON STATION', page), [local]);
  assert.deepEqual(await find('전남 강진군 / Jeongseon Station', page), [remote]);
  assert.deepEqual(await find('Jeongseon Station', page.slice(2)), []);
});

test('other facilities, unknown names and different page boundaries do not borrow a train station', async () => {
  for (const term of ['Station', 'Bus Station', 'Gas Station', 'Petrol Station', 'Police Station',
    'Ari Gas Station', 'Ari Petrol Station', 'Ari Fire Station', 'Ari Police Station', 'Ari Train Station',
    'Ari Subway Station', 'Ari Bus Station', 'Ari Metro Station', 'Ari Railway Station', '123 Station']) {
    assert.notEqual(englishFacility(term, romanize)?.kind, 'rail', term);
  }
  const calls = [];
  const split = { ...index, en: [['a', 'jeongseonx', 'literal'], ['jeongseony', 'z', 'other']] };
  const result = await nameSearch(split, args('강원 정선군 / Jeongseon Station'), id => {
    calls.push(id);
    return [];
  });
  assert.deepEqual(calls, ['literal']);
  assert.deepEqual(result.rows, []);
});
