import test from 'node:test';
import assert from 'node:assert/strict';
import {
  at, cell, distance, exits, route, cover, width, height, lanes, pitch, matchTicks, createAlley,
  tick, finish, pack, walkTo, throwAt, release, position, apologise, passer, ticks,
} from '../public/god/introductions/snow-alley.js';
import {
  sweepBoard, assignments, plan, suggest, square, snowFigure, sweepFrame,
} from '../public/god/introductions/snow-sweep.js';
import { replay, recorder } from '../public/god/introductions/snow-replay.js';
import { pick } from '../public/god/introductions/snow-paint.js';

function run(s, n) {
  for (let i = 0; i < n; i++) tick(s);
}

function lane(a, b) {
  const s = createAlley();
  for (const kid of s.kids) kid.next = 10000;
  Object.assign(s.kids[0], at(a), { ready: true });
  Object.assign(s.kids[1], at(45));
  Object.assign(s.kids[2], at(b));
  return s;
}

test('all lanes are connected around parked cars, each route stays on the pavement', () => {
  for (const map of lanes) {
    for (let i = 0; i < width * height; i++) {
      assert.equal(cell(at(i)), i);
      const path = route(map, square, i);
      if (cover(map, i)) {
        assert.equal(path, null);
        continue;
      }
      let prev = square;
      for (const j of path) {
        assert.ok(exits(map, j).includes(prev));
        assert.equal(distance(at(j), at(prev)), pitch);
        assert.equal(cover(map, j), 0);
        prev = j;
      }
      assert.equal(prev, i);
    }
    assert.deepEqual(route(map, 0, 0), []);
    assert.equal(route(map, 0, -1), null);
    assert.equal(route(map, 0, width * height), null);
  }
  assert.equal(pick(0, 0), -1);
  assert.equal(pick(18, 46), 0);
  assert.equal(pick(557, 465), 62);
  assert.equal(pick(558, 466), -1);
});

test('packing interrupts movement, holding does not duplicate snowballs and leaving the map is rejected', () => {
  const s = createAlley();
  assert.equal(throwAt(s, 0, at(15)), false);
  assert.ok(walkTo(s, 0, 0));
  run(s, 7);
  const before = { ...s.kids[0] };
  assert.ok(pack(s, 0));
  assert.equal(pack(s, 0), false);
  assert.equal(walkTo(s, 0, 42), false);
  run(s, 23);
  assert.equal(s.kids[0].ready, false);
  tick(s);
  assert.ok(s.kids[0].ready);
  assert.equal(distance(before, s.kids[0]), 0);
  for (const bad of [null, {}, at(63), { x: NaN, z: 3 }, before]) assert.equal(throwAt(s, 0, bad), false);
  assert.ok(throwAt(s, 0, at(47)));
  assert.equal(throwAt(s, 0, at(47)), false);
  assert.equal(s.kids[0].thrown, 1);
});

test('drag-compensated low and high arcs end at the requested point and travel over different cover', () => {
  for (const high of [false, true]) {
    const s = lane(9, 13);
    const ball = release(s.kids[0], at(13), high);
    const end = position(ball, ball.v.T);
    assert.ok(distance(end, at(13)) < 1e-9);
    assert.ok(Math.abs(end.y - .89) < 1e-9);
    assert.ok(throwAt(s, 0, at(13), high));
    run(s, 55);
    assert.equal(s.shots.length, 0);
    assert.equal(s.kids[2].side, high ? 0 : 1);
    assert.equal(s.kids[0].hits, Number(high));
    assert.equal(s.covered, Number(!high));
    assert.equal(s.event.kind, high ? 'switch' : 'cover');
  }
});

test('a passer-by stops time and clears airborne snow until the group apologises', () => {
  const s = lane(28, 33);
  s.frame = 16 * ticks;
  throwAt(s, 0, at(33));
  run(s, 60);
  assert.equal(s.stage, 'sorry');
  assert.equal(s.shots.length, 0);
  const paused = structuredClone(s);
  run(s, 300);
  assert.equal(pack(s, 0), false);
  assert.equal(finish(s), false);
  assert.equal(walkTo(s, 0, 20), false);
  assert.deepEqual(s, paused);
  assert.ok(apologise(s));
  assert.equal(apologise(s), false);
  assert.equal(s.apologies, 1);
  tick(s);
  assert.equal(s.frame, paused.frame + 1);
  assert.equal(s.event.kind, 'thanks');
  assert.equal(passer(s.map, 10 * ticks), null);
  assert.equal(passer(s.map, 12 * ticks).x, 0);
  assert.equal(passer(s.map, 52 * ticks).x, 16);
});

test('reunited friends wait before regrouping into two new pairs', () => {
  const s = lane(9, 13);
  s.kids[3].side = 0;
  throwAt(s, 0, at(13), true);
  run(s, 45);
  assert.ok(s.regroup > 0);
  assert.equal(s.kids.every(k => !k.side), true);
  assert.equal(pack(s, 0), false);
  run(s, s.regroup);
  assert.equal(s.round, 2);
  assert.deepEqual(s.kids.map(k => k.side), [0, 1, 0, 1]);
  assert.equal(s.logs.length, 1);
});

function game(level, short = false) {
  const s = createAlley(level, short);
  for (let t = 0; t < s.limit; t++) {
    if (t % 89 === 0) pack(s, 0);
    if (t % 89 === 25) throwAt(s, 0, s.kids[2], t % 2 === 0);
    if (t % 116 === 0) walkTo(s, 0, t % 63);
    tick(s);
    if (s.stage === 'sorry') apologise(s);
    assert.equal(s.frame, t + 1);
    for (const p of s.kids) assert.equal(cover(s.map, cell(p)), 0);
  }
  return s;
}

test('full games and practice keep a fixed clock, deterministic decisions and a bounded finish', () => {
  for (let level = 0; level < 3; level++) {
    const s = game(level);
    assert.equal(s.stage, 'clear');
    assert.equal(s.frame, matchTicks);
    assert.equal(matchTicks, 180 * ticks);
    assert.ok(s.logs.length > 0);
    assert.equal(s.shots.length, 0);
    assert.equal(s.visitor, null);
    assert.equal(finish(s), false);
    run(s, 7);
    assert.deepEqual(s, game(level));
    assert.equal(game(level, true).frame, 45 * ticks);
  }
});

test('cleanup requires eight distinct sites, respects earlier choices and reaches a shared square', () => {
  assert.equal(sweepBoard(createAlley()), null);
  for (const invalid of [null, [[0]], [[0, 0], [1, 0]], [[4, 2]], [[2, -1]], [[1, 1], [1, 2], [1, 3]]]) {
    assert.equal(assignments(invalid), null);
  }
  for (let i = 0; i < 3; i++) {
    const s = game(i);
    const b = sweepBoard(s);
    assert.equal(new Set(b.piles).size, 8);
    assert.ok(b.piles.every(n => !cover(s.map, n) && n !== square && !b.homes.includes(n)));
    const start = [[2, 1], [0, 2], [2, 0]];
    const best = suggest(b, start);
    assert.deepEqual(best.history.slice(0, 3), start);
    const work = plan(b, best.history);
    assert.equal(work.slowest, best.slowest);
    assert.equal(work.total, best.total);
    const mid = sweepFrame(b, work, work.slowest / pitch - .1);
    assert.equal(mid.done, false);
    const last = sweepFrame(b, work, work.slowest / pitch);
    assert.equal(last.cleaned.size, 8);
    assert.ok(last.done);
    assert.ok(last.people.every(p => cell(p) === square));
    assert.equal(snowFigure(b, plan(b, start)), null);
    const man = snowFigure(b, work);
    assert.ok(man.r1 >= .3 && man.r2 >= .2);
    assert.equal(cell(man), square);
  }
});

test('recommended distribution matches exhaustive enumeration of all 40320 ordered assignments', () => {
  const b = sweepBoard(game(1, true));
  const expected = suggest(b, []);
  let best = Infinity, total = Infinity, count = 0;
  function permute(choices, remaining) {
    if (remaining.length) {
      for (const j of remaining) permute(choices.concat(j), remaining.filter(k => k !== j));
      return;
    }
    count++;
    const lengths = b.homes.map((home, i) => {
      const a = b.piles[choices[i * 2]], c = b.piles[choices[i * 2 + 1]];
      return (b.paths.get(home * 64 + a).length + b.paths.get(a * 64 + c).length +
        b.paths.get(c * 64 + square).length) * pitch;
    });
    const max = Math.max(...lengths), sum = lengths.reduce((a, n) => a + n, 0);
    if (max < best || (max === best && sum < total)) { best = max; total = sum; }
  }
  permute([], [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(count, 40320);
  assert.deepEqual([expected.slowest, expected.total], [best, total]);
});

test('seek to arbitrary frames across checkpoints without changing live play or the captured decisions', () => {
  const s = createAlley(2);
  const tape = recorder(s);
  const samples = new Map();
  for (let t = 0; t < matchTicks; t++) {
    if (t % 109 === 0 || t % 300 === 0) samples.set(t, structuredClone(s));
    if (s.stage === 'sorry') tape.act({ action: 'sorry' });
    if (t % 91 === 0) {
      tape.act({ action: 'walk', cell: 8 });
      tape.act({ action: 'walk', cell: t % 63 });
    }
    if (t % 91 === 20) tape.act({ action: 'pack' });
    if (t % 91 === 45) {
      const target = s.kids.find(k => k.side !== s.kids[0].side);
      if (target) tape.act({ action: 'throw', id: target.id, high: t % 2 === 0 });
    }
    tick(s);
  }
  if (s.stage === 'sorry') tape.act({ action: 'sorry' });
  const data = tape.finish();
  const player = replay(data);
  assert.ok(player);
  assert.ok(player.events.length);
  assert.equal(player.seek(-1), null);
  assert.equal(player.seek(1.5), null);
  assert.equal(player.seek(matchTicks + 1), null);
  assert.deepEqual(player.seek(matchTicks), s);
  data.events.length = 0;
  data.end = 0;
  for (const [t, original] of [...samples].reverse()) assert.deepEqual(player.seek(t), original);
  player.seek(0).kids.pop();
  assert.equal(player.seek(0).kids.length, 4);
  assert.deepEqual(player.seek(matchTicks), s);
});

test('invalid movies cannot request unbounded playback or introduce illegal commands', () => {
  const clean = recorder(createAlley(0, true)).finish();
  for (const extra of [
    { level: 3 }, { end: Infinity }, { end: matchTicks }, { end: -1 }, { short: 0 },
    { events: [{ action: 'sorry', at: 0 }] }, { events: [{ action: 'walk', at: 0, cell: 11 }] },
    { events: [{ action: 'throw', at: 0, id: 2, high: true }] },
    { events: [{ action: 'pack', at: 1 }] }, { events: [{ action: 'pause', at: 0 }] },
  ]) assert.equal(replay({ ...clean, ...extra }), null);
});

test('an apology on the last tick leads straight to cleanup without an extra clock tick', () => {
  const s = createAlley();
  s.frame = s.limit;
  s.stage = 'sorry';
  assert.ok(apologise(s));
  assert.equal(s.stage, 'clear');
  tick(s);
  assert.equal(s.frame, s.limit);
});
