// Exercise the handoff from fitted Three.js instances to the streamed
// signage layer. No remote board directory is needed at regional stops.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene } from 'three';
import { createBusStops } from '../src/props/bus-stops.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { createBusBoards } from '../public/props-ext/bus-boards.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path + '.json', import.meta.url)));
setTrafficMeta(read('data/traffic-meta'));
const scene = new Scene();
const layer = createBusStops({
  scene, graph: { busStops: [], edges: [] },
  manifest: { origin: { lat: 37.56, lon: 126.97, kx: 88000, kz: 111000 } },
  heightAt: () => 10, coverAt: () => 0, isLowSpec: () => true,
  streamer: { hasTerrainAt: () => true, roadWaysAround: () => [], committedCount: 1 },
  coll: { push: () => null }, streetlights: { lamps: [], version: 1 },
});
const mesh = layer.shelters;
let glyphs = [], requests = 0, resolve;
const legends = new Set();
const deps = {
  line(atlas, uv, positions, u, i, text) {
    glyphs.push(text);
    positions.push(0, 0, 0);
  },
  legendMesh(atlas, positions) {
    const label = {
      text: glyphs, removeFromParent() { legends.delete(this); },
      geometry: { attributes: { color: { array: new Float32Array(positions.length) } }, dispose() {} },
    };
    legends.add(label);
    glyphs = [];
    return label;
  },
};
const drawn = () => {
  assert.equal(legends.size, 1);
  return [...legends][0].text;
};
const tiles = [['-1_16', '4030'], ['-3_1', '18411'], ['0_-2', '8117']];
const { fetch, document } = globalThis;
let boards;
try {
  globalThis.document = { baseURI: 'https://scene.test/' };
  globalThis.fetch = () => {
    requests++;
    return new Promise(done => { resolve = done; });
  };
  const view = { userData: scene.userData, getObjectByName: name => scene.getObjectByName(name), add() {} };
  for (const [tile, id] of tiles) {
    const xs = read('korea/bs_' + tile).map(([x, z, tx, tz, name, ref, routes]) =>
      ({ x: x / 10, z: z / 10, tx: tx / 1000, tz: tz / 1000, name, ref, routes }));
    const stop = xs.find(f => f.ref === id && f.routes);
    assert.ok(stop, tile);
    scene.userData.xs = xs;
    scene.userData.xsV = (scene.userData.xsV || 0) + 1;
    layer.update(1, stop, 'day');
    boards ||= createBusBoards(deps, view);
    assert.equal(mesh.userData.busLabels, layer.stops);
    assert.equal(mesh.count, layer.stops.length);
    assert.equal(requests, 0);
    assert.equal(boards.busy, false);
    for (const caption of [stop.name, stop.ref, ...stop.routes.split(';').slice(0, 8)]) {
      assert.ok(drawn().includes(caption), caption);
    }
  }

  // A new owner at the very same pose must replace the prior captions,
  // even with an unrelated nearby stop at a shorter distance.
  const { x, z } = scene.userData.busLabelView;
  const refresh = scene.userData.refreshBusLabels;
  const labels = mesh.userData.busLabels;
  const at = labels.findIndex(p => p.regionalStop.ref === '8117');
  assert.ok(at >= 0);
  labels[at].regionalStop = { name: 'Replacement', ref: '321', routes: 'Red;Green', x: x + 6, z };
  refresh();
  assert.ok(drawn().includes('Replacement') && drawn().includes('Green'));
  assert.ok(!drawn().includes('8117'));

  // Simulate a mixed batch. Do not hold regional signs back while the
  // directory is pending, or keep old signs after the final owner leaves.
  const another = labels.findIndex((p, i) => i !== at && Math.hypot(p.x - x, p.z - z) < 140);
  assert.ok(another >= 0);
  delete labels[another].regionalStop;
  refresh();
  assert.equal(requests, 1);
  assert.ok(boards.busy && drawn().includes('Replacement'));
  for (const label of labels) delete label.regionalStop;
  refresh();
  assert.equal(legends.size, 0);
  resolve({ json: async () => ({ s: [] }) });
  await new Promise(done => setImmediate(done));
  assert.equal(boards.busy, false);
} finally {
  boards?.dispose();
  layer.dispose();
  globalThis.fetch = fetch;
  if (document === undefined) delete globalThis.document;
  else globalThis.document = document;
}
assert.equal(legends.size, 0);
assert.equal(mesh.userData.busLabels, undefined);
console.log('Regional bus boards passed, no Seoul requests across', tiles.length, 'tiles');
