import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { namePlan } from '../public/app-ext/regional/indexing.js';

const index = JSON.parse(readFileSync('public/app-ext/regional-index.json', 'utf8'));

function scan(ranges, prefix) {
  const out = [];
  for (const [page, [first, last]] of ranges.entries()) {
    if (first <= prefix + '\uffff' && last >= prefix) out.push({ page });
  }
  return out;
}

test('binary seek agrees with exhaustive search at all published name boundaries', () => {
  for (const ranges of [index.ko, index.en, [['a', 'bb'], ['bb', 'bb'], ['bb', 'c'], ['d', 'zz']]]) {
    const probes = new Set(['1', 'z', '힣', '횡성', 'jeju']);
    for (const [i, [first, last]] of ranges.entries()) {
      if (i) assert.ok(ranges[i - 1][1] <= first);
      for (const key of [first, last]) {
        for (let j = 1; j <= key.length; j++) probes.add(key.slice(0, j));
        probes.add(key + '0');
      }
    }
    for (const value of probes) assert.deepEqual(namePlan(ranges, value), scan(ranges, value));
  }
});

test('a miss past the last page does not inspect all preceding entries', () => {
  let reads = 0;
  const tracked = new Proxy(index.ko, {
    get(target, key) {
      if (/^\d+$/.test(String(key))) reads++;
      return target[key];
    }
  });
  assert.deepEqual(namePlan(tracked, '힣힣힣'), []);
  assert.ok(reads <= Math.ceil(Math.log2(index.ko.length + 1)));
});
