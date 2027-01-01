import assert from 'node:assert/strict';
import { createTourCore } from '../public/journey/tour-core.js';

const route = {
  id: 'district:link:강원 영월군 ↔ 충북 단양군',
  city: '영월군 ↔ 단양군',
  boundary: { type: 'province-boundary', hubs: ['출발', '중간'] },
  stops: [
    { name: '출발', x: 0, z: 0 },
    { name: '중간', x: 500, z: 0 },
    { name: '끝', x: 1000, z: 0 },
  ],
};
const local = 'district:link:강원 영월군 ↔ 강원 평창군';
const saved = { tour: { done: { [local]: 1 } } };
const tour = createTourCore([], saved);
assert.equal(tour.startIfIdle(route.id, route), route);
assert.equal(tour.step(0, 0, 10).n, 1);

// A closure is surfaced from the same step poll, with a deterministic edge key.
tour.reverseAtHub(route.id);
const blocked = tour.closeSegment(route.id, '0:2');
assert.equal(blocked.edge, '0:2');
const poll = tour.step(1000, 0, 20);
assert.equal(poll.blocked, true);
assert.deepEqual(poll.choices, ['continue', 'reverse']);
assert.equal(poll.from, '출발');
assert.equal(poll.to, '끝');

// Choosing the continuing detour clears only this segment and keeps the save.
assert.equal(tour.chooseDetour(route.id, '0:2', 'continue').stop.name, '끝');
assert.equal(tour.step(1000, 0, 30).done, false);
tour.stop();

// Direction and the missing section survive a save/return cycle.
const resumed = createTourCore([], saved);
assert.deepEqual(resumed.progress(route.id), ['출발', '끝']);
assert.equal(resumed.startIfIdle(route.id, route), route);
assert.equal(resumed.next().stop.name, '중간');
assert.equal(resumed.active.direction, -1);
assert.equal(resumed.step(500, 0, 40).done, true);
assert.equal(saved.tour.done[route.id], 40);
assert.equal(resumed.step(500, 0, 50), null);
console.log('Verified closed boundary detour, reverse resume, and completion merge');
