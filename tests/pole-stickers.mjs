// Bills and stickers on streetlight posts (public/props-ext/pole-stickers.js): share of posts, hand height, generic text.
// Run: node tests/pole-stickers.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { roadModel } from '../public/app-ext/road-models.js';
import { billAngle, piecesOf, postR } from '../public/props-ext/pole-stickers.js';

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
// The bills lie on the shaft of the lamp that is drawn (they once stood 6 cm off it) and clear of its hatch on the model's -X side.
const post = roadModel(THREE, 'lamp', 1).attributes.position, foot = [];
for (let i = 0; i < post.count; i++) if (Math.abs(post.getY(i) - .66) < 1e-4) foot.push(Math.hypot(post.getX(i), post.getZ(i)));
assert.ok(foot.length > 6 && Math.abs(Math.max(...foot) - postR(.66)) < 1e-4, 'radius of the drawn shaft');
for (const yaw of [0, 1, -2.5]) for (let u = 0; u <= 1; u += .1) {
  const a = billAngle(yaw, u), dot = Math.sin(a) * -Math.cos(yaw) + Math.cos(a) * Math.sin(yaw); // hatch direction in the world
  assert.ok(Math.acos(dot) > 1.4 - 1e-6, 'beside the hatch');
}
const src = readFileSync(new URL('../public/props-ext/pole-stickers.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
assert.ok(!/\b0\d{1,2}-\d{3,4}-\d{4}\b|www\.|https?:\/\//.test(src), 'no phone number or address');
console.log('PASS pole-stickers', { share: posts / 5000, perPost: +(pieces / posts).toFixed(2) });
