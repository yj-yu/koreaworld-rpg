import assert from 'node:assert/strict';
import test from 'node:test';
import { hash } from '../public/nature/kit.js';
import { FULL } from '../public/workshops-kr/cloth/dye.js';
import { setOut } from '../public/workshops-kr/ferment/terrace.js';
import { crewOf } from '../public/workshops-kr/folk/crew.js';
import { createHands, spotOf } from '../public/workshops-kr/live/hands.js';
import { gameDay } from '../public/lib/game-day.js';

const morning = { lunar: { month: 4, date: 1 }, hour: 10, count: 0, weekday: 3 };
const spot = { point: (u, v) => [u, v], y: 0, yaw: 0 };

test('workers and visitors use distinct, uncovered jars in the front row', () => {
  // Include rows with every lid closed and with just one lid off.
  for (const seed of [41283, 1466, 160, 40, 4, 0, 1, 2, 16]) {
    const p = { role: 'terrace', spot, place: {}, state: 'open brine', seed };
    const jars = setOut(seed).filter(j => j.row === 0 && hash(seed, j.i, 675) < .75);
    for (let count = 0; count < 8; count++) {
      const t = { ...morning, count };
      const [staff] = crewOf(p, t);
      const visitor = spotOf(p, t, true);
      assert.equal(!!staff, jars.length > 0);
      assert.equal(!!visitor, jars.length > 1);
      if (staff) assert.ok(jars.some(j => j.u === staff.u && j.v + .62 === staff.v));
      if (visitor) {
        assert.ok(jars.some(j => j.u === visitor.x && j.v + .64 === visitor.z));
        assert.notEqual(visitor.x, staff.u);
      }
      const lunch = { ...t, hour: 12 };
      assert.deepEqual(crewOf(p, lunch), []);
      assert.equal(!!spotOf(p, lunch, false), jars.length > 0);
    }
    p.state = ' brine';
    assert.deepEqual(crewOf(p, morning), []);
    assert.equal(spotOf(p, morning, true), null);
  }
});

function dyeHouse() {
  const p = { role: 'dyevat', spot, place: { name: '나주' }, state: 'dye', x: 0, z: 0, r: 8 };
  const s = spotOf(p, morning, true);
  const st = { mode: 'walk', pos: { ...s, set(x, y, z) { Object.assign(this, { x, y, z }); } } };
  const keys = new Set();
  const saves = [];
  const said = [];
  const game = { st, keys };
  const K = {
    G: () => game, kept: {}, L: v => v, onFoot: () => !st.seat,
    say: (_, slots) => said.push(slots.n), save: () => saves.push(structuredClone(K.kept)),
  };
  const hands = createHands(K);
  function offer() {
    const out = [];
    hands.near([p], s.x, s.z, morning, () => true, out);
    return out[0].run;
  }
  return { K, p, st, keys, saves, said, hands, offer };
}

test('an abandoned dip leaves no saved activity, even after the first instruction', () => {
  const { K, p, st, keys, saves, said, hands, offer } = dyeHouse();
  const start = offer();
  p.state = 'steep';
  start();
  assert.equal(hands.busy, false);
  p.state = 'dye';
  offer()();
  st.seat(1);
  keys.add('KeyW');
  st.seat(1);
  assert.equal(hands.busy, false);
  assert.deepEqual(K.kept, {});
  assert.deepEqual(said, [1]);
  assert.equal(saves.length, 0);
});

test('only the completed dip advances the colour and a long frame still tells the result', () => {
  const { K, st, saves, said, hands, offer } = dyeHouse();
  K.kept['나주'] = { day: gameDay(), dips: FULL };
  offer()();
  st.seat(2);
  hands.stop();
  assert.equal(K.kept['나주'].dips, FULL);
  offer()();
  st.seat(5.1);
  st.seat(.5);
  assert.deepEqual(said, [1, 1, 1]);
  assert.deepEqual(saves, [{ 나주: { day: gameDay(), dips: 1 } }]);
  hands.stop();
  K.kept = structuredClone(saves[0]);
  offer()();
  st.seat(5);
  assert.equal(saves[1]['나주'].dips, 2);
});

test('a different character cannot inherit a dip in progress', () => {
  const { K, st, saves, offer } = dyeHouse();
  offer()();
  st.seat(1);
  K.kept = {};
  st.seat(4);
  assert.deepEqual(K.kept, {});
  assert.deepEqual(saves, []);
});
