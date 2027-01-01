// Vinyl letters on shop glass: trade words only for shops whose trade is known, inside their pane, none on closed shutters.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStorefronts } from '../public/props-ext/storefronts.js';
import { createFloorSigns } from '../public/props-ext/floor-signs.js';
import { dishesOf, glassWords, wordsOf, panes, leaves, PULL, REACH } from '../public/props-ext/glass-words.js';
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
  const blank = glassWords({ attributes: { position, normal, uv } }, shops, 9, 5, () => assert.fail('letters on a blank wall'), {
    wallAt: () => Array(4).fill({ k: 'clean', win: 'solid' }),
  });
  while (!blank.next().done);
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

// One shop beside the Jongno/Myeongdong catalogue boundary at z=85.
// Both sides share a 60 m signs cell. No renderer or network is involved.
const scene = new THREE.Scene(), position = new THREE.Vector3(600, 2, 84);
const wall = { at: [600, 81], face: 180, bays: [{ k: 'nopo' }] };
const attr = array => ({ array: new Float32Array(array) });
const shopGeo = { userData: { hours: new Map([[0, true]]) }, attributes: {
  position: attr([598, 0, 81, 602, 0, 81, 602, 4.2, 81, 598, 4.2, 81]),
  normal: attr(Array(4).fill([0, 0, 1]).flat()), uv: attr([0, 512, 1, 512, 1, 513, 0, 513]),
} };
const name = '만선6', signInfo = [[600, 81, 3, name, 0, 0, 1, 1]];
const signMesh = { id: 7, material: new THREE.MeshBasicMaterial(), userData: { signInfo, rects: [600, 81, 3, 4, 2, 0, 1] } };
const tile = { tx: 1, tz: 0, signMesh, group: { userData: { shopGeo } } };
let reads = 0, letters = '', displayed = '', poll, resume, now = 0;
const streamer = { relief: { tiles: new Map([['1,0', tile]]) }, collider: { byChunk: new Map() }, shopsAt() { reads++; return []; } };
const pending = new Map(), turn = () => new Promise(done => setImmediate(done));
const save = { fetch, setInterval }, clock = Object.getOwnPropertyDescriptor(performance, 'now');
globalThis.__game = { camera: { position }, streamer };
globalThis.fetch = (url, { signal }) => new Promise(resolve => pending.set(url.pathname.split('/').pop().slice(0, -5), { signal, resolve }));
globalThis.setInterval = fn => { poll = fn; };
globalThis.cancelAnimationFrame = () => {};
Object.defineProperty(performance, 'now', { configurable: true, value: () => now });
const atlas = { solidUv() { letters = ''; }, glyph(c) { letters += c; return 1; }, adv() { return 1; }, uv() {}, flush() { displayed = letters; } };
const fronts = createStorefronts({ THREE }, scene), signs = createFloorSigns({ THREE, atlas }, scene);
globalThis.requestAnimationFrame = fn => { resume = fn; };
const menu = () => !!scene.getObjectByName('floor-signs') && dishesOf(name).some(d => displayed.includes(d));
const reply = (file, walls) => pending.get(file).resolve({ ok: !!walls, json: async () => ({ walls }) });
const move = z => { position.z = z; fronts.tick(); };
try {
  move(84);
  reply('jongno-nakwon', []);
  reply('jongno-euljiro', null);
  await turn(); await poll();
  assert.equal(globalThis.__storefronts.ready, true);
  assert.equal(menu(), false);
  now += 5001; fronts.tick();
  reply('jongno-euljiro', [wall]);
  reply('jongno-samga', []);
  await turn(); await poll();
  assert.equal(menu(), true, 'the retry adds a menu to a stationary view');
  assert.equal(reads, 2, 'one rebuild for the batch');
  reply('jongno-insadong', [{ ...wall, at: [900, -780] }]);
  await turn(); await poll(); await poll();
  assert.equal(reads, 2, 'an unrelated street and idle polls leave the menu alone');

  const stale = pending.get('jongno-donhwamun');
  move(88);
  assert.ok(stale.signal.aborted);
  reply('myeongdong', []);
  await turn(); await poll();
  assert.equal(menu(), false, 'leaving a street must remove its menu');
  stale.resolve({ ok: true, json: async () => ({ walls: [wall] }) });
  await turn(); await poll();
  assert.equal(globalThis.__storefronts.wallAt(...wall.at, 0, 1), null);
  assert.equal(reads, 3, 'cancelled replies do not publish');

  move(84); reply('jongno-euljiro', [wall]);
  await turn(); await poll();
  assert.equal(menu(), true);
  move(88); move(84); reply('jongno-euljiro', [structuredClone(wall)]);
  await turn(); await poll();
  assert.equal(reads, 4, 'identical menus do not rebuild after re-entry');

  // Retire a wall after shaping its menu but before publishing the mesh.
  const stats = globalThis.__floorSigns, before = stats.rev;
  stats.budget = 0; signMesh.id++; letters = '';
  const shaping = poll();
  await turn();
  for (let i = 0; i < 8 && !letters; i++) resume();
  assert.ok(letters && stats.busy);
  move(88); reply('myeongdong', []);
  await turn();
  stats.budget = 2; resume(); await shaping;
  assert.equal(stats.rev, before, 'do not publish a retired menu');
  await poll();
  assert.equal(menu(), false);

  // A late street survey can remove the only shop without moving the camera.
  signMesh.userData = { signInfo: [], rects: [], wide: [600, 81, '분식'] };
  signMesh.id++; move(84); await poll();
  assert.equal(stats.words, 1);
  assert.equal(stats.shops.length, 1);
  reply('jongno-euljiro', [{ ...wall, bays: [{ k: 'clean', win: 'solid' }] }]);
  await turn(); await poll();
  assert.equal(stats.words, 0, 'no sign when the street reveals a blank wall');
  assert.equal(stats.shops.length, 0, 'no entrance through that wall');
  move(88); await poll();
  assert.equal(stats.words, 1, 'the trade sign returns outside the survey');
} finally {
  signs.dispose(); fronts.dispose(); signMesh.material.dispose();
  Object.assign(globalThis, save);
  delete globalThis.requestAnimationFrame; delete globalThis.cancelAnimationFrame;
  delete globalThis.__game; delete globalThis.__floorSigns;
  if (clock) Object.defineProperty(performance, 'now', clock);
  else delete performance.now;
}

console.log(`[PASS] glass words: ${written} of 236 shops, inside their panes, none on shutters`);
