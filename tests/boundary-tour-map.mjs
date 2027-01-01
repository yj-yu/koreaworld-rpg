import assert from 'node:assert/strict';
import { createBoundaryTourSession } from '../public/journey/boundary-tour-session.js';
import { boundaryResumeCards } from '../public/journey/boundary-tour-map.js';

const stop = (name, x, z = 0) => ({ name, x, z, kind: 'l', icon: '📍' });
const route = {
  id: 'district:link:강원 A군 ↔ 충북 B군',
  city: '강원 A군 ↔ 충북 B군',
  boundary: { type: 'province-boundary' },
  stops: [stop('서쪽 거점', 0), stop('중간 거점', 500), stop('동쪽 거점', 1000)],
};
const bag = new Map();
const storage = {
  getItem: key => bag.get(key) ?? null,
  setItem: (key, value) => bag.set(key, value),
  removeItem: key => bag.delete(key),
};
const session = createBoundaryTourSession({ routes: [route], storage, key: 'kw15-map' });
let cards = boundaryResumeCards([route], session);
assert.equal(cards[0].action, 'start');
assert.equal(cards[0].completion, 0);
assert.equal(cards[0].labels.progress, '진행 0/3');

assert.ok(session.open(route.id, { hub: '서쪽 거점' }));
session.step(0, 0, 10);
cards = boundaryResumeCards([route], session);
assert.equal(cards[0].action, 'resume');
assert.equal(cards[0].visitedCount, 1);
assert.equal(cards[0].next.name, '중간 거점');
assert.equal(session.core.mapRecord(route.id).resumable, true);

session.close(1, '교량 통행 제한', [{
  id: 'river', label: '강변 우회', stops: [stop('우회 거점', 500, 120)],
}]);
cards = boundaryResumeCards([route], session);
assert.equal(cards[0].pending.reason, '교량 통행 제한');
assert.equal(cards[0].pending.options[0].id, 'river');
session.choose('river');
session.step(500, 120, 20);

const reload = createBoundaryTourSession({ routes: [route], storage, key: 'kw15-map' });
assert.equal(reload.routeRecord(route.id).visited.includes('우회 거점'), true);
cards = boundaryResumeCards([route], reload);
assert.equal(cards[0].action, 'revisit');
assert.deepEqual(cards[0].missing, ['중간 거점', '동쪽 거점']);

assert.equal(reload.revisit(route.id).missing.length, 2);
reload.step(500, 0, 30);
reload.step(1000, 0, 40);
cards = boundaryResumeCards([route], reload);
assert.equal(cards[0].action, 'done');
assert.equal(cards[0].completion, 100);
assert.equal(cards[0].missing.length, 0);

console.log('boundary-tour-map: resume card, closure choice, reload, revisit, and no duplicate completion passed');
