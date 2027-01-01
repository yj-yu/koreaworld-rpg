// Keep the façade-only landmark on the Cheongnyangni building. At
// Yeongdeungpo the rail tile owns the deck and two ways under it stay open.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';
import { decodeChunk } from '../src/chunk-format.js';
import { SEOUL_ORIGIN as origin } from '../src/districts.js';
import { heightAt } from '../scripts/bake-props.mjs';

const read = file => readFileSync('public/' + file);
const json = file => JSON.parse(read(file));
const { meta } = json('data/landmarks-meta.json');
const { heroLandmarks, landmarkDemY } = json('data/world-static.json');
const { stations } = json('data/subway-stations.json');
const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

async function station(id, maxTris = 30000, maxBytes = 450000) {
  const matches = meta.filter(m => m.id === id);
  assert.equal(matches.length, 1);
  const [m] = matches;
  assert.ok(m.inline && m.approxDims && m.approxFacade && !m.far && m.near <= 900);
  assert.ok(!heroLandmarks.some(b => b.id === id), 'no duplicate map exclusion');
  assert.ok(json('i18n/en.json')[m.name]);
  const [x,z] = toXZ(m.lat, m.lon);
  assert.ok(Math.abs(landmarkDemY[id] - heightAt(x, z)) < .01);
  const b = read(m.glb);
  assert.ok(b.length < maxBytes);
  const { scene, parser } = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '');
  assert.ok(parser.json.extensionsUsed.includes('EXT_meshopt_compression'));
  assert.ok(!parser.json.images?.length);
  scene.updateMatrixWorld(true);
  let calls = 0, tris = 0, lights = 0;
  scene.traverse(o => {
    if (!o.isMesh) return;
    calls++;
    tris += o.geometry.index.count / 3;
    assert.ok(o.geometry.attributes.color);
    if (o.material.emissive?.getHex()) lights++;
  });
  assert.ok(calls <= 6 && lights >= 1 && tris < maxTris);
  const bounds = new Box3().setFromObject(scene, true);
  // Roof halls and plant may rise above the parapet, up to two storeys.
  assert.ok(bounds.max.y - m.h > -1 && bounds.max.y - m.h < 8, 'roof height');
  const exits = stations.find(s => s.name + '역' === m.name).exits.map(([lat,lon]) => {
    const [u,v] = toXZ(lat,lon);
    return [u-x, v-z];
  });
  console.log(id, calls, 'draws,', tris, 'triangles,', b.length, 'bytes');
  return { scene, m, x, z, exits };
}

const east = await station('cheongnyangni-station');
assert.ok(east.m.coll.length > 18 && east.m.coll.every(c => c.pts.length >= 4 && c.h < 10));
const { buildings } = decodeChunk(read('chunks/c_12_-4.bin'));
const block = buildings.find(b => b.h === east.m.h && b.pts.length === 144);
assert.ok(block);
const walls = Array.from({ length: block.pts.length / 2 }, (_, i) =>
  [block.pts[2*i] - east.x, block.pts[2*i+1] - east.z]);
function distance(x,z,[a,b],[c,d]) {
  const u = c-a, v = d-b;
  const t = Math.min(1, Math.max(0, ((x-a)*u + (z-b)*v) / (u*u + v*v)));
  return Math.hypot(x-a-u*t, z-b-v*t);
}
let below = 0;
east.scene.traverse(o => {
  if (!o.isMesh) return;
  const p = o.geometry.attributes.position, v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
    if (v.y >= 4.8) continue;
    below++;
    // Relief stays on the wall and the plaza furniture leaves a wide strip before it.
    const gap = Math.min(...walls.map((a,j) => distance(v.x,v.z,a,walls[(j+1)%walls.length])));
    assert.ok(gap < .5 || (gap > 2.5 && v.x < -95), 'blocks the plaza '+[v.x,v.y,v.z,gap]);
    assert.ok(east.exits.every(([x,z]) => Math.hypot(v.x-x,v.z-z) > 4), 'exit clearance');
  }
});
assert.ok(below > 0);

const west = await station('yeongdeungpo-station', 45000, 650000);
assert.equal(west.m.coll.length, 3);
const deck = json('rail/s_-2_1.json').h['-7,5'].find(([p]) => p[0] === -61841 && p[1] === 57097);
assert.ok(deck);
const ry = west.m.coll[0].ry, c = Math.cos(ry), s = Math.sin(ry);
const local = (u,h,v) => new Vector3(u*c+v*s, h, -u*s+v*c);
for (const part of west.m.coll) {
  assert.equal(part.ry, ry);
  assert.ok(Math.abs(part.h + landmarkDemY[west.m.id] - deck[2]/10) < .03, 'plinth meets rail deck');
  const us = part.pts.map(([u]) => u);
  for (const u of [-56,-42,-36,-9,0,9]) {
    assert.ok(u < Math.min(...us) || u > Math.max(...us), 'passage collider');
  }
  for (const [x,z] of west.exits) {
    const u = c*x-s*z, v = s*x+c*z;
    assert.ok(u < Math.min(...us) || u > Math.max(...us) || v < 0 || v > 27);
  }
}
for (const u of [-56,-54,-50,-46,-44,-40,-36,-9,-6,-3,0,3,6,9]) {
  for (const y of [-.2,0,1.8,3.5]) {
    const ray = new Raycaster(local(u,y,-10), local(0,0,1), 0, 60);
    assert.ok(!ray.intersectObject(west.scene, true).length, 'opening under the station');
  }
}

// The two fitted ceiling bays sit just below the streamed railway slab.
// Check the compressed mesh with the actual transform, not the design height.
const slab = deck[2] / 10 - landmarkDemY[west.m.id];
for (const [center, width, start] of [[-46.5, 25.02, 6.68], [-.5, 21.02, .35]]) {
  for (const offset of [-.32, 0, .32]) {
    for (const v of [start + 18, 26, 32, 39]) {
      const ray = new Raycaster(local(center + width * offset, 0, v), new Vector3(0, 1, 0), 0, slab);
      const [ceiling] = ray.intersectObject(west.scene, true);
      assert.ok(ceiling && slab - ceiling.distance > .05 && slab - ceiling.distance < .4, 'ceiling clearance');
    }
  }
}
