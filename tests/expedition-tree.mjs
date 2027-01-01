import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { provinces } from '../public/journey/local-quiz/load.js';
import { build, cities } from '../public/journey/local-quiz/expedition/tree.js';
import { samples, species } from '../public/journey/local-quiz/expedition/tree-samples.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path + '.json', import.meta.url)));
const number = step => Number(step.correct.replaceAll(',', ''));
const checked = new Set();
for (const { id } of provinces) {
  const rows = ['packs', 'extra'].flatMap(pack => read('journey/local-quiz/' + pack + '/' + id));
  const archive = read('data/tree-local/' + (id === 'jj' ? 'jeju' : id));
  for (const cityId of new Set(rows.map(r => r[0]))) {
    const row = rows.find(r => r[0] === cityId && r[1] === 'tree');
    const source = archive.rows.find(r => archive.province + ' ' + r[0] === cityId);
    if (!source && !row) {
      assert.deepEqual(build({ rows, cityId }), []);
      continue;
    }
    checked.add(cityId);
    if (row) {
      assert.equal(cityId, '전남 신안군');
      assert.equal(row[6], '15013194');
      assert.match(row[5], /January 2009/);
      assert.deepEqual(build({ cityId, rows: [] }), []);
      assert.deepEqual(build({ cityId: '경기 부천시', row }), []);
      for (const field of [1, 2, 4, 5, 6, 7]) {
        const damaged = [...row];
        damaged[field] = '';
        assert.deepEqual(build({ cityId, row: damaged }), []);
      }
    } else {
      const [, type, ...profile] = samples.find(r => r[0] === cityId);
      assert.equal(species[type][0], source[2]);
      assert.deepEqual(profile, source.slice(4, 7));
    }
    for (const draw of [0, .3, .4, .6, .7, .99999]) {
      const input = { cityId, rows, row: null, random: () => draw };
      const list = build({ ...input, en: true });
      const ko = build({ ...input, en: false });
      assert.equal(list.length, row ? 4 : 5);
      assert.equal(list.length, ko.length);
      assert.doesNotMatch(JSON.stringify(list), /[가-힣]|NaN|undefined/);
      for (const q of list.concat(ko)) {
        assert.ok(q.question && q.why);
        assert.equal(new Set([q.correct, ...q.wrong]).size, 3);
      }
      assert.deepEqual(list.slice(1).map(number), ko.slice(1).map(number));
      if (row) {
        assert.deepEqual(list, build({ ...input, en: true, row }));
        assert.equal(list[0].correct, 'Protected tree designation');
        const index = Math.floor(draw * 4);
        const visits = [6, 4, 3, 2][index];
        assert.equal(number(list[1]), [2019, 2024, 2029, 2034][index]);
        assert.equal(number(list[2]), visits);
        assert.equal(number(list[3]), visits * (2 + Math.floor(draw * 5)));
      } else {
        const [age, height, girth] = source.slice(4, 7);
        assert.ok(ko[0].question.includes(source[2]));
        assert.ok(list[0].question.includes(age + ' years'));
        assert.equal(list[0].correct, 'Tree age');
        const index = Math.floor(draw * 3);
        assert.equal(number(list[1]), Math.round(height * [20, 10, 5][index]));
        assert.equal(number(list[2]), Math.round(girth / 3.14));
        const length = girth + [5, 10, 15][index];
        const width = [40, 60, 80][index];
        const count = number(list[3]);
        assert.ok(count * width >= length && (count - 1) * width < length);
        assert.equal(number(list[4]), count * width - length);
      }
    }
  }
}
assert.equal(checked.size, 133);
assert.equal(checked.size, cities.length);
assert.deepEqual(checked, new Set(cities));
console.log('Protected tree records verified across districts', checked.size);
