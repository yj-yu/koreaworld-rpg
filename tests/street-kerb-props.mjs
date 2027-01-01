// Pedestrian fences run along the kerb and stop where people cross; planters stand in the row of the trees (public/app-ext/kerb-line.js).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { kerbLine, kerb, PANEL, REACH, SETBACK, TREE_LINE } from '../public/app-ext/kerb-line.js';
import { ROAD } from '../scripts/lib/prop-kit/road.mjs';
import { doubled } from '../scripts/patches/street-block-benches.mjs';

// asphalt north of edge(x), pavement south of it
const world = (edge = () => 0, pk = {}, sideStreet = () => false) => ({
  kindAt: (x, z) => z < edge(x) || sideStreet(x) ? 1 : 2, sidewalkAt: () => 5, surfaceAt: () => 5, hasRoad: () => pk, roadReady: () => true,
});
const YAW = Math.PI, ends = ([x, , z, a]) => [-1, 1].map(s => [x + Math.cos(a) * s * PANEL / 2, z - Math.sin(a) * s * PANEL / 2]);

{ // a straight kerb: a full run, end to end, at the set-back
  const run = kerbLine(world()).fence(250, 5, .4, YAW);
  assert.equal(run.length, 2 * REACH + 1);
  const xs = run.map(p => p[0]).sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) assert.ok(Math.abs(xs[i] - xs[i - 1] - PANEL) < 1e-6, 'panels share a post');
  for (const p of run) assert.ok(Math.abs(p[2] - SETBACK) < .11, 'set back from the kerb');
}
{ // a bend: posts still meet and no post stands on the road
  const c = world(x => (x - 250) ** 2 / 80), run = kerbLine(c).fence(250, 5, .4, YAW), all = run.flatMap(ends);
  assert.ok(run.length >= 4);
  for (const [x, z] of all) assert.equal(c.kindAt(x, z), 2);
  assert.equal(all.filter(([x, z]) => all.filter(([u, v]) => Math.hypot(x - u, z - v) < .02).length === 1).length, 2, 'one line with two loose ends');
}
{ // a side street and a bus stop end the run; no kerb, no fence; no roads yet, no answer
  const side = kerbLine(world(undefined, undefined, x => x > 253)).fence(250, 5, .4, YAW);
  assert.ok(side.length && side.every(p => ends(p).every(([x]) => x <= 253)));
  const line = kerbLine(world()), stop = line.fence(250, 5, .4, YAW, x => x < 252.5);
  assert.ok(stop.every(p => p[0] < 252.5) && stop.length < 2 * REACH + 1);
  line.seen('a stop went'); assert.equal(line.fence(250, 5, .4, YAW).length, 2 * REACH + 1, 'laid again once more is known');
  assert.deepEqual(kerbLine(world(() => -9)).fence(250, 5, .4, YAW), []);
  assert.equal(kerbLine({ ...world(), hasRoad: () => null }).fence(250, 5, .4, YAW), null);
}
{ // a planter leaves the guide strip (2.2 to 2.5 m) for the row of the trees and stays off the trunks
  const line = kerbLine(world()), [x, z] = line.planter(250, 2.05, YAW, []);
  assert.ok(Math.abs(z - TREE_LINE) < .11 && Math.abs(x - 250) < 1e-6);
  const beside = line.planter(250, 2.05, YAW, [{ x: 250, z: TREE_LINE }]);
  assert.ok(Math.hypot(beside[0] - 250, beside[1] - TREE_LINE) >= 1.5);
  assert.equal(kerb(world(), 250, .4, 0, -1) > .3, true);
  // the posts of banner boards come in after the planters: they are handed over like trees, and the row is looked at again
  const read = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
  assert.match(read('props-ext/banner-boards.js'), /bannerBoards = \{[^;]*posts: colls\.map/);
  assert.match(read('app-ext/rooftops.js'), /line\.planter\([^;]*\.\.\.posts\]/);
  assert.match(read('app-ext/rooftops.js'), /seenB && scene\.userData\.bannerBoards/);
}
{ // the model: one 2 m panel, no bollards of its own, light enough to repeat
  const meta = JSON.parse(fs.readFileSync(new URL('../public/data/rooftop-props-meta.json', import.meta.url))), i = meta.files.indexOf('seoul-bollard-fence');
  assert.deepEqual(meta.obstacles[i], [[-.68, 0, .35, .07, .93], [0, 0, .34, .07, .93], [.68, 0, .35, .07, .93]], 'three short boxes, so that the box round a slanting panel leaves the trees alone');
  const tris = JSON.parse(fs.readFileSync(new URL('../data/asset-watermark-registry.json', import.meta.url)));
  const t = Object.values(tris.assets || tris.files || tris).flat().find(a => a?.path === 'models/seoul-bollard-fence-far.glb');
  assert.ok(t.tris <= 60, 'far panel ' + t.tris);
  assert.ok(ROAD, 'kit loads');
}
{ // the collider: a fence stops a walker, and leaves room for the arm of a lamp
  const { ChunkCollider } = await import('../src/streamer.js'), c = new ChunkCollider();
  const box = { pts: [9, 9.93, 11, 9.93, 11, 10.07, 9, 10.07], x0: 9, x1: 11, z0: 9.93, z1: 10.07, top: 5.93, bx: 0, rt: 4 };
  c.propObstacles = [box];
  assert.ok(c.push({ x: 10, z: 10.2 }, .3, 5)); assert.equal(c.hits({ x: 10, z: 10.2 }, .45), false);
  assert.match(fs.readFileSync(new URL('../public/app-ext/rooftops.js', import.meta.url), 'utf8'), /i === 10\) \{ box\.bx = 0; box\.rt = y - 1; \}/);
}
assert.equal((await doubled('hongdae-street'))[1], 0, 'no block bench under a surveyed one');
console.log('[PASS] kerb line: fences in runs, planters with the trees, benches once');
