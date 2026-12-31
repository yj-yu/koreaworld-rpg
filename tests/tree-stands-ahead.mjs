import assert from 'node:assert/strict';
import { MeshBasicMaterial, PerspectiveCamera, Scene } from 'three';
import { createTilePresentation, attachTrees } from '../src/tile-presentation.js';
import { treeInstances, treePacker, prepareStands } from '../src/tree-shadows.js';
import { midTreeGeometry } from '../src/tree-distance.js';

// A staged tile partitions its trees while it waits, so the pass that reveals
// it only packs them. The packed matrices must not depend on who partitioned.
const camera = new PerspectiveCamera(60, 1, 1, 4000);
camera.position.set(250, 300, 900);
camera.lookAt(250, 0, 250);
camera.updateMatrixWorld();
camera.matrixWorldInverse.copy(camera.matrixWorld).invert();

let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const trees = n => {
  const a = new Float32Array(n * 16);
  for (let i = 0; i < n; i++) {
    const o = i * 16, s = 6 + rnd() * 8;
    a[o] = a[o + 10] = s * .5; a[o + 5] = s; a[o + 15] = 1;
    a[o + 12] = rnd() * 500; a[o + 13] = rnd() * 20; a[o + 14] = rnd() * 500;
  }
  return a;
};
// A wood starts at eight rows, even if no single child reaches eight.
// The same patch west of the origin must retain the same parent, child,
// thinning and row order. A second patch must not inherit its counts.
for (const shift of [0, -500, 1000]) {
  const quarter = 500 / 32;
  const coords = [[1, 1], [quarter, 1], [1, quarter], [quarter, quarter]];
  const patch = n => {
    const a = new Float32Array(n * 16);
    for (let i = 0; i < n; i++) {
      const [x, z] = coords[i % 4];
      a[16 * i + 5] = 10;
      a.set([shift + x, i, shift + z, 1], 16 * i + 12);
    }
    const h = { a, lod: { pine: true } };
    prepareStands(h);
    return h.lod.cells;
  };
  const cells = patch(8);
  assert.deepEqual(cells.map(c => c.rows.map(r => r.i / 16)), [[0, 4], [1, 5], [2, 6], [3, 7]]);
  assert.deepEqual(cells.map(c => !!c.thin), [false, true, true, true]);
  assert.ok(cells.every(c => c.dense));
  assert.deepEqual(cells[1].bounds, [shift + quarter - 4, -.5, shift - 3, shift + quarter + 4, 17, shift + 5]);
  const sparse = patch(7);
  assert.equal(sparse.length, 1);
  assert.ok(!sparse[0].dense && !sparse[0].thin && sparse[0].rows.length === 7);
}

const material = new MeshBasicMaterial();
const world = prepared => {
  const pools = new Map();
  for (const slot of ['farC', 'farZ', 'pineC']) {
    const im = treeInstances(midTreeGeometry(), material, 4096);
    im.treeSlot = slot;
    pools.set(slot, { im, hs: new Set(), d: 1 });
  }
  seed = 7;
  const lod = { pine: true, reach: 130 };
  const hs = [
    { p: pools.get('farC'), a: trees(900), b: [250, 0, 250, 400], on: false },
    { p: pools.get('farZ'), a: trees(40), b: [250, 0, 250, 400], on: false },
    { p: pools.get('pineC'), a: trees(700), b: [250, 0, 250, 400], on: false, lod },
  ];
  hs.push({ p: pools.get('farC'), a: hs[2].a, b: hs[2].b, on: false, lod });
  if (prepared) hs.forEach(prepareStands);
  hs.forEach(attachTrees);
  treePacker(pools)(camera, false);
  return { pools, hs };
};
const lazy = world(false), ahead = world(true);
let drawn = 0;
for (const [slot, p] of lazy.pools) {
  const q = ahead.pools.get(slot);
  assert.equal(q.im.count, p.im.count, slot);
  drawn += p.im.count;
  assert.deepEqual(q.im.instanceMatrix.array.subarray(0, p.im.count * 16), p.im.instanceMatrix.array.subarray(0, p.im.count * 16), slot);
}
assert.ok(drawn > 900, 'the camera must see the trees: ' + drawn);
// Dense near cells split twice and the thin group gets separate slots.
// Check ownership even for stems outside the frustum and the first matrix (index zero).
{
  const tile = { lod: { pine: true }, a: trees(256) };
  for (let i = 0; i < 256; i++) {
    tile.a[i * 16 + 12] = i & 4 ? 29 : 4;
    tile.a[i * 16 + 14] = i & 8 ? 28 : 5;
  }
  prepareStands(tile);
  const cells = tile.lod.cells;
  assert.equal(cells.length, 8);
  const rows = cells.flatMap(c => c.rows);
  assert.ok(cells.every(c => c.dense && c.rows.length === (c.thin ? 48 : 16)));
  assert.equal(new Set(rows).size, 256);
  assert.deepEqual(rows.map(r => r.i).sort((a, b) => a - b), Array.from({ length: 256 }, (_, i) => i * 16));
  assert.ok(rows.every(r => r.slot === -1));
  for (const c of cells) assert.ok(c.rows.every(r => !!(r.i >> 4 & 3) === !!c.thin));
  rows[0].slot = 13;
  prepareStands(tile);
  assert.equal(rows.filter(r => r.slot !== -1).length, 1);
  assert.equal(tile.lod.cells, cells);
  // In the last square before the origin both axes wrap. Keep the
  // order of all four children and of the rows kept in the distance.
  const west = { lod: { pine: true }, a: tile.a.slice() };
  for (let i = 0; i < west.a.length; i += 16) {
    west.a[i + 12] -= 31.25;
    west.a[i + 14] -= 31.25;
  }
  prepareStands(west);
  const rowOrder = s => s.lod.cells.map(c => c.rows.map(r => r.i));
  assert.deepEqual(rowOrder(west), rowOrder(tile));
}

// Preserve the original row-major order, including the last square on
// the negative side of a tile boundary. Insert the four children backwards.
for (const origin of [-531.25,-31.25,0,468.75]) {
  const tile = { lod:{ pine:true }, a:trees(16) };
  for (let i=0;i<16;i++) {
    tile.a[i*16+12] = origin + (i&4 ? 0 : 15.625);
    tile.a[i*16+14] = origin + (i&8 ? 0 : 15.625);
  }
  prepareStands(tile);
  assert.deepEqual(tile.lod.cells.map(c => c.rows[0].i/16),[12,13,8,9,4,5,0,1]);
}

// Preparing twice, or after the packer, keeps the same partition.
for (const h of ahead.hs) { const cells = h.lod ? h.lod.cells : h.cells; prepareStands(h); assert.equal(h.lod ? h.lod.cells : h.cells, cells); }
for (const h of lazy.hs) assert.ok(h.lod ? h.lod.cells : h.cells, 'the packer still partitions an unprepared patch');

// The waiting tile hands its tree patches over, a few a frame, and a tile that
// was shown or dropped in the meantime is skipped.
{
  const stage = [];
  const pool = { stage: (ranges, tx, tz, size, reveal) => stage.push(reveal) };
  const view = createTilePresentation(new Scene(), pool, () => {}, () => {}, () => {});
  const far = () => { const im = treeInstances(midTreeGeometry(), material, 64); im.treeSlot = 'farZ'; return { im, hs: new Set(), d: 0 }; };
  const tile = n => {
    const group = new Scene(), p = far();
    group.userData.shell = [{ q: [1] }, ...Array.from({ length: n }, () => ({ p, a: trees(30), b: [0, 0, 0, 1e9], on: false }))];
    return { group, tx: 0, tz: 0 };
  };
  const a = tile(3), b = tile(2);
  view.replace(a, null, 500);
  view.replace(b, null, 500);
  const done = e => e.group.userData.shell.filter(h => h.cells).length;
  let t = 0;
  view.prepare(1, () => t += 2); // out of time after the first patch
  assert.equal(done(a) + done(b), 1);
  stage[0](); // tile a is revealed before its turn
  view.prepare(1e9, () => 0);
  assert.equal(done(b), 2);
  assert.equal(done(a), 0, 'a shown tile is left to the packer');
  view.prepare(1e9, () => 0); // nothing left

  // A cancelled upload never gets its reveal callback. Its remaining
  // stands must not take time away from a tile that is still coming in.
  const live = tile(2), gone = tile(3), old = tile(2), next = tile(1);
  view.replace(live, null, 500);
  view.replace(gone, null, 500);
  view.prepare(1, () => t += 2);
  assert.equal(done(gone), 1);
  view.replace(old, null, 500);
  view.evict(gone);
  view.replace(next, old, 500);
  view.prepare(1, () => t += 2);
  assert.equal(done(next), 1);
  view.prepare(1, () => t += 2);
  assert.equal(done(live), 1, 'cancelled trees should not spend a slice');
  view.prepare(1e9, () => 0);
  assert.equal(done(live), 2);
  assert.equal(done(gone), 1, 'eviction after a partial slice');
  assert.equal(done(old), 0, 'replaced before its first slice');
}
// Tree shapes are measured when they are made. The street obstacles (public/carjack/carjack.js classify) tell a trunk by the box of
// its shape and measure it themselves only when there is none or the vertices changed, which, once the vertices have gone to the card,
// has the card hand them back in the middle of a frame.
{
  const { readFileSync } = await import('node:fs'), read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const streamer = read('src/streamer.js'), made = streamer.indexOf("tGeos.farG = midTreeGeometry('ginkgo');"), first = streamer.indexOf('getTPool');
  const measured = streamer.indexOf('for (const g of new Set(Object.values(tGeos))) g.computeBoundingBox();');
  assert.ok(made > 0 && measured > made && measured < first, 'every first tree shape gets its box before any tree is laid');
  assert.match(streamer, /sw = \(sl, g\) => g && \([^;]*g\.boundingBox \|\| g\.computeBoundingBox\(\)[^;]*tGeos\[sl\] = g\)/, 'and so does a loaded tree model when it takes the place');
  assert.match(read('public/carjack/carjack.js'), /if \(!g\.boundingBox \|\| g\.attributes\?\.position\?\.version\) g\.computeBoundingBox\?\.\(\);/, 'the obstacles keep a box that is there');
  // the box made ahead is the one a later measuring would give
  const g = midTreeGeometry('zelkova'); g.computeBoundingBox(); const ahead = g.boundingBox.clone(); g.boundingBox = null; g.computeBoundingBox();
  assert.ok(ahead.equals(g.boundingBox) && g.attributes.position.version === 0);
}
console.log('PASS tree-stands-ahead');
