import assert from 'node:assert/strict';
import { searchRows } from '../public/app-ext/search-rows.js';

// Search may have already indexed the first row when the other source arrives.
for (const atlasFirst of [true, false]) {
  const { db, pushDb } = searchRows();
  const atlas = ['영월역', '강원 영월군', 'l', 9, 18];
  const rail = ['영월역', '🚄 태백선', 's', 12, 20];
  const [first, second] = atlasFirst ? [atlas, rail] : [rail, atlas];
  pushDb(first);
  Object.assign(first, {
    key: 'old', cho: 'ㅇㅇㅇ', rma: 'old', north: false,
    en: 'yeongwol', nameKey: '영월역',
  });
  pushDb(second);
  assert.equal(db.length, 1);
  assert.equal(db[0], first);
  assert.deepEqual(first.slice(), ['영월역', '강원 영월군, 🚄 태백선', 's', 12, 20]);
  for (const field of ['key', 'cho', 'rma', 'north']) {
    assert.equal(first[field], undefined, field + ' must be recomputed after station merge');
  }
  assert.equal(first.nameKey, '영월역');
  assert.equal(first.en, 'yeongwol');
}
console.log('[PASS] station lookup caches invalidated in both load orders');
