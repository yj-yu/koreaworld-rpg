import assert from 'node:assert/strict';
import {
  loomSpec, shuttleStart, weaveRow, inspectPick, throwShuttle, reweave,
  traceWeave, loomHint, options,
} from '../public/journey/troupe/loom.js';
import { weaveOrders } from '../public/journey/troupe/weave-orders.js';
import { loomRegister, sampler, readSampler, loomSession } from '../public/journey/troupe/loom-register.js';
import { clothOrders } from '../public/journey/troupe/cloth-orders.js';
import { templateSolution } from '../public/journey/troupe/patchwork.js';
import { stitchCode } from '../public/journey/troupe/cloth-book.js';
import { methods, showTextile, textiles, textileHonours, orderAt } from '../public/journey/troupe/textile-tour.js';
import { advance, departure, preview, ticket, resumeTour } from '../public/journey/troupe/circuit.js';
import { lookup, connections } from '../public/journey/troupe/venues.js';

const first = weaveOrders[0].spec;
for (const patch of [
  { shafts: '131313' }, { pedals: [0,1] }, { pedals: [1,1] }, { pedals: [1,3] },
  { rows: ['......'] }, { rows: ['....', '......'] }, { warp: 'rwg' }, { yarn: 'rr' },
  { float: 0 }, { reverse: 1 }, { changes: 4 }, { yarn: 'wwww!' },
]) assert.equal(loomSpec({ ...first, ...patch }), null);

const initial = shuttleStart(first);
const row = throwShuttle(first, initial, 0, 'w');
assert.equal(row.picks[0].front, 'bwbwbw');
assert.equal(row.picks[0].back, 'bwbwbw');
assert.equal(initial.stock.w, 4);
assert.equal(row.stock.w, 3);
assert.equal(inspectPick(first, row, 0, 'w').error, 'loose');
assert.equal(inspectPick(first, row, 1, 'r').error, 'empty');
assert.equal(inspectPick(first, row, 2, 'r').error, 'unknown');
assert.equal(inspectPick(first, initial, 1, 'w').error, 'colour');
assert.equal(traceWeave(first, initial, 1).limited, true);
assert.equal(traceWeave(first, initial, 0), null);
assert.equal(reweave(first, '0w1'), null);
assert.equal(reweave(first, '0w0w'), null);
assert.equal(reweave(first, '0w1w0w1w0w'), null);
const inv = weaveOrders[3].spec;
assert.deepEqual(weaveRow(inv, 0, 'w', true), weaveRow(inv, 1, 'w', false));

let data = null;
const storage = {
  getItem() { return data; },
  setItem(key, text) {
    assert.equal(key, 'koop.shadow.looms.v1');
    data = text;
  },
};
const book = loomRegister(storage);
const complete = [];
let alternatives = 0, dead = 0, rows = 0;
for (const [index, { town, spec }] of weaveOrders.entries()) {
  assert.equal(clothOrders[index].town, town);
  assert.equal(orderAt(town), index);
  assert.ok(lookup.has(town));
  const start = shuttleStart(spec);
  const optimum = traceWeave(spec, start);
  assert.ok(optimum.result);
  assert.ok(!optimum.limited);
  let count = 0, changes = Infinity;
  // Enumerate the tree without memoisation. Verify that histories with
  // the same residual thread state still count as separate constructions.
  function visit(state) {
    if (state.complete) {
      count++;
      changes = Math.min(changes, state.swaps);
      return;
    }
    const choices = options(spec, state);
    if (!choices.length) {
      if (dead < 80) {
        const result = loomHint(spec, state);
        assert.equal(result.type, 'back');
        assert.ok(traceWeave(spec, reweave(spec, result.code)).result);
      }
      dead++;
    }
    for (const option of choices) visit(option);
  }
  visit(start);
  assert.equal(count, optimum.result.count);
  assert.equal(changes, optimum.result.swaps);
  alternatives += count;
  const work = loomSession(book, index);
  while (!work.state.complete) {
    const hint = loomHint(spec, work.state);
    assert.equal(hint.type, 'pick');
    assert.ok(work.weave(work.state.code + hint.pedal + hint.dye));
    assert.deepEqual(readSampler(work.code).state, work.state);
    rows++;
  }
  assert.equal(work.state.swaps, changes);
  assert.equal(loomHint(spec, work.state), null);
  assert.equal(book.finished(index), work.code);
  const final = work.code;
  assert.ok(work.undo());
  assert.equal(book.finished(index), final);
  assert.ok(work.redo());
  assert.equal(work.code, final);
  assert.ok(work.weave(''));
  assert.equal(book.finished(index), final);
  assert.ok(!work.weave('bogus'));
  assert.ok(work.undo());
  const quilt = stitchCode(index, templateSolution(clothOrders[index].pattern).rows);
  complete.push([final, quilt]);
  const local = departure(town, 1);
  for (const { id } of methods) {
    const action = showTextile(id, final, quilt);
    const result = advance(local, action);
    assert.ok(result);
    assert.equal(result.day, 2);
    assert.equal(textiles(result).length, 1);
    assert.ok(result.guests > 0 && result.guests <= lookup.get(town).seats);
    assert.deepEqual(resumeTour(ticket(result)), result);
    assert.equal(advance(result, action), null);
    assert.equal(advance(result, showTextile('market', null, quilt)), null);
    assert.equal(advance(local, action + '~'), null);
  }
  assert.ok(advance(local, showTextile('lesson', final, null)));
  assert.ok(advance(local, showTextile('market', null, quilt)));
  assert.equal(advance(local, showTextile('parade', final, null)), null);
  assert.equal(advance(local, showTextile('lesson', sampler(index, ''), null)), null);
  assert.equal(advance(local, showTextile('market', null, stitchCode(index, []))), null);
}
assert.ok(dead > 0);
assert.equal(book.total, lookup.size);
const copy = loomRegister(storage);
assert.equal(copy.total, book.total);
book.remember(sampler(0, ''));
const before = data;
copy.remember(sampler(1, ''));
assert.equal(copy.locked, true);
assert.equal(data, before);
for (const bad of [null, 'STW1.0.0x', 'STW1.0.0wX', 'STW1.g.0w', {}, 'a'.repeat(40)]) {
  assert.equal(readSampler(bad), null);
  assert.equal(book.remember(bad), false);
}
for (const bad of ['{', 'null', '{"current":[],"completed":["STW1.0."]}', ' '.repeat(1801)]) {
  data = bad;
  const invalid = loomRegister(storage);
  assert.equal(invalid.locked, true);
  invalid.remember(sampler(0, ''));
  assert.equal(data, bad);
}

let tour = departure('bridge', 4);
assert.equal(preview(tour, showTextile('lesson', ...complete[1])).error, 'wrongTown');
assert.equal(preview({ ...tour, wear: 9 }, showTextile('parade', ...complete[0])).error, 'wear');
for (const [i, type] of ['lesson', 'market', 'parade'].entries()) {
  if (i) {
    const next = connections(tour.at).find(e => !tour.visits.includes(e.to));
    tour = advance(tour, 'go:' + next.to);
  }
  tour = advance(tour, showTextile(type, ...complete[orderAt(tour.at)]));
  assert.equal(textiles(tour).at(-1).mix, i > 0);
}
assert.equal(textileHonours(tour)[0].value, 3);
assert.deepEqual(resumeTour(ticket(tour)), tour);
console.log('Weaving', rows, 'rows,', alternatives, 'complete fabrics,', dead, 'dead ends and all textile events passed');
