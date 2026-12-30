import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

registerHooks({
  load(url, ctx, next) {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
    return next(url, ctx);
  },
});
const { matchKorean, rankSearchMatch } = await import('../src/search/index.js');

test('opening nationwide search keeps station penalties and distance ties', () => {
  const rows = [
    ['강릉역 KTX', '강원 강릉시', 's'],
    ['강릉 경포대', '강원 강릉시', 'l'],
    ['강릉 경포해변', '강원 강릉시', 'p'],
    ['강릉시', '강원', 'a'],
    ['', '강릉시', 'l'],
    ['  ', '강릉시', 's'],
  ];
  const before = structuredClone(rows);
  for (const q of ['', '   ']) {
    const scores = rows.map((row, i) => rankSearchMatch(row, q, i));
    assert.deepEqual(scores, [1500000, 1000001, 1000002, 1000003, 4, 5]);
  }
  assert.deepEqual(rows, before);
});

test('regional names retain exact, prefix, substring and subtitle ranks', () => {
  const station = ['강릉 정동진역', '강원 강릉시', 's'];
  const expected = [
    ['강릉정동진역', 0],
    ['강릉', 1500000],
    ['ㄱㄹㅈ', 1500000],
    ['정동진', 2200000],
    ['ㅈㄷㅈ', 2200000],
    ['정ㄷ진', 2200000],
    ['역 강릉', 2200000],
    ['ㅈㄷ 강릉', 2200000],
    ['강원', 3000000],
    ['정ㄱ진', 3000000],
  ];
  for (const [query, tier] of expected) {
    assert.equal(rankSearchMatch(station, query, 7), tier + 7, query);
    assert.equal(matchKorean(station[0], query), tier < 3000000, query);
  }
  assert.equal(rankSearchMatch(['강릉시', '강원', 'a'], '강릉', 9), 9);
  assert.equal(rankSearchMatch(station, 'Jeongdongjin', 3, 'Jeongdongjin Station'), 1500003);
});
