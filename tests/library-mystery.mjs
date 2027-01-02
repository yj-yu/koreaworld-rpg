// node tests/library-mystery.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { volumes, page, readMystery } from '../public/places/library-mystery.js';
import {
  choose, conflicts, newCase, profiles, readCount, rewardKey, traits,
} from '../public/places/library-deduction.js';
import { fill } from '../public/lib/josa-fill.js';

const dictionary = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
const en = s => dictionary[s] ?? s;
const kit = { tr: en, fill: (s, args) => fill(en(s), args) };

function translated(s) {
  assert.equal(typeof s, 'string');
  assert(s.trim());
  assert.doesNotMatch(en(s), /[가-힣]|undefined|\{\w+\}/);
}

function checkPage(state) {
  const [title, body, actions] = page(kit, state);
  [title, body, ...actions].forEach(translated);
  assert(actions.length >= 1 && actions.length <= 3);
  assert.equal(new Set(actions.map(en)).size, actions.length);
}

const chapters = volumes.flatMap(v => v.chapters);
assert.equal(new Set(chapters.map(rewardKey)).size, 12);
for (const { chapters: stories, title } of volumes) {
  translated(title);
  assert.equal(stories.length, 4);
}
for (const chapter of chapters) {
  const { outcomes, leads } = chapter;
  assert.equal(leads.length, 3);
  assert.equal(outcomes.length, 4);
  assert.equal(new Set(outcomes.map(([name]) => en(name))).size, 4);
  outcomes.flat().forEach(translated);
  assert.equal(new Set(leads.flatMap(l => l.choices.map(en))).size, 6);
  for (const { source, readings, choices, hint } of leads) {
    assert.equal(new Set(readings.map(en)).size, 2);
    [source, hint, ...readings, ...choices].forEach(translated);
  }

  const seen = new Set();
  for (let count = 0; count < 4; count++) {
    const { target } = newCase(chapter, count);
    seen.add(target);
    assert.equal(newCase(chapter, count + 4).target, target);
    for (let first = 0; first < 3; first++) {
      for (let second = 0; second < 3; second++) {
        if (first === second) continue;
        const state = newCase(chapter, count);
        const go = choice => {
          checkPage(state);
          return choose(state, choice);
        };
        go(0);
        go(first);
        const bit = profiles[target][first];
        assert.equal(page(kit, state)[1], leads[first].readings[bit]);
        go(1 - bit);
        assert.equal(state.screen, 'hint');
        assert.deepEqual(state.notes, []);
        go(0);
        go(bit);
        assert.deepEqual(state.notes, [first]);
        assert.equal(profiles.filter(p => p[first] === bit).length, 2);
        go(second > first ? second - 1 : second);
        go(profiles[target][second]);
        assert.deepEqual(state.notes, [first, second]);
        assert.equal(state.screen, 'desk');

        // Cross-check using visible traits, without the reducer's conflict logic.
        const matches = outcomes.filter((_, i) => state.notes.every(j =>
          traits(chapter, i)[j] === traits(chapter, target)[j]));
        assert.deepEqual(matches, [outcomes[target]]);
        for (let candidate = 0; candidate < 4; candidate++) {
          if (candidate === target) continue;
          go(0);
          go(candidate >> 1);
          assert.equal(go(candidate % 2), undefined);
          assert.equal(state.screen, 'contradiction');
          assert(conflicts(state, candidate).length > 0);
          go(1);
        }

        // Both the short route and the optional third investigation work.
        if (first > second) {
          go(1);
          go(2);
          assert.equal(state.notes.length, 2);
          go(1);
          go(profiles[target][3 - first - second]);
          assert.equal(state.notes.length, 3);
        }
        go(0);
        go(1 - (target >> 1));
        go(2);
        assert.equal(go(target % 2), 'solved');
        assert.equal(state.screen, 'ending');
        assert.equal(go(0), 'shelf');
        assert.equal(go(1), 'again');
      }
    }
  }
  assert.equal(seen.size, 4);
}

// Exercise the async card adapter too. Drive it by visible choices and
// scripted responses, pausing on the exact card where an answer is pending.
const [first, second, third, finale] = volumes[0].chapters;
const book = {};
const counts = new Map();
const rewards = [];
let present = true;
async function read(answers) {
  const log = [];
  await readMystery({
    ...kit,
    times: key => counts.get(key),
    async reward(key, xp, effect) {
      assert.equal(effect?.fx, 'fun');
      rewards.push(key);
      assert.equal(xp, 35);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    },
    async ask(title, body, options, close) {
      [title, body, ...options, close].forEach(translated);
      log.push([title, body, options]);
      const action = answers.shift();
      if (typeof action === 'function') return action();
      return action ?? -1;
    },
  }, book, () => present);
  assert.deepEqual(answers, []);
  return log.at(-1);
}

assert.equal(readCount({ times: () => '3' }, first), 0);
assert.equal(readCount({ times: () => -1 }, first), 0);
assert.equal((await read([0, 0]))[2].length, 3);
const { target } = newCase(first, 0);
const [a, b] = profiles[target];
const paused = await read([0, 0, 0, 0, a, 0]);
assert.equal(book.state.screen, 'puzzle');
assert.deepEqual(await read([0]), paused);
const submit = [0, b, 0, target >> 1];
await read([...submit, () => { present = false; return target % 2; }]);
assert.deepEqual(rewards, []);
present = true;
await read([0, target % 2]);
assert.equal(book.state.screen, 'ending');
assert.deepEqual(rewards, [rewardKey(first)]);
await read([0, 1]);
assert.notEqual(book.state.target, target);
assert.equal(rewards.length, 1);
counts.set(rewardKey(second), 1);
assert.equal((await read([1, 0]))[2].length, 3);
counts.set(rewardKey(third), 1);
assert.equal((await read([0]))[2].length, 2);
assert.equal((await read([0, 1]))[2].length, 3);
assert.equal((await read([0, 0]))[0], finale.title);
assert.equal(rewards.length, 1);
console.log('Library mysteries: 12 cases, 48 endings, 288 ordered investigations and card lifecycle passed.');
