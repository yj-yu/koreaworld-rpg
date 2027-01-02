import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { museumRows, sources } from '../public/journey/museum-directory-core.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { commissions } from '../public/journey/kiln/commissions.js';
import { folder, notebook, revise, verdict } from '../public/journey/kiln/mystery/notes.js';
import { reason, recommend, investigate } from '../public/journey/kiln/mystery/deduce.js';
import { archive } from '../public/journey/kiln/journal/archive.js';

// Check the witnesses by scanning each person's inventory, independently
// of the game's inverse owner lookup.
function confirms(items, { type, a, b }) {
  if (type === 'either') return Number(confirms(items, a)) + Number(confirms(items, b)) === 1;
  const together = items.some(row => row[a[0]] === a[1] && row[b[0]] === b[1]);
  return type === 'pair' ? together : !together;
}

let total = 0, attempts = 0, proofs = 0;
function verify(book, i) {
  const file = folder(book, i);
  const { world, leads, size } = file;
  assert.equal(new Set(world.map(board => board.flat().join(''))).size, size === 3 ? 36 : 576);
  const candidates = world.filter(([colors, signs]) => {
    const items = colors.map((color, id) => [id, color, signs[id]]);
    return leads.every(clue => confirms(items, clue));
  });
  assert.equal(candidates.length, 1);
  const [answer] = candidates;
  assert.ok(leads.some(clue => clue.type === ['pair', 'apart', 'either'][i]) || i === 0);
  const start = notebook.fresh().pages[i];
  assert.equal(verdict(file, start).status, 'missing');
  assert.equal(verdict(file, { ...start, marks: answer }).status, 'open');
  const heard = leads.map((_, id) => id);
  assert.deepEqual(investigate(file, heard).remaining, candidates);
  const wrong = answer.map(row => row.slice());
  [wrong[0][0], wrong[0][1]] = [wrong[0][1], wrong[0][0]];
  assert.equal(verdict(file, { ...start, heard, marks: wrong }).status, 'conflict');
  attempts += world.length;
  total++;
  if (total % 25 !== 0) return;
  let raw = null;
  const store = { getItem: () => raw, setItem: (_, text) => { raw = text; } };
  const visit = () => archive(store, book, 'cases', notebook);
  const slot = visit();
  let page = start;
  for (;;) {
    const id = recommend(file, page.heard);
    if (id === null) break;
    page = revise(file, page, { type: 'hear', value: id });
    assert.equal(revise(file, page, { type: 'hear', value: id }), null);
    slot.data.pages[i] = page;
    slot.commit();
    assert.deepEqual(visit().data.pages[i], page);
  }
  assert.equal(investigate(file, page.heard).remaining.length, 1);
  for (const column of [0, 1]) for (let person = 0; person < size; person++) {
    const { value, proof } = reason(file, page.heard, column, person);
    assert.equal(value, answer[column][person]);
    assert.ok(investigate(file, proof).remaining.every(board => board[column][person] === value));
    for (const id of proof) {
      const subset = proof.filter(n => n !== id);
      assert.ok(investigate(file, subset).remaining.some(board => board[column][person] !== value));
    }
    page = revise(file, page, { type: 'mark', person, column, value });
    proofs++;
  }
  const swap = revise(file, page, { type: 'mark', person: 0, column: 0, value: answer[0][1] });
  assert.deepEqual(swap.marks, wrong);
  assert.equal(revise(file, swap, { type: 'file' }), null);
  const solved = revise(file, page, { type: 'file' });
  assert.ok(solved.closed);
  assert.equal(revise(file, solved, { type: 'mark', person: 0, column: 1, value: -1 }), null);
  slot.data.pages[i] = solved;
  slot.commit();
  assert.deepEqual(visit().data.pages[i], solved);
  assert.deepEqual(revise(file, solved, { type: 'restart' }), start);
  for (const bad of [{ marks: wrong }, { heard: [] }, { heard: [0, 0] }, { marks: [[-1], []] }]) {
    const data = notebook.fresh();
    data.pages[i] = { ...solved, ...bad };
    assert.throws(() => notebook.decode(book, data));
  }
}

for (const [province, , url] of sources) {
  const rows = museumRows(JSON.parse(readFileSync(url)), province, { x: 0, z: 0 }, toWorld);
  for (const row of rows) {
    const book = { row, orders: commissions(row) };
    for (const i of [0, 1, 2]) verify(book, i);
  }
}
console.log('[PASS] Moonware investigations', total, 'cases,', attempts, 'assignments,', proofs, 'essential proofs');

// A proof spanning storage words must not discard a later witness just
// because its index shares a bit position with an earlier statement.
{
  const row = { x: 1, z: 2, name: 'Workshop' };
  const file = folder({ row, orders: commissions(row) }, 0);
  const leads = Array.from({ length: 65 }, (_, i) => ({
    type: 'pair', a: [0, i === 64 ? 1 : 0], b: [1, i === 64 ? 1 : 0],
  }));
  const long = { ...file, leads };
  assert.deepEqual(reason(long, [31, 32, 63, 64], 0, 2), { value: 2, proof: [31, 64] });
  assert.equal(reason(long, [31, 32, 63], 0, 2), null);
}
