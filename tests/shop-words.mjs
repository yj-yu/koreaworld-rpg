// Trade words on shop boards without a tenant: they match the room behind the glass, keep clear of real signs and do not repeat next door.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ROOMS, WORDS, roomOf, gap, shopRow, shopWords, storeFronts, STORE, REACH } from '../public/props-ext/shop-words.js';

// The same shares as the shop shader, and the same limit for lobbies.
const glsl = fs.readFileSync('data/shaders/streamer-shaders/shop.1.1.glsl', 'utf8');
const list = glsl.match(/float id=kind>0\?float\(kind-1\):(.*);/)[1];
assert.deepEqual([...list.matchAll(/hR<([\d.]+)\?([\d.]+):/g)].map(m => [+m[1], +m[2]]).filter(r => r[1] < 13), ROOMS);
assert.equal(+glsl.match(/lobby=kind==0&&hR>=([\d.]+)\?/)[1], ROOMS.at(-1)[0]);
for (const [, id] of ROOMS) assert.ok(WORDS[id].length > 1);

assert.deepEqual(gap(0, 4, []), [2, 4]);
assert.deepEqual(gap(0, 4, [[-9, -5], [0, 1], [3.5, 9]]), [2.25, 2.5]);
assert.equal(gap(0, 4, [[-1, 5]])[1], 0);

// One 45 m wall with ten bays facing south. The third bay carries a real sign.
const attr = array => ({ array: new Float32Array(array) }), seed = 5, v = (1 + 2 * seed) * 512;
const wall = { attributes: {
  position: attr([0, 10, 0, 45, 10, 0, 45, 14.2, 0, 0, 14.2, 0]), normal: attr(Array(4).fill([0, 0, 1]).flat()), uv: attr([0, v, 10, v, 10, v + 1, 0, v + 1]) } };
const run = rects => { const out = [], g = shopWords(wall, rects, 22, 10, (...a) => out.push(a)); while (!g.next().done); return out; };
const free = run([]), signed = run([11.25, .1, 13.2, 14, 1.4, 0, 1]);
const bayOf = w => Math.floor(w[0] / 4.5);
assert.ok(free.length >= 5, 'words: ' + free.length);
for (const [x, z, nx, nz, d, word, width, y, h] of free) {
  assert.ok(Object.values(WORDS).flat().includes(word) && width <= 3.8 && nz === 1 && z === 0 && d > 0);
  assert.ok(y - h / 2 > 13.2 && y + h / 2 < 14.1, 'inside the board');
}
for (let i = 1; i < free.length; i++) assert.notEqual(free[i][5], free[i - 1][5]);
assert.ok(!signed.some(w => bayOf(w) === 2), 'a bay with a real sign gets no second name');
assert.equal(signed.length, free.filter(w => bayOf(w) !== 2).length);
// A convenience store front over the third bay hides its board: no word there either.
{
  const mesh = { count: 1, instanceMatrix: { array: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 11.25, 10, .1, 1] } }, rects = storeFronts(mesh, 22, 10);
  assert.deepEqual(rects, [11.25, .1, 10, 10 + STORE[1], STORE[0], 0, 1]);
  assert.ok(free.some(w => bayOf(w) === 2) && !run(rects).some(w => bayOf(w) === 2));
  assert.deepEqual(storeFronts(undefined, 0, 0), []);
  assert.deepEqual(storeFronts(mesh, 900, 0), []);
}
// These boards are shops one can enter: the word, its category and the wall, in the layout of signInfo. The entrance of a building is none.
for (const [x, z, nx, nz, , word, , y, h] of free) { const row = shopRow(x, z, nx, nz, word, y - h * .8); assert.ok(row[3] === word && row[2] < y && row[5] === nx && row[6] === nz); }
assert.equal(shopRow(0, 0, 0, 1, '정문', 3), null);
{
  const J = JSON.parse(fs.readFileSync('public/data/city-interact.json', 'utf8')), kind = w => J.shop.find(([, re]) => !re || new RegExp(re, 'i').test(w))[0];
  for (const w of WORDS[8]) assert.ok(shopRow(0, 0, 0, 1, w, 3)[4] === 0 && J.rooms[kind(w)] === 'rest', w + ' opens as a restaurant');
  for (const w of WORDS[0]) assert.ok(shopRow(0, 0, 0, 1, w, 3)[4] === 0 && J.rooms[kind(w)] === 'cafe', w + ' opens as a cafe');
  assert.equal(kind('순대국'), 'food'); assert.equal(kind('순대'), 'snack');
}
// A window that belongs to the named shop beside it carries that name, not a trade word (wide of planSignsGen in src/signs.js).
{
  const out = [], at = bayOf(free[1]);
  for (const _ of shopWords(wall, [], 22, 10, (...a) => out.push(a), [], [(at + .5) * 4.5, 0, '가람서점'])) ;
  assert.equal(out.find(w => bayOf(w) === at)[5], '가람서점');
  assert.equal(out.filter(w => w[5] === '가람서점').length, 1);
}
// The main entrance of a tower is not a shop: its board says so, and all others keep their word.
const door = []; for (const _ of shopWords(wall, [], 22, 10, (...a) => door.push(a), [[free[1][0], 1, 2]]));
assert.equal(door.length, free.length);
assert.equal(door.find(w => bayOf(w) === bayOf(free[1]))[5], '정문');
assert.equal(door.filter(w => w[5] === '정문').length, 1);
{ // a bay whose chosen front is a blank wall gets no trade word, the others keep theirs
  const all = run([]), out = [], asked = [], blank = Array(40).fill({ win: 'solid' });
  for (const _ of shopWords(wall, [], 22, 10, (...a) => out.push(a), [], [], (...a) => (asked.push(a), blank))) ;
  assert(all.length > 0 && asked.length > 0); assert.equal(out.length, 0);
  const same = []; for (const _ of shopWords(wall, [], 22, 10, (...a) => same.push(a), [], [], () => null)) ; assert.deepEqual(same, all);
}
const far = []; for (const _ of shopWords(wall, [], 22, REACH + 60, (...a) => far.push(a))); assert.equal(far.length, 0);
let lobbies = 0; for (let i = 0; i < 1000; i++) if (roomOf(i % 31, i) < 0) lobbies++;
assert.ok(Math.abs(lobbies / 1000 - .28) < .04);
console.log(`[PASS] shop words: ${free.length} of 10 bays, ${lobbies / 10}% lobbies without a board`);
