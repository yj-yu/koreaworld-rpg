import assert from 'node:assert/strict';
import {
  blankPaper, activeCells, creases, foldPaper, through, reflectDie, cutPaper,
  paperPlan, paperAction, startPaper, dies, edgeLimit,
} from '../public/journey/troupe/paper.js';
import { orders } from '../public/journey/troupe/paper-orders.js';
import { paperHint, outlines } from '../public/journey/troupe/paper-search.js';
import {
  printShop, paperDesk, stencilCode, readStencil, stencilOf,
} from '../public/journey/troupe/stencils.js';
import { director } from '../public/journey/troupe/edit.js';
import { encode, decode, opening } from '../public/journey/troupe/score.js';

const flat = blankPaper(4, 3);
assert.equal(blankPaper(0, 3), null);
assert.equal(blankPaper(10, 3), null);
assert.equal(edgeLimit(flat, 'L'), 2);
assert.equal(foldPaper(flat, 'T', 2), null);
assert.equal(foldPaper(flat, 'L', 0), null);
assert.equal(foldPaper(flat, 'L', 1.5), null);
assert.equal(foldPaper(flat, 'Z', 1), null);
assert.equal(through(flat, -1, 0), null);
assert.equal(through(flat, 0, -1), null);
assert.equal(through(flat, 0, 2), null);
assert.equal(through(flat, 0, 0).length, 1);
const half = foldPaper(flat, 'L', 2);
assert.deepEqual(half.stacks[2].map(l => l.cell), [2, 1]);
assert.deepEqual(half.stacks[3].map(l => l.cell), [3, 0]);
const quarter = foldPaper(half, 'T', 1);
assert.deepEqual(quarter.stacks[6].map(l => l.cell), [6, 5, 1, 2]);
assert.deepEqual(through(quarter, 6, 2).map(l => l.cell), [2, 1]);
const blank = '.'.repeat(12);
assert.equal(cutPaper(quarter, blank, 6, 'a', 0), '.ec..ba.....');
assert.equal(cutPaper(quarter, blank, 6, 'a', 2), '.ec.........');
assert.equal(cutPaper(quarter, '.e..........', 6, 'a', 2), null);
assert.equal(cutPaper(quarter, blank, 6, 'k', 1), null);
assert.equal(cutPaper(quarter, blank, 1, 'd', 1), null);
assert.equal(flat.stacks[1].length, 1);
assert.equal(half.stacks[2].length, 2);

let checked = 0;
function verify(sheet, left) {
  const active = activeCells(sheet);
  assert.equal(active.length, (sheet.right - sheet.left) * (sheet.bottom - sheet.top));
  const all = active.flatMap(cell => sheet.stacks[cell]);
  assert.deepEqual(all.map(layer => layer.cell).sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => i));
  for (const layer of all) {
    for (const [die] of dies) assert.equal(reflectDie(reflectDie(die, layer), layer), die);
  }
  checked++;
  if (left) for (const move of creases(sheet)) verify(foldPaper(sheet, move.edge, move.size), left - 1);
}
verify(blankPaper(5, 4), 3);
assert(checked > 100);
assert.equal(paperPlan(2, 2, 'o...', 1, 1, [0, 0]), null);
assert.equal(paperPlan(2, 2, '....', 1, 1), null);
assert.equal(paperPlan(2, 2, 'F...', 1, 1), null);
assert.equal(paperPlan(2, 2, 'o...', 9, 1), null);

let count = 0;
const samples = [];
for (const [i, order] of orders.entries()) {
  const desk = paperDesk(i);
  assert.equal(stencilOf(desk.code), null);
  const { plan } = order;
  const proof = paperHint(plan, desk.state);
  assert.equal(proof.type, 'hint', order.title[1]);
  for (let step = 0; step < plan.folds * 2 + plan.punches && !desk.state.report.complete; step++) {
    const response = paperHint(plan, desk.state, 380);
    assert.equal(response.type, 'hint', order.title[1]);
    assert(desk.play(response.steps[0]));
    assert.equal(desk.state.report.wrong, 0);
    const record = readStencil(desk.code);
    assert.equal(record.frames.at(-1).pattern, desk.state.pattern);
    count++;
  }
  assert(desk.state.report.complete, order.title[1]);
  assert.equal(stencilOf(desk.code).index, i);
  assert.equal(stencilOf(desk.code + '.U'), null);
  assert.equal(stencilOf(desk.code + '.'), null);
  assert.equal(stencilOf(desk.code.replace('STF1', 'STF0')), null);
  assert.equal(paperHint(plan, desk.state).type, 'done');
  assert.equal(desk.play({ kind: 'open' }), false);
  samples.push(desk.code);
  assert(desk.seek(0));
  assert.equal(desk.state.pattern, '.'.repeat(plan.target.length));
  assert(desk.seek(desk.length - 1));
  assert.equal(desk.code, samples.at(-1));
}
const one = orders[0].plan;
const start = startPaper(one);
assert.equal(paperAction(one, start, { kind: 'open' }), null);
assert.equal(paperHint(one, start, 0).type, 'limit');
const spoiled = paperAction(one, start, { kind: 'cut', cell: 0, die: 'd', depth: 0 });
assert.equal(paperHint(one, spoiled).type, 'spoiled');
assert.equal(outlines(one, start.pattern, one.sheet).length, 2);
const insufficient = paperAction(one, start, { kind: 'cut', cell: 4, die: 'o', depth: 0 });
assert.equal(paperHint(one, insufficient).type, 'stuck');
assert.equal(stencilCode(0, start), 'STF1.0');
assert.equal(readStencil('STF1.00'), null);
assert.equal(readStencil('STF1.0.U'), null);
assert.equal(readStencil('STF1.0.L3'), null);
assert.equal(readStencil('STF1.0.o199'), null);
const opened = readStencil('STF1.0.L1.U');
assert.equal(opened.frames.at(-1).sheets.length, 1);
assert.equal(opened.frames.at(-1).folded, 1);

const doc = director();
const initial = encode(opening());
assert.equal(doc.code, initial);
assert.equal(doc.lightScreen('STF1.0'), false);
assert(doc.lightScreen(samples[0]));
assert(doc.code.startsWith('STD3/'));
assert.equal(decode(doc.code).screen, samples[0]);
assert.equal(decode(doc.code.replace(samples[0], 'STF1.0')), null);
assert.equal(decode(doc.code.replace('STD3', 'STD2')), null);
assert(doc.undo());
assert.equal(doc.code, initial);
assert(doc.redo());
assert(doc.lightScreen(null));
assert.equal(doc.code, initial);

let raw = null;
const storage = { getItem() { return raw; }, setItem(_, value) { raw = value; } };
const store = printShop(storage);
const older = printShop(storage);
assert.equal(store.load('STF1.x'), null);
for (const code of samples) assert(store.load(code));
assert.equal(printShop(storage).count, orders.length);
older.load(samples[0]);
assert(older.locked);
assert(store.open(0).seek(0));
store.save(0);
assert.equal(printShop(storage).open(0).cursor, 0);
assert.equal(printShop(storage).best(0), samples[0]);
raw += '|ASTF1.0';
assert(printShop(storage).locked);
assert.equal(printShop(storage).count, 0);
assert(printShop(null).locked);
console.log('Paper screens', checked, 'fold paths,', samples.length, 'orders,', count, 'actions');
