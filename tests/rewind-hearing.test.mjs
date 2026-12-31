import test from 'node:test';
import assert from 'node:assert/strict';
import { files } from '../public/god/rewind/cases.js';
import { openCase } from '../public/god/rewind/investigation.js';
import { possibilities, consistent, satisfies } from '../public/god/rewind/deduction.js';
import { hearing } from '../public/god/rewind/hearing.js';

function solved(file, n, all = false) {
  const game = openCase(file, { area: 'A', day: '2026-12-31', cast: [] }, n);
  assert.equal(hearing(game.state), null);
  for (const source of game.state.sources) {
    const { person, slot } = all ? source : game.lead();
    game.seek(slot);
    game.inspect(person);
    if (!all && game.options().length === 1) break;
  }
  const [answer] = game.options();
  assert.equal(game.report(answer.person, answer.place).status, 'solved');
  return game.state;
}

// Independent reference: enumerate actual schedules for each selected set.
// Include *all* smallest proofs, not just whichever one the hints suggest.
function alternatives(rows, s, { ids, claim }) {
  const sets = [[]];
  for (const id of ids) sets.push(...sets.map(set => [...set, id]));
  const proofs = [];
  for (const set of sets.sort((a, b) => a.length - b.length)) {
    if (proofs.length && set.length > proofs[0].length) break;
    const matching = consistent(rows, set.map(id => s.clues[id]));
    assert.ok(matching.length);
    const support = satisfies(matching[0], claim);
    if (matching.every(path => satisfies(path, claim) === support)) proofs.push(set);
  }
  return proofs;
}

test('each solved file has distinct answerable claims and accepts alternate minimum proofs', () => {
  const rows = possibilities(3);
  let alternate = 0;
  for (const file of files) {
    const s = solved(file, 3, true);
    const trial = hearing(s);
    const claims = new Set();
    while (!trial.read().done) {
      const q = trial.read();
      assert.ok(q.ids.length <= 6 && q.ids.every(i => s.found.has(i)));
      const proofs = alternatives(rows, s, q);
      assert.ok(proofs.length && proofs[0].length);
      const cited = proofs.at(-1);
      const example = consistent(rows, cited.map(id => s.clues[id]))[0];
      for (const id of cited) assert.ok(trial.toggle(id));
      assert.ok(trial.verdict(satisfies(example, q.claim)));
      const { kind, result } = trial.read().feedback;
      assert.equal(kind, 'accepted');
      assert.deepEqual(result.citations, cited);
      assert.ok(proofs.some(p => p.join() === result.proof.join()));
      if (result.proof.join() !== cited.join()) alternate++;
      assert.equal(result.attempts, 1);
      assert.equal(result.assisted, false);
      claims.add(JSON.stringify(result.claim));
      assert.ok(trial.advance());
    }
    assert.equal(claims.size, 4);
    assert.equal(trial.read().history.length, 4);
    assert.ok(!trial.advance() && !trial.hint() && !trial.verdict(true) && !trial.toggle(0));
  }
  assert.ok(alternate > 0);
});

test('objections check only uncited records against the displayed schedule until it changes', () => {
  const s = solved(files[0], 5);
  const trial = hearing(s);
  const { ids, claim } = trial.read();
  const support = satisfies(consistent(possibilities(s.n), ids.map(i => s.clues[i]))[0], claim);
  assert.equal(trial.challenge(ids[0]), false);
  trial.toggle(ids[0]);
  trial.verdict(support);
  const { path } = trial.read().feedback;
  assert.ok(path);
  assert.ok(!trial.challenge(ids[0]) && !trial.challenge(-1));
  let conflict;
  for (const id of ids.slice(1)) {
    assert.ok(trial.challenge(id));
    const { feedback, selected } = trial.read();
    assert.deepEqual(selected, [ids[0]]);
    assert.deepEqual(feedback.path, path);
    const { objection } = feedback;
    assert.equal(objection.id, id);
    assert.equal(objection.contradicts, !satisfies(path, s.clues[id]));
    assert.ok(objection.slots.includes(path[s.clues[id].a]));
    assert.ok(objection.slots.every(i => i >= 0 && i < s.n));
    if (objection.contradicts) conflict = id;
  }
  assert.ok(trial.toggle(conflict));
  assert.equal(trial.read().feedback, null);
  assert.ok(!trial.challenge(conflict));
  trial.verdict(support);
  assert.notDeepEqual(trial.read().feedback.path, path);
});

test('a counterexample fits the cited evidence and the recalled witness rules it out', () => {
  const s = solved(files[0], 5);
  const trial = hearing(s);
  const { ids, claim } = trial.read();
  const support = satisfies(consistent(possibilities(s.n), ids.map(i => s.clues[i]))[0], claim);
  assert.ok(trial.toggle(ids[0]));
  assert.ok(trial.verdict(!support));
  const wrong = trial.read().feedback;
  assert.equal(wrong.kind, 'reversed');
  assert.ok(ids.every(i => satisfies(wrong.path, s.clues[i])));
  assert.equal(satisfies(wrong.path, claim), support);
  assert.ok(trial.verdict(support));
  const gap = trial.read().feedback;
  assert.equal(gap.kind, 'insufficient');
  assert.ok(satisfies(gap.path, s.clues[ids[0]]));
  assert.equal(satisfies(gap.path, claim), !support);
  assert.ok(trial.hint());
  const tip = trial.read().feedback;
  assert.equal(tip.kind, 'recall');
  assert.ok(ids.includes(tip.id) && !satisfies(gap.path, s.clues[tip.id]));
  for (const id of ids.slice(1)) trial.toggle(id);
  assert.ok(trial.hint());
  assert.deepEqual(trial.read().feedback, { kind: 'direction', support });
  assert.ok(trial.verdict(support));
  assert.equal(trial.read().history[0].attempts, 3);
  assert.equal(trial.read().history[0].assisted, true);
  assert.ok(!trial.hint() && !trial.verdict(support) && !trial.toggle(ids[0]));
  assert.ok(trial.advance());
  assert.deepEqual(trial.read().selected, []);
  assert.equal(trial.read().assisted, false);
});

test('rounds are replayable and returned snapshots cannot alter the next verdict', () => {
  const s = solved(files[1], 4);
  const trial = hearing(s);
  const initial = trial.read();
  assert.deepEqual(hearing(s).read(), initial);
  assert.notDeepEqual(hearing(s, 1).read().claim, initial.claim);
  for (const bad of [-1, NaN, 1.5, '0']) {
    assert.equal(hearing(s, bad), null);
    assert.equal(trial.toggle(bad), false);
  }
  assert.ok(!trial.advance() && !trial.verdict(false));
  const snapshot = trial.read();
  snapshot.claim.a = 99;
  snapshot.ids.length = 0;
  assert.deepEqual(trial.read(), initial);
  trial.toggle(initial.ids[0]);
  assert.ok(!trial.verdict(1));
  trial.toggle(initial.ids[0]);
  assert.deepEqual(trial.read(), initial);
  for (const id of initial.ids) trial.toggle(id);
  trial.verdict(true);
  trial.verdict(false);
  const result = trial.read();
  assert.equal(result.history.length, 1);
  result.history[0].proof.length = 0;
  result.feedback.result.claim.a = 99;
  assert.deepEqual(trial.read().claim, initial.claim);
  assert.ok(trial.read().history[0].proof.length);
});
