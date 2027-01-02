import assert from 'node:assert/strict';
import { site } from '../public/journey/kiln/excavation/sites.js';
import { session } from '../public/journey/kiln/excavation/rim.js';
import { fragments, solutions } from '../public/journey/kiln/excavation/joins.js';
import {
  arrangement, catalogue, inventory, plan, themes, relation, encodeExhibit, decodeExhibit,
} from '../public/journey/kiln/excavation/curation.js';

function restore({ index, depth }, variant = 0) {
  const puzzle = fragments(site(index, variant), depth);
  const game = session(puzzle);
  const layout = solutions(puzzle)[0];
  for (let i = 1; i < puzzle.size; i++) assert.ok(game.act(i, layout[i]));
  assert.ok(game.status.complete);
  return game;
}
const items = inventory(catalogue.map(item => restore(item)));
assert.equal(items.length, 13);
assert.equal(new Set(items.map(x => x.id)).size, 13);
for (const item of items) assert.equal(item.marks.length, item.size);
assert.equal(inventory([restore(items[0], 1)])[0].game, undefined);
assert.deepEqual(relation(items[1], items[2], 2).bonuses, [4, 2]);
assert.deepEqual(relation(items[2], items[1], 2).bonuses, [0, 2]);
assert.deepEqual(relation(items[0], items[1], 0).bonuses, [2, 2]);
assert.deepEqual(relation(items[2], items[3], 1).bonuses, [3, 0]);
assert.equal(plan([], 0), null);
assert.equal(plan(items, 0), null);
assert.equal(plan([items[0], items[0]], 1), null);
assert.equal(plan(items.slice(0, 3), 3), null);
assert.equal(plan(items.slice(0, 3), 0, [3]), null);
assert.equal(encodeExhibit(inventory([]).slice(0, 1), 1), null);

function* permutations(available) {
  if (!available.length) yield [];
  for (const item of available) {
    for (const rest of permutations(available.filter(other => item !== other))) yield [item, ...rest];
  }
}

for (const theme of themes.keys()) {
  for (let start = 0; start < items.length; start++) {
    const group = items.concat(items).slice(start, start + 6);
    const code = encodeExhibit(group, theme);
    const visit = decodeExhibit(code);
    assert.equal(visit.theme, theme);
    assert.deepEqual(visit.items.map(x => x.game.code), group.map(x => x.game.code));
    assert.equal(encodeExhibit(visit.items, theme), code);
    assert.equal(decodeExhibit(code + '|'), null);
    for (const pins of [[], [1, 3], [0, 1, 2, 3, 4, 5]]) {
      const actual = plan(group, theme, pins);
      const scores = [];
      for (const order of permutations(group)) {
        if (pins.some(i => order[i] !== group[i])) continue;
        const points = order.slice(1).reduce((sum, item, i) => sum + relation(order[i], item, theme).points, 0);
        scores.push(points);
      }
      assert.equal(actual.peak, Math.max(...scores));
      assert.equal(actual.count, scores.filter(score => score === actual.peak).length);
      const rack = arrangement();
      for (const entry of group) assert.ok(rack.add(entry));
      for (const i of pins) assert.ok(rack.pin(i));
      for (let i = 0; i < group.length; i++) {
        const next = plan(rack.items, theme, pins);
        if (!next.hint) break;
        assert.ok(rack.swap(...next.hint));
      }
      assert.equal(plan(rack.items, theme).points, actual.peak);
      for (const i of pins) assert.equal(rack.items[i], group[i]);
    }
  }
}
const first = items[0].game.code;
for (const code of [null, 'KEG1|0', 'KEG1|0|KER1/0/0/0/', 'KEG1|0|' + restore(items[0], 1).code,
  'KEG1|2|' + first + '|' + first, 'KEG1|00|' + first, 'KEG1|9|' + first, 'x'.repeat(1921)]) {
  assert.equal(decodeExhibit(code), null);
}
const rack = arrangement();
for (const item of items.slice(0, 6)) assert.ok(rack.add(item));
assert.equal(rack.add(items[6]), false);
assert.equal(rack.reorder([0, 1, 2, 3, 4, 4]), false);
assert.ok(rack.pin(2));
assert.equal(rack.remove(0), false);
assert.equal(rack.swap(1, 2), false);
assert.ok(rack.remove(4));
assert.ok(rack.undo());
assert.ok(rack.redo());
assert.ok(rack.undo());
assert.ok(rack.swap(3, 5));
assert.equal(rack.canRedo, false);
assert.ok(rack.clear());
assert.deepEqual(rack.pinned, []);
assert.ok(rack.undo());
assert.deepEqual(rack.pinned, [2]);
for (let i = 0; i < 80; i++) assert.ok(rack.pin(1));
let steps = 0;
while (rack.undo()) steps++;
assert.equal(steps, 63);
console.log('13 restorations, 117 constrained exhibitions, guest replay and history passed');
