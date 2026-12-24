// Rules of Namdaemun's food alleys and of the guards at Sungnyemun, and every Korean line has its English when the list is there.
import assert from 'node:assert/strict';
import * as R from '../public/sites/namdaemun-alleys-rules.js';
assert(R.openFood('kal', 12, 0) && !R.openFood('kal', 5, 2) && !R.openFood('hotteok', 12, 0) && R.openFood('hotteok', 12, 6));
assert(R.crowd(12) > R.crowd(15) && R.crowd(23) === 0);
assert(R.queueLen(12, 3, 'clear') > R.queueLen(9, 3, 'clear')); assert(R.queueLen(12, 3, 'rain') < R.queueLen(12, 3, 'clear')); assert.equal(R.queueLen(20, 3, 'clear'), 0); assert(R.queueLen(9, 3, 'rain') >= 1);
// rice, then noodles, then cold noodles; nothing comes back once eaten, and all is empty at the end
let last = {}; const first = {};
for (const kind of ['kal', 'galchi']) { last = {}; for (let t = 0; t < 60; t += .5) { const m = R.meal(kind, t); for (const k in m) if (k !== 'end') { assert(m[k] >= (last[k] ?? -1), kind + k); if (m[k] >= 0) first[k] ??= t; if (m.end && k !== 'kimchi') assert.equal(m[k], 2); } last = m; } assert(last.end); }
assert(first.noodle < first.naeng);
for (const kind of ['kal', 'galchi', 'hotteok']) for (const wx of ['clear', 'rain', 'snow', 'haze', 'wind']) for (let h = 6; h < 21; h++) for (const mo of [1, 7, 10]) assert(R.talk(kind, h, wx, mo)?.length > 10);
assert.notEqual(R.talk('kal', 7, 'clear', 3), R.talk('kal', 12, 'clear', 3)); assert.notEqual(R.talk('kal', 12, 'rain', 3), R.talk('kal', 12, 'clear', 3));
assert(R.gateOpen(17.75, 3, 5) && !R.gateOpen(17.75, 3, 12) && R.gateOpen(18.2, 3, 7) && !R.gateOpen(12, 1, 5));
assert(R.onGuard(10, 2) && R.onGuard(15.6, 0) && !R.onGuard(15.7, 0) && !R.onGuard(12, 1));
assert.deepEqual(R.round(9), { i: -1, next: 10 }); assert.equal(R.round(12.5).next, 13); assert.equal(R.round(15.2).next, null); assert.equal(R.ROUNDS.length, 7);
const o = {}; R.march([[0, 0], [0, 10], [5, 10]], 5, 1, o); assert.deepEqual([o.x, o.z, o.walk], [0, 5, true]); R.march([[0, 0], [0, 10], [5, 10]], 12, 1, o); assert.equal(o.x, 2); assert(Math.abs(o.yaw - Math.PI / 2) < 1e-9); R.march([[0, 0], [0, 10]], 99, 1, o); assert(o.done && o.z === 10); R.march([[0, 0], [0, 10]], -3, 1, o); assert(!o.walk && o.z === 0);
assert.equal(R.clock(10 + 2 / 3), '10:40'); assert.equal(R.clock(17.5), '17:30');
console.log('site-namdaemun-alleys ok');
