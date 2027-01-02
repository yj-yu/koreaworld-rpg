import assert from 'node:assert/strict';
import { createTourCore } from '../public/journey/tour-core.js';

const stop = (name, x) => ({ name, x, z: 0 });
const id = 'district:link:강원 영월군 ↔ 충북 단양군';
const route = { id, stops: ['서쪽', '중간', '동쪽', '북쪽'].map((name, i) => stop(name, i * 300)) };
const saved = { tour: { done: { 'district:link:강원 영월군 ↔ 강원 평창군': 1 } } };
const tour = createTourCore([], saved);

assert.ok(tour.start(id, route));
assert.equal(tour.step(0, 0, 1).done, false);
assert.equal(tour.step(300, 0, 2).done, false);

// The public runtime API accepts the tapped, already visited hub and rejects
// stale/unvisited map taps. Reverse direction is persisted in the active save.
assert.equal(tour.resumeAtHub(id, '없는 거점', -1), null);
assert.equal(tour.resumeAtHub(id, '동쪽', -1), null);
assert.equal(tour.resumeAtHub(id, '중간', -1).stop.name, '북쪽');
assert.equal(tour.active.direction, -1);
assert.equal(tour.saved.active.hub, '중간');

tour.stop();
const restored = createTourCore([], saved);
assert.equal(restored.startIfIdle(id, route), route);
assert.equal(restored.active.direction, -1);
assert.equal(restored.saved.active.hub, '중간');
assert.equal(restored.next().stop.name, '북쪽');

console.log('boundary runtime explicit hub reverse resume passed');
