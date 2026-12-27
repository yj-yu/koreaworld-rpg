// Vinyl letters on shop glass: trade words only for shops whose trade is known, inside their pane, none on closed shutters.
import assert from 'node:assert/strict';
import { glassWords, wordsOf, panes, leaves, PULL, REACH } from '../public/props-ext/glass-words.js';
import { shuttered, folds, windowParts } from '../public/props-ext/shop-frames.js';

assert.deepEqual(wordsOf(2, '행복약국', 0)[0], ['처방', '조제']);
for (const name of ['세븐일레븐', 'CU', 'GS25']) assert.equal(wordsOf(0, name, .5)[0].length, 0, 'deal posters cover the glass of a convenience store');
assert.equal(wordsOf(5, '엔드컴퍼니', .5)[0].length, 0, 'unknown trade: no words');
for (let h = 0; h < 1; h += .05) for (const [cat, name] of [[0, '사랑채'], [4, '헤어살롱'], [5, '행복부동산']]) {
  const [words, ink] = wordsOf(cat, name, h);
  assert.ok(words.length && /^#[0-9a-f]{6}$/.test(ink) && !/\d/.test(words.join('')), 'no hours, prices or numbers');
}
for (const width of [2.7, 3.4, 3.8, 4.5, 6]) for (const odd of [true, false]) {
  let last = 0;
  for (const [m, w] of panes(width, odd).sort((a, b) => a[0] - b[0])) { assert.ok(w > .2 && m - w / 2 >= last - .03 && m + w / 2 <= width); last = m + w / 2; }
}
// Folding fronts: a post stands between the leaves, so every word stays inside one leaf.
for (const width of [3.8, 4.5, 6]) for (const odd of [true, false]) for (const n of [1, 2, 3]) {
  const posts = windowParts(width, odd, 1, [...Array(200).keys()].find(b => folds(width, 1, b)), [0, 0, 0]).filter(p => p[2] === .065 && p[3] === 2.25), at = leaves(width, odd, n);
  assert.ok(at.length >= Math.min(n, 2) && at.every(([m, w]) => posts.every(([a, b]) => m + w * .4 < a || m - w * .4 > b)), `${width} ${odd} ${n}`);
}
// One wall of four bays, 4.5 m each, facing +z, with a restaurant in each bay.
const seedOf = b => (b * 2 + 1) * 512 + 1;
let written = 0, shut = 0;
for (let b = 1; b < 60; b++) {
  const position = { array: new Float32Array([0, 0, 0, 18, 0, 0, 18, 4.2, 0, 0, 4.2, 0]) }, normal = { array: new Float32Array(Array(4).fill([0, 0, 1]).flat()) };
  const uv = { array: new Float32Array([0, seedOf(b), 4, seedOf(b), 4, seedOf(b) + 1, 0, seedOf(b) + 1]) };
  const shops = [0, 1, 2, 3].map(i => [i * 4.5 + 2.2, .0, 3.4, '사랑채', 0, 0, 1, 1]), out = [];
  const it = glassWords({ attributes: { position, normal, uv } }, shops, 9, 5, (...a) => out.push(a));
  while (!it.next().done);
  for (const [x, z, nx, nz, d, word, w, y, h] of out) {
    const i = Math.floor(x / 4.5);
    assert.ok(x - w / 2 > i * 4.5 && x + w / 2 < (i + 1) * 4.5 && Math.abs(z) < .01 && nz === 1 && d > 0 && d < .04 && y > 1 && y + h / 2 < 2.33, word);
    if (shuttered(b, i, 0, 0, 1)) shut++;
    if (word === PULL) written++;
  }
}
assert.equal(shut, 0, 'letters on a closed shutter');
assert.ok(written > 90 && written < 200, String(written));
assert.ok(REACH > 60, 'the mesh is rebuilt every 60 m');
console.log(`[PASS] glass words: ${written} of 236 shops, inside their panes, none on shutters`);
