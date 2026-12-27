// Boards of the guessed shop fronts outside Seoul (public/props-ext/town-signs.js) and the list of registered shops the worker opens
// (public/app-ext/region-shops.js).   node tests/town-signs.mjs
import assert from 'node:assert/strict';
import { nameBoards, places, stamp } from '../public/props-ext/town-signs.js';
import { openShops, wallNear } from '../public/app-ext/region-shops.js';
import { WORDS as TOWN } from '../public/props/town-fronts.js';
import { WORDS } from '../public/props-ext/shop-words.js';
import { pip } from '../src/street-props.js';

const row = (x, z, word, more) => ({ x, z, nx: 0, nz: 1, d: 0, w: 4, y: 3.2, h: .8, word, ...more });
const known = new Set([...TOWN, ...Object.values(WORDS).flat()]);

// 1. A bay under a real sign gets no second board, its neighbour does.
{
  const rows = [row(0, 0, '약국'), row(4.5, 0, '식당')], sign = [0, .1, 2.8, 3.6, 1.8, 0, 1];
  assert.deepEqual(nameBoards(rows, sign, [], new Set()).map(q => q.x), [4.5]);
  assert.equal(nameBoards(rows, [0, .1, 7, 8, 1.8, 0, 1], [], new Set()).length, 2, 'a sign on an upper floor does not count');
  assert.equal(nameBoards(rows, [0, .1, 2.8, 3.6, 1.8, 0, -1], [], new Set()).length, 2, 'nor one on the back');
}
// 2. A real shop without a sign takes the bay next to it, once. One that has its sign elsewhere does not.
{
  const rows = [row(0, 0, '약국'), row(4.5, 0, '식당'), row(60, 0, '문구')], shop = [5, -1, 0, 0, '가나다'];
  const out = nameBoards(rows, [], [shop], new Set());
  assert.deepEqual(out.filter(q => q.real).map(q => [q.x, q.name, q.cat]), [[4.5, '가나다', 0]]);
  assert.ok(!nameBoards(rows, [], [shop], new Set(['가나다'])).some(q => q.real));
  assert.ok(!nameBoards(rows, [], [[5, -1, 0, 6, '가나다빌딩']], new Set()).some(q => q.real), 'names of buildings are not shops');
}
// 3. Trade words only, the same word never twice within 60 m, and the same answer each time.
{
  const rows = Array.from({ length: 40 }, (_, i) => row(i * 4.5, 0, TOWN[i % 3])), out = nameBoards(rows, [], [], new Set());
  assert.ok(out.length >= 38, `boards ${out.length}`);
  for (const q of out) {
    assert.ok(known.has(q.name) && !q.real && q.cat >= 0 && q.cat < 6, q.name);
    assert.ok(!out.some(o => o !== q && o.name === q.name && Math.abs(o.x - q.x) < 60), `${q.name} twice`);
  }
  assert.deepEqual(nameBoards(rows, [], [], new Set()), out);
}
// 4. Places by layer
{
  places.set('a', [row(0, 0, '약국')]); places.set('b', [row(500, 0, '약국')]);
  assert.equal(places.near(0, 0, 150).length, 1);
  assert.notEqual(stamp(places.near(0, 0, 150)), stamp(places.near(500, 0, 150)));
  places.set('a', []); places.set('b', []);
  assert.equal(places.near(0, 0, 1e4).length, 0);
}
// 5. Registered shops: the building the point stands in, or the wall within 2 m, and that wall by number
{
  const box = (x, z, k) => ({ k, x0: x, x1: x + 10, z0: z, z1: z + 10, pts: [x, z, x + 10, z, x + 10, z + 10, x, z + 10] });
  const B = [box(0, 0, 2), box(40, 0, 3), box(80, 0, 5)], open = signs => openShops(B, signs, pip).map(v => +v.toFixed(3));
  const w = wallNear(5, -1, B[0].pts);
  assert.deepEqual([w[0], w[1], w[2] + 0, w[3]], [1, 0, 0, -1], 'wall 0 faces -z');
  assert.deepEqual(open([[5, -1, 0, 0, '가']]), [0, .001]);
  assert.deepEqual(open([[49, 5, 0, 1, '나']]), [1, 1.002]);
  assert.deepEqual(open([[5, -3, 0, 0, '다'], [85, 5, 0, 0, '라'], [45, 5, 0, 6, '마빌딩']]), [], 'too far, a church, a name of a building');
  const near = [box(0, 0, 2), box(0, -4, 2)];
  assert.deepEqual(openShops(near, [[5, .5, 0, 0, '가']], pip), [0], 'no shop front onto a gap between houses');
}
console.log('[PASS] town-signs');
