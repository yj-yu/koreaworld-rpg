// Regional bus signs and foundations can be placed from the overview
// before terrain arrives. Exercise stationary travel and real shoreline
// corrections from the offline world, with no external DEM requests.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { make } from '../public/props/rural-stops.js';
import { mergeParts, warm } from '../src/street-props.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { sampleTri } from '../src/streamer.js';
import { decodeTerrainTile } from '../src/chunk-format.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const { create, placeStop } = make({ THREE, mergeParts, warm });
const scene = new THREE.Scene();
const user = scene.userData;
let height, ready, probes = 0;
const layer = create({
  scene, isLowSpec: () => true, heightAt: (x, z) => height(x, z),
  streamer: { hasTerrainAt(x, z) { probes++; return ready(x, z); } },
});
const attrs = [layer.mesh.instanceMatrix, layer.mesh.instanceColor, layer.mesh.geometry.getAttribute('stopPart')];
function ranges() {
  for (const a of attrs) {
    assert.equal(a.updateRanges.length, 1);
    assert.equal(a.updateRanges[0].start, 0);
    assert.equal(a.updateRanges[0].count, layer.mesh.count * a.itemSize);
  }
}
const stop = { x: 1001, z: 400, tx: 1, tz: 0, v: 1 };
function visit(xs) {
  user.xs = xs;
  user.xsV = (user.xsV || 0) + 1;
  layer.update(.016, xs[0]);
  ranges();
}

// Only the sign and the western end of this shelter touch the late tile.
let west = false;
ready = x => west || x >= 1000;
height = x => ready(x) ? 4 : 17;
visit([stop]);
const old = layer.items;
assert.equal(old.at(-1).y, 19.35);
layer.update(.3, stop);
assert.equal(layer.items, old);
west = true;
layer.update(.3, stop);
assert.deepEqual(layer.items, placeStop(stop, height));
assert.equal(layer.items.at(-1).y, 6.35);
const count = probes;
const version = attrs[0].version;
for (let i = 0; i < 200; i++) layer.update(.016, stop);
assert.equal(probes, count, 'no probing resolved terrain');
assert.equal(attrs[0].version, version, 'no stationary uploads');
visit([stop, { ...stop, x: 1020 }]);
assert.equal(layer.mesh.count, 30);
visit([stop]);
assert.equal(layer.mesh.count, 15);
user.xsE = [{ ...stop, v: 0, k: 2, z: 430 }];
user.xsEV = 1;
layer.update(.016, stop);
assert.equal(layer.mesh.count, 18);
ranges();
user.xsE = [];
user.xsEV++;

const read = path => JSON.parse(fs.readFileSync('public/' + path + '.json'));
const manifest = read('chunks/manifest');
const original = globalThis.fetch;
globalThis.fetch = async url => {
  const path = 'public/' + String(url).replace(/^\.?\//, '');
  if (String(url).includes('://') || !fs.existsSync(path)) return new Response(null, { status: 404 });
  return new Response(fs.readFileSync(path));
};
let total = 0, large = 0;
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  // Coastal sample, no claim about national frequency. Exclude points
  // near tile edges so isolation can be checked in a single source tile.
  for (const id of ['-1_22','-1_28','-3_22','-4_25','-5_30','-5_20','0_21','1_21','2_20','4_21','6_20','7_20','9_19','11_17','13_15','-5_4','-4_7','-5_2']) {
    if (!fs.existsSync('public/korea/bs_' + id + '.json')) continue;
    const xs = read('korea/bs_' + id).map(([x, z, tx, tz, name]) =>
      ({ x: x / 10, z: z / 10, tx: tx / 1000, tz: tz / 1000, name, v: 1 }));
    const rural = xs.filter(f => xs.filter(g => Math.hypot(f.x - g.x, f.z - g.z) < 400).length <= 2 &&
      [f.x, f.z].every(v => Math.abs(v % 1000) > 8 && Math.abs(v % 1000) < 992 &&
        Math.abs(v % 16000) > 400 && Math.abs(v % 16000) < 15600));
    for (const s of rural.slice(0, 6)) {
      const t = decodeTerrainTile(await kr.buildTerrain(Math.floor(s.x / 1000), Math.floor(s.z / 1000)), true);
      height = kr.macroHeightAt;
      ready = () => false;
      visit([s]);
      const pole = layer.items.at(-1);
      height = (x, z) => sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
      ready = () => true;
      const expected = placeStop(s, height);
      if (Math.abs(pole.y - expected.at(-1).y) > .5) large++;
      layer.update(.3, s);
      assert.deepEqual(layer.items, expected, id + ' ' + s.name);
      ranges();
      total++;
    }
  }
  assert.ok(total >= 75 && large >= 25);
  console.log('Coastal stop sample', total, 'initial pole errors over 0.5 m', large, 'remaining', 0);
} finally {
  globalThis.fetch = original;
  layer.dispose();
}
layer.update(1, stop);
assert.equal(layer.stops.length, 0);
assert.equal(scene.children.length, 0);
