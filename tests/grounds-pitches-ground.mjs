// Woods and lawns give way under pitches and playgrounds (scripts/paint-pitch-ground.mjs), and what the satellite saw as paving, dirt or turf stays.
import assert from 'node:assert/strict';
import { DIRT, MARGIN, MOWN, TURF, paint, points } from '../scripts/paint-pitch-ground.mjs';

const square = (x, z, h) => [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]];
const { classes, round } = points([{ ring: square(0, 0, 25), under: TURF }, { ring: square(55, 0, 24), under: DIRT }]);
assert.equal(classes.get('0,0'), TURF);
assert.equal(classes.get('5,0'), DIRT);
assert.equal(classes.get('3,0'), MOWN, 'between the two');
assert(round.has('3,0') && !round.has('0,0') && !round.has('4,0'));
assert.equal(classes.get('-3,0'), MOWN);
assert(!classes.has('-4,0'), `nothing beyond ${MARGIN} m`);

const left = paint({ check: true });
assert.equal(left.changed, 0, 'run node scripts/paint-pitch-ground.mjs');
assert(left.counts[DIRT] > 1e5 && left.counts[TURF] > 5e4, JSON.stringify(left));
console.log('[PASS] ground under pitches and playgrounds', left);
