import test from 'node:test';
import assert from 'node:assert/strict';
import { songFor, songInfo } from '../public/journey/busk-core.js';
import { library, excerpt, compile, editor, session, lengths, tempos } from '../public/god/introductions/tape.js';
import { difficulties, fragments, round } from '../public/god/introductions/tape-puzzle.js';
import { player } from '../public/god/introductions/band-audio.js';

const day = '2027-01-01';
const stops = Array.from({ length: 16 }, (_, i) => {
  const name = '강변 ' + i;
  return { name, id: String(i), heard: i < 12, ...songInfo(name + '|' + day) };
});
const shelf = library({ stops });
const [a, b] = stops.map(excerpt);

test('only finished venues enter a studio and midnight clears the edit and puzzle record together', () => {
  const guide = {};
  const one = session(guide, { day, stops: stops.slice(0, 1) });
  assert.equal(one.work.put(0, b), false);
  assert.equal(one.work.put(0, a), true);
  one.results.set(3, { attempts: 1 });
  const two = session(guide, { day, stops });
  assert.equal(one, two);
  assert.equal(two.shelf.size, 12);
  assert.equal(two.work.put(1, b), true);
  assert.equal(two.work.put(1, excerpt(stops[12])), false);
  assert.equal(two.work.tape.clips.length, 2);
  assert.equal(session({}, { day, stops }).work.score(), null);
  const next = session(guide, { day: '2027-01-02', stops: [] });
  assert.equal(next.results.size, 0);
  assert.equal(next.work.tape.clips.length, 0);
  assert.equal(next.shelf.size, 0);
});

test('an unedited clip follows the venue melody and bass, including their original beat positions', () => {
  const work = editor(day, shelf);
  for (const stop of shelf.values()) {
    const score = work.single(excerpt(stop));
    const source = songFor(stop.name + '|' + day);
    assert.equal(score.bpm, source.bpm);
    assert.equal(score.beats, source.beats);
    assert.deepEqual(score.events.map(e => [e.beat, e.pitch, e.length, e.level, e.part === 0 ? 'm' : 'b']), source.notes);
  }
});

test('every instrument and bar range fits the beat grid even at the final cut', () => {
  for (const bars of lengths) for (let i = 0; i < 6; i++) {
    const mask = 1 << i;
    const clip = { ...a, bars, from: 16 - bars, mask };
    const score = compile(day, shelf, { bpm: 120, clips: [clip, { ...clip, shift: 3 }] });
    const n = score.events.length / 2;
    assert.ok(Number.isInteger(n) && n > 0);
    assert.equal(score.beats, bars * 8);
    for (const [j, e] of score.events.slice(0, n).entries()) {
      assert.equal(e.part, i);
      assert.ok(e.beat >= 0 && e.length > 0 && e.beat + e.length <= bars * 4);
      assert.equal(score.events[j + n].pitch, e.pitch + ([2, 5].includes(i) ? 0 : 3));
      assert.equal(score.events[j + n].beat, e.beat + bars * 4);
    }
  }
  for (const bpm of tempos) {
    const score = compile(day, shelf, { bpm, clips: [a, b, a] });
    assert.equal(score.seconds, 60 / bpm);
    assert.deepEqual(score.sections.map(s => [s.start, s.end]), [[0, 64], [64, 128], [128, 192]]);
  }
});

test('bad edits, duplicate clicks, capacity and invalid tempo cannot corrupt undo or redo', () => {
  const work = editor(day, shelf);
  assert.equal(work.canUndo, false);
  assert.equal(work.put(1, a), false);
  for (const change of [{ bars: 3 }, { from: 1 }, { shift: NaN }, { mask: 64 }, { mask: 0 }, { id: '12' }]) {
    assert.equal(work.put(0, { ...a, ...change }), false);
  }
  assert.equal(work.tempo(0), false);
  assert.equal(work.undo(), false);
  const copy = { ...a };
  work.put(0, copy);
  copy.id = 'bad';
  work.tape.clips[0].shift = 9;
  assert.deepEqual(work.tape.clips, [a]);
  assert.equal(work.put(0, a), false);
  work.put(1, b);
  work.move(0, 1);
  assert.deepEqual(work.tape.clips, [b, a]);
  work.drop(0);
  work.undo();
  assert.deepEqual(work.tape.clips, [b, a]);
  assert.equal(work.move(0, 9), false);
  assert.ok(work.redo());
  assert.deepEqual(work.tape.clips, [a]);
  work.undo();
  work.tempo(90);
  assert.equal(work.redo(), false);
  for (let i = 2; i < 8; i++) assert.ok(work.put(i, a));
  assert.equal(work.put(8, a), false);
  assert.equal(work.score().beats, 512);
  work.clear();
  assert.equal(work.score(), null);
  assert.ok(work.undo());
  assert.equal(work.score().beats, 512);
});

test('seek stops the previous clock and resumes on the requested downbeat', () => {
  let time = 0;
  const music = player(compile(day, shelf, { bpm: 120, clips: [a, b] }), { performance: { now: () => time } });
  music.start(false);
  time = 750;
  assert.equal(music.tick(), 1.5);
  music.seek(64);
  time += 1200;
  assert.equal(music.tick(), 64);
  music.start(false);
  time += 500;
  assert.equal(music.tick(), 65);
  music.seek(NaN);
  assert.equal(music.position(), 65);
  music.seek(-100);
  assert.equal(music.position(), 0);
  music.seek(999);
  assert.equal(music.position(), 128);
  music.start(false);
  assert.equal(music.position(), 0);
  music.close();
});

const pattern = (score, bar = 0) => JSON.stringify(score.events
  .filter(e => Math.floor(e.beat / 4) === bar)
  .map(e => [e.pitch, e.length, e.beat % 4, e.level]));

test('all puzzle variants can be solved from audible content alone, without relying on location labels', () => {
  const ids = [...shelf.keys()];
  assert.deepEqual(fragments(day, shelf, ['0']), fragments(day, shelf, ['0', '0', 'missing']));
  assert.equal(round(day, shelf, [], 3, 0), null);
  assert.equal(round(day, shelf, ids, 9, 0), null);
  for (const size of difficulties) for (let variant = 0; variant < 8; variant++) {
    const game = round(day, shelf, ids, size, variant);
    const target = game.target();
    const choices = Array.from({ length: size }, (_, i) => pattern(game.preview(i)));
    assert.equal(new Set(choices).size, size);
    assert.equal(game.listen(), null);
    assert.equal(game.check(), null);
    for (let k = 0; k < size; k++) {
      const index = choices.indexOf(pattern(target, k));
      assert.equal(game.choose(index), true);
      assert.equal(game.choose(index), false);
    }
    assert.deepEqual(game.listen(), target);
    assert.deepEqual(game.check(), { solved: true, locked: size, attempts: 1, hints: 0 });
    assert.equal(game.check(), null);
    assert.equal(game.undo(), false);
    assert.equal(game.hint(), false);
  }
});

test('a wrong order keeps the matching prefix, a hint reveals only one new bar', () => {
  const game = round(day, shelf, ['0'], 4, 1);
  assert.ok(game);
  assert.equal(game.choose(4), false);
  assert.equal(game.preview(-1), null);
  const target = game.target();
  const order = target.sections.map((_, k) => [0, 1, 2, 3].find(i => pattern(game.preview(i)) === pattern(target, k)));
  for (const i of [0, 1, 3, 2]) game.choose(order[i]);
  assert.deepEqual(game.check(), { solved: false, locked: 2, attempts: 1, hints: 0 });
  assert.deepEqual(game.order, order.slice(0, 2));
  assert.equal(game.undo(), false);
  game.choose(order[3]);
  assert.equal(game.hint(), true);
  assert.deepEqual(game.order, order.slice(0, 3));
  assert.equal(game.hint(), false);
  game.choose(order[3]);
  assert.deepEqual(game.check(), { solved: true, locked: 4, attempts: 2, hints: 1 });
});
