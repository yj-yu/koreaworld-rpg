import test from 'node:test';
import assert from 'node:assert/strict';
import { nameCuts } from '../scripts/regional-services/name-cuts.mjs';
import { MAX_ROWS, PAGE_BYTES } from '../public/app-ext/regional/indexing.js';

test('homonyms stay together unless the row cap requires a split', () => {
  const rows = Array.from({ length: MAX_ROWS }, () => ({ key: '해남', row: ['해남'] }));
  assert.deepEqual(nameCuts([]), []);
  assert.deepEqual(nameCuts([{ key: '고창', row: ['고창'] }, ...rows]), [1, MAX_ROWS + 1]);
  assert.deepEqual(nameCuts([...rows, ...rows]), [MAX_ROWS, 2 * MAX_ROWS]);
  assert.throws(() => nameCuts([{ key: 'a', row: ['a'.repeat(PAGE_BYTES)] }]), /Oversize/);
});

test('sliding cut queue matches exhaustive search over every predecessor', () => {
  const names = ['강', '강진', '강진읍', '강진읍', '강진항', '무안', '장흥', '해남'];
  for (let seed = 1; seed <= 18; seed++) {
    const pairs = Array.from({ length: 73 }, (_, i) => ({
      key: names[i * seed % names.length], row: ['한'.repeat(110 + i * seed * 19 % 2100), i],
    })).sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
    function cost(i) {
      if (i === pairs.length) return 0;
      const a = pairs[i - 1].key, b = pairs[i].key;
      if (a === b) return 100;
      return Array.from(a).filter((_, j) => b.startsWith(a.slice(0, j + 1))).length;
    }
    const best = [0], rows = pairs.map(p => p.row);
    for (let end = 1; end <= pairs.length; end++) {
      // Exhaustively check whether all copies fit before disallowing
      // this boundary. Oversize runs need ordinary interior cuts.
      const key = pairs[end - 1].key;
      const group = pairs.filter(pair => pair.key === key).map(pair => pair.row);
      if (pairs[end]?.key === key && group.length <= MAX_ROWS &&
          Buffer.byteLength(JSON.stringify(group)) + 1 <= PAGE_BYTES) {
        best.push(Infinity);
        continue;
      }
      let score = Infinity;
      for (let j = end - 1; j >= 0; j--) {
        if (Buffer.byteLength(JSON.stringify(rows.slice(j, end))) + 1 > PAGE_BYTES) break;
        score = Math.min(score, best[j] + 10000 + cost(end));
      }
      best.push(score);
    }
    const cuts = nameCuts(pairs);
    assert.equal(cuts.at(-1), rows.length);
    assert.equal(cuts.reduce((score, i) => score + 10000 + cost(i), 0), best.at(-1));
  }
});
