import test from 'node:test';
import assert from 'node:assert/strict';
import { files } from '../public/god/introductions/casebook.js';
import { requests } from '../public/god/introductions/neighbours.js';
import { replay, status } from '../public/god/introductions/encounter.js';
import { journeys, measure, matches, fields, contradictions, audit } from '../public/god/introductions/evidence.js';
import { caseIndex, investigation } from '../public/god/introductions/deduction.js';

test('the archive covers every request once, with both translations', () => {
  assert.equal(files.length, requests.length);
  assert.equal(new Set(files.map(f => f.request)).size, requests.length);
  for (const file of files) {
    assert.ok(requests[file.request]);
    for (const [ko, en] of [file.title, file.source]) {
      assert.match(ko, /[가-힣]/);
      assert.doesNotMatch(en, /[가-힣]/);
    }
    assert.ok(file.claims.length >= 4 && file.claims.length <= 8);
    for (const c of file.claims) {
      assert.ok(Object.hasOwn(fields, c.field));
      assert.ok(['<', '=', '>'].includes(c.op));
      assert.ok(Number.isInteger(c.value));
    }
  }
});

test('the clock accounts for travel, conversation and the whole break exactly once', () => {
  let foundWait = false;
  for (const request of requests) {
    for (const state of journeys(request)) {
      const chatting = measure(state, 'chatting');
      const moving = measure(state, 'moving');
      const waiting = measure(state, 'waiting');
      assert.equal(chatting + moving + waiting, state.time);
      if (waiting) foundWait = true;
      assert.equal(measure(state, 'walking') + measure(state, 'cycling'),
        state.path.reduce((sum, leg) => sum + leg.metres, 0));
      assert.equal(measure(state, 'riding'), request.passes - state.passes);
      assert.equal(measure(state, 'longest'), Math.max(...state.path.map(l => l.metres)));
      assert.equal(measure(state, 'firstBike') > 0, state.passes < request.passes);
      const help = measure(state, 'help');
      const listen = measure(state, 'listen');
      assert.equal(6 * help + 3 * listen + state.path.length - help - listen, chatting);
      state.path.forEach((leg, j) => {
        assert.equal(measure(state, 'who', j), leg.to);
        assert.equal(measure(state, 'leave', j) + measure(state, 'duration', j), leg.time);
        assert.equal(measure(state, 'arrive', j), leg.time);
        assert.equal(measure(state, 'talk', j), leg.talk);
        assert.equal(measure(state, 'ride', j), Number(leg.ride));
        assert.equal(measure(state, 'length', j), leg.metres);
      });
    }
  }
  assert.ok(foundWait);
});

test('strict inequalities exclude equality and invalid observations do not match', () => {
  const state = journeys(requests[0])[0];
  const fact = { field: 'finish', op: '=', value: state.time };
  assert.ok(matches(state, fact));
  for (const op of ['>', '<', 'unknown']) assert.equal(matches(state, { ...fact, op }), false);
  assert.equal(matches(state, { field: 'talk', step: 99, op: '=', value: undefined }), false);
  assert.equal(matches(state, { field: 'invalid', op: '=', value: 0 }), false);
});

for (const file of files) {
  test(file.title[1] + ' has one original and every report is essential', () => {
    const request = requests[file.request];
    const index = caseIndex(file);
    const { rows } = index;
    const facts = file.claims;
    const summary = audit(rows, facts);
    assert.ok(summary.valid);
    assert.equal(summary.perfect, 0);
    assert.equal(summary.candidates.length, 1);
    const [{ index: correct, suspect }] = summary.candidates;
    const original = rows[correct];
    const keys = original.path.map(l => l.key);
    assert.deepEqual(replay(request, keys), original);
    assert.equal(status(request, original), 'done');
    assert.deepEqual(contradictions(original, facts), [suspect]);
    assert.ok(summary.support.every(n => n > 0 && n < rows.length));
    const journal = investigation();
    const game = journal.attach(index);
    assert.equal(game.submit(), 'ambiguous');
    facts.forEach((_, j) => game.mark(j, j === suspect ? -1 : 1));
    const board = game.snapshot();
    assert.deepEqual(board.candidates, [correct]);
    assert.equal(game.submit(), 'solved');
    assert.ok(journal.completed());
    for (const [j] of facts.entries()) {
      const counter = index.counterexample(board, j);
      assert.ok(counter && counter.changed.length);
      const other = rows[counter.index];
      assert.deepEqual(contradictions(other, facts).sort(), [j, counter.suspect].sort());
      const missing = facts.filter((_, k) => k !== j);
      assert.equal(contradictions(other, missing).length, 1);
      assert.ok(contradictions(original, missing).length <= 1);
      assert.notDeepEqual(original, other);
      // Two trips can converge on the same next contact from different
      // departure points. Include the starting contact in a leg comparison.
      const [a, b] = [original, other].map(s => s.path.map(l => [l.from, l.to, l.talk, l.ride].join('/')));
      assert.deepEqual(counter.changed, a.flatMap((v, k) => v === b[k] ? [] : [k]));
    }
    game.clear();
    assert.equal(game.submit(), 'ambiguous');
    assert.ok(journal.completed());
    assert.ok(game.undo());
    assert.equal(journal.attach(caseIndex(file)).submit(), 'solved');
  });
}

test('perfect reports and duplicate routes cannot be published as unique corrections', () => {
  const { rows } = caseIndex(files[0]);
  const { claims } = files[0];
  const [{ index, suspect }] = audit(rows, claims).candidates;
  const reduced = claims.filter((_, j) => j !== suspect);
  assert.equal(audit(rows, reduced).valid, false);
  assert.equal(audit([...rows, rows[index]], claims).valid, false);
  const redundant = [...claims, { field: 'finish', op: '<', value: 999 }];
  assert.equal(audit(rows, redundant).valid, false);
});
