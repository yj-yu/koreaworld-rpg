import test from 'node:test';
import assert from 'node:assert/strict';
import { buskGuide } from '../public/journey/busk-guide.js';
import { buskerOn } from '../public/journey/busk-core.js';
import { compile, editor, excerpt } from '../public/god/introductions/tape.js';
import { cut } from '../public/god/introductions/tape-puzzle.js';
import { readMail, readTape, writeTape, writeReply, replay, compareReply, tapeLimit, replyLimit, maxAttempts } from '../public/god/introductions/tape-code.js';

test('the exchange is loadable through the lazy studio entry point', async () => {
  const { studio } = await import('../public/god/introductions/tape-studio.js');
  assert.equal(typeof studio, 'function');
});

const day = '2026-12-31';
const now = Date.parse(day + 'T21:00:00+09:00');
const next = now + 3 * 3600000;

function setup(offset = 0) {
  const city = { id: '강원', name: '강원' };
  const core = { cities: [city], cityAt: () => city };
  const sites = Array.from({ length: 40 }, (_, i) => ({ name: '산책길 ' + i, x: offset + i, z: -i }));
  const game = { map: {}, st: { pos: { x: 0, z: 0 } } };
  const busk = { saved: { cities: {} } };
  const guide = buskGuide(core, () => sites, game, busk, () => 21, () => false, () => false);
  const shows = guide.read(now).shows;
  const shelf = new Map(shows.map(s => [s.id, s]));
  const clips = shows.slice(0, 8).map((s, i) => ({ ...excerpt(s), from: i, bars: 2, mask: 63, shift: i - 4 }));
  const tape = { bpm: 90, clips };
  const code = writeTape(day, shelf, tape);
  const record = readTape(code, guide);
  return { game, busk, guide, shows, shelf, tape, code, record, sites };
}

test('tape round trip keeps the complete arrangement without serializing world coordinates or stamps', () => {
  const { tape, shelf, code, record } = setup();
  assert.equal(record.code, code);
  assert.deepEqual(record.tape, tape);
  assert.deepEqual(record.score.events, compile(day, shelf, tape).events);
  const other = setup(1024);
  const copy = readMail(code, other.guide);
  assert.deepEqual(copy.record.score.events, record.score.events);
  assert.equal(copy.record.code, other.code);
  assert.notDeepEqual(copy.record.tape.clips, record.tape.clips);
  assert.equal(copy.result, null);
  assert.ok(copy.record.score.sections.every(s => !s.stop.heard && !s.stop.stamped));
  assert.equal(writeTape(day, new Map(), tape), null);
});

test('rebuilding an old concert never resets a live tour, daily log or city stamp', () => {
  const { game, guide, busk, code } = setup();
  const today = guide.read(next);
  const [a, b] = today.shows;
  busk.saved.cities[a.city] = { title: 'A' };
  guide.start(today.day, [a.id, b.id], next);
  guide.poll(today.day, { site: a, city: a.city });
  const before = guide.read(next), marker = game.map.dest;
  assert.deepEqual(before.route, [b.id]);
  assert.ok(readTape(code, guide));
  const copy = guide.archive(today.day);
  copy[0].name = 'changed';
  assert.deepEqual(guide.read(next), before);
  assert.equal(game.map.dest, marker);
  assert.deepEqual(busk.saved.cities, { [a.city]: { title: 'A' } });
});

test('invalid dates, nonexistent venues, duplicate fields and unplayable edits fail before playback', () => {
  const { code, guide, sites } = setup();
  const [key, bpm, rows] = JSON.parse(code.slice(5));
  const invalid = sites.find(s => !buskerOn(s, day));
  const row = rows[0];
  const changed = (i, value) => row.map((v, k) => i === k ? value : v);
  for (const data of [
    ['2026-02-29', bpm, rows], ['2026-2-1', bpm, rows], [key, 87, rows], [key, bpm, []],
    [key, bpm, [...rows, row]], [key, bpm, rows, 0], [key, bpm, [[...row, 1]]],
    [key, bpm, [changed(1, invalid.name)]], [key, bpm, [changed(0, 'unknown')]],
    [key, bpm, [changed(2, 15)]], [key, bpm, [changed(3, 3)]], [key, bpm, [changed(4, -1)]],
    [key, bpm, [changed(5, 6)]], [key, bpm, [changed(2, '0')]], [key, bpm, [changed(5, .5)]],
  ]) assert.equal(readMail('TAPE1' + JSON.stringify(data), guide), null);
  for (const value of [null, [], {}, code.slice(0, -1), code + 'x', code.replace('1[', '1[ '),
    'TAPE1[' + '0'.repeat(tapeLimit), 'CUT1[' + ' '.repeat(replyLimit), 'CUT1[[],[]]']) {
    assert.equal(readMail(value, guide), null);
  }
});

test('restoring a tape is one undoable action and requires all local source shows on that day', () => {
  const { shelf, record, tape } = setup();
  assert.equal(editor(day, new Map([...shelf].slice(0, 7))).restore(record), false);
  assert.equal(editor('2027-01-01', shelf).restore(record), false);
  const work = editor(day, shelf);
  work.put(0, tape.clips[3]);
  const original = work.tape;
  assert.ok(work.restore(record));
  assert.deepEqual(work.tape, tape);
  record.tape.clips[0].from = 3;
  assert.deepEqual(work.tape, tape);
  work.undo();
  assert.deepEqual(work.tape, original);
  work.redo();
  assert.deepEqual(work.tape, tape);
});

function solve(challenge) {
  const game = challenge.create();
  const target = game.target();
  function signature(score, bar) {
    return JSON.stringify(score.events.filter(e => Math.floor(e.beat / 4) === bar)
      .map(e => [e.beat % 4, e.part, e.pitch, e.length, e.level]));
  }
  const keys = Array.from({ length: challenge.size }, (_, i) => signature(game.preview(i), 0));
  assert.equal(new Set(keys).size, challenge.size);
  return keys.map((_, i) => keys.indexOf(signature(target, i)));
}

test('custom puzzle samples all edited clips, skips musically identical bars and keeps tempo', () => {
  const { guide, record, tape, shelf } = setup();
  const puzzle = cut(record);
  assert.equal(puzzle.size, 8);
  assert.deepEqual(puzzle.bars, [1, 3, 5, 7, 9, 11, 13, 15]);
  assert.equal(puzzle.create().target().bpm, tape.bpm);
  assert.ok(replay(puzzle, [solve(puzzle)]));
  const drums = tape.clips.map(c => ({ ...c, mask: 4 }));
  assert.equal(cut(readTape(writeTape(day, shelf, { ...tape, clips: drums }), guide)), null);
  const repeat = [tape.clips[0], tape.clips[0], tape.clips[1]];
  const mixed = cut(readTape(writeTape(day, shelf, { ...tape, clips: repeat }), guide));
  assert.deepEqual(mixed.bars, [1, 2, 5, 6]);
});

test('a shared run is reconstructed from complete guesses and hints with no score field', () => {
  const { record, guide } = setup();
  const puzzle = cut(record), order = solve(puzzle);
  const wrong = order.slice();
  [wrong[2], wrong[3]] = [wrong[3], wrong[2]];
  const code = writeReply(record, [wrong, null, order]);
  const result = readMail(code, guide).result;
  assert.equal(result.hints, 1);
  assert.equal(result.attempts, 2);
  assert.deepEqual(result.steps.map(s => s.locked), [2, 3, 8]);
  assert.equal(compareReply(result, { hints: 1, attempts: 2 }), 0);
  assert.ok(compareReply(result, { hints: 0, attempts: 8 }) > 0);
  assert.ok(compareReply(result, { hints: 1, attempts: 3 }) < 0);
  assert.equal(readMail(code.replace('null', 'false'), guide), null);
  assert.equal(readMail(code.slice(0, -1) + ',0]', guide), null);
  assert.equal(readMail(code, setup(1234).guide).result.attempts, 2);
});

test('unsolved, impossible, post-finish and overlong replies are rejected', () => {
  const { record } = setup();
  const order = solve(cut(record)), wrong = order.slice().reverse();
  for (const actions of [[], [wrong], [order, order], [order, null], [null, wrong, order],
    [order.slice(1)], [order.map(() => 0)], [order.map(String)], Array(8).fill(null),
    [...Array(maxAttempts).fill(wrong), order]]) assert.equal(writeReply(record, actions), null);
  assert.ok(writeReply(record, [...Array(maxAttempts - 1).fill(wrong), order]));
});
