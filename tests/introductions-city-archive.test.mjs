import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph, challenges, playChain } from '../public/god/introductions/city-chain.js';
import { calendar, dayMissions, dayBook, planDay } from '../public/god/introductions/city-calendar.js';
import { cityCode, occupied, inspectCity, pageSize } from '../public/god/introductions/city-archive.js';
import { decodeBook } from '../public/god/introductions/book-code.js';

const data = name => JSON.parse(readFileSync(new URL('../public/data/npc/' + name + '.json', import.meta.url)));
const people = data('seoul-citizens').citizens;
const routines = data('routines');
const graph = cityGraph(people, routines.rel, [], calendar(routines));
const rows = [3, 4, 5, 6].map(n => challenges(graph, n, n === 3));
rows.push(await dayMissions(graph, 0), await dayMissions(graph, 1));
const library = group => ({ rows: rows[group], books: new Map(), done: new Set() });

function complete(group, index) {
  const mission = rows[group][index];
  if (group < 4) {
    const book = playChain(graph, mission);
    for (let i = 0; i < mission.length; i++) assert.ok(book.step(book.hint().next));
    return book;
  }
  const book = dayBook(graph, mission);
  for (const goal of ['walk', 'tickets', 'time']) {
    book.seek(0);
    for (const move of planDay(graph, mission, undefined, goal).log) assert.ok(book.move(move.key));
  }
  return book;
}

test('transfer all six shelves with undo, redo and past completions', async () => {
  const books = rows.map((_, group) => complete(group, 0));
  const code = await cityCode(graph, books.map((book, group) => {
    book.seek(1);
    return [group, 0, book.save()];
  }));
  assert.match(code, /^CITY1-/);
  await assert.rejects(decodeBook(code));
  const decoded = await decodeBook('BOOK1-' + code.slice(6));
  assert.ok(!JSON.stringify(decoded).includes(people[0].uuid));
  const shelves = rows.map((_, group) => library(group));
  const preview = await inspectCity(graph, code, group => shelves[group]);
  assert.equal(preview.length, 6);
  for (const [group, r] of preview.entries()) {
    const shelf = shelves[group];
    assert.ok(!shelf.books.size && !shelf.done.size);
    assert.ok(r.completed && !r.blocked && r.install());
    assert.equal(r.install(), false);
    assert.ok(shelf.done.has(0));
    const restored = shelf.books.get(0);
    assert.deepEqual(restored.snapshot(), books[group].snapshot());
    if (group >= 4) {
      const sort = b => b.weekRecords().sort((a, b) => a.used - b.used);
      assert.deepEqual(sort(restored), sort(books[group]));
    }
    assert.ok(restored.seek(1 + restored.snapshot().redo));
    assert.ok(group < 4 ? restored.snapshot().status === 'done' : restored.snapshot().done);
  }
});

test('discard the entire preview if any proof, redo or cursor is invalid', async () => {
  for (const group of [0, 4]) {
    const shelf = library(group);
    const valid = complete(group, 0).save();
    const [trail, cursor, proof] = complete(group, 1).save();
    for (const damaged of [
      [trail, cursor + 1, proof], [trail, 1.5, proof], [[...trail, trail[0]], 0, proof],
      [trail, 0, group ? [trail.slice(0, 1)] : trail.slice(0, 1)],
      [[], 0, group ? [] : null], [trail, 0, proof, true],
    ]) {
      const code = await cityCode(graph, [[group, 0, valid], [group, 1, damaged]]);
      await assert.rejects(inspectCity(graph, code, () => shelf));
      assert.equal(shelf.books.size, 0);
    }
  }
});

test('only relevant schedules affect compatibility', async () => {
  const changed = structuredClone(graph);
  changed.people[0].windows[1].push({ start: 690, end: 700 });
  for (const group of [1, 4, 5]) {
    const code = await cityCode(graph, [[group, 0, complete(group, 0).save()]]);
    const result = inspectCity(changed, code, library);
    if (group === 5) await assert.rejects(result);
    else assert.equal((await result).length, 1);
    await assert.rejects(inspectCity({ ...graph, links: [] }, code, library));
    await assert.rejects(inspectCity({ ...graph, rosterKey: graph.rosterKey + 1 }, code, library));
  }
});

test('skip local work even if it starts after preview', async () => {
  const shelf = library(0);
  const entry = [0, 0, complete(0, 0).save()];
  const code = await cityCode(graph, [entry]);
  const book = playChain(graph, shelf.rows[0]);
  shelf.books.set(0, book);
  assert.deepEqual(occupied(shelf), []);
  const [row] = await inspectCity(graph, code, () => shelf);
  assert.ok(!row.blocked);
  book.step(book.hint().next);
  assert.equal(row.install(), false);
  assert.deepEqual(occupied(shelf), [[0, book.save()]]);
  const [again] = await inspectCity(graph, code, () => shelf);
  assert.ok(again.blocked);
  await assert.rejects(inspectCity(graph, await cityCode(graph, [entry, entry]), library));
  await assert.rejects(cityCode(graph, Array(pageSize + 1).fill(entry)));
});

test('cancelling during preview and after preview leaves the shelf unchanged', async () => {
  const shelf = library(0);
  const entries = Array.from({ length: 10 }, (_, i) => [0, i, complete(0, i).save()]);
  const code = await cityCode(graph, entries);
  for (const during of [true, false]) {
    const controller = new AbortController();
    const result = inspectCity(graph, code, () => shelf, {
      signal: controller.signal, pause: () => { if (during) controller.abort(); },
    });
    if (during) await assert.rejects(result, { name: 'AbortError' });
    else {
      const preview = await result;
      controller.abort();
      assert.ok(preview.every(row => !row.install()));
    }
    assert.equal(shelf.books.size, 0);
  }
});
