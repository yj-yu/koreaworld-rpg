import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph, fingerprint } from '../public/god/introductions/city-chain.js';
import { districtPuzzle, mistakes } from '../public/god/introductions/hangul.js';
import { guestPress, printType, typesetter, typeTray } from '../public/god/introductions/type-press.js';
import {
  compareTraces, recordCase, replayTrace, tracedBook, traceLimit, traceNotes,
} from '../public/god/introductions/type-trace.js';
import { receiveTrace, practiseAt } from '../public/god/introductions/type-review.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/npc/' + key + '.json', import.meta.url)));
const graph = cityGraph(data('seoul-citizens').citizens, data('routines').rel);
const districts = [...new Set(graph.people.map(p => p.district))];

function issue(level = 2, edition = 1, district = 0) {
  const puzzle = districtPuzzle(graph, districts[district], level, edition);
  return { source: 'I' + level + edition + district, puzzle, book: tracedBook(puzzle) };
}

function solve({ book, puzzle }, hints) {
  const row = puzzle.rows.find(r => mistakes(r, puzzle.clues).length === Number(puzzle.damaged));
  for (const id of row.ids.slice(1)) {
    if (hints) assert.equal(book.tip().next, id);
    assert.ok(book.step(id));
  }
  if (puzzle.damaged) {
    const [fault] = mistakes(row, puzzle.clues);
    if (hints) assert.equal(book.tip().fault, fault);
    assert.ok(book.flag(fault));
  }
  assert.ok(book.submit());
  assert.equal(book.view().result, 'solved');
}

test('all editions rebuild the same puzzle, moves and final verdict across district indices', () => {
  for (const district of [0,9,10,24]) {
    for (const level of [0,1,2]) {
      for (let edition = 0; edition < 4; edition++) {
        const file = issue(level, edition, district);
        solve(file, true);
        const code = recordCase(file);
        const review = receiveTrace(graph, code);
        assert.equal(review.frames.at(-1).result, 'solved');
        assert.equal(review.frames.at(-1).hints, file.book.view().hints);
        assert.equal(review.frames.at(-1).steps, file.puzzle.length);
        assert.deepEqual(review.frames.at(-1).path, file.book.view().path);
        assert.equal(practiseAt(review, review.frames.length - 1), null);
        assert.equal(practiseAt(review, -1), null);
        assert.equal(practiseAt(review, 0).book.view().hints, 0);
      }
    }
  }
});

test('a handmade forged case travels without the sender shelf and keeps prior mistakes', () => {
  const tray = typeTray(graph, 0, 4);
  const draft = typesetter(tray);
  draft.set(0, draft.truth(0) ? 0 : 1);
  assert.ok(draft.complete());
  const code = printType(tray, draft.view().entries, true);
  const file = guestPress().open(graph, code);
  const wrong = file.puzzle.rows.find(r => mistakes(r, file.puzzle.clues).length > 1);
  for (const id of wrong.ids.slice(1)) file.book.step(id);
  file.book.flag(0);
  assert.ok(file.book.submit());
  assert.equal(file.book.view().result, 'retry');
  const prefix = recordCase(file);
  const first = receiveTrace(graph, prefix);
  const last = first.frames.at(-1);
  assert.equal(last.attempts, 1);
  assert.equal(traceNotes(file.puzzle, last).possible, 0);
  const branch = practiseAt(first, first.frames.length - 1);
  assert.equal(recordCase(branch), prefix);
  assert.ok(branch.book.rewind(0));
  assert.ok(branch.book.flag(0));
  solve(branch, true);
  assert.equal(file.book.view().result, 'retry');
  const replay = receiveTrace(graph, recordCase(branch));
  assert.equal(replay.frames.at(-1).attempts, 2);
  assert.equal(replay.frames.at(-1).returns, 1);
  assert.ok(replay.points.includes(first.frames.length));
  assert.equal(compareTraces(first.frames, replay.frames), null);
});

test('comparison reports the first different decision and counts only accepted actions', () => {
  const a = issue(), b = issue();
  assert.equal(a.book.step(-1), false);
  assert.equal(a.book.rewind(0), false);
  assert.equal(a.book.submit(), false);
  assert.equal(recordCase(a), null);
  solve(a, false);
  solve(b, true);
  const left = receiveTrace(graph, recordCase(a)).frames;
  const right = receiveTrace(graph, recordCase(b)).frames;
  assert.equal(compareTraces(left, left).index, -1);
  assert.deepEqual(compareTraces(left, right), {
    index: 1, difference: { hints: -7, steps: 0, attempts: 0, returns: 0 },
  });
  const practice = practiseAt(receiveTrace(graph, recordCase(b)), 1);
  assert.deepEqual(practice.advice, right[1].advice);
  assert.equal(practice.book.tip(), null);
  assert.equal(practice.book.view().hints, 1);
});

test('recalculated checksums cannot admit impossible moves, trailing actions or a bad prefix fork', () => {
  const file = issue(0);
  solve(file, false);
  const code = recordCase(file);
  const [,source,stamp,raw] = code.split('/');
  const repack = (moves, id = source) => {
    const body = [id, stamp, moves].join('/');
    return 'TRACE1/' + body + '/' + fingerprint(body).toString(36);
  };
  for (const bad of [null, [], code + '0', repack(''), repack('h.h'), repack('f0'),
    repack('s00'), repack('r0'), repack('s-1'), repack('v'), repack('h0'),
    repack(raw + '.h'), repack(raw + '.v'), repack(raw,'I0025'), repack(raw,'I0000'),
    repack(raw,'TYPE1-unknown'), repack(Array(514).fill('h').join('.'))]) {
    assert.equal(receiveTrace(graph, bad), null);
    assert.equal(replayTrace(file.puzzle, source, bad, 0), null);
  }
});

test('recording limit never blocks play or turns the prefix into a completed replay', () => {
  const file = issue();
  for (let i = 0; i < traceLimit; i++) assert.ok(file.book.flag(0));
  assert.equal(receiveTrace(graph, recordCase(file)).frames.length, traceLimit + 1);
  solve(file, false);
  assert.equal(file.book.view().result, 'solved');
  assert.equal(recordCase(file), null);
});
