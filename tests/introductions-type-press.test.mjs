import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph, fingerprint } from '../public/god/introductions/city-chain.js';
import { investigation, mistakes } from '../public/god/introductions/hangul.js';
import {
  guestPress, inspectType, printType, readType, typesetter, typeTray,
} from '../public/god/introductions/type-press.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/npc/' + key + '.json', import.meta.url)));
const graph = cityGraph(data('seoul-citizens').citizens, data('routines').rel);
const tray = typeTray(graph, 0, 4);

function publish(t, draft) {
  const { entries, fault, valid, target } = draft.view();
  assert.ok(valid);
  const code = printType(t, entries, fault >= 0);
  assert.match(code, /^TYPE1-[a-z0-9.]+-[a-z0-9]+$/);
  const puzzle = readType(graph, code);
  const book = investigation(puzzle);
  const answer = t.rows[target];
  const errors = mistakes(answer, puzzle.clues);
  assert.equal(errors.length, Number(fault >= 0));
  for (const id of answer.ids.slice(1)) assert.ok(book.step(id));
  if (errors.length) assert.ok(book.flag(errors[0]));
  assert.ok(book.submit());
  assert.equal(book.view().result, 'solved');
  return code;
}

test('selecting the last route produces playable codes across Seoul at each length', () => {
  const unique = new Set();
  for (const length of [3, 4, 5, 6]) {
    const districts = new Set();
    for (const person of graph.people) {
      if (districts.has(person.district)) continue;
      const t = typeTray(graph, person.id, length);
      if (!t) continue;
      const draft = typesetter(t);
      assert.ok(draft.choose(t.rows.length - 1));
      assert.ok(draft.complete());
      unique.add(publish(t, draft));
      districts.add(person.district);
    }
    assert.equal(districts.size, 25);
  }
  assert.equal(unique.size, 100);
});

test('every forgeable column preserves author choices and every remaining proof is necessary', () => {
  let printed = 0;
  for (const [column, { values }] of tray.columns.entries()) {
    const draft = typesetter(tray);
    const value = (draft.truth(column) + 1) % values.length;
    assert.ok(draft.set(column, value));
    const before = draft.view();
    if (!draft.complete()) {
      assert.deepEqual(draft.view(), before);
      continue;
    }
    const { entries, fault, perfect } = draft.view();
    assert.deepEqual(perfect, []);
    assert.equal(fault, column);
    assert.equal(new Map(entries).get(column), value);
    for (const [i] of entries) {
      if (i !== column) assert.equal(inspectType(tray, entries.filter(([j]) => j !== i), true).valid, false);
    }
    publish(tray, draft);
    printed++;
  }
  assert.ok(printed > 0);
});

test('moving a forgery repairs the first plate, undo also restores the selected route', () => {
  const draft = typesetter(tray);
  const wrong = i => draft.truth(i) ? 0 : 1;
  assert.ok(draft.set(0, wrong(0)));
  assert.ok(draft.set(1, wrong(1)));
  assert.equal(draft.view().fault, 1);
  assert.equal(new Map(draft.view().entries).get(0), draft.truth(0));
  assert.ok(draft.undo());
  assert.equal(draft.view().fault, 0);
  assert.ok(draft.redo());
  assert.ok(draft.choose(1));
  assert.deepEqual(draft.view().entries, []);
  assert.ok(draft.undo());
  assert.equal(draft.view().target, 0);
  assert.equal(draft.view().fault, 1);
  assert.ok(draft.set(1, -1));
  assert.equal(draft.redo(), false);
  assert.equal(draft.set(1, NaN), false);
  assert.equal(draft.choose(-1), false);
});

test('a fresh checksum does not validate ambiguous, duplicate, reordered or out-of-bounds type', () => {
  const draft = typesetter(tray);
  assert.ok(draft.complete());
  const code = publish(tray, draft);
  const raw = entries => {
    const body = [0,4,tray.stamp,0,...entries].map(n => n.toString(36)).join('.');
    return 'TYPE1-' + body + '-' + fingerprint(body).toString(36);
  };
  for (const bad of [null, 0, {}, '', code + '0', code + '\n', code.repeat(100), raw([]),
    raw([0,0,0,0]), raw([1,0,0,0]), raw([0,999]), raw([1]), raw([99,1])]) {
    assert.equal(readType(graph, bad), null);
  }
  const changed = structuredClone(graph);
  changed.people[tray.rows[0].ids[1]].name = '다른이';
  assert.equal(readType(changed, code), null);
  assert.equal(printType(tray, [], false), null);
  assert.equal(typeTray(graph, 0, 1000), null);
  assert.equal(typeTray(graph, -1, 3), null);
});

test('duplicates resume progress even on a full shelf and fresh imports cannot evict it', () => {
  const shelf = guestPress(1);
  const draft = typesetter(tray);
  draft.complete();
  const code = publish(tray, draft);
  const file = shelf.open(graph, code);
  const next = file.book.tip().next;
  file.book.step(next);
  draft.choose(1);
  draft.complete();
  const second = publish(tray, draft);
  assert.ok(shelf.full());
  assert.equal(shelf.open(graph, second), null);
  assert.equal(shelf.open(graph, code), file);
  assert.deepEqual(file.book.view().path, [0, next]);
  assert.ok(shelf.remove(code));
  assert.equal(shelf.open(graph, 'TYPE1-bad'), null);
  assert.ok(shelf.open(graph, second));
  assert.equal(shelf.list().length, 1);
});
