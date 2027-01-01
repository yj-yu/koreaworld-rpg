// Two cars that overlap at a node must not both stop for each other (that froze a pair at a Gwanghwamun fork).
import assert from 'node:assert/strict';
import { overlapGo } from '../src/traffic/index.js';

const E = (u, v, L = 40) => ({ u, v, L });
const car = (edge, s, slot = 0, order = 0) => ({ edge, slot, order, motion: [s] });
const pair = (a, b) => [overlapGo(a, b), overlapGo(b, a)];
const one = (r, msg) => assert.equal(r[0] !== r[1], true, msg + ' ' + JSON.stringify(r));

const a1 = E(1, 2), a2 = E(1, 3), a3 = E(4, 2), a4 = E(2, 5), x = E(7, 8);
// diverging edges from one node: the car further along goes, the other waits
let r = pair(car(a1, 3), car(a2, 1)); one(r, 'diverge'); assert.equal(r[0], true);
one(pair(car(a1, 2, 1), car(a2, 2, 0)), 'diverge tie');
// converging edges into one node: the car nearer the end goes
r = pair(car(a1, 38), car(a3, 30)); one(r, 'merge'); assert.equal(r[0], true);
// unrelated edges: exactly one goes
one(pair(car(a1, 5, 0, 1), car(x, 5, 0, 2)), 'unrelated');
// next edge: the car still behind waits, the car ahead goes
r = pair(car(a1, 39), car(a4, 0.5)); assert.deepEqual(r, [false, true]);
// same edge keeps the slot/order rule
one(pair(car(a1, 10, 0, 1), car(a1, 10, 0, 2)), 'same edge');
console.log('traffic-overlap-go ok');
