import assert from 'node:assert/strict';
import { createCrew } from '../public/caves/crew.js';
import { sideOf } from '../public/caves/lamps.js';
import { planRoute } from '../public/caves/route.js';

const citizens = Array.from({ length: 30 }, (_, i) => ({ uuid: String(i + 1), age: 24 }));
const origin = () => ({ x: 0, y: 0, z: 0 });
function sequence() {
  let i = 0;
  return () => (i++ % 30 + .5) / 30;
}

export function checkCrew(caves) {
  for (const cave of caves) {
    const R = planRoute(cave);
    const excluded = { uuid: 'me' };
    const npc = { life: { n: excluded }, pool: () => [null, excluded, { uuid: 'kid', age: 8 }] };
    const empty = createCrew(R, npc, origin(), {}, true);
    empty.step(.1, 0);
    assert.equal(empty.guests.length, 0);
    assert.equal(createCrew(R, { citizens: [citizens[0], citizens[0]] }, origin(), {}, false).guests.length, 1);
    for (const low of [true, false]) {
      const zero = origin(), scene = {};
      const { step, guests } = createCrew(R, { citizens }, zero, scene, low, sequence());
      assert.equal(guests.length, low ? 3 : 6);
      assert.equal(new Set(guests.map(q => q.id)).size, guests.length);
      for (const q of guests) {
        assert.equal(q.guestScene, scene);
        assert.equal(q.guestLow, low);
        assert.equal(q.npc.uuid, q.id);
      }
      if (cave.party) roundTrip(R, guests, step, zero);
      else {
        for (let i = 0; i < 80; i++) step(.1, 0);
        assert(guests.some(q => q.mode === 'walk'));
      }
      step(.1, R.L);
      for (const q of guests) {
        assert(Number.isFinite(q.x + q.y + q.z + q.yaw));
        assert(Math.hypot(q.x - zero.x - R.x(R.L), q.z - zero.z - R.z(R.L)) < 48);
      }
    }
  }
}

function roundTrip(R, guests, step, zero) {
  const first = guests[0], half = .6 * (guests.length - 1);
  for (let i = 0; i < 100; i++) step(.1, 0);
  assert(guests.every(q => q.mode === 'stand'));
  let s = R.find(first.x, first.z, 14 - half)[0] + half;
  assert(Math.abs(s - 14) < .2);
  const stops = [], { sights } = R.cave;
  let resting = false;
  for (let i = 0; i < R.L * 50; i++) {
    step(.1, s);
    const before = s;
    s = R.find(first.x - zero.x, first.z - zero.z, s - half)[0] + half;
    assert(Math.abs(s - before) < .11);
    assert(guests.every(q => q.mode === first.mode));
    if (!resting && first.mode === 'stand') {
      if (s < 3 + half) break;
      if (s < R.L - half - 3) {
        const f = sights.find(f => Math.abs(f.at - s) < .01);
        assert(f);
        stops.push(f.at);
        for (const [j, q] of guests.entries()) {
          const at = f.at - half + 1.2 * j;
          const [x, z] = R.side(at, j % 2 ? .42 : -.42);
          assert(Math.hypot(q.x - zero.x - x, q.z - zero.z - z) < 1e-8);
          assert.equal(q.yaw, R.yaw(at) + sideOf(f) * Math.PI / 2);
        }
        const { x, y, z } = first;
        zero.x += 4; zero.y -= 2; zero.z += 3;
        step(5, s);
        assert.equal(first.mode, 'stand');
        assert(Math.hypot(first.x - x - 4, first.y - y + 2, first.z - z - 3) < 1e-8);
      }
    }
    resting = first.mode === 'stand';
  }
  assert(s < 3 + half);
  assert.deepEqual(stops, [...sights, ...sights.slice().reverse()].map(f => f.at));
}
