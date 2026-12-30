import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// The route tables cited in each city's sources list the total in the
// frequency column and the split by route number in its footnote.
const groups = [
  ['yanggu', 17, { 20: 10, '20-1': 2, '20-2': 2, 21: 1, '21-1': 2 }],
  ['yanggu', 13, { 30: 8, '30-1': 2, '30-2': 1, 31: 1, '31-1': 1 }],
  ['yanggu', 6, { 40: 3, 41: 1, 42: 2 }],
  ['yanggu', 3, { 50: 2, '50-1': 1 }],
  ['samcheok', 4, { '50-4': 1, '50-5': 3 }],
];

for (const [city, total, split] of groups) {
  test(`${city} routes ${Object.keys(split).join(', ')} share ${total} weekday runs`, () => {
    const url = new URL(`../data/bus/routes/gangwon/${city}.json`, import.meta.url);
    const { routes } = JSON.parse(readFileSync(url, 'utf8'));
    let runs = 0;
    for (const [no, count] of Object.entries(split)) {
      const matches = routes.filter(route => route.no === no);
      assert.equal(matches.length, 1, `expected exactly one route ${no}`);
      const { wd, est } = matches[0];
      assert.deepEqual(wd, count === 1 ? ['08:00', '08:00', 1] : ['06:50', '18:50', count], no);
      assert.ok(est.includes('hours'), `${no} has estimated departure times`);
      runs += wd[2];
    }
    assert.equal(runs, total);
  });
}
