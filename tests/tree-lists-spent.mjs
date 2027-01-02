// The tree matrices a tile gets from its worker (16 numbers a tree) leave memory when the tile stops drawing from them, instead of
// waiting for the browser's clean up (tests/flight-waste.mjs measures that in a real flight). The trees drawn stay the same.
// Run: node tests/tree-lists-spent.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { treeLists, treesGone } from '../src/spent.js';
import { fitTreesToWalls } from '../src/tree-walls.js';
import { coastPines, BELTS } from '../public/app-ext/coast-pines.js';

assert.equal(typeof ArrayBuffer.prototype.transfer, 'function', 'this Node can empty a buffer');

const tree = (x, z, h = 10) => [h * .6, 0, -h * .8, 0, 0, h, 0, 0, h * .8, 0, h * .6, 0, x, 0, z, 1];
const list = (...t) => new Float32Array(t.flat());
const box = (x0, z0, x1, z1) => ({ pts: [x0, z0, x1, z0, x1, z1, x0, z1], x0, z0, x1, z1 });
const fit = (a, walls) => { const g = fitTreesToWalls(a, walls); let r; while (!(r = g.next()).done); return r.value; };

// 1. A step that shortens a list keeps its buffer: the handle draws the same numbers, nothing is emptied before the tile goes.
{
  const trees = [tree(5, 5), tree(-3, 5), tree(-60, 5)], walls = [box(0, 0, 10, 10)];
  const want = Array.from(fit(list(...trees), walls));
  const built = { trees0Mats: null, trees1Mats: list(...trees) }, first = built.trees1Mats.buffer, own = treeLists(built);
  built.trees1Mats = fit(built.trees1Mats, walls); own.note();
  const leaves = built.trees1Mats;
  own.end([null, leaves], [null, leaves]);
  assert.equal(leaves.length, 32, 'the tree inside the building went');
  assert.deepEqual(Array.from(leaves), want, 'the list drawn is the one the steps made');
  assert.ok(first.byteLength > 0 && leaves.buffer === first, 'a list in use keeps its numbers');
  // Crown, trunk and distant trees share the list. It goes once, when the tile is taken away.
  const handles = [{ p: {}, a: leaves, mine: true }, { p: {}, a: leaves, mine: true }, { p: {}, a: leaves, mine: true }, { a: null }];
  treesGone(handles);
  assert.equal(first.byteLength, 0, 'the tile went: its tree matrices left memory');
  assert.ok(handles.every(h => !h.mine) && leaves.length === 0, 'a freed list reads as no trees');
  treesGone(handles); treesGone(null); // a second call has nothing to do
}

// 2. A step that makes new lists (pines of the coast): the two old ones go at the end, the new ones stay whole.
{
  const b = BELTS[0], [ax, az] = b.p[0], [bx, bz] = b.p[1], u = bx - ax, v = bz - az, l = Math.hypot(u, v);
  const x = (ax + bx) / 2 + v / l * 20, z = (az + bz) / 2 - u / l * 20; // 20 m on the land side of the first belt
  const make = () => ({ tx: Math.floor(x / 500), tz: Math.floor(z / 500), trees0Mats: list(tree(x + 900, z)), trees1Mats: list(tree(x, z), tree(x + 900, z + 900)) });
  const plain = make(); assert.equal(coastPines(plain), 1, 'the test tree stands in the belt');
  const built = make(), was = [built.trees0Mats.buffer, built.trees1Mats.buffer], own = treeLists(built);
  coastPines(built); own.note();
  own.end([built.trees0Mats, built.trees1Mats], [built.trees0Mats, built.trees1Mats]);
  assert.deepEqual(was.map(q => q.byteLength), [0, 0], 'the lists that were replaced left memory');
  assert.deepEqual(Array.from(built.trees0Mats), Array.from(plain.trees0Mats), 'the same pines');
  assert.deepEqual(Array.from(built.trees1Mats), Array.from(plain.trees1Mats), 'the same broadleaves');
}

// 3. A list that ends without a tree, or as a trimmed copy, is not held by any handle: it goes at the end.
{
  const built = { trees0Mats: list(tree(1, 1)), trees1Mats: list(tree(2, 2), tree(3, 3)) };
  const b0 = built.trees0Mats.buffer, b1 = built.trees1Mats.buffer, own = treeLists(built);
  built.trees0Mats = null; own.note();                       // every pine cleared (north-world.js, plaza-ground.js)
  const none = built.trees1Mats.subarray(0, 0);              // every broadleaf inside a wall (tree-walls.js)
  own.end([null, none], [null, none]);
  assert.deepEqual([b0.byteLength, b1.byteLength], [0, 0]);

  const again = { trees1Mats: list(tree(2, 2), tree(3, 3)) }, old = again.trees1Mats.buffer, lists = treeLists(again);
  const copy = again.trees1Mats.slice().subarray(0, 16);     // a railway took a tree (public/metro/rail-reserve.js trim)
  lists.end([null, copy], [null, copy]);
  assert.equal(old.byteLength, 0, 'the list the copy was made from left memory');
  assert.deepEqual(Array.from(copy), tree(2, 2), 'the copy is untouched');

  // Without the pool every mesh has its own copy, and a tile that is given up half way draws nothing: all lists go.
  const solo = { trees0Mats: list(tree(1, 1)), trees1Mats: list(tree(2, 2)) }, s = [solo.trees0Mats.buffer, solo.trees1Mats.buffer];
  treeLists(solo).end([solo.trees0Mats, solo.trees1Mats], []);
  assert.deepEqual(s.map(q => q.byteLength), [0, 0]);
  const left = { trees0Mats: list(tree(1, 1)) }, lb = left.trees0Mats.buffer; treeLists(left).end();
  assert.equal(lb.byteLength, 0);
}

// 4. Lists lent by other code (addTrees) are never emptied.
{
  const lent = list(tree(1, 1));
  treesGone([{ p: {}, a: lent, mine: false }, { p: {}, a: lent }]);
  assert.equal(lent.length, 16);
}

// 5. The streamer uses them where it assembles and frees a tile.
{
  const src = fs.readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8');
  assert.match(src, /if \(!built\.lent\) own = treeLists\(built\);/);
  assert.match(src, /mats, treeBs: bs, treeReach, lent: true \}/, 'trees of other code stay theirs');
  assert.match(src, /h\.p \? detachTrees\(h\) : shell\.free\(h\);\n\s*treesGone\(g\.userData\.shell\);/, 'lists go after every handle is detached');
  assert.match(src, /on: false, lod, mine: !!own \}/);
  assert.match(src, /o\.end\(\[pines, leaves\], shell \? \[pines, leaves\] : \[\]\)/);
  assert.match(src, /if \(!complete\) \{ shellFree\(g\); own\?\.end\(\); defDisp\(g, false\); \}/);
  for (const step of ['north.clearTrees(built)', 'clearTrack(built)', 'clearPlazas(built)', 'dryTrees(built)'])
    assert.ok(src.includes(step + '; own?.note();'), step + ' is followed by a note of the lists');
  // Staging detaches and attaches the same handle again (tile-presentation.js): the lists must not go in detachTrees.
  const pres = fs.readFileSync(new URL('../src/tile-presentation.js', import.meta.url), 'utf8');
  assert.ok(!/spent|treesGone/.test(pres));
}
console.log('tree lists spent: ok');
