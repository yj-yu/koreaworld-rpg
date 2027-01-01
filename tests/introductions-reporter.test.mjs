import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { districts, loadSources } from '../public/god/introductions/report-desk.js';
import { assignment, done, editions, file, next, plans, run, start } from '../public/god/introductions/report-route.js';
import { blank, guide, history, newsroom } from '../public/god/introductions/report-run.js';

const signal = new AbortController().signal;
const read = async name => JSON.parse(await readFile(new URL('../public/' + name + '.json', import.meta.url), 'utf8'));
const db = await loadBoard(signal, id => read('data/coach-real/' + id));
const source = await loadSources(signal, (id, { extra }) => read('journey/local-quiz/' + (extra ? 'extra/' : 'packs/') + id));
const first = assignment(source, 0, false);

function answer(quiz, wrong) {
  for (let item; (item = quiz.current());) {
    const answer = (item.card.answer + Number(wrong)) % 3;
    assert.ok(quiz.answer(answer));
    assert.equal(quiz.answer(answer), false);
    assert.ok(quiz.advance());
  }
}

test('published editions cover all eleven districts, all return plans are playable in both languages', () => {
  const towns = new Set();
  for (const [i] of editions.entries()) {
    const jobs = [false, true].map(en => assignment(source, i, en));
    assert.deepEqual(jobs[0].stories.map(items => items.map(p => [p.key, p.minutes])),
      jobs[1].stories.map(items => items.map(p => [p.key, p.minutes])));
    for (const job of jobs) {
      const options = plans(db, job);
      assert.ok(options.length, job.title[1]);
      for (const [n, route] of options.entries()) {
        if (n) {
          assert.ok(options[n - 1].state.spent > route.state.spent);
          assert.ok(options[n - 1].state.minute < route.state.minute);
        }
        const slot = blank();
        const game = newsroom(db, job, slot);
        for (const move of route.moves) {
          assert.ok(game.select(move));
          const { pending } = game.snapshot();
          if (!pending) continue;
          towns.add(pending.story.town);
          assert.equal(game.submit(), false);
          assert.equal(game.seek(0), false);
          assert.equal(game.select(move), false);
          answer(pending.quiz, false);
          assert.ok(game.submit());
          assert.equal(game.submit(), false);
        }
        const { run, best } = game.snapshot();
        assert.deepEqual(run.current, route.state);
        assert.ok(run.complete && done(job, run.current));
        assert.ok(run.current.spent <= job.budget && run.current.minute <= job.deadline);
        assert.equal(run.correct, run.questions);
        assert.equal(run.reports.length, job.tasks.length);
        assert.deepEqual(best, run);
        const copy = newsroom(db, job, structuredClone(slot));
        assert.deepEqual(copy.snapshot().run, run);
        assert.ok(copy.seek(0));
        assert.deepEqual(copy.snapshot().best, run);
        assert.ok(copy.seek(route.moves.length));
        assert.deepEqual(copy.snapshot().run, run);
      }
    }
  }
  assert.deepEqual(towns, new Set(Object.keys(districts)));
});

test('return plans agree with exhaustive boarding including parallel services, revisits and exact cutoffs', () => {
  const board = { outgoing: new Map(), byId: new Map() };
  const add = (from, to, depart, arrive, fare) => {
    const id = String(board.byId.size);
    const leg = { from, to, depart, arrive, fare, id };
    if (!board.outgoing.has(from)) board.outgoing.set(from, []);
    board.outgoing.get(from).push(leg);
    board.byId.set(id, leg);
  };
  for (const town of ['naju', 'mokpo']) {
    for (const minute of [360, 440, 520]) {
      add('gwangju', town, minute, minute + 10, 20);
      add('gwangju', town, minute + 1, minute + 11, 20);
      add('gwangju', town, minute + 5, minute + 13, 10);
      add(town, 'gwangju', minute + 52, minute + 62, 30);
      add(town, 'gwangju', minute + 55, minute + 65, 15);
    }
  }
  for (const budget of [69, 70, 85, 100]) {
    for (const deadline of [501, 502, 505, 595]) {
      const job = { ...first, budget, deadline };
      const solutions = [];
      function walk(s) {
        if (done(job, s)) {
          solutions.push(s);
          return;
        }
        for (const leg of board.outgoing.get(s.at)) {
          const after = run(job, s, leg);
          if (after) walk(after);
        }
        for (const [i, items] of job.stories.entries()) {
          for (const [j] of items.entries()) {
            const after = file(job, s, i, j);
            if (after) walk(after);
          }
        }
      }
      walk(start(job));
      const expected = [];
      for (const s of solutions.sort((a, b) => a.minute - b.minute || a.spent - b.spent)) {
        if (!expected.length || s.spent < expected.at(-1)[1]) expected.push([s.minute, s.spent]);
      }
      assert.deepEqual(plans(board, job).map(({ state: s }) => [s.minute, s.spent]), expected);
    }
  }
});

test('review cannot replace the original story answers and an unfiled draft costs no time', () => {
  const job = assignment(source, 4, true);
  const row = plans(db, job)[0];
  const slot = blank();
  const game = newsroom(db, job, slot);
  assert.ok(game.select(row.moves[0]));
  const before = game.snapshot().run;
  assert.ok(game.select(row.moves[1]));
  game.cancel();
  assert.deepEqual(game.snapshot().run, before);
  assert.ok(game.select(row.moves[1]));
  const other = newsroom(db, job, slot);
  const { quiz } = other.snapshot().pending;
  answer(quiz, true);
  assert.ok(quiz.review());
  answer(quiz, false);
  assert.equal(quiz.summary().missed, 0);
  assert.ok(other.submit());
  assert.equal(other.snapshot().run.correct, 0);
  assert.equal(other.select(row.moves[1]), false);
  const bad = structuredClone(slot.rows);
  bad[1][1][0] = 3;
  assert.equal(history(db, job, bad), null);
  bad[1][1].pop();
  assert.equal(history(db, job, bad), null);
  assert.equal(history(db, job, [[row.moves[0], []]]), null);
  assert.equal(next(db, job, start(job), ['0', 0]), null);
  assert.equal(history(db, job, [['missing', null]]), null);
});

test('stranded reporters can roll back just enough to finish, with redo until the first new move', () => {
  const slot = blank();
  const game = newsroom(db, first, slot);
  for (const leg of db.outgoing.get(first.home)) {
    if (run(first, start(first), leg) && leg.to === 'central') {
      game.select(leg.id);
      break;
    }
  }
  assert.equal(game.snapshot().cursor, 1);
  const recovery = guide(db, first, game.snapshot().run);
  assert.equal(recovery.cursor, 0);
  assert.ok(game.seek(recovery.cursor));
  assert.ok(game.snapshot().redo);
  assert.ok(game.select(recovery.choices[0].moves[0]));
  assert.equal(game.snapshot().redo, false);
});

test('leaving the desk cancels subsequent data loads', async () => {
  const controller = new AbortController();
  const calls = [];
  await assert.rejects(loadSources(controller.signal, async id => {
    calls.push(id);
    controller.abort();
    return [];
  }), { name: 'AbortError' });
  assert.deepEqual(calls, ['jb']);
});
