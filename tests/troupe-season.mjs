import assert from 'node:assert/strict';
import { cellAt, cross, diagram, directions, neighbor, opening, rehearse, route } from '../public/journey/troupe/blocking.js';
import { plays } from '../public/journey/troupe/repertoire.js';
import { performance, programme, restorePerformance } from '../public/journey/troupe/season.js';
import { sample, timeline } from '../public/journey/troupe/walk.js';
import { compare, validPose } from '../public/journey/troupe/rig.js';

assert.equal(cellAt(-1, 0), -1);
assert.equal(neighbor(6, 'E'), -1);
assert.equal(neighbor(7, 'W'), -1);
assert.throws(() => diagram(['x']));
assert.throws(() => diagram(['@...*..', '.......', '.......', '.......', '1..3...']));
assert.throws(() => diagram(['@...*..', '.......', '.......', '.......', '1..1...']));
const wind = diagram(['@><..1.', '.......', '.......', '..*....', '.......']);
assert.equal(cross(wind, opening(wind), 'E'), null);
const drift = diagram(['@~~#..1', '.......', '.......', '..*....', '.......']);
assert.deepEqual(cross(drift, opening(drift), 'E').via, [1, 2]);
assert.equal(rehearse(wind, 'E'), null);
assert.equal(rehearse(wind, 'XS'), null);
const archive = programme();
let scenes = 0;

// Independently enumerate all reachable states up to the first finish,
// using a gift-free branch to ensure both kinds of ending can be reached.
function pathFor(board, gift) {
  const work = [[opening(board), '']], visited = new Set();
  for (const [state, moves] of work) {
    if (state.next === board.stops.length && state.gift === gift) return moves;
    if (visited.has(JSON.stringify(state))) continue;
    visited.add(JSON.stringify(state));
    for (const direction of directions) {
      const step = cross(board, state, direction);
      if (step && (gift || !step.state.gift)) work.push([step.state, moves + direction]);
    }
  }
  return null;
}
for (const [index, play] of plays.entries()) {
  const routes = play.scenes.map((scene, i) => {
    scenes++;
    const board = scene.board;
    const start = opening(board);
    const path = route(board, start, true);
    const direct = route(board, start, false);
    const omit = pathFor(board, false);
    assert.ok(path && direct, scene.title[1]);
    assert.equal(path.length, pathFor(board, true).length);
    assert.ok(path.length >= direct.length);
    assert.ok(omit, scene.title[1] + ' requires a star');
    assert.equal(rehearse(board, omit).status.stars, 1);
    const game = rehearse(board, path);
    assert.equal(game.status.stars, 3);
    assert.equal(game.move('E'), false);
    assert.equal(game.status.moves, path.length);
    assert.equal(game.status.at, board.stops.at(-1));
    assert.ok(game.undo());
    assert.equal(game.status.complete, false);
    assert.ok(game.redo());
    assert.equal(game.code, path);
    const track = timeline(scene, game.changes);
    assert.equal(sample(track, -4).at, start.at);
    assert.equal(sample(track, Infinity).at, game.status.at);
    assert.equal(track.segments.filter(segment => segment.kind === 'gift').length, 2);
    for (const [j, part] of track.segments.entries()) {
      if (j) assert.deepEqual(part.start, track.segments[j - 1].end);
      if (part.kind === 'close') assert.ok(validPose(part.end));
      const mid = sample(track, (part.from + part.to) / 2).pose;
      assert.equal(compare(mid, mid, scene.model).clipped, false, scene.title[1] + ' out of frame');
    }
    return [omit, path];
  });
  for (const choice of [0, 1]) {
    for (let mask = 0; mask < 16; mask++) {
      const run = performance(index);
      assert.equal(run.choose(choice), false);
      for (let act = 0; act < 4; act++) {
        if (act === 1) {
          assert.equal(run.game, null);
          assert.equal(run.choose(4), false);
          assert.equal(run.choose(choice), true);
          assert.ok(run.rewind());
          assert.ok(run.choose(choice));
        }
        const path = routes[run.current][(mask >> act) & 1];
        assert.equal(run.submit(), false);
        for (const direction of path) assert.ok(run.game.move(direction));
        assert.equal(restorePerformance(run.code).code, run.code);
        assert.ok(run.submit());
        assert.equal(restorePerformance(run.code).code, run.code);
      }
      assert.equal(run.report.encore, mask === 15);
      const gifts = mask.toString(2).replaceAll('0', '').length;
      assert.equal(run.report.requests, gifts);
      const early = gifts - (mask >> 3);
      assert.equal(run.report.ending, early === 3 ? 0 : early === 2 ? 1 : 2);
      assert.equal(run.report.complete, true);
      assert.equal(run.submit(), false);
      archive.archive.remember(run);
      const before = run.code;
      assert.ok(run.rewind());
      assert.ok(run.submit());
      assert.equal(run.code, before);
      assert.equal(archive.replace(before).code, before);
    }
  }
}
assert.equal(scenes, 42);
assert.equal(archive.archive.size, 18);
const copy = programme(archive.snapshot);
assert.deepEqual(copy.archive.entries, archive.archive.entries);
assert.equal(copy.snapshot, archive.snapshot);
assert.equal(copy.replace('STC1/ferry/-/X'), null);
assert.equal(copy.snapshot, archive.snapshot);
for (const text of ['STC1/ferry/-/-', 'STC1/ferry/0/', 'STC1/mill/-/S//', 'STC1/wrong/-/', [], 'X'.repeat(513)]) {
  assert.equal(restorePerformance(text), null);
}
assert.equal(programme('ASTC1/mill/-/').archive.size, 0);
console.log(scenes, 'stages, 192 complete runs and 18 endings passed');

const bridge = diagram(['@.%...1', '...#...', '...*...', '...#...', '.......']);
const crossed = rehearse(bridge, 'EEE');
assert.equal(crossed.status.broken, 1);
assert.equal(crossed.move('W'), false);
assert(crossed.undo());
assert.equal(crossed.status.broken, 0);
assert(crossed.redo());
assert.equal(crossed.status.broken, 1);
const door = diagram(['@K...K1', 'k..#...', '...*...', '...#...', '.......']);
assert.equal(rehearse(door, 'E'), null);
assert.equal(rehearse(door, 'SNEEEEEE').status.complete, true);
assert.throws(() => diagram(['@K....1', '...#...', '...*...', '...#...', '.......']));
assert.throws(() => diagram(['@%%%%%1', '...#...', '...*...', '...#...', '.......']));
