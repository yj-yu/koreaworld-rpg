// The boxes of public/props-ext/shop-frames.js must cover the bars that the shop shader paints.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bayBars, shopFronts, shuttered, shutShare } from '../public/props-ext/shop-frames.js';
import { shutShare as spillShare } from '../src/shop-spill.js';

// The painted layout. When it changes here, change bayBars with it.
const shader = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url))).shop[1][1];
for (const s of ['doorX=mix(bayW-1.275,.325,left)', 'px-(bayW-1.05)*.5-left*1.05', 'step(3.65,bayW)', 'mix(2.355,2.09,door)',
  'step(h7,shut)):step(h7,.05)', 'shut=mix(.22,.05,S(.80,.92,uWindowRates.w))', 'max(1.-shOcc', 'y=su.y*4.2']) assert.ok(shader.includes(s), 'shop shader changed: ' + s);

for (const width of [2.6, 3.4, 4.5, 6.2]) for (const odd of [false, true]) {
  const door = odd ? .325 : width - 1.275, bars = bayBars(width, odd);
  const covers = (x, y) => bars.some(b => x >= b[0] && x <= b[1] && y >= b[2] && y <= b[3]);
  const middle = (width - 1.05) / 2 + (odd ? 1.05 : 0);
  assert.ok(covers(width / 2, 2.355), 'transom');
  assert.ok(covers(door, 2.6) && covers(door + .95, 2.6), 'posts above the door');
  if (width >= 3.65) assert.ok(covers(middle, 1.5) && covers(middle, .32), 'middle post and base rail');
  // shop-fronts.js draws the door, its frame and its handle
  assert.ok(!bars.some(b => b[0] < door + .97 && b[1] > door - .02 && b[2] < 2.1), 'nothing over the door');
  for (const [a, b, c, d, e] of bars) assert.ok(a >= 0 && b <= width && a < b && c >= 0 && c < d && d <= 3 && e > 0 && e <= .08, 'bar inside its bay');
}

// One wall of 9 m with two bays, seen from +z, once with its bays counted along the wall and once against it.
const y = [5, 5, 9.2, 9.2], wall = flip => {
  const xs = flip ? [9, 0, 0, 9] : [0, 9, 9, 0], us = flip ? [2, 0, 0, 2] : [0, 2, 2, 0], v = (7 * 2 + 1) * 512 + 512;
  return [xs.flatMap((x, i) => [x, y[i], 3]), xs.flatMap(() => [0, .009, 1]), us.flatMap((u, i) => [u, v + (i > 1 ? 1 : 0)])];
};
for (const flip of [false, true]) {
  const [f, ...rest] = shopFronts(...wall(flip), 4, 10);
  assert.equal(rest.length, 0);
  const [x, z, rx, rz, nx, nz, base, height, width, first, dir, bays] = f;
  assert.deepEqual([x, z, rx, Math.abs(rz), Math.abs(nx), nz, base, height.toFixed(1), width, first, dir, bays], [0, 3, 1, 0, 0, 1, 5, '4.2', 4.5, 0, 1, 2]);
}
assert.equal(shopFronts(...wall(false), 400, 10).length, 0, 'far walls are skipped');

// Three copies of one rule: the shader above, the bars and the light on the pavement.
for (let rate = 0; rate <= 1; rate += .02) assert.equal(shutShare(rate), spillShare(rate));
assert.ok(Math.abs(shutShare(.93) - .05) < 1e-9 && Math.abs(shutShare(.78) - .22) < 1e-9);
let day = 0, night = 0;
for (let bay = 0; bay < 4000; bay++) { day += shuttered(11, bay, 0, 0, .2); night += shuttered(11, bay, 0, 1, .86); if (shuttered(11, bay, 0, 0, .2)) assert.ok(shuttered(11, bay, 0, 1, .86)); }
assert.ok(Math.abs(day / 4000 - .05) < .015, 'shuttered by day: ' + day);
assert.ok(Math.abs(night / 4000 - (1 - (1 - shutShare(.86)) * .86)) < .04, 'shuttered at night: ' + night);
console.log('shop frames: bars match the painted front, closed shops ' + (day / 40).toFixed(1) + '% by day, ' + (night / 40).toFixed(1) + '% at night');
