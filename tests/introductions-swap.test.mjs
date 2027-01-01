import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { workers, shifts, times, endings } from '../public/god/introductions/swap-story.js';
import {
  advance, morning, available, result, replay, journal, play, colleague, outlook,
} from '../public/god/introductions/swap-day.js';

test('both perspectives match their actual Seoul cast entries, each beat has distinct bilingual actions', () => {
  const cast = JSON.parse(readFileSync(new URL('../public/data/npc/seoul-citizens.json', import.meta.url))).citizens;
  for (const w of workers) {
    const n = cast.find(p => p.uuid === w.id);
    assert.equal(n.displayName, w.name[0]);
    assert.equal(n.occupation, w.job[0]);
  }
  assert.equal(shifts.length, 4);
  assert.equal(times.length, shifts.length);
  const text = new Set();
  for (const scene of shifts.flat()) {
    assert.equal(scene.moves.length, 3);
    for (const [ko, en] of [...scene.moves, scene.note, scene.diary, scene.scene, scene.place]) {
      assert.match(ko, /[가-힣]/);
      assert.match(en, /[a-z]/i);
      assert.doesNotMatch(en, /[가-힣]/);
      assert.ok(!text.has(en));
      text.add(en);
    }
  }
});

test('handover completes both queued and last-minute work, even if the recipient rests', () => {
  const input = [[2, 2], [2, 0], [2, 1], [2, 1]];
  const day = replay(2, input);
  assert.deepEqual(day.history.map(e => e.after.people[0].help), [0, 0, 0, 2]);
  assert.deepEqual(day.state.people[0], { work: 2, sent: 0, mail: false, energy: 5, help: 2 });
  assert.equal(day.state.people[1].energy, 1);
  assert.equal(day.state.people[1].work, 4);
  assert.equal(day.ending, 'unfinished');
  assert.equal(advance(day.state, [2, 2]), null);
  assert.equal(colleague(day.state, 0), null);
  assert.equal(outlook(day.state, 2).size, 0);
});

test('unaffordable and malformed turns cannot advance either side', () => {
  const state = replay(2, [[0, 0], [0, 0]]).state;
  const before = structuredClone(state);
  for (const bad of [null, [1], [2, 0], [0, 1], [2, '1'], [1.1, 2], [1, 2, 3], Array(2), [-1, 1], [3, 2]]) {
    assert.equal(advance(state, bad), null);
  }
  assert.deepEqual(state, before);
  assert.equal(available(state, 0, 1), true);
  assert.equal(replay(0, [0, 0, 0]), null);
  const used = replay(2, [[1, 1], [1, 1]]).state;
  assert.equal(available(used, 0, 1), false);
  assert.equal(advance(used, [1, 1]), null);
  assert.equal(replay(3, []), null);
  assert.equal(replay(1, [1, 1, 1, 1, 1]), null);
  assert.equal(replay(0, Array(1)), null);
  assert.equal(result(state), null);
});

test('solo responses never depend on a choice that has not yet been shared', () => {
  for (const role of [0, 1]) {
    function visit(state) {
      if (state.step === 4) return;
      const other = new Set();
      for (const j of [0, 1, 2]) {
        const turn = play(state, role, j);
        if (!turn) continue;
        other.add(turn.pair[1 - role]);
        visit(turn.after);
      }
      assert.equal(other.size, 1);
    }
    visit(morning());
    assert.ok([...outlook(morning(), role).values()].some(row => row.together > 0));
  }
});

// Count full move strings independently. For a completed day, each note
// contributes once to the other side, no matter which scene delivered it.
function oracle(code) {
  const energy = [5, 5], work = [0, 0], sent = [0, 0];
  for (const turn of code) {
    for (const i of [0, 1]) {
      const pick = i ? turn % 3 : Math.floor(turn / 3);
      energy[i] = Math.min(5, energy[i] + [-2, -1, 2][pick]);
      if (energy[i] < 0) return null;
      work[i] += 2 - pick;
      if (pick === 1 && ++sent[i] > 2) return null;
    }
  }
  const a = work[0] + sent[1] >= 6, b = work[1] + sent[0] >= 6;
  if (a !== b) return 'uneven';
  if (!a) return 'unfinished';
  if (energy.includes(0)) return 'tired';
  return sent.includes(0) ? 'apart' : 'together';
}

test('all 6561 paired scripts match an independent ledger and the hint counts', () => {
  const actual = outlook(morning(), 2);
  const expected = new Map();
  const found = new Set();
  for (let n = 0; n < 9 ** 4; n++) {
    const code = [...n.toString(9).padStart(4, '0')].map(Number);
    const pairs = code.map(k => [Math.floor(k / 3), k % 3]);
    const id = oracle(code);
    assert.equal(replay(2, pairs)?.ending ?? null, id);
    if (!id) continue;
    found.add(id);
    const counts = expected.get(code[0]) ?? {};
    counts[id] = (counts[id] || 0) + 1;
    expected.set(code[0], counts);
  }
  assert.deepEqual(found, new Set(Object.keys(endings)));
  assert.deepEqual(actual, expected);
});

test('switching perspectives resumes each draft, and rewinding preserves discovered diaries', () => {
  const book = journal();
  assert.equal(book.choose(0), false);
  assert.equal(book.select(2), false);
  book.select(0);
  book.choose(1);
  book.select(1);
  assert.equal(book.read().history.length, 0);
  for (const j of [1, 0, 2, 1]) assert.ok(book.choose(j));
  assert.equal(book.select(2), false);
  book.select(0);
  assert.equal(book.read().history.length, 1);
  for (const j of [0, 2, 1]) assert.ok(book.choose(j));
  assert.ok(book.select(2));
  const choice = [1, 1];
  assert.ok(book.choose(choice));
  assert.ok(book.choose([0, 0]));
  assert.ok(book.choose([2, 2]));
  assert.ok(book.choose(choice));
  choice.fill(2);
  assert.equal(book.read().ending, 'together');
  assert.equal(book.choose(choice), false);
  assert.equal(book.rewind(-1), false);
  assert.equal(book.rewind(4), false);
  assert.ok(book.rewind(0));
  const record = book.revisit('together');
  record.history[0].pair.fill(0);
  assert.deepEqual(book.revisit('together').history[0].pair, [1, 1]);
  assert.equal(book.read().state.step, 0);
  for (const j of [0, 0, 2, 0]) book.choose([j, j]);
  assert.equal(book.read().ending, 'apart');
  assert.ok(book.endings.includes('together'));
  assert.ok(book.unlocked);
});
