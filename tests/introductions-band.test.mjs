import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, has, lanes, nights, paths, plan, players, ready, roster, step, streets, trace } from '../public/god/introductions/band-walk.js';
import { arrange, clap, crowd, cues } from '../public/god/introductions/band-score.js';
import { player } from '../public/god/introductions/band-audio.js';
import { songFor } from '../public/journey/busk-core.js';

const first = nights[0];
const all = plan(first, begin(first), true).s;

test('every concert is reachable within the performance window on real, reversible lanes', () => {
  const seen = new Set();
  for (const [a, b, cost] of lanes) {
    assert.ok(streets[a] && streets[b] && a !== b && cost > 0);
    assert.deepEqual(paths(a).find(e => e.to === b), { to: b, cost });
    assert.deepEqual(paths(b).find(e => e.to === a), { to: a, cost });
    const key = [a, b].sort().join('/');
    assert.ok(!seen.has(key));
    seen.add(key);
  }
  for (const night of nights) {
    const start = begin(night);
    const early = plan(night, start);
    const big = plan(night, start, true);
    assert.ok(early.s.minute <= big.s.minute);
    assert.ok(roster(big.s).length >= roster(early.s).length);
    for (const option of [early, big]) {
      const states = trace(night, option.ids);
      assert.deepEqual(states.at(-1), option.s);
      assert.ok(ready(night, option.s));
      assert.ok(night.goal.every(k => has(option.s, k)));
      for (const [i, id] of option.ids.entries()) {
        const before = states[i], after = states[i + 1];
        assert.ok(after.minute > before.minute);
        if (id === 'invite') {
          const k = players.findIndex(p => p.at === before.at);
          assert.equal(has(before, k), false);
          assert.ok(has(after, k));
          assert.ok(after.minute - 6 >= night.windows[k][0] && after.minute <= night.windows[k][1]);
          assert.equal(step(night, after, id), null);
        }
      }
      assert.deepEqual(plan(night, option.s).ids, []);
    }
    assert.ok(!ready({ ...night, doors: 900 }, { ...big.s, minute: 890 }));
  }
});

test('opening, last six minutes, rehearsal and stopped routes are separate decisions', () => {
  const start = begin(first);
  assert.equal(step(first, start, 'invite'), null);
  assert.equal(trace(first, [5]), null);
  assert.equal(trace(first, ['1']), null);
  assert.equal(trace(first, [4, 'practice']), null);
  assert.equal(trace(first, [1, 'invite', 4, 'practice', 'practice']), null);
  assert.equal(trace(first, Array(41).fill(0)), null);
  const closing = { ...start, at: 1, minute: first.windows[1][1] - 6 };
  assert.ok(step(first, closing, 'invite'));
  assert.equal(step(first, { ...closing, minute: closing.minute + 1 }, 'invite'), null);
  const route = trace(first, [4, 7, 5, 'invite']);
  assert.equal(route.at(-1).minute, first.windows[2][0] + 6);
  assert.equal(plan(first, route.at(-1)), null);
  assert.ok(plan(first, route[1]));
});

test('each invitation adds one part without changing already rehearsed music', () => {
  for (const [i, night] of nights.entries()) {
    const song = songFor('neighbourhood/' + i);
    const full = arrange(i, all);
    assert.equal(full.beats, song.beats);
    assert.equal(full.bpm, song.bpm);
    assert.deepEqual(full.events.filter(e => e.part === 0).map(e => [e.beat, e.pitch]),
      song.notes.filter(n => n[4] === 'm').map(n => n.slice(0, 2)));
    for (let k = 0; k < players.length; k++) {
      const s = { ...begin(night), mask: 1 | (1 << k) };
      const { events } = arrange(i, s);
      assert.deepEqual(events, full.events.filter(e => has(s, e.part)));
      assert.ok(events.some(e => e.part === k && e.beat < 8));
      for (const [j, event] of events.entries()) {
        assert.ok(event.beat >= 0 && event.length > 0 && event.beat + event.length <= full.beats);
        assert.ok(!j || events[j - 1].beat <= event.beat);
        assert.ok(event.level > 0 && event.level <= 1 && event.pitch > 0 && event.pitch < 128);
      }
    }
  }
});

test('each third beat accepts one clap, audience growth settles only on completed bars', () => {
  const hits = new Map();
  for (const beat of [NaN, Infinity, -1, 0, 2.6, 64]) assert.equal(clap(hits, beat), null);
  assert.equal(clap(hits, 2.4), 1);
  assert.equal(clap(hits, 2), null);
  assert.equal(crowd(all, hits, 3.9).points, 0);
  assert.equal(crowd(all, hits, 4).points, 1);
  for (const beat of cues.slice(1)) assert.equal(clap(hits, beat), 2);
  assert.deepEqual(crowd(all, hits, 64), { listeners: 36, points: 31, streak: 16, encore: true });
  assert.equal(crowd(all, hits, 63).encore, false);
  assert.ok(crowd(all, hits, 64).listeners > crowd(all, new Map(), 64).listeners);
  assert.ok(crowd(all, new Map(), 64).listeners > crowd({ ...all, practiced: false }, new Map(), 64).listeners);
});

test('no audio device still permits silent playback, pausing, resuming and a bounded preview', () => {
  let now = 0;
  const score = arrange(0, all);
  const music = player(score, { performance: { now: () => now } });
  assert.equal(music.start(true, 8), false);
  now = 2000 * score.seconds;
  assert.equal(music.tick(), 2);
  music.pause();
  now += 200000;
  assert.equal(music.position(), 2);
  music.start(false, 8);
  now += 10000;
  assert.equal(music.tick(), 8);
  assert.equal(music.audible(), false);
  music.start(false, 8);
  assert.equal(music.position(), 0);
  music.close();
});

test('audio queues a short lookahead, never backfills a stalled frame, and releases the context', () => {
  let ctx;
  const notes = [];
  const param = () => ({
    setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
    setTargetAtTime(value) { this.value = value; },
  });
  class AudioContext {
    constructor() { this.currentTime = 0; ctx = this; this.buses = []; }
    resume() { return Promise.resolve(); }
    close() { this.state = 'closed'; return Promise.resolve(); }
    createGain() {
      const bus = { connect() {}, disconnect() {}, gain: param() };
      this.buses.push(bus);
      return bus;
    }
    createOscillator() {
      return {
        frequency: param(), connect() {}, disconnect() {},
        start(time) { notes.push(time); }, stop() { this.onended(); },
      };
    }
  }
  const score = arrange(0, all);
  const music = player(score, { AudioContext });
  assert.ok(music.start(true));
  music.tick();
  const count = notes.length;
  assert.ok(count > 0 && notes.every(t => t < .21));
  assert.equal(music.toggle(1), false);
  assert.equal(ctx.buses[2].gain.value, 0);
  music.level(0);
  assert.equal(ctx.buses[0].gain.value, 0);
  ctx.currentTime = score.seconds * 10;
  music.tick();
  assert.ok(notes.length > count && notes.slice(count).every(t => t >= ctx.currentTime));
  const prior = ctx;
  music.pause();
  assert.equal(prior.state, 'closed');
  music.start(true);
  assert.equal(ctx.buses[2].gain.value, 0);
  assert.equal(music.toggle(1), true);
  assert.equal(ctx.buses[2].gain.value, 1);
  music.close();
  assert.equal(ctx.state, 'closed');
});
