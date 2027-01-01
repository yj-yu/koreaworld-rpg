import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { museumRows, sources } from '../public/journey/museum-directory-core.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { commissions } from '../public/journey/kiln/commissions.js';
import { archive, shelves } from '../public/journey/kiln/journal/archive.js';
import { teaRound, teas } from '../public/journey/kiln/journal/tea.js';
import { lightRound, lights } from '../public/journey/kiln/journal/lights.js';
import { tiles } from '../public/journey/kiln/journal/tiles.js';
import { chapters } from '../public/journey/kiln/journal/pages.js';
import { switchAt } from '../public/journey/kiln/gallery/light.js';
import { work } from '../public/journey/kiln/mural/work.js';
import { etched } from '../public/journey/kiln/mural/tiles.js';
import { chef as cook, inspect as service, wait as idleTurn } from '../public/journey/kiln/stall/kitchen.js';
import { shift as marketDay, change as kitchenMove, records as marketRecords } from '../public/journey/kiln/stall/record.js';

const memory = () => {
  const values = new Map();
  return {
    values, getItem: key => values.get(key) ?? null,
    setItem: (key, text) => values.set(key, text),
  };
};
function venue(i) {
  const row = { x: i, z: i * 3, name: '도예마을' + i };
  return { row, orders: commissions(row), state: { pages: [{}, {}, {}] } };
}

function solveTea(round) {
  const { game, path } = round;
  while (path.length <= game.par) path.push(game.hint(path.at(-1)).move.next);
  round.record = path.slice();
  round.best = game.par;
}
function solveLight(round) {
  const { room } = round;
  while (room.cost[round.mask] > 0) {
    const id = room.guide[round.mask];
    round.mask = switchAt(room, round.mask, id);
    round.done.push(id);
  }
  round.record = round.done.slice();
  round.best = round.done.length;
}

const storage = memory();
const registry = [
  ['tea', teas, teaRound, solveTea],
  ['gallery', lights, lightRound, solveLight],
];
for (let i = 0; i < 20; i++) {
  const book = venue(i);
  const open = shelves(storage);
  assert.equal(chapters(book, open).total, 0);
  for (const [key, codec, create, solve] of registry) {
    const unit = open(book, key, codec);
    assert.equal(open(book, key, codec), unit);
    for (let mode = 0; mode < 3; mode++) {
      unit.data.mode = mode;
      const round = create(book, mode);
      unit.data.slots[mode] = round;
      solve(round);
      assert.equal(unit.commit(), 'saved');
      // Verify every prefix including the empty one, with a pending
      // redo stack and a previously completed personal record.
      for (;;) {
        assert.equal(unit.commit(), 'saved');
        const actual = archive(storage, book, key, codec);
        assert.equal(actual.mode, 'saved');
        assert.deepEqual(codec.encode(actual.data), codec.encode(unit.data));
        const fromDisk = actual.data.slots[mode];
        assert.equal(fromDisk.best, round.best);
        if (key === 'tea') {
          assert.deepEqual(fromDisk.path, round.path);
          assert.deepEqual(fromDisk.redo, round.redo);
          if (round.path.length === 1) break;
          round.redo.push(round.path.pop());
        } else {
          assert.equal(fromDisk.mask, round.mask);
          if (!round.done.length) break;
          const id = round.done.pop();
          round.later.push(id);
          round.mask = switchAt(round.room, round.mask, id);
        }
      }
    }
  }
  const mounted = open(book, 'mural', tiles);
  for (const [i, item] of mounted.data.list.entries()) {
    mounted.data.selected = i;
    const plan = etched(item.motif);
    item.game = work(plan);
    for (let k = 0; k <= plan.start.length && item.game.apply(item.game.explain()); k++);
    assert.equal(item.game.explain().type, 'done');
    item.done = true;
    item.cells = item.game.cells;
    item.game.reset();
    assert.equal(mounted.commit(), 'saved');
  }
  const roundtrip = archive(storage, book, 'mural', tiles);
  assert.equal(roundtrip.mode, 'saved');
  assert.deepEqual(tiles.encode(roundtrip.data), tiles.encode(mounted.data));
  const page = chapters(book, shelves(storage));
  assert.deepEqual(page.stamps, [3, 3, 12]);
  assert.equal(page.total, 18);
  assert.equal(page.medals, 6);
  assert.equal(page.next, undefined);
  assert.equal(page.level, 2);
  for (const p of book.state.pages) p.best = {};
  assert.equal(chapters(book, open).level, 3);
}
assert.equal(storage.values.size, 60);

const book = venue(111);
for (const [key, codec, create, solve] of registry) {
  const db = memory();
  const first = archive(db, book, key, codec);
  const other = archive(db, book, key, codec);
  const round = create(book, 0);
  solve(round);
  first.data.slots[0] = round;
  assert.equal(first.commit(), 'saved');
  other.data.mode = 2;
  assert.equal(other.commit(), 'stale');
  const [[address, raw]] = db.values;
  const valid = JSON.parse(raw);
  function bad(mutate) {
    const copy = JSON.parse(raw);
    mutate(copy);
    return JSON.stringify(copy);
  }
  for (const invalid of [
    '', 'not JSON', 'x'.repeat(24001), 'null', '[]',
    bad(x => x.v++), bad(x => x.extra = []), bad(x => x.stamp = ''),
    bad(x => x.data.mode = -1), bad(x => x.data.slots.push(null)),
    bad(x => x.data.slots[0][2] = ''), bad(x => x.data.slots[0][0] = '?'),
    bad(x => x.data.slots[0][1] = '0'), bad(x => x.data.slots[0][2] = '0'.repeat(513)),
    bad(x => x.data.slots[0][2] = valid.data.slots[0][2].slice(1)),
  ]) {
    db.setItem(address, invalid);
    const attempt = archive(db, book, key, codec);
    assert.equal(attempt.mode, 'protected');
    attempt.data.mode = 1;
    assert.equal(attempt.commit(), 'protected');
    assert.equal(db.getItem(address), invalid);
  }
  assert.equal(archive(undefined, book, key, codec).mode, 'temporary');
  const full = archive({ getItem: () => null, setItem() { throw Error('quota'); } }, book, key, codec);
  full.data.mode = 1;
  assert.equal(full.commit(), 'temporary');
  assert.equal(full.data.mode, 1);
}

const blank = memory();
const drafts = archive(blank, book, 'mural', tiles);
const tile = drafts.data.list[0];
tile.game = work(etched(tile.motif));
const explain = tile.game.explain();
const [cell, v] = explain.forced[0];
tile.game.mark([cell], -v);
assert.equal(drafts.commit(), 'saved');
const again = archive(blank, book, 'mural', tiles);
assert.equal(again.data.list[0].game.explain().type, 'erase');
const [[key, raw]] = blank.values;
const record = JSON.parse(raw);
record.data.list[0][1] = record.data.list[0][0];
blank.setItem(key, JSON.stringify(record));
assert.equal(archive(blank, book, 'mural', tiles).mode, 'protected');
console.log('Studio journal verified 60 archives, all undo depths, damaged saves and wall recovery');

const practice = memory();
const untouched = archive(practice, book, 'gallery', lights);
const mirrors = lightRound(book, 0);
untouched.data.slots[0] = mirrors;
assert.equal(untouched.commit(), 'saved');
assert.equal(practice.values.size, 0);
mirrors.done.push(...Array(514).fill(0));
assert.equal(untouched.commit(), 'long');
assert.equal(untouched.mode, 'long');
assert.equal(practice.values.size, 0);
mirrors.done.length = 0;
assert.equal(untouched.commit(), 'saved');
assert.equal(untouched.mode, 'saved');
assert.equal(practice.values.size, 0);

// The independent kitchen search tries every legal move including idle
// turns, without memoisation. Compare at every branch of a two-person day.

function audit(stoves) {
  const orders = [{ heat: 3, opens: 1, due: 5 }, { heat: 2, opens: 2, due: 5 }];
  const recommend = cook(orders, stoves);
  function search(moves) {
    const frame = service(orders, stoves, moves);
    const advice = recommend(frame.state);
    const score = (misses, delay, turns) => 10000 * misses + 100 * delay + turns;
    if (frame.done) return score(frame.misses, frame.delay, moves.length);
    const results = frame.choices.map(code => search([...moves, code]));
    const best = Math.min(...results);
    assert.equal(results[frame.choices.indexOf(advice.hint)], best);
    assert.equal(score(frame.misses + advice.misses, frame.delay + advice.delay, advice.turn), best);
    return best;
  }
  return search([]);
}
assert.ok(audit(2) <= audit(1));

for (const day of [0, 1, 2]) {
  const local = venue(721);
  const store = memory();
  const kitchen = marketDay(local, day);
  const page = archive(store, local, 'stall', marketRecords);
  page.data.day = day;
  const session = page.data.sessions[day];
  const coach = cook(kitchen.orders, kitchen.capacity);
  const read = () => kitchen.read(session.moves);
  assert.equal(kitchenMove(session, kitchen, idleTurn + 1), false);
  assert.equal(kitchenMove(session, kitchen, 'undo'), false);
  assert.equal(kitchenMove(session, kitchen, 'redo'), false);
  while (!read().done) {
    const next = coach(read().state);
    assert.equal(next.misses, 0);
    assert.ok(kitchenMove(session, kitchen, next.hint));
    assert.ok(session.moves.length <= 40);
  }
  assert.equal(read().misses, 0);
  assert.deepEqual(session.moves, session.best);
  assert.equal(kitchenMove(session, kitchen, idleTurn), false);
  assert.ok(kitchenMove(session, kitchen, 'undo'));
  assert.equal(page.commit(), 'saved');
  const again = archive(store, local, 'stall', marketRecords);
  assert.equal(again.mode, 'saved');
  assert.deepEqual(again.data, page.data);
  const saved = again.data.sessions[day];
  assert.ok(kitchenMove(saved, kitchen, 'redo'));
  assert.deepEqual(saved.moves, saved.best);
  const original = saved.best.slice();
  kitchenMove(saved, kitchen, 'reset');
  assert.deepEqual(saved.best, original);
  assert.equal(saved.redo.length, 0);
  assert.equal(again.commit(), 'saved');
  assert.ok(kitchenMove(session, kitchen, 'redo'));
  assert.equal(page.commit(), 'stale');
  for (const field of ['moves', 'redo', 'best']) {
    const bad = structuredClone(again.data);
    bad.sessions[day][field] = [2];
    assert.throws(() => marketRecords.decode(local, bad));
  }
}
console.log('Market schedule, unpruned reference search and three restored shifts passed');

// Try batch schedules independently of the chef and ticket generator.
// Replaying the winning sequence checks arrival, capacity and deadlines.
function batches(kitchen, queue, moves) {
  const { orders, capacity } = kitchen;
  if (!queue.length) return moves;
  for (const a of queue) {
    const seconds = capacity > 1 && queue.length > 1 ? queue.filter(i => i !== a) : [null];
    for (const b of seconds) {
      const group = b === null ? [a] : [a, b];
      if (group.some((id, i) => orders[id].opens > moves.length + i + 1)) continue;
      const line = moves.concat(group.map(id => 3 * id), group.map(id => 3 * id + 1));
      for (const [i, id] of group.entries()) {
        while (line.length < moves.length + i + orders[id].heat) line.push(idleTurn);
        if (line.length + 1 > orders[id].due) break;
        line.push(3 * id + 2);
      }
      if (line.at(-1) !== 3 * group.at(-1) + 2) continue;
      const answer = batches(kitchen, queue.filter(id => !group.includes(id)), line);
      if (answer) return answer;
    }
  }
  return null;
}

let serviceCount = 0;
for (const [province, , url] of sources) {
  const venues = museumRows(JSON.parse(readFileSync(url)), province, { x: 0, z: 0 }, toWorld);
  for (const row of venues) {
    const book = { row, orders: commissions(row) };
    for (const day of [0, 1, 2]) {
      const kitchen = marketDay(book, day);
      const route = batches(kitchen, kitchen.orders.map((_, i) => i), []);
      assert.ok(route, row.name);
      const result = kitchen.read(route);
      assert.ok(result?.done && result.misses === 0);
      serviceCount++;
    }
  }
}
assert.ok(serviceCount > 0);
console.log('Verified on-time service for', serviceCount, 'market shifts');

import { stories } from '../public/journey/kiln/letters/stories.js';
import { choose, readStory, endingsFrom, mail } from '../public/journey/kiln/letters/routes.js';

function verifyLetters() {
  const row = { x: 110, z: 91, name: '달빛' };
  const book = { row, orders: commissions(row) };
  const raw = new Map();
  const store = { getItem: key => raw.get(key) ?? null, setItem: (key, text) => raw.set(key, text) };
  const record = archive(store, book, 'letters', mail);
  const other = archive(store, book, 'letters', mail);
  let legal = 0;
  for (const [index, story] of stories.entries()) {
    const page = record.data[0][index];
    const possible = new Map();
    for (let n = 0; n < 81; n++) {
      const path = n.toString(3).padStart(4, '0');
      const state = readStory(index, path);
      if (['1', '2'].some(id => path.split(id).length > 3)) {
        assert.equal(state, null);
        continue;
      }
      legal++;
      let trust = 0, detail = 0;
      page.path = '';
      for (const [turn, id] of [...path].entries()) {
        const reply = story.scenes[turn].choices[id];
        trust += reply.trust;
        detail += reply.detail;
        assert.ok(choose(index, page, Number(id)));
      }
      const expected = (trust < 6 ? 0 : 1) + (detail < 6 ? 0 : 2);
      assert.equal(state.ending, expected);
      assert.equal(choose(index, page, 0), false);
      assert.equal(page.path, path);
      for (let len = 0; len <= 4; len++) {
        const prefix = path.slice(0, len);
        if (!possible.has(prefix)) possible.set(prefix, new Set());
        possible.get(prefix).add(expected);
      }
    }
    assert.equal(possible.get('').size, 4);
    assert.ok(page.collection.every(Boolean));
    for (const [prefix, expected] of possible) {
      const hints = endingsFrom(index, prefix);
      assert.deepEqual(new Set(hints.keys()), expected);
      for (const [ending, path] of hints) {
        assert.ok(path.startsWith(prefix));
        assert.equal(readStory(index, path).ending, ending);
      }
    }
  }
  assert.equal(record.commit(), 'saved');
  const restored = archive(store, book, 'letters', mail);
  assert.deepEqual(restored.data, record.data);
  assert.ok(restored.data[1].every(page => page.collection.every(code => code === null)));
  assert.ok(choose(1, other.data[0][1], 1));
  assert.equal(other.commit(), 'stale');
  const [key, value] = [...raw][0];
  for (const invalid of ['222', '9999', '01200', 1020, null]) {
    const data = JSON.parse(value);
    data.data[0][1][0] = invalid;
    const bad = JSON.stringify(data);
    raw.set(key, bad);
    assert.equal(archive(store, book, 'letters', mail).mode, 'protected');
    assert.equal(raw.get(key), bad);
  }
  const forged = mail.encode(record.data);
  forged[0][0][1] = forged[0][0][4];
  assert.throws(() => mail.decode(book, forged));
  console.log('Recipient letters', legal, 'legal paths and', 4 * stories.length, 'endings');
}
verifyLetters();
