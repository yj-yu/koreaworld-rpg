// No-smoking floor marks at subway exits (public/props-ext/exit-nosmoke.js): the mark sits in front of the stair mouth (model -z),
// about 1.8 m out, and most exits (an estimated 85 %) carry one.
// Run: node tests/exit-nosmoke.mjs
import assert from 'node:assert/strict';
import { markAt, hasMark } from '../public/props-ext/exit-nosmoke.js';

const near = (a, b) => Math.abs(a - b) < 1e-9;
let [x, z] = markAt(0, 0, 0, 4.7); assert.ok(near(x, 0) && near(z, -4.7), 'yaw 0: mouth toward -z');
[x, z] = markAt(10, 5, Math.PI / 2, 4.7); assert.ok(near(x, 10 - 4.7) && near(z, 5), 'yaw 90: mouth toward -x');
let n = 0; for (let i = 0; i < 5000; i++) n += hasMark(i * 13.7, i * -7.3);
assert.ok(n / 5000 > .8 && n / 5000 < .9, 'share ' + n / 5000);
assert.equal(hasMark(123.4, -56.7), hasMark(123.4, -56.7));
console.log('PASS exit-nosmoke', { share: n / 5000 });
