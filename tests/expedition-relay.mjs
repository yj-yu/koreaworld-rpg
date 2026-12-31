import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { provinces } from '../public/journey/local-quiz/load.js';
import { townName } from '../public/journey/local-quiz/towns.js';
import { build } from '../public/journey/local-quiz/expedition/relay.js';

const read = (dir, id) => JSON.parse(readFileSync(new URL('../public/journey/local-quiz/' + dir + '/' + id + '.json', import.meta.url)));
const numbers = text => text.replaceAll(',', '').match(/\d+/g).map(Number);
const winners = new Set();
let cities = 0, trips = 0;
for (const { id } of provinces) {
  const rows = [...read('packs', id), ...read('extra', id)];
  const snapshot = JSON.stringify(rows);
  const towns = [...new Set(rows.map(r => r[0]))];
  for (const cityId of towns) {
    cities++;
    for (const fee of [0, .999]) for (const deadline of [0, .26, .51, .999]) {
      const run = (en, input) => {
        const draws = [fee, deadline, deadline, fee, deadline, fee, deadline, fee, deadline, fee, deadline];
        return build({ cityId, rows: input, en, random: () => draws.shift() });
      };
      const steps = run(true, rows);
      const ko = run(false, rows);
      assert.equal(steps.length, 5, cityId);
      assert.equal(ko.length, 5);
      trips++;
      assert.doesNotMatch(JSON.stringify(steps), /[가-힣]|undefined|NaN/);
      for (const q of steps.concat(ko)) {
        assert.equal(q.wrong.length, 2);
        assert.equal(new Set([q.correct, ...q.wrong]).size, 3);
        assert.ok(q.why && q.question);
      }
      const [duration, shortcut, cost, choice, scaling] = steps;
      const destination = towns.find(t => t !== cityId &&
        duration.question.includes(townName(cityId, true) + ' → ' + townName(t, true) + '.'));
      assert.ok(destination, duration.question);
      assert.ok(ko[0].question.includes(townName(destination)));
      const [first, second, sort] = numbers(duration.question);
      const [normal, direct] = numbers(shortcut.question);
      assert.equal(normal, first + second + sort);
      assert.equal(normal, parseInt(duration.correct));
      const express = normal - parseInt(shortcut.correct);
      assert.equal(express, Math.ceil(direct / 2));
      const [n, fixed, unit, fast] = numbers(cost.question);
      const [normalTime, normalCost, fastTime, fastCost, cutoff] = numbers(choice.question);
      assert.equal(normalCost, fixed + unit * n);
      assert.equal(normalCost, parseInt(cost.correct));
      assert.equal(fastCost, fast * n);
      assert.equal(normalTime, normal);
      assert.equal(fastTime, express);
      const valid = [[normalTime, normalCost, 'Relay'], [fastTime, fastCost, 'Express']]
        .filter(([time]) => time <= cutoff).sort((a, b) => a[1] - b[1]);
      assert.equal(choice.correct, valid[0]?.[2] ?? 'Neither meets the deadline');
      winners.add(choice.correct);
      const boundary = Number(scaling.correct);
      assert.ok(fixed + unit * boundary < fast * boundary);
      assert.ok(fixed + unit * (boundary - 1) >= fast * (boundary - 1));
    }
    const solo = rows.filter(row => row[0] === cityId);
    assert.deepEqual(build({ cityId, rows: solo, random: () => 0 }), []);
  }
  assert.equal(JSON.stringify(rows), snapshot);
}
assert.equal(winners.size, 3);
assert.deepEqual(build({ cityId: 'unknown', rows: [], random: () => 0 }), []);
console.log('Regional dispatch verified', { cities, trips });
