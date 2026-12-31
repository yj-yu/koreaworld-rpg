import assert from 'node:assert/strict';
import {themeIds} from '../public/journey/exhibit/programme.js';
import {catalogue, marks, materials} from '../public/journey/exhibit/collection-artifacts.js';
import {artifacts, brief, resume, validItems} from '../public/journey/exhibit/collection.js';
import {deductions, inspect, satisfies, trios} from '../public/journey/exhibit/collection-puzzle.js';

// Independent truth table used to enumerate every selectable trio.
function accepts(group, {kind, key, value}) {
  const ids = group.map(c => c.id);
  const a = ids.includes(key), b = ids.includes(value);
  switch (kind) {
    case 'include': return a;
    case 'linked': return (a && b) || (!a && !b);
    case 'either': return (a && !b) || (b && !a);
    case 'needs': return !(a && !b);
    case 'separate': return !(a && b);
    case 'space': return group[0].space + group[1].space + group[2].space === value;
    case 'variety': return new Set(group.map(c => c.material)).size === value;
    case 'material':
    case 'mark': return group.map(c => c[kind]).reduce((n, v) => n + Number(v === key), 0) === value;
    default: assert.fail(kind);
  }
}

const rules = new Set(), inventory = new Set(), stories = new Set();
let count = 0, tested = 0;
for (const theme of themeIds) {
  const shelf = catalogue(theme);
  assert.ok(shelf.length >= 8);
  for (const item of shelf) {
    assert.ok(materials[item.material] && marks[item.mark]);
    assert.ok(!inventory.has(item.code) && !stories.has(item.story[1]));
    inventory.add(item.code);
    stories.add(item.story[1]);
    for (const text of [item.title, item.story]) {
      assert.match(text[0], /[가-힣]/);
      assert.match(text[1], /[A-Za-z]/);
      assert.doesNotMatch(text[1], /[가-힣]/);
    }
  }
  for (const level of [1, 2, 3]) {
    const variations = new Set();
    for (const seed of [0, 1, 4294967295, ...Array.from({length: 13}, (_, i) => (i + 1) * 180779)]) {
      const job = brief(theme, level, seed);
      assert.deepEqual(brief(theme, level, seed), job);
      const {cards, clues} = job;
      assert.equal(cards.length, [5,7,8][level - 1]);
      assert.equal(new Set(cards.map(c => c.code)).size, cards.length);
      assert.ok(cards.every(c => c.space >= 1 && c.space <= 3));
      const all = trios(cards);
      assert.equal(all.length, [10,35,56][level - 1]);
      const paths = deductions(job);
      let pool = all;
      for (const [i, rule] of clues.entries()) {
        rules.add(rule.kind);
        const proof = paths[i];
        assert.equal(proof.before, pool.length);
        assert.ok(pool.some(g => g.every((item, n) => item.id === proof.rejected[n].id)));
        assert.ok(!accepts(proof.rejected, rule));
        pool = pool.filter(g => accepts(g, rule));
        assert.ok(pool.length && pool.length < proof.before);
        assert.equal(proof.remaining, pool.length);
        for (const card of cards) {
          assert.equal(proof.common.includes(card.id), pool.every(g => g.includes(card)));
          assert.equal(proof.out.includes(card.id), pool.every(g => !g.includes(card)));
        }
        // Every condition is necessary: omitting any one allows a second answer.
        const rest = clues.filter((_, j) => i !== j);
        assert.ok(all.filter(g => rest.every(r => accepts(g, r))).length > 1);
      }
      assert.equal(pool.length, 1);
      for (const group of all) {
        const ids = group.map(c => c.id);
        const submitted = inspect(job, [...ids].reverse());
        assert.deepEqual(submitted.matches, clues.map(r => accepts(group, r)));
        assert.equal(submitted.correct, group === pool[0]);
        tested++;
      }
      const winning = pool[0].map(c => c.code);
      variations.add(winning.sort().join('/'));
      assert.equal(validItems(winning, theme), true);
      assert.equal(validItems(winning, 'missing'), false);
      for (const en of [true, false]) assert.deepEqual(artifacts(winning, en),
        winning.map(code => shelf.find(c => c.code === code).title[en ? 1 : 0]));
      const saved = {key: job.key, ids: paths.at(-1).common, hints: paths.length, checked: true, misses: 1};
      assert.ok(JSON.stringify(saved).length < 2048);
      assert.deepEqual(resume(job, saved), saved);
      count++;
    }
    assert.ok(variations.size > 6);
  }
}
assert.deepEqual(rules, new Set(['include','either','linked','needs','separate','material','mark','space','variety']));
assert.equal(satisfies([], {kind: 'invalid'}), false);
assert.equal(brief('fake', 1, 3), null);
for (const level of [-1, 0, 1.5, 4, '1']) assert.equal(brief('art', level, 3), null);
for (const seed of [-1, 4294967296, Infinity, {}, null]) assert.equal(brief('art', 1, seed), null);
const sample = brief('art', 3, 7);
const blank = resume(sample, null);
for (const ids of [null, ['A'], ['A','A','B'], ['A','B','X'], ['A','B','C','D']]) {
  assert.equal(inspect(sample, ids), null);
}
for (const ids of [null, ['art-1','art-1','art-2'], ['art-1',,'art-3'], ['art-1','art-2','other-1']]) {
  assert.equal(validItems(ids, 'art'), false);
}
for (const corrupt of [{key: 'old'}, {ids: ['X']}, {ids: ['A','A']}, {ids: [{}]}, {ids: ['A','B','C','D']},
  {hints: -1}, {hints: 1.25}, {hints: 100}, {misses: 100}, {misses: '0'}, {checked: true}]) {
  assert.deepEqual(resume(sample, {...blank, ids: ['B'], ...corrupt}), blank);
}
console.log('Exhibit collection:', count, 'unique-answer briefs,', tested, 'trios,', inventory.size, 'exhibits.');
