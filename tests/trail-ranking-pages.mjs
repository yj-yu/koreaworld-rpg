import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { searchable } from '../public/trails/catalog.js';
import { romanizeKo } from '../src/road-name-roman.js';

const data = JSON.parse(readFileSync(new URL('../public/data/trails/index.json', import.meta.url)));
const catalog = searchable(data, romanizeKo, () => '');
const plans = data.routes.slice(0, 17).map(r => ({ id: r.id, index: r.legs.length - 1 }));
const here = [128.2, 36.4];
const size = 12;
for (const filters of [
  {}, { order: 'short' }, { order: 'long', mode: 'bike' }, { order: 'climb' },
  { withStops: true, minM: 3000 }, { onlySaved: true }, { query: '강원' },
  { district: '고성군' }, { query: 'no matching trail xyz1234' },
]) {
  const all = catalog.results(filters, here, plans);
  const pages = Math.max(1, Math.ceil(all.length / size));
  for (let page = 0; page <= pages; page++) {
    const result = catalog.results({ ...filters, page }, here, plans, size);
    const actual = Math.min(page, pages - 1);
    assert.equal(result.page, actual);
    assert.equal(result.pages, pages);
    assert.equal(result.total, all.length);
    assert.deepEqual(result.hits, all.slice(actual * size, (actual + 1) * size));
    for (const hit of result.hits) assert.equal(hit.best, hit.choices[0]);
  }
}
console.log('Trail result pages match full rankings, including saved, empty and clamped pages');
