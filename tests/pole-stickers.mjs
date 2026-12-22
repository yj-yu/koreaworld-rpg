// Bills and stickers on streetlight posts (public/props-ext/pole-stickers.js): share of posts, hand height, generic text.
// Run: node tests/pole-stickers.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { piecesOf, postR } from '../public/props-ext/pole-stickers.js';

let posts = 0, pieces = 0;
for (let s = 0; s < 5000; s++) {
  const p = piecesOf(s * 7919 + 3);
  if (p.length) posts++;
  pieces += p.length;
  for (const [cell, y, h] of p) {
    assert.ok(cell >= 0 && cell < 8);
    assert.ok(y - h / 2 >= .85 - 1e-9 && y + h / 2 <= 1.65 + 1e-9, 'between the foot collar and the first band: ' + y);
  }
}
assert.ok(posts / 5000 > .4 && posts / 5000 < .5, 'share ' + posts / 5000);
assert.ok(pieces / posts > 1.7 && pieces / posts < 2.3);
assert.ok(Math.abs(postR(0) - .17) < 1e-9 && Math.abs(postR(10) - .07) < 1e-9);
const src = readFileSync(new URL('../public/props-ext/pole-stickers.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
assert.ok(!/\b0\d{1,2}-\d{3,4}-\d{4}\b|www\.|https?:\/\//.test(src), 'no phone number or address');
console.log('PASS pole-stickers', { share: posts / 5000, perPost: +(pieces / posts).toFixed(2) });
