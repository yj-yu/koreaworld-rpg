import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse, compareSignals, retryFrom } from '../public/god/rewind/debrief.js';
import { time } from '../public/god/rewind/debrief-view.js';
import { streets } from '../public/god/rewind/streets.js';
import { trace, shortest } from '../public/god/rewind/route.js';

function finish(path) {
  const route = shortest(path.map, path.current(), path.options);
  for (const d of route.steps) assert.equal(path.step(d).error, undefined);
  assert.equal(path.complete(), true);
}

test('the same walk at each departure reproduces the observed signal delay', () => {
  for (const lines of Object.values(streets)) {
    for (const avoid of [false, true]) {
      const path = trace(lines, 3, avoid);
      assert.equal(analyse(path), null);
      finish(path);
      const unchanged = structuredClone(path.trail);
      const audit = analyse(path);
      assert.equal(audit.largest, null);
      assert.equal(audit.lost, 0);
      assert.ok(audit.moves.every(move => move.loss === 0));
      if (avoid) assert.equal(audit.stairs, 0);
      const offsets = compareSignals(path, audit.moves);
      assert.equal(offsets.length, 4);
      for (const offset of offsets) {
        const check = trace(lines, offset.phase, avoid);
        for (const move of audit.moves) check.step(move.dir);
        assert.ok(check.complete());
        assert.equal(offset.elapsed, check.current().elapsed);
        assert.equal(offset.wait, check.wait());
        assert.equal(offset.best, check.best);
        assert.ok(offset.elapsed >= offset.best);
      }
      assert.deepEqual(path.trail, unchanged);
      assert.equal(path.assists(), 0);
    }
  }
});

test('review attributes only net delays and can rewind to a chosen fork', () => {
  const map = [
    'S.+12.E',
    '.######',
    '.######',
    '.######',
    '.######',
    '.######',
    '.######',
  ];
  const path = trace(map, 1);
  path.hint();
  path.step(2);
  path.step(2);
  path.step(0);
  path.step(0);
  finish(path);
  const result = analyse(path);
  assert.ok(result.largest);
  assert.equal(result.lost, 4);
  assert.equal(result.moves.reduce((s, step) => s + step.loss, 0), result.lost);
  assert.ok(result.moves.every(step => step.loss >= 0));
  for (const i of [null, 0.8, NaN, -1, result.moves.length]) {
    assert.equal(retryFrom(path, i), false);
    assert.equal(path.complete(), true);
  }
  const before = path.current().elapsed;
  assert.equal(retryFrom(path, result.largest.from), true);
  assert.equal(path.assists(), 1);
  assert.equal(path.complete(), false);
  finish(path);
  assert.ok(path.current().elapsed < before);
  assert.equal(time(7), '1:10');
});

test('a detour absorbed by the next red light does not count as lost time', () => {
  const map = ['S.+12.E', '.######', ...Array(5).fill('#######')];
  const path = trace(map, 1);
  path.step(2);
  path.step(0);
  finish(path);
  const result = analyse(path);
  assert.equal(result.lost, 0);
  assert.equal(result.waiting, 0);
  assert.equal(result.largest, null);
});
