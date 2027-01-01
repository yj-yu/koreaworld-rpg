import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { booking } from '../public/god/introductions/tour-booking.js';
import { dates } from '../public/god/introductions/tour-dates.js';
import { arrange, cues } from '../public/god/introductions/band-score.js';
import { section } from '../public/god/introductions/band-record.js';
import { albumStats, listenDesk, pairAlbums, reviewQueue, tourTrack } from '../public/god/introductions/tour-album.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const full = cues.map(n => n * 1000);
function gig(i, taps) {
  const game = booking(db, i);
  game.install(game.plans().within[0].members.map(p => p.ids));
  return game.finish(taps);
}
const a = gig(0, [1450, 6220, 10221, 14000]);
const b = gig(11, full);
const c = gig(2, []);
const tracks = [a, b, c].map(tourTrack);

test('a tour replays the venue-specific arrangement and exact timing windows', () => {
  for (const [i, item] of [a, b, c].entries()) {
    const track = tracks[i];
    const score = arrange('tour/' + dates[item.index].venue + '/' + item.index, item.stage);
    assert.deepEqual(track.score, score);
    const last = track.bars.at(-1);
    for (const key of ['listeners', 'points', 'streak', 'encore']) assert.equal(last[key], item.stats[key]);
    assert.deepEqual(section(track.score, 12, 4, .75), section(score, 12, 4, .75));
  }
  assert.deepEqual(tracks[0].offsets.slice(0, 5), [-550, 220, 221, 0, null]);
  assert.deepEqual(tracks[0].bars.slice(0, 5).map(t => t.value), [1, 2, 1, 2, 0]);
  assert.equal(tracks[0].bars[0].ms, Math.round(-550 * tracks[0].score.seconds));
});

test('no clap is not a perfect timing measurement, and streaks end at the stage boundary', () => {
  const silent = albumStats([tracks[2]]);
  assert.equal(silent.absolute, null);
  assert.equal(silent.bias, null);
  assert.equal(silent.missed, 16);
  const data = albumStats(tracks);
  assert.equal(data.missed, 28);
  assert.equal(data.perfect, 18);
  assert.equal(data.near, 2);
  assert.equal(data.points, 38);
  assert.equal(data.best, 16);
  assert.equal(data.early, 1);
  assert.equal(data.late, 2);
  assert.equal(data.listeners, a.stats.listeners + b.stats.listeners + c.stats.listeners);
  assert.equal(albumStats([tracks[1], tracks[1]]).best, 16);
  assert.equal(albumStats([tracks[1]]).absolute, 0);
});

test('match a reordered set by gig ID, not the day or the shared Gwangju venue', () => {
  const right = [gig(11, []), gig(0, full), gig(4, [])].map(tourTrack);
  assert.equal(dates[11].venue, dates[0].venue);
  const paired = pairAlbums(tracks, right);
  assert.deepEqual(paired.common.map(p => p.rival.day), [1, 0]);
  assert.deepEqual(paired.solo.map(t => t.index), [2]);
  assert.deepEqual(paired.unmatched.map(t => t.index), [4]);
  assert.equal(paired.left.points, 38);
  assert.equal(paired.right.points, 32);
  assert.equal(paired.common[1].bars[0].accuracy, null);
  assert.equal(paired.common[0].bars[0].accuracy, -Math.abs(tracks[0].bars[0].ms));
  assert.equal(paired.common[1].bars.at(-1).points, 32);
  assert.equal(pairAlbums([tracks[0]], [tracks[1]]).common.length, 0);
});

test('practice windows are disjoint, skip perfect sections and cover each dropped point once', () => {
  for (const width of [1, 2, 4]) {
    const list = reviewQueue(tracks, width);
    assert.equal(list.reduce((n, item) => n + item.lost, 0), 96 - 38);
    assert.equal(new Set(list.map(w => w.track.day + '/' + w.first)).size, list.length);
    assert.ok(list.every((w, i) => w.first % width === 0 && w.first + width <= 16 &&
      w.track !== tracks[1] && (!i || w.lost <= list[i - 1].lost)));
  }
  assert.deepEqual(reviewQueue(tracks, 3), []);
  assert.deepEqual(reviewQueue([tracks[1]]), []);
});

function clock() {
  let time = 0;
  const desk = listenDesk(tracks, { performance: { now: () => time } });
  return { desk, advance(seconds) { time += 1000 * seconds; } };
}
test('seeking, rate changes and pauses retain the beat and original clap records', () => {
  const { desk, advance } = clock();
  const before = a.taps.slice();
  desk.play();
  advance(4 * tracks[0].score.seconds);
  const frame = desk.tick();
  assert.equal(frame.audible, false);
  assert.ok(Math.abs(frame.beat - 4) < 1e-8);
  desk.pause();
  advance(8);
  assert.equal(desk.tick().beat, frame.beat);
  assert.ok(desk.seek(8));
  desk.speed(.5);
  desk.play();
  advance(8 * tracks[0].score.seconds);
  assert.ok(Math.abs(desk.tick().beat - 12) < 1e-8);
  assert.equal(desk.seek(64), false);
  assert.equal(desk.seek(NaN), false);
  assert.equal(desk.choose(3), false);
  assert.deepEqual(a.taps, before);
  desk.close();
  desk.play();
  assert.equal(desk.playing, false);
  assert.equal(desk.tick(), null);
  assert.throws(() => listenDesk([]));
});

test('sorting keeps the current recording and mix, with distinct single, loop and play-through endings', () => {
  const { desk, advance } = clock();
  desk.toggle(0);
  desk.toggle(12);
  desk.order('points');
  assert.equal(desk.current, tracks[0]);
  assert.equal(desk.index, 1);
  assert.deepEqual(desk.queue.map(t => t.day), [1, 0, 2]);
  desk.order('practice');
  assert.deepEqual(desk.queue.map(t => t.day), [2, 0, 1]);
  assert.equal(desk.order('unknown'), false);
  desk.order('day');
  desk.toggleSound();
  desk.repeat('one');
  desk.play();
  advance(99);
  assert.equal(desk.tick().track, tracks[0]);
  desk.repeat('all');
  advance(99);
  assert.equal(desk.tick().track, tracks[1]);
  assert.deepEqual([...desk.muted], [0]);
  desk.choose(2);
  desk.repeat('repeat');
  advance(99);
  assert.equal(desk.tick().track, tracks[0]);
  desk.choose(2);
  desk.repeat('all');
  advance(99);
  assert.equal(desk.tick().playing, false);
  assert.deepEqual(desk.tick().stats, c.stats);
  desk.close();
});

test('audio contexts close when switching tracks, changing speed, muting and leaving', () => {
  let started = 0, closed = 0;
  class AudioContext {
    constructor() { this.currentTime = 0; started++; }
    createGain() { return { gain: { value: 0, setTargetAtTime() {} }, connect() {} }; }
    async resume() {}
    async close() { this.state = 'closed'; closed++; }
  }
  const desk = listenDesk(tracks, { AudioContext, performance: { now: () => 0 } });
  desk.play();
  desk.level(.5);
  desk.toggle(0);
  desk.choose(1);
  desk.speed(.75);
  desk.toggleSound();
  assert.equal(started, 3);
  assert.equal(closed, started);
  desk.toggleSound();
  desk.close();
  desk.close();
  assert.equal(started, 4);
  assert.equal(closed, started);
});
