import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph, fingerprint } from '../public/god/introductions/city-chain.js';
import { calendar, appointments, take, startDay } from '../public/god/introductions/city-calendar.js';
import { cameraCase, cheapestProof, drift, photoRoutes, splitCost } from '../public/god/introductions/photo-clock.js';
import { cameraDistrict, compareProof, photoDesk, proofCode, readProof } from '../public/god/introductions/photo-inquiry.js';

const data = key => JSON.parse(readFileSync(new URL('../public/data/npc/' + key + '.json', import.meta.url)));
const routines = data('routines');
const graph = cityGraph(data('seoul-citizens').citizens, routines.rel, [], calendar(routines));
const districts = [...new Set(graph.people.map(p => p.district))];
const sample = cameraDistrict(graph, districts[0], 5, 1);
const shift = p => p.printed - p.rows[p.answer].log[p.frame].begin;

// Independent bounded enumeration of clue subsets, with no bitmask
// compression or hard-rival ordering from the production solver.
function cheaper(puzzle, limit) {
  const { cards, answer } = puzzle;
  function search(left, first, budget) {
    if (!left.length) return true;
    if (!budget) return false;
    for (let i = first; i < cards.length; i++) {
      const { cost, values } = cards[i];
      if (cost > budget) continue;
      const next = left.filter(n => values[n] === values[answer]);
      if (next.length < left.length && search(next, i + 1, budget - cost)) return true;
    }
    return false;
  }
  return search(puzzle.rows.map((_, i) => i).filter(i => i !== answer), 0, limit - 1);
}

test('225 distinct solutions replay from real public breaks with independently minimal proof costs', () => {
  const keys = new Set();
  for (const length of [3, 4, 5]) {
    for (const district of districts) {
      for (let edition = 0; edition < 3; edition++) {
        const p = cameraDistrict(graph, district, length, edition);
        const target = p.rows[p.answer];
        keys.add(target.key);
        assert.equal(target.log.length, length);
        const start = target.log[0].to;
        assert.equal(graph.people[start].district, district);
        let state = startDay();
        for (const visit of target.log) {
          const move = appointments(graph, target.day, start, state).find(m => m.key === visit.key);
          assert.equal(move.late, 0);
          assert.deepEqual(move, visit);
          state = take(state, move);
        }
        assert.equal(state.walk, target.walk);
        assert.equal(state.left, target.left);
        assert.ok(p.rows.length >= 5);
        const offsets = new Set(p.rows.map(row => p.printed - row.log[p.frame].begin));
        assert.ok(offsets.size > 1);
        for (const n of offsets) assert.ok(drift.includes(n));
        const proof = cheapestProof(p);
        assert.equal(cheaper(p, proof.cost), false);
        const desk = photoDesk(p);
        for (const n of proof.cards) assert.ok(desk.receipt(n));
        assert.deepEqual(desk.view().remaining, [p.answer]);
        assert.ok(desk.adjust(shift(p)));
        assert.equal(desk.view().cost, proof.cost);
        assert.ok(readProof(p, proofCode(p, desk)));
      }
    }
  }
  assert.equal(keys.size, 225);
});

test('a player can follow the guaranteed-elimination ranking without seeing the answer', () => {
  for (const district of districts) {
    const p = cameraDistrict(graph, district, 4, 0);
    const desk = photoDesk(p);
    assert.equal(desk.adjust(shift(p)), false);
    assert.equal(proofCode(p, desk), null);
    while (desk.view().remaining.length > 1) {
      const { available, remaining, cost } = desk.view();
      const best = available[0];
      for (const card of p.cards) {
        assert.ok(splitCost(card, remaining).efficiency <= best.efficiency);
      }
      assert.ok(desk.receipt(best.index));
      assert.equal(desk.receipt(best.index), false);
      assert.equal(desk.view().cost, cost + p.cards[best.index].cost);
      assert.ok(desk.view().remaining.length <= best.worst);
      assert.ok(best.worst < remaining.length);
    }
    const wrong = drift.find(t => t !== shift(p));
    assert.ok(desk.adjust(wrong));
    assert.equal(desk.adjust(wrong), false);
    assert.equal(desk.adjust(1), false);
    assert.ok(desk.adjust(shift(p)));
    const code = proofCode(p, desk);
    assert.deepEqual(readProof(p, code).desk.view(), desk.view());
    assert.equal(compareProof(p, desk, code).cost, 0);
    assert.equal(desk.adjust(shift(p)), false);
  }
});

test('an unresolved route cannot be forced by a duplicate receipt or a new checksum', () => {
  const desk = photoDesk(sample);
  for (const n of cheapestProof(sample).cards) desk.receipt(n);
  desk.adjust(shift(sample));
  const code = proofCode(sample, desk);
  const [prefix, id, answer, opened, offset] = code.split('/');
  function pack(changes) {
    const values = { id, answer, opened, offset, ...changes };
    const raw = Object.values(values).join('/');
    return prefix + '/' + raw + '/' + fingerprint(raw);
  }
  for (const bad of [null, {}, code + '0', code.repeat(25), pack({ answer: '999' }),
    pack({ opened: opened + '.' + opened }), pack({ opened: '999' }), pack({ offset: '9' }),
    pack({ offset: offset + '.' + offset }), pack({ offset: '0' + offset })]) {
    assert.equal(readProof(sample, bad), null);
  }
  const alternative = cameraDistrict(graph, districts[0], 5, 2);
  const other = photoDesk(alternative);
  for (const n of cheapestProof(alternative).cards) other.receipt(n);
  other.adjust(shift(alternative));
  assert.equal(compareProof(sample, desk, proofCode(alternative, other)), null);
  assert.equal(compareProof(sample, photoDesk(sample), code), null);
});

test('unusable cast and identical records have no false solution', () => {
  assert.equal(cameraCase(graph, 0, 3, 4), null);
  assert.deepEqual(photoRoutes(graph, -1, 5), []);
  assert.deepEqual(photoRoutes(graph, 0, 10), []);
  assert.equal(cheapestProof({ rows: [{}, {}], cards: [{ cost: 1, values: [2,2] }], answer: 0 }), null);
  assert.equal(cheapestProof(sample, -1), null);
});
