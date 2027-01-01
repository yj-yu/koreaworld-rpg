import { programme, matching, sections, episodes } from '../public/god/introductions/festival.js';
import { relays } from '../public/god/introductions/relay-stages.js';
import { relayBoard } from '../public/god/introductions/relay-board.js';
import { searchRelay } from '../public/god/introductions/relay.js';
import { bulletins } from '../public/god/introductions/bulletins.js';
import { dispatch, forecast } from '../public/god/introductions/contingency.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { encodeBook, decodeBook, maxLetters } from '../public/god/introductions/book-code.js';
import { prepare, restoreEntry, collect, modes, maxEntries } from '../public/god/introductions/travel-log.js';
import { notebook, routes } from '../public/god/introductions/encounter.js';
import { requests } from '../public/god/introductions/neighbours.js';
import { duets } from '../public/god/introductions/duets.js';
import { solve, duetBook } from '../public/god/introductions/rendezvous.js';
import { crew, shows } from '../public/god/introductions/crews.js';
import { assignmentBoard } from '../public/god/introductions/allocation.js';
import { files } from '../public/god/introductions/casebook.js';
import { audit } from '../public/god/introductions/evidence.js';
import { investigation, caseIndex } from '../public/god/introductions/deduction.js';
import { mailbox } from '../public/god/introductions/mailbox.js';
import { postcard } from '../public/god/introductions/postcards.js';

function ports() {
  return Object.fromEntries(modes.map(mode => {
    const inventory = new Map();
    return [mode, {
      inventory,
      read: index => inventory.get(index) ?? null,
      install: (index, restored) => inventory.set(index, restored),
    }];
  }));
}

const keys = row => row.path.map(leg => leg.key);
function solo(index) {
  const stage = requests[index];
  const book = notebook(stage);
  const records = routes(stage);
  for (const state of records) {
    book.reset();
    for (const key of keys(state)) assert.ok(book.move(key));
  }
  const count = book.snapshot().state.path.length;
  book.seek(count - 1);
  return book;
}

test('a single code carries every built-in mission, retained completions and redo branches', async () => {
  const initial = ports();
  const best = mailbox();
  for (const [i] of requests.entries()) {
    const book = solo(i);
    initial.solo.install(i, book.save());
    for (const state of book.snapshot().records) best.record(postcard('solo', i, keys(state)).code);
  }
  for (const [i, show] of shows.entries()) {
    const board = assignmentBoard(crew(show));
    assert.ok(board.preview()[0].apply());
    const picks = board.snapshot().picks;
    best.record(postcard('crew', i, picks).code);
    board.pin(0);
    board.reset();
    board.undo();
    initial.crew.install(i, [board.save(), picks]);
  }
  for (const [i, stage] of duets.entries()) {
    const book = duetBook(stage);
    const plans = solve(stage);
    for (const plan of [plans.passes, plans.sync]) {
      book.reset();
      for (const [side, state] of plan.states.entries()) {
        for (const key of keys(state)) assert.ok(book.advance(side, key));
      }
      best.record(postcard('pair', i, plan.states.map(keys)).code);
    }
    book.lock(0);
    book.undo();
    initial.pair.install(i, [book.save(), 1, true, 31]);
  }
  for (const [i, file] of files.entries()) {
    const index = caseIndex(file);
    const journal = investigation();
    const game = journal.attach(index);
    const { suspect } = audit(index.rows, file.claims).candidates[0];
    file.claims.forEach((_, j) => game.mark(j, j === suspect ? -1 : 1));
    assert.equal(game.submit(), 'solved');
    game.clear();
    game.undo();
    initial.cases.install(i, [journal.save(), 0, 0, true]);
  }
  for (const [i, event] of bulletins.entries()) {
    const desk = dispatch(event);
    const { trunk, tails } = forecast(event).optimum();
    for (const key of trunk) assert.ok(desk.move(null, key));
    for (const [side, tail] of tails.entries()) {
      for (const key of tail) assert.ok(desk.move(side, key));
    }
    assert.ok(desk.undo());
    initial.alerts.install(i, [desk.save(), 1]);
  }
  for (const [i, stage] of relays.entries()) {
    const iterator = searchRelay(stage);
    let step = iterator.next();
    while (!step.done) step = iterator.next();
    const board = relayBoard(stage);
    for (const row of step.value) {
      row.forEach((key, block) => assert.ok(board.pick(block, key)));
      assert.ok(board.advance());
    }
    assert.ok(board.seek(step.value.length - 1));
    initial.relay.install(i, board.save());
  }
  const festival = programme(initial);
  assert.equal(festival.done, maxEntries);
  assert.ok(festival.chapters.every(c => c.complete));
  assert.equal(festival.next, undefined);
  assert.ok(festival.totals.every(t => t.done === t.total));
  const all = collect(initial, best.sent());
  assert.equal(all.length, maxEntries);
  const encoded = await encodeBook(all);
  assert.ok(encoded.length < 20000);
  assert.match(encoded, /^BOOK3-/);
  await assert.rejects(decodeBook(encoded.replace('BOOK3-', 'BOOK2-')));
  const data = await decodeBook('  ' + encoded + '\n');
  assert.deepEqual(data, all);
  const fresh = ports();
  const changes = [];
  const plan = await prepare(data, fresh, { progress: n => changes.push(n) });
  assert.equal(changes.length, maxEntries);
  assert.equal(plan.preview.every(p => p.done && !p.occupied), true);
  assert.deepEqual(collect(fresh), []);
  const received = mailbox();
  const selected = plan.preview.map(p => p.key);
  assert.equal(plan.apply(selected, received.record).length, maxEntries);
  assert.equal(plan.apply(selected, received.record), null);
  assert.deepEqual(received.sent().map(c => c.code).sort(), best.sent().map(c => c.code).sort());
  for (const [mode, i, original] of all) {
    const restored = fresh[mode].read(i);
    if (mode === 'relay') {
      assert.deepEqual(restored.board.save(), original);
      assert.equal(restored.board.snapshot().redo, 1);
      assert.ok(restored.board.advance());
      assert.equal(restored.board.snapshot().status, 'done');
    }
    if (mode === 'alerts') {
      assert.deepEqual(restored.desk.save(), original[0]);
      assert.equal(restored.side, 1);
      assert.equal(restored.desk.snapshot().margin, null);
      assert.ok(restored.desk.redo());
      const after = restored.desk.snapshot();
      assert.equal(after.margin, after.optimum);
    }
    if (mode === 'solo') {
      assert.deepEqual(restored.book.save(), original);
      assert.equal(restored.book.snapshot().redo, 1);
      assert.ok(restored.book.seek(original[0].length));
    }
    if (mode === 'pair') {
      assert.deepEqual(restored.book.save(), original[0]);
      assert.deepEqual([restored.side, restored.clock, restored.time], [1, true, 31]);
      assert.ok(restored.book.redo());
      assert.ok(restored.book.snapshot().locks[0]);
    }
    if (mode === 'crew') {
      assert.deepEqual(restored.board.save(), original[0]);
      assert.deepEqual(restored.proof, original[1]);
      assert.ok(restored.board.redo());
      assert.deepEqual(restored.board.snapshot().fixed, []);
    }
    if (mode === 'cases') {
      assert.deepEqual(restored.journal.save(), original[0]);
      const game = restored.journal.attach(caseIndex(files[i]));
      assert.equal(game.submit(), 'solved');
      assert.ok(game.redo());
      assert.equal(game.submit(), 'ambiguous');
      assert.ok(restored.journal.completed());
    }
  }
});

test('cancel during validation or after preview and never write a partial notebook', async () => {
  const data = [0, 1, 2].map(i => ['solo', i, solo(i).save(), []]);
  const target = ports();
  const stop = new AbortController();
  await assert.rejects(prepare(data, target, {
    signal: stop.signal, progress(n) { if (n === 2) stop.abort(); }, pause: async () => {},
  }), { name: 'AbortError' });
  assert.deepEqual(collect(target), []);
  const later = new AbortController();
  const offer = await prepare(data, target, { signal: later.signal });
  later.abort();
  assert.throws(() => offer.apply(['solo/0'], () => {}), { name: 'AbortError' });
  assert.deepEqual(collect(target), []);
  await assert.rejects(encodeBook(data, stop.signal), { name: 'AbortError' });
  await assert.rejects(decodeBook('bad', stop.signal), { name: 'AbortError' });
});

test('recheck occupancy, reject duplicates and support a smaller selection after a conflict', async () => {
  const data = [0, 1, 2].map(i => ['solo', i, solo(i).save(), []]);
  const target = ports();
  target.solo.install(2, 'existing');
  const plan = await prepare(data, target);
  assert.deepEqual(plan.preview.map(v => v.occupied), [false, false, true]);
  const record = () => assert.fail('unexpected record');
  assert.equal(plan.apply([], record), null);
  assert.equal(plan.apply(['solo/0', 'solo/0'], record), null);
  assert.equal(plan.apply(['solo/8'], record), null);
  target.solo.install(1, 'new game');
  assert.equal(plan.apply(['solo/0', 'solo/1'], record), null);
  assert.equal(target.solo.read(0), null);
  assert.deepEqual(plan.apply(['solo/0'], record), [{ mode: 'solo', index: 0 }]);
  assert.equal(target.solo.read(1), 'new game');
  assert.equal(target.solo.read(2), 'existing');
  await assert.rejects(prepare([data[0], data[0]], target));
  await assert.rejects(prepare([...data, ['crew', 1, [], []]], target));
  await assert.rejects(prepare([], target));
});

test('reject malformed entries, unearned results and unrelated personal records', () => {
  const saved = solo(0).save();
  const unfinished = [['1.0.0'], 1, []];
  const crewData = assignmentBoard(crew(shows[0])).save();
  const pair = duetBook(duets[0]).save();
  const badCase = [[[[0, 0, 0, 0], [null, null, null]]], 0, null];
  const invalid = [
    ['constructor', 0, saved, []],
    ['solo', -1, saved, []],
    ['solo', 0, [[], 0, [['1.0.0']]], []],
    ['solo', 0, [[], 1, []], []],
    ['solo', 0, [['1.0.0', '99.0.0'], 1, []], []],
    ['solo', 0, saved, ['SI1-232G2K22']],
    ['solo', 0, saved, ['SI1-22222222', 'SI1-22222222']],
    ['solo', 0, unfinished, ['SI1-22222222']],
    ['crew', 0, [crewData, [0, 0]], []],
    ['crew', 0, [[[[[0, 0], [1, 1]]], 0], null], []],
    ['crew', 0, [[crewData[0], 3], null], []],
    ['pair', 0, [[pair[0], 0, [[[], []]]], 1, false, 10], []],
    ['pair', 0, [pair, 2, false, 10], []],
    ['pair', 0, [pair, 1, false, -1], []],
    ['pair', 0, [[[[[['1.0.0'], ['1.0.0']], [false, false]]], 0, []], 0, true, 0], []],
    ['cases', 0, [badCase, 0, null, true], []],
    ['cases', 0, [badCase, 100, null, false], []],
    ['cases', 0, [badCase, 0, -1, false], []],
    ['cases', 0, [[badCase[0], 0, badCase[0][0]], 0, null, false], []],
  ];
  for (const [i, entry] of invalid.entries()) assert.throws(() => restoreEntry(entry), 'entry ' + i);
});

test('reject oversized or malformed compressed input and corrupt trailers', async () => {
  const code = await encodeBook([['solo', 0, solo(0).save(), []]]);
  const zip = raw => 'BOOK1-' + gzipSync(raw).toString('base64url');
  for (const value of ['', null, code.slice(0, -5), code + '!', code.replace('BOOK1', 'BOOK2'),
    zip('[]'), zip('{}'), zip('[{}]'), zip('[1'), zip('[' + ' '.repeat(524288) + ']'),
    code + ' '.repeat(maxLetters)]) {
    await assert.rejects(decodeBook(value));
  }
  await assert.rejects(encodeBook([]));
  await assert.rejects(encodeBook(['x'.repeat(524288)]));
});

test('reject incomplete or inconsistent bulletin proof without changing any live slot', async () => {
  const event = bulletins[0];
  const { trunk, tails } = forecast(event).optimum();
  const start = [[], [[], []]];
  const fork = [trunk, [[], []]];
  const full = [trunk, tails];
  const partial = [trunk, [tails[0], []]];
  const target = ports();
  const first = ['solo', 0, solo(0).save(), []];
  for (const invalid of [
    [[start], 0, null], [[fork], 0, partial], [[full], 0, null],
    [[fork, full], 0, null], [[start, partial], 0, full], [[fork], -1, null],
    [[fork], 1, full], [[fork], 0, 100], [[fork], 0, [['3.1.0'], tails]],
    [[fork, [trunk, [['not a move'], []]]], 0, full], [Array(66).fill(full), 0, full],
  ]) {
    await assert.rejects(prepare([first, ['alerts', 0, [invalid, 1], []]], target));
    assert.deepEqual(collect(target), []);
  }
  const valid = [[start, fork], 0, null];
  for (const side of [2, null, '1', -1, 0.5]) {
    assert.throws(() => restoreEntry(['alerts', 0, [valid, side], []]));
  }
  assert.throws(() => restoreEntry(['alerts', 0, [valid, 0], ['not a card']]));
  const entry = restoreEntry(['alerts', 0, [valid, 1], []]);
  assert.equal(entry.restored.steps, 0);
  fork[0][0] = 'tampered';
  assert.ok(entry.restored.desk.redo());
  assert.equal(entry.restored.desk.snapshot().start.at, 1);
});

test('a long edit session retains its best route even after that frame leaves undo history', () => {
  const event = bulletins[1];
  const desk = dispatch(event);
  const { trunk, tails } = forecast(event).optimum();
  for (const key of trunk) desk.move(null, key);
  tails.forEach((tail, side) => tail.forEach(key => desk.move(side, key)));
  assert.ok(desk.back(null));
  for (let i = 0; i < 40; i++) {
    assert.ok(desk.move(null, trunk[0]));
    assert.ok(desk.back(null));
  }
  const saved = desk.save();
  assert.equal(saved[0].length, 65);
  const copy = dispatch(event, saved);
  assert.ok(copy.recall());
  assert.equal(copy.snapshot().margin, copy.snapshot().optimum);
  assert.ok(copy.undo());
  assert.deepEqual(dispatch(event, copy.save()).snapshot(), copy.snapshot());
});

test('every chapter has a unique set of built-in missions and a bilingual ending', () => {
  const fresh = ports();
  const journal = programme(fresh);
  assert.equal(journal.all.length, maxEntries);
  assert.equal(journal.chapters.length, episodes.length);
  assert.equal(new Set(journal.all.map(e => e.key)).size, maxEntries);
  assert.equal(journal.done, 0);
  assert.equal(journal.next.key, 'solo/0');
  assert.equal(journal.active.length, 0);
  for (const [i, chapter] of sections.entries()) {
    assert.ok(chapter.every(e => e.chapter === i));
    assert.ok(episodes[i].ending.every(Boolean));
    assert.ok(chapter.every(e => e.title.length === 2 && e.title.every(Boolean)));
  }
  assert.equal(matching(journal.all, ' THE  Missing    REfrain ')[0].key, 'solo/0');
  assert.equal(matching(journal.all, '폐막식종소리'.normalize('NFD'), 'relay', 'new')[0].key, 'relay/9');
  assert.deepEqual(matching(journal.all, '폐막식', 'crew'), []);
});

test('unfinished work takes priority, viewing a chapter does not start it and undo retains earned stamps', () => {
  const live = ports();
  const route = notebook(requests[7]);
  const path = keys(routes(requests[7])[0]);
  assert.ok(route.move(path[0]));
  live.solo.install(7, route.save());
  const before = collect(live);
  const partial = programme(live);
  assert.equal(partial.next.key, 'solo/7');
  assert.deepEqual(matching(partial.all, '', undefined, 'started'), [partial.next]);
  assert.deepEqual(collect(live), before);
  for (const key of path.slice(1)) assert.ok(route.move(key));
  assert.ok(route.seek(0));
  live.solo.install(7, route.save());
  const after = programme(live);
  assert.equal(after.next.key, 'solo/0');
  assert.equal(after.done, 1);
  assert.equal(after.chapters[7].complete, false);
  assert.equal(matching(after.all, '', 'solo', 'done')[0].key, 'solo/7');
});
