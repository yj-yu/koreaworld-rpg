import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { loadSources } from '../public/god/introductions/report-desk.js';
import { assignment, editions, plans } from '../public/god/introductions/report-route.js';
import { history, newsroom } from '../public/god/introductions/report-run.js';

const signal = new AbortController().signal;
const read = async name => JSON.parse(await readFile(new URL('../public/' + name + '.json', import.meta.url), 'utf8'));
const db = await loadBoard(signal, id => read('data/coach-real/' + id));
const source = await loadSources(signal, (id, { extra }) => read('journey/local-quiz/' + (extra ? 'extra/' : 'packs/') + id));
import { interview, resumeInterview } from '../public/god/introductions/report-quiz.js';
import { fresh, saveRows, savePress, readSlot, loadPress, preview, mergePress } from '../public/god/introductions/report-backup.js';

const job = assignment(source, 4, false);
const story = job.stories[0][0];

function answer(quiz, wrong) {
  for (let item; (item = quiz.current());) {
    const answer = (item.card.answer + Number(wrong)) % 3;
    assert.ok(quiz.answer(answer));
    assert.equal(quiz.answer(answer), false);
    assert.ok(quiz.advance());
  }
}

function walk(memory, job, wrong = false) {
  const slot = memory.slots[job.index];
  const game = newsroom(db, job, slot);
  const [plan] = plans(db, job);
  for (const id of plan.moves) {
    assert.ok(game.select(id));
    const pending = game.snapshot().pending;
    if (pending) {
      answer(pending.quiz, wrong);
      assert.ok(game.submit());
    }
  }
  assert.ok(game.snapshot().run.complete);
  return game;
}

test('all ten editions resume after switching language, including redo and published answers', async () => {
  const memory = fresh();
  memory.current = 6;
  for (const [i] of editions.entries()) {
    const game = walk(memory, assignment(source, i, false), i % 2);
    assert.ok(game.seek(1));
  }
  const code = await savePress(db, source, false, memory, signal);
  const incoming = await loadPress(db, source, true, ' ' + code + '\n', signal);
  const choices = new Map(editions.map((_, i) => [i, 'resume']));
  const copy = mergePress(db, source, true, fresh(), incoming, choices);
  assert.equal(copy.current, 6);
  assert.deepEqual(saveRows(db, source, true, copy), saveRows(db, source, false, memory));
  for (const [i, slot] of copy.slots.entries()) {
    const original = history(db, assignment(source, i, false), memory.slots[i].best);
    const session = newsroom(db, assignment(source, i, true), slot);
    assert.ok(session.snapshot().redo);
    assert.ok(session.seek(slot.rows.length));
    const current = session.snapshot().run;
    assert.equal(original.correct, current.correct);
    assert.equal(original.questions, current.questions);
    assert.deepEqual(original.states, current.states);
    assert.ok(current.reports.every(r => !/[가-힣]/.test(r.story.name)));
  }
});

test('repeat practice stays bounded while preserving unanswered, selected and final review states', () => {
  const quiz = interview(story);
  const check = () => {
    const resumed = resumeInterview(story, quiz.save());
    assert.ok(resumed);
    assert.deepEqual(resumed.current(), quiz.current());
    assert.deepEqual(resumed.summary(), quiz.summary());
    assert.deepEqual(resumed.snapshot(), quiz.snapshot());
  };
  check();
  answer(quiz, true);
  check();
  for (let i = 0; i < 100; i++) {
    assert.ok(quiz.review());
    answer(quiz, true);
    assert.equal(quiz.save()[0].length, 1);
  }
  check();
  while (quiz.review()) {
    check();
    let item;
    while ((item = quiz.current())) {
      assert.ok(quiz.answer((item.card.answer + Number(item.index !== 0)) % 3));
      check();
      assert.ok(quiz.advance());
      check();
    }
  }
  assert.equal(quiz.summary().missed, 0);
  assert.equal(quiz.summary().correct, 0);
  assert.equal(quiz.save()[0].length, story.cards.length);
});

test('preview and best-only import preserve a conflicting live draft and its selected answer', async () => {
  const local = fresh(), remote = fresh();
  const game = newsroom(db, job, local.slots[4]);
  const [route] = plans(db, job);
  game.select(route.moves[0]);
  game.select(route.moves[1]);
  const current = game.snapshot().pending.quiz;
  current.answer(2);
  const before = structuredClone(saveRows(db, source, false, local));
  walk(remote, job);
  remote.current = 4;
  const code = await savePress(db, source, false, remote, signal);
  const guest = await loadPress(db, source, false, code, signal);
  const options = preview(db, source, false, local, guest);
  assert.ok(options[0].conflict && options[0].improved);
  const bestOnly = mergePress(db, source, false, local, guest, new Map([[4, 'best']]));
  assert.equal(bestOnly.current, 0);
  const item = bestOnly.slots[4];
  assert.deepEqual(item.best, remote.slots[4].best);
  assert.equal(item.pending.quiz.current().selected, 2);
  item.pending.quiz.advance();
  assert.equal(current.current().selected, 2);
  assert.deepEqual(saveRows(db, source, false, local), before);
  const replaced = mergePress(db, source, false, local, guest, new Map([[4, 'resume']]));
  assert.equal(replaced.current, 4);
  assert.equal(replaced.slots[4].pending, null);
  assert.ok(newsroom(db, job, replaced.slots[4]).snapshot().run.complete);
});

test('resume replays a pending correction in the target language without awarding the revised answer', async () => {
  const original = fresh();
  original.current = 4;
  const game = newsroom(db, job, original.slots[4]);
  const [plan] = plans(db, job);
  game.select(plan.moves[0]);
  game.select(plan.moves[1]);
  const { quiz } = game.snapshot().pending;
  answer(quiz, true);
  quiz.review();
  quiz.answer(quiz.current().card.answer);
  const code = await savePress(db, source, false, original, signal);
  const incoming = await loadPress(db, source, true, code, signal);
  const restored = incoming.slots.get(4);
  const en = assignment(source, 4, true);
  const second = newsroom(db, en, restored);
  const resumed = second.snapshot().pending.quiz;
  assert.equal(resumed.current().phase, 'review');
  assert.equal(resumed.current().selected, quiz.current().selected);
  assert.doesNotMatch(resumed.current().card.question, /[가-힣]/);
  resumed.advance();
  answer(resumed, false);
  assert.ok(second.submit());
  assert.equal(second.snapshot().run.correct, 0);
});

test('corrupt routes, spurious reviews, wrong versions and interrupted decoding cannot be applied', async () => {
  const memory = fresh();
  memory.current = 4;
  walk(memory, job);
  const row = saveRows(db, source, false, memory)[1];
  for (const edit of [
    r => { r[1]++; },
    r => { r[2][0][0] = 'missing'; },
    r => { r[3] = -1; },
    r => { r[3] = 1.5; },
    r => { r[4] = null; },
    r => { r[4].pop(); },
    r => { r[5] = [[0, 0], [[], [], false]]; },
    r => { r[3] = 1; r[5] = [[0, 0], [[], [3], true]]; },
  ]) {
    const copy = structuredClone(row);
    edit(copy);
    assert.throws(() => readSlot(db, job, copy), RangeError);
  }
  for (const data of [null, [[], [], true], [[[0]], [], false], [[], [0], 1], [[], [-1], false]]) {
    assert.equal(resumeInterview(story, data), null);
  }
  const code = await savePress(db, source, false, memory, signal);
  const changed = structuredClone(source);
  for (const place of changed.index.get('전북 전주시')) {
    if (place.row) place.row[3] += ' updated';
  }
  await assert.rejects(loadPress(db, changed, false, code, signal));
  await assert.rejects(loadPress({ ...db, hash: 'old' }, source, false, code, signal));
  await assert.rejects(loadPress(db, source, false, code.slice(0, -5), signal));
  await assert.rejects(loadPress(db, source, false, 'DESK1-' + code.slice(7), signal));
  const controller = new AbortController();
  await assert.rejects(loadPress(db, source, false, code, controller.signal, () => controller.abort()), { name: 'AbortError' });
});
