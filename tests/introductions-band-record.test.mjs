import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, nights, plan, trace } from '../public/god/introductions/band-walk.js';
import { arrange, crowd, cues } from '../public/god/introductions/band-score.js';
import {
  album, compare, focusBars, readRecording, recording, section, split, take, timing,
} from '../public/god/introductions/band-record.js';

const first = nights[0];
const route = plan(first, begin(first)).ids;
const perfect = cues.map(n => n * 1000);

test('every concert and walk replays the same applause, line-up, rehearsal and audience at each bar', () => {
  for (const [index, night] of nights.entries()) {
    for (const full of [true, false]) {
      const { ids, s } = plan(night, begin(night), full);
      const live = take();
      for (const [bar, beat] of cues.entries()) {
        if (bar % 3 === 0) continue;
        const offset = bar % 3 === 1 ? -.4 : .17;
        assert.equal(live.press(beat + offset), bar % 3 === 1 ? 1 : 2);
        assert.equal(live.press(beat + .19), null);
      }
      const saved = recording(index, ids, live.taps);
      const replay = readRecording('  ' + saved.code + '\n');
      assert.deepEqual(replay, saved);
      assert.deepEqual(replay.state, s);
      assert.deepEqual(replay.hits, live.hits);
      assert.deepEqual(replay.path, trace(night, ids));
      for (const [bar] of cues.entries()) {
        const expected = crowd(s, live.hits, (bar + 1) * 4);
        const actual = split(replay, bar);
        assert.equal(actual.points, expected.points);
        assert.equal(actual.listeners, expected.listeners);
        assert.equal(actual.offset, [null, -400, 170][bar % 3]);
      }
      assert.equal(split(saved, -1), null);
      assert.equal(split(saved, 16), null);
    }
  }
});

test('thresholds are symmetric on early and late notes even near the final cue', () => {
  for (const beat of cues) {
    for (const direction of [1, -1]) {
      for (const [offset, value] of [[0, 2], [.22, 2], [.221, 1], [.55, 1], [.551, null]]) {
        const live = take();
        assert.equal(live.press(beat + direction * offset), value);
        const result = recording(0, route, live.taps);
        assert.equal(result.stats.points, value || 0);
      }
    }
  }
  const live = take();
  for (const bad of [NaN, Infinity, null, -1, 64, '2']) assert.equal(live.press(bad), null);
  assert.equal(live.press(6), 2);
  assert.equal(live.press(2), null);
  assert.equal(live.press(6.3), null);
});

test('import refuses fabricated scores, partial routes and invalid or repeated timestamps', () => {
  const code = (...fields) => 'BAND1' + JSON.stringify(fields);
  const good = recording(0, route, perfect);
  assert.equal(good.stats.points, 32);
  for (const input of [
    '', null, 'BAND1[', good.code + 'x', good.code.repeat(20), code(0, route, [], 32),
    code('0', route, []), code(0, [], []), code(0, [5], []), code(9, route, []),
    code(0, route, [2000, 2000]), code(0, route, [2000, 2100]), code(0, route, [6000, 2000]),
    code(0, route, [2000.2]), code(0, route, [0]), code(0, route, [2000, '6000']),
    code(0, route, [62000, 66000]), code(0, route, [...perfect, 66000]),
    code(0, route, null), code(0, route, [null]), code(0, route, { points: 32 }),
  ]) assert.equal(readRecording(input), null);
});

test('personal archive deduplicates, bounds recent history and keeps an independent personal best', () => {
  const book = album();
  assert.equal(book.keep({ code: 'bad' }), false);
  const best = recording(0, route, perfect);
  assert.ok(book.keep(best));
  best.stats.points = 0;
  best.taps.length = 0;
  assert.equal(book.leaders()[0].stats.points, 32);
  for (let i = 1; i <= 10; i++) {
    const next = recording(0, route, perfect.slice(0, i));
    assert.equal(book.keep(next), false);
    assert.equal(book.keep(next), false);
  }
  assert.equal(book.latest().length, 8);
  assert.deepEqual(book.latest().map(e => e.stats.points), [20, 18, 16, 14, 12, 10, 8, 6]);
  assert.equal(book.leaders()[0].code, best.code);
  const linked = recording(0, route, [2000, 6000]);
  const broken = recording(0, route, [2000, 10000]);
  assert.ok(compare(linked, broken) < 0);
  const other = recording(1, plan(nights[1], begin(nights[1])).ids, []);
  assert.ok(book.keep(other));
  assert.deepEqual(book.leaders().map(r => r.index), [0, 1]);
});

test('all practice ranges retain the original pitches, align the first beat and clip note tails', () => {
  const score = arrange(0, plan(first, begin(first), true).s);
  const original = structuredClone(score);
  for (const bars of [1, 2, 4]) {
    for (let start = 0; start <= 16 - bars; start++) {
      for (const speed of [.5, .75, 1]) {
        const clip = section(score, start, bars, speed);
        assert.equal(clip.beats, bars * 4);
        assert.ok(Math.abs(clip.bpm * clip.seconds - 60) < .00001);
        const source = score.events.filter(e => e.beat >= start * 4 && e.beat < (start + bars) * 4);
        assert.equal(clip.events.length, source.length);
        for (const [i, event] of clip.events.entries()) {
          assert.equal(event.pitch, source[i].pitch);
          assert.equal(event.beat, source[i].beat - start * 4);
          assert.ok(event.beat + event.length <= clip.beats);
        }
      }
    }
  }
  assert.deepEqual(score, original);
  assert.equal(section(score, 13, 4), null);
  assert.equal(section(score, 1, 3), null);
  assert.equal(section(score, 0, 1, 0), null);
});

test('the suggested section focuses on the weakest contiguous bars and uses signed milliseconds', () => {
  const record = recording(0, route, perfect.filter((_, i) => i < 7 || i > 10));
  assert.equal(focusBars(record), 7);
  assert.equal(focusBars(record, 2), 7);
  assert.equal(focusBars(record, 5), null);
  assert.equal(focusBars(recording(0, route, [])), 0);
  assert.equal(timing(null, .65), null);
  assert.equal(timing(200, .65), 130);
  assert.equal(timing(-200, .65), -130);
});
