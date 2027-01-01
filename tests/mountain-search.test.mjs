import test from 'node:test';
import assert from 'node:assert/strict';
import { romanizeKo } from '../src/road-name-roman.js';
import { PEAKS } from '../public/mountains/peaks.js';
import { LISTED, onTop } from '../public/mountains/record.js';
import { summitResults } from '../public/mountains/search.js';
import { guideAction, guideRange } from '../public/mountains/summit-guide.js';
import { interruptVisitors } from '../public/lib/visitor.js';

const search = (q, at = { x: 0, z: 0 }) => summitResults(q, romanizeKo,
  r => Math.hypot(r[3] - at.x, r[4] - at.z) / 1000).map(h => h.row);

test('every listed reference can be found under both spellings without a location hint', () => {
  assert.equal(LISTED, 95);
  for (const p of PEAKS) {
    const atPin = r => r[3] === p.x && r[4] === p.z;
    for (const s of [p.mountain, p.top]) {
      for (const q of ['명산 ' + s, 'summit ' + romanizeKo(s)]) {
        const rows = search(q);
        assert(rows.length <= 14);
        assert.equal(rows.some(atPin), p.listed, q);
      }
    }
  }
});

test('disambiguate by mountain first, then distance, without hijacking unscoped names', () => {
  for (const q of ['가야산', 'Gaya', 'summits Gayasan', '명산', null, 'summit ' + 'a'.repeat(70)])
    assert.deepEqual(search(q), []);
  assert.equal(search('SUMMIT Ga-ya-san')[0][0], '가야산 칠불봉');
  assert.equal(search('100대 명산 가야산'.normalize('NFD'))[0][0], '가야산 칠불봉');
  const homonyms = PEAKS.filter(p => p.top === '비로봉');
  for (const p of homonyms) {
    const rows = search('명산 비로봉', p);
    assert.equal(rows.length, homonyms.length);
    assert.deepEqual(rows[0].slice(3, 5), [p.x, p.z]);
  }
});

function fixture() {
  const p = PEAKS.find(p => p.id === 'gaya');
  const pos = { x: p.x, z: p.z, y: 100 };
  const stone = { x: p.x + 90, z: p.z, y: 110 };
  const notes = [], goals = [];
  const phone = { setNav: goal => goals.push(goal) };
  const game = { st: { pos }, phone: async () => phone };
  const kit = { G: () => game, onFoot: () => true, L: s => s, say: (s, args) => notes.push(args) };
  const action = guideAction(kit, p, () => stone);
  return { game, kit, p, pos, stone, notes, goals, phone, action };
}

test('guide follows the current stone, stops inside the climb radius and never grants credit', async () => {
  const { p, pos, stone, notes, goals, action } = fixture();
  assert.equal(onTop(pos, stone), false);
  assert(guideRange(p, stone, pos.x, pos.z));
  await action();
  assert.deepEqual(notes, [{ direction: '동쪽', d: 90 }]);
  assert.deepEqual(goals.map(g => [g.x, g.z]), [[stone.x, stone.z]]);
  pos.x = stone.x - 19;
  await action();
  assert.equal(notes.at(-1).d, 19);
  assert.equal(goals.length, 1);
  Object.assign(pos, stone);
  assert(onTop(pos, stone));
  assert.equal(guideRange(p, stone, pos.x, pos.z), false);
  await action();
  assert.equal(notes.length, 2);
});

test('a late phone load cannot replace a trip, a destination or a changed session', async () => {
  for (const invalidate of [
    f => interruptVisitors(f.game.st),
    f => { f.game.st.tpFrom = {}; },
    f => { f.kit.onFoot = () => false; },
    f => { f.phone.nav = {}; },
    f => { f.phone.trip = {}; },
    f => { f.pos.z += 500; },
  ]) {
    const f = fixture();
    const pending = f.action();
    invalidate(f);
    await pending;
    assert.deepEqual(f.goals, []);
  }
});
