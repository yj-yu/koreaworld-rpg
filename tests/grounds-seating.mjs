// Exercise complete groups as placed by the game, including the far end
// of a row, a vertical rail, a ramp, a bridge and a separate deck.
import assert from 'node:assert/strict';
import { addCrowd } from '../public/grounds/crowd.js';
import { rowFit } from '../scripts/grounds/row-fit.mjs';

const seat = [0, 4, -40];
const people = [];
addCrowd({ raw(_, pos) { people.push(pos); } }, 0, [seat], [0, 0], false);
assert.equal(people.length, 6);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6);
for (const [i, pos] of people.entries()) {
  const side = pos.filter((_, k) => k % 3 === 0);
  close((Math.min(...side) + Math.max(...side)) / 2, [0, .57, -.58, 1.15, -1.14, 1.72][i]);
  close(Math.max(...side) - Math.min(...side), .46);
  for (let k = 0; k < pos.length; k += 3) {
    assert.ok(pos[k + 1] >= seat[1] + .3 && pos[k + 1] + .34 < seat[1] + 2);
    assert.ok(pos[k + 2] >= seat[2] - .12 && pos[k + 2] <= seat[2] + .28);
  }
}

const deck = (l = -2, r = 2, h = 4) => {
  const a = [l, h, -40.2], b = [r, h, -40.2], c = [r, h, -39.7], d = [l, h, -39.7];
  return [...a, ...b, ...c, ...a, ...c, ...d];
};
const football = { kind: 'football', at: [0, 0, 0] };
const fits = pos => rowFit({ pos }, football)(seat);
assert.ok(fits(deck()));
assert.ok(!fits(deck(-2, 1.90)), 'sixth centre supported but the far shoulder hangs out');
assert.ok(!fits([...deck(-2, 1.69), ...deck(1.75, 2)]), 'slit under the last person');
assert.ok(!fits([...deck(), ...deck(1.63, 1.80, 5.6)]), 'low beam over the end');
assert.ok(fits([...deck(), ...deck(1.63, 1.80, 6.1)]), 'clear bridge');
assert.ok(!fits([...deck(), 1.70, 4, -40.1, 1.70, 4.9, -40.1, 1.70, 4, -39.7]), 'vertical rail');
assert.ok(!rowFit({ pos: deck() }, football)(seat, [[.3, 4, -40.1]]), 'no duplicate group');
assert.ok(rowFit({ pos: deck() }, football)(seat, [[0, 7, -40]]), 'another tier');
assert.ok(rowFit({ pos: deck(16, 20) }, { ...football, kind: 'baseball' })([18, 4, -40]),
  'the last person turns to the mound, not to the outfield');

// A quarter turn puts positive local x towards negative map z. The ramp
// lies just below the end of the lifted stand and needs its headroom.
const pts = [[-40.1, -1.6], [-39.9, -1.6], [-39.9, -1.9], [-40.1, -1.9]];
const ramp = yOff => ({ yOff, ry: Math.PI / 2, plat: [{ pts, slope: [5.9, .2, 1.7, .1, 40] }] });
assert.ok(!rowFit({ pos: deck() }, football, ramp(3))(seat));
assert.ok(rowFit({ pos: deck() }, football, ramp(6))(seat));
console.log('[PASS] grounds-seating');
