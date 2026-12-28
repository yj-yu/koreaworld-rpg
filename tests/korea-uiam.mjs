// Exercise the low-detail streamer, including the bank and reflective water.
// A WorldCover-only mock would miss the broad-lake exclusion in korea-stream.
import assert from 'node:assert/strict';
import { createLine } from '../public/cableways/line.js';
import { THREE, S, D, manifest, overviewBuf, createZeroHitch, getJ } from '../scripts/stream-test-world.mjs';

D.setSeoulDistrictBoundaries(await getJ('data/seoul-district-boundaries.json'));
const local = globalThis.fetch;
globalThis.fetch = (url, opts) => /^https?:/.test(url)
  ? Promise.resolve(new Response(null, { status:404 })) : local(url, opts);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16/9, 1, 30000);
globalThis.location.search = '?pool=0';
const stream = S.createChunkStreamer(scene, manifest, overviewBuf, null, createZeroHitch({ scene, camera }));
stream.setQuality('low');
const kr = await stream.enableKorea();
const spec = (await getJ('data/cableways/ropeways.json')).lines.find(l => l.id === 'samaksan');
const o = manifest.origin, xz = (lat, lon) => [(lon-o.lon)*o.kx, (o.lat-lat)*o.kz];
const land = stream.terrainHeightAt, wet = (x,z) => S.coverAt(x,z) === 3;
const line = createLine(spec, xz, land, wet), [leg] = line.legs;
const n = Math.ceil(leg.length / 20);
const at = i => [leg.x + leg.u*leg.length*i/n, leg.z + leg.v*leg.length*i/n];
const ready = async (x,z) => {
  if (!stream.groundReady(x,z)) await stream.ensureArrivalGround(x,z);
  assert.ok(stream.groundReady(x,z));
};
for (let i=0; i<=n; i++) await ready(...at(i));
const water = Array.from({ length:n+1 }, (_,i) => wet(...at(i)));
assert.equal(n, 182);
// Two channels across a dry island, then the inlet at the western bridge.
for (const i of [5, 17, 28, 39, 49, 80, 94, 98, 119]) assert.ok(water[i], 'dry crossing ' + i);
for (const i of [0, 3, 51, 65, 78, 100, 116, 120, 182]) assert.ok(!water[i], 'flooded bank ' + i);
assert.equal(water.filter(Boolean).length, 69);
line.plan();
assert.ok(leg.sup.length > 3);
for (const [s] of leg.sup.slice(1,-1)) {
  assert.ok(!wet(leg.x + leg.u*s, leg.z + leg.v*s), 'a tower stands in the reservoir');
}
// Neither the cable stations nor the city station should be lowered.
for (const [p, y] of [[line.at[0], 78.28], [line.at[1], 318.66]]) assert.ok(Math.abs(p.y-y) < .1);
for (const [tx,tz] of [[62,-34], [62,-33], [61,-33], [61,-32], [60,-32]]) {
  const lake = kr.getLakeData(tx, tz);
  assert.ok(lake?.idx.length >= 3 && lake.idx.length % 3 === 0);
  for (let k=1; k<lake.pos.length; k+=3) assert.ok(Math.abs(lake.pos[k]-72.9) < .001);
}
for (const [x,z] of [[61428,-30004], [61409,-29750], [61361,-29400], [65210,-35310]]) {
  await ready(x,z);
  assert.ok(!wet(x,z));
}
assert.ok(Math.abs(land(61428,-30004)-77) < 1, 'dam road should join its bank');
assert.ok(Math.abs(land(65210,-35310)-91.4) < .3, 'city station altered');
await ready(64170,-35900);
assert.ok(!wet(64170,-35900) && Math.abs(land(64170,-35900)-74.3) < .3, 'bridge abutment bank');
// Three overlapping 20 m sweeps around the western spur. Check both
// running lanes of the last bend, where the broad bank meets the hill.
await ready(61160,-34832);
for (const side of [-2.75,0,2.75]) {
  for (let i=0; i<3; i++) {
    const x = 61184 - 4*i - .6*side, z = -34815 - 3*i + .8*side;
    assert.ok(!wet(x,z) && !wet(x-16,z-12));
    assert.ok(Math.abs(land(x,z)-land(x-16,z-12)) < 2.3, 'steep west bend '+[x,z]);
  }
}
// Ask both tiles for the same node instead of using the point query,
// which can only return one side. No source DEM or map is required.
const inlet = async tx => {
  const { heights, cover, n, x0, z0, cell } =
    S.decodeSurfaceTile(await kr.buildTerrain(tx,-34));
  const q = (65000-x0)/cell + n*((-33750-z0)/cell);
  assert.equal(cover[q],3,'inlet cut off from the river on tile '+tx);
  return heights[q];
};
assert.ok(Math.abs(await inlet(65)-await inlet(64)) < .11, 'split inlet bed');
console.log('[PASS] Uiam lake offline. 69 wet samples, dry towers and stations, five level water tiles.');
process.exit(0);
