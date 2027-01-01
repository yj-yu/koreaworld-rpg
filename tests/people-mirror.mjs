// People in the mirror of a gym (public/people/mirror.js): the picture has to be where a real mirror shows it, and the body
// must not come out inside.
import assert from 'node:assert/strict';
import { reflect, pairs } from '../public/people/mirror.js';

const names = ['Hips', 'Chest', 'UpperLeg.L', 'UpperLeg.R', 'Hand.L', 'Hand.R', 'Skirt.FL', 'Skirt.FR', 'Skirt.BL', 'Skirt.BR'];
const pair = pairs(names); assert.deepEqual(pair, [0, 1, 3, 2, 5, 4, 7, 6, 9, 8]);
assert.deepEqual(pairs(['Hand.L', 'Head']), [0, 1], 'a joint without a partner stays itself');

const turned = (yaw, tilt, x, y, z) => { const c = Math.cos(yaw), s = Math.sin(yaw), k = Math.cos(tilt), n = Math.sin(tilt); return [c, s * n, s * k, x, 0, k, -n, y, -s, c * n, c * k, z]; };
const put = (m, at, p) => [0, 4, 8].map(r => m[at + r] * p[0] + m[at + r + 1] * p[1] + m[at + r + 2] * p[2] + m[at + r + 3]);
const det = (m, a) => m[a] * (m[a + 5] * m[a + 10] - m[a + 6] * m[a + 9]) - m[a + 1] * (m[a + 4] * m[a + 10] - m[a + 6] * m[a + 8]) + m[a + 2] * (m[a + 4] * m[a + 9] - m[a + 5] * m[a + 8]);
const start = 24, plane = -5.5, real = new Float32Array(start + names.length * 12 + 12).fill(7);
names.forEach((_, j) => real.set(turned(j * .7 + .2, j * .3 - .8, j * .4, 1 + j * .1, j * .5 - 2), start + j * 12));
const seen = real.slice(); reflect(seen, start, pair, plane);

// A spot on the left hand is seen at the same height and side, as far behind the glass as it is in front of it. In the
// mirror that spot belongs to the other hand of the shape.
names.forEach((n, j) => {
  const a = put(real, start + pair[j] * 12, [.12, .4, -.07]), b = put(seen, start + j * 12, [-.12, .4, -.07]);
  assert.ok(Math.abs(a[0] - b[0]) < 1e-5 && Math.abs(a[1] - b[1]) < 1e-5 && Math.abs(a[2] + b[2] - 2 * plane) < 1e-5, `${n}: ${a} against ${b}`);
  assert.ok(Math.abs(det(seen, start + j * 12) - 1) < 1e-5, `${n} is turned inside out`);
});
for (let i = 0; i < start; i++) assert.equal(seen[i], 7); for (let i = start + names.length * 12; i < seen.length; i++) assert.equal(seen[i], 7);
const back = seen.slice(); reflect(back, start, pair, plane); back.forEach((v, i) => assert.ok(Math.abs(v - real[i]) < 1e-5, 'a mirror in a mirror shows the person again'));
const side = real.slice(); reflect(side, start, pair, -3.3, 0); names.forEach((n, j) => { const a = put(real, start + pair[j] * 12, [.12, .4, -.07]), b = put(side, start + j * 12, [-.12, .4, -.07]); assert.ok(Math.abs(a[0] + b[0] + 6.6) < 1e-5 && Math.abs(a[1] - b[1]) < 1e-5 && Math.abs(a[2] - b[2]) < 1e-5, n + ' in a mirror on a side wall'); });
console.log('people-mirror: ok');
