import assert from 'node:assert/strict';
import { lanterns } from '../public/journey/troupe/lanterns.js';
import { cell, channels, fixture, location, neighbor, plot, shine, size, turn } from '../public/journey/troupe/optics.js';
import { boardFor, lighting, restoreLights } from '../public/journey/troupe/lighting.js';

for (let i = 0; i < size; i++) {
  assert.equal(cell(location(i)), i);
  for (let d = 0; d < 4; d++) {
    const to = neighbor(i, d);
    if (to >= 0) assert.equal(neighbor(to, (d + 2) % 4), i);
  }
}
assert.equal(neighbor(6, 1), -1);
assert.equal(neighbor(7, 3), -1);
assert.equal(location(size), null);
for (const bad of ['A8M1', 'Q2L1R', 'A1m2', 'B4F0', 'C3TYR', 'D2L3', 'A3TW0', 'E4FY', 'D2X0', null]) {
  assert.equal(fixture(bad), null);
}
for (const bad of ['A1L1W A1M0 A7TW', 'A1L1W A3M0', 'A3M0 A7TW', 'A1L1W A7TW',
  'A1L1W A7TW A2FR B2FR C2FR D2FR E2FR F2FR G2FR']) assert.equal(plot(bad), null);
assert.equal(boardFor('A1L1W A3M0 A7TW'), null);
assert.equal(boardFor('A1L1W A3M0 G1TW'), null);
assert.deepEqual(channels(fixture('D4B0'), 0, 1, 7), [[0, 1], [1, 2], [2, 4]]);
assert.deepEqual(channels(fixture('D4B1'), 1, 1, 7), [[2, 1], [1, 2], [0, 4]]);
assert.deepEqual(channels(fixture('D4fY'), 0, 0, 5), [[0, 1]]);
const loop = plot('A3L1R C3P0 C6m1 F6m0 F3m1 C1TR');
const beam = shine(loop);
assert.equal(beam.complete, true);
assert.ok(beam.rays.length < 30);
assert.equal(beam.masks[cell('F6')], 1);
const dark = plot('A4L1R C4P1 C6D G4TR');
assert.equal(shine(dark).complete, false);
assert.equal(shine(dark, '0').complete, true);
assert.equal(shine(dark, '2'), null);
assert.equal(shine(dark, ''), null);
assert.equal(turn(dark, '1', cell('A4')), null);

// Independent shortest path over actions, including four-position wheels.
function shortest(plan, initial) {
  const queue = [[initial, 0]];
  const visited = new Set([initial]);
  for (const [state, moves] of queue) {
    if (shine(plan, state, false).complete) return moves;
    for (const knob of plan.knobs) {
      const next = turn(plan, state, knob);
      if (visited.has(next)) continue;
      visited.add(next);
      queue.push([next, moves + 1]);
    }
  }
  return null;
}
let cases = 0;
for (const level of lanterns) {
  const board = boardFor(level.text);
  assert.ok(board, level.title[1]);
  const { plan, par } = board;
  assert.equal(par, shortest(plan, plan.start));
  const game = lighting(board);
  assert.equal(game.rotate(-1), false);
  assert.equal(game.rotate(plan.lamps[0]), false);
  assert.equal(game.seek(1), false);
  for (let i = 0; i < par; i++) {
    assert.equal(game.report.complete, false);
    assert.equal(game.route().length, par - i);
    assert.ok(game.rotate(game.hint()));
    assert.equal(restoreLights(game.code, board).state, game.state);
    cases++;
  }
  assert.equal(game.report.stars, 3);
  assert.equal(game.hint(), null);
  assert.equal(game.rotate(plan.knobs[0]), false);
  const code = game.code;
  assert.equal(restoreLights(code + location(plan.knobs[0])), null);
  assert.equal(restoreLights(code).report.complete, true);
  assert.ok(game.seek(0));
  assert.equal(game.state, plan.start);
  assert.ok(game.seek(par));
  assert.equal(game.code, code);
  assert.ok(game.seek(0));
  assert.ok(game.rotate(plan.knobs.at(-1)));
  assert.equal(game.moves.length, 1);
  assert.equal(game.route().length, shortest(plan, game.state));
}
for (const code of ['STL1/Q/AA', 'STL1//', 'STL1/' + lanterns[0].text + '/A', 1, {}, null]) {
  assert.equal(restoreLights(code), null);
}
console.log(lanterns.length, 'lighting plots solved,', cases, 'optimal turns replayed');

const { blueprint, stamp } = await import('../public/journey/troupe/blueprint.js');
const desk = blueprint();
assert.equal(desk.evaluate().problem, 'lamps');
assert.ok(desk.place(cell('A5'), { type: 'lamp', angle: 1, mask: 1 }));
assert.equal(desk.evaluate().problem, 'windows');
assert.ok(desk.place(cell('E1'), { type: 'window', mask: 1 }));
assert.equal(desk.evaluate().problem, 'knobs');
assert.ok(desk.place(cell('E5'), { type: 'mirror', angle: 0 }));
assert.equal(desk.evaluate().problem, 'solved');
assert.ok(desk.place(cell('E5'), { type: 'mirror', angle: 1 }));
const checked = desk.evaluate();
assert.equal(checked.board.par, 1);
assert.equal(checked.board.wins.length, 1);
assert.ok(restoreLights(checked.code));
assert.ok(desk.swap(cell('E5'), cell('D5')));
assert.equal(desk.evaluate().problem, 'impossible');
assert.equal(desk.at('D5').type, 'mirror');
assert.ok(desk.undo());
assert.equal(desk.evaluate().code, checked.code);
assert.ok(desk.redo());
assert.ok(desk.undo());
assert.ok(desk.place(cell('E5'), { type: 'empty' }));
assert.equal(desk.canRedo, false);
assert.equal(desk.at('E5'), null);
assert.equal(desk.replace('A1M1 A1M1'), false);
assert.equal(stamp(3, { type: 'gel', mask: 5 }), null);
assert.equal(stamp(3, { type: 'gel', mask: 5, locked: true }), 'D1fM');
assert.equal(stamp(3, { type: 'lamp', mask: 7, angle: 6 }), null);
assert.equal(blueprint('Z0X'), null);
for (const level of lanterns) {
  const editor = blueprint(level.text);
  const copy = editor.evaluate();
  assert.equal(copy.board.par, boardFor(level.text).par);
  assert.equal(restoreLights(copy.code).code, copy.code);
}
