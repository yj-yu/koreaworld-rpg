// Exercise the complete regional loader and live worker on local game
// terrain. Missing DEM samples or a steep slope may suppress a drawing.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kr, workerFor } from '../scripts/lib/regional-worker.mjs';
import { decodeChunk } from '../src/chunk-format.js';
import { axis } from '../public/structs/overpasses/axis.js';

import { ChunkCollider, createDeckSampler } from '../src/streamer.js';

function traverse(cell, output, paths) {
  const collider = new ChunkCollider();
  const { tx, tz } = cell, key = tx + ',' + tz;
  collider.setChunk(key, output.coll);
  collider.setRoad(key, output.road);
  const loaded = new Map([[key, { tx, tz, lod: 'near', rs: output.roadSegs }]]);
  const deckAt = createDeckSampler(loaded, () => 1);
  let steps = 0;
  for (const { pts, ys } of paths) for (const direction of [-1, 1]) {
    let i = direction < 0 ? pts.length - 1 : 0;
    let standing = ys[i];
    for (; pts[i + direction]; i += direction) {
      const [x, z] = pts[i], [u, v] = pts[i + direction];
      const distance = Math.hypot(u - x, v - z);
      const dt = ys[i + direction] - ys[i];
      assert.ok(Math.abs(dt) <= .62 * distance);
      const count = Math.ceil(distance / .12);
      for (let k = 1; k <= count; k++) {
        const p = { x: x + (u - x) * k / count, z: z + (v - z) * k / count };
        const y = ys[i] + dt * k / count;
        assert.ok(!collider.push(p, .35, standing + .5), 'blocked on crossing ' + key);
        standing = Math.max(deckAt(p.x, p.z, standing, 1.2), collider.surfaceAt(p.x, p.z, standing, 1.2));
        assert.ok(Math.abs(standing - y) < .18, 'lost crossing surface ' + key);
        steps++;
      }
    }
  }
  return steps;
}

const index = JSON.parse(readFileSync(new URL('../public/data/regional-footways/index.json', import.meta.url)));
const size = mesh => Object.values(mesh).reduce((n, v) => n + (v?.byteLength || 0), 0);
let steps = 0, shown = 0, maxBytes = 0, maxTriangles = 0;
for (const row of index.overpasses) {
  const [tx, tz] = row, { half, at } = axis(row);
  const { raw } = await kr.buildChunk(tx, tz);
  const { roads, buildings } = decodeChunk(raw);
  const crossing = { bores: kr.boresOf(tx, tz), decks: kr.decksOf(tx, tz), walks: kr.walksOf(tx, tz) };
  const { run } = await workerFor({ tx, tz, raw, roads, buildings, crossing });
  const before = run(undefined, true);
  crossing.overpass = kr.overpassOf(tx, tz);
  assert.deepEqual(crossing.overpass, row, 'directory row available after regional chunk preparation');
  const after = run(undefined, true);
  const joins = ([x, z], [a, b]) => Math.hypot(x - a, z - b) < .03;
  const matches = r => r.bridge && r.c === 7 && (joins(r.pts[0], at(-half)) || joins(r.pts[0], at(half)));
  assert.ok(!before.roadSegs.some(matches));
  const paths = after.roadSegs.filter(matches);
  if (!paths.length) {
    assert.equal(after.road.idx.length, before.road.idx.length, 'a declined site must not leave partial geometry');
    continue;
  }
  assert.equal(paths.length, 3);
  assert.ok(paths.every(p => p.ys.every(Number.isFinite)));
  const deck = paths.find(p => joins(p.pts[0], at(-half)) && joins(p.pts.at(-1), at(half)));
  assert.ok(deck);
  for (const path of paths) if (path !== deck) {
    assert.ok(Math.abs(path.ys[0] - deck.ys[0]) < .01);
    assert.ok(path.ys[0] > path.ys.at(-1));
  }
  maxTriangles = Math.max(maxTriangles, (after.road.idx.length - before.road.idx.length) / 3);
  maxBytes = Math.max(maxBytes, size(after.road) - size(before.road));
  steps += traverse({ tx, tz }, after, paths);
  shown++;
}
assert.ok(shown >= 30 && steps > 10000 && maxTriangles < 5000 && maxBytes < 450000);
console.log('[PASS] regional terrain', { cells: index.overpasses.length, shown, steps, maxTriangles, maxBytes });
