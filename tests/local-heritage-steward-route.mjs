import assert from 'node:assert/strict';
import { buildAccessibleRoute, scheduleSeason } from '../public/journey/local-heritage/steward-route.js';

const walking = buildAccessibleRoute(['seoul-bukchon', 'suwon-hwaseong', 'jeonju-hyanggyo'], 'seoul-bukchon', '보행');
assert.deepEqual(walking.stops, ['seoul-bukchon', 'suwon-hwaseong', 'jeonju-hyanggyo']);
assert.equal(walking.accessible, true);
const wheelchair = buildAccessibleRoute(['seoul-bukchon', 'tongyeong-dongpirang'], 'seoul-bukchon', '휠체어');
assert.deepEqual(wheelchair.blocked, ['tongyeong-dongpirang']);
assert.equal(wheelchair.accessible, false);
const schedule = scheduleSeason(walking.stops, '가을', '보행');
assert.equal(schedule.tasks.length, 12);
assert.equal(schedule.withinSeason, true);
console.log('local heritage stewardship route: ok');
