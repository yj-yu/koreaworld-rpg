// Geometry checks use the shipped triangles and the game's existing footprint.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import sharp from 'sharp';
import { parseGlb, inspectGlb, checkGlbStats, summary } from '../public/contribute/asset-checks.mjs';

const read = f => readFileSync(new URL('../public/' + f, import.meta.url));
const { meta } = JSON.parse(read('data/landmarks-meta.json'));
const cityHall = meta.find(m => m.id === 'city-hall');
const file = cityHall.glb;
assert.equal(file, 'models/heroes/seoul-city-hall.glb');
assert.ok(cityHall.approxDims && cityHall.approxFacade);
const bytes = read(file), stats = inspectGlb(bytes);
assert.deepEqual(checkGlbStats(stats, 'landmark', file).errors, []);
const { issues } = await validateBytes(bytes);
assert.equal(issues.numErrors + issues.numWarnings, 0);
assert.ok(stats.drawCalls <= 5 && stats.tris <= 23000);
assert.ok(stats.textures.length === 2 && stats.textures.every(t => !t.uri && t.w === 1024 && t.h === 1024));
// Library from the street to the plaza, hall from behind it to the east: 45 m apart on the map.
assert.ok(stats.min[0] >= -43 && stats.max[0] <= 101);
assert.ok(stats.min[2] >= -46 && stats.max[2] <= 38);
const inside = (x, z) => cityHall.coll.some(({ pts }) => pts.reduce((o, [bx, bz], i) => {
  const [ax, az] = pts.at(i - 1);
  return (az > z) !== (bz > z) && x < (bx-ax)*(z-az)/(bz-az)+ax ? !o : o;
}, false));
for (const [x, z] of [[46, -25], [-3, 30], [-34, 5], [28, 20]]) assert.ok(inside(x, z), 'solid ' + [x, z]);
for (const [x, z] of [[-15, 5], [40, 30], [60, 5]]) assert.ok(!inside(x, z), 'open ground ' + [x, z]);
assert.ok(stats.max[1] > 67.5 && stats.max[1] <= 68);
assert.equal(stats.animations + stats.lights, 0);

// Skip image decoding in Node. Preserve the renderer's transforms and back-face culling.
const loader = new GLTFLoader().register(() => ({ name: 'SkipDecode', loadTexture: async () => new Texture() }));
const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
scene.updateMatrixWorld(true);
const hit = (x, y) => new Raycaster(new Vector3(x, y, 85), new Vector3(0, 0, -1)).intersectObject(scene, true)[0];
const lib = -3;
for (const side of [-1, 1]) {
  const wing = hit(lib + side*24, 8);
  assert.ok(wing.point.z > 33.6 && wing.point.z < 34.6);
  assert.ok(hit(lib + side*29, 8).point.z < wing.point.z, 'rounded return');
  for (let i = 0; i < 7; i++) {
    const sash = hit(lib + side*(9.56+i*2.39) + .19, 9.3);
    assert.equal(sash.object.material.name, 'CurtainWall', 'recessed library window');
    assert.ok(sash.object.material.emissiveMap);
  }
}
assert.ok(hit(lib, 17.75).point.z > 36.36, 'clock dial facing the square');
assert.ok(hit(lib, 6.1).point.z > 36.04, 'library nameplate');
assert.ok(hit(lib+.32, 2).point.z > 35.6, 'doors');
assert.ok(hit(lib, .06).point.z <= 38, 'stairs');
// Verify a smooth, growing cantilever and the rolled profile up to the roof.
for (const x of [4, 32, 59, 87]) {
  const depths = [28, 34, 40, 46, 53, 58, 61.9].map(y => hit(x, y).point.z);
  for (let i = 1; i <= 5; i++) assert.ok(depths[i] > depths[i-1], 'wave profile ' + depths);
  assert.ok(depths[5] - depths[0] > 11 && depths[6] < depths[5], 'turned roof edge');
}
const glass = hit(61, 36).object.material;
assert.ok(glass.roughness <= .3 && glass.emissiveMap);

// Sample the actual front faces after the gltfpack UV transform. A
// separate bright spot on each half pier used to split every uplight.
const { json, bin } = parseGlb(bytes);
const material = json.materials.find(m => m.name === glass.name);
async function sample(slot, id) {
  const { byteOffset = 0, byteLength } = json.bufferViews[json.images[json.textures[id].source].bufferView];
  const pixels = await sharp(bin.subarray(byteOffset, byteOffset + byteLength)).greyscale().raw().toBuffer();
  return (x, y) => {
    const h = hit(x, y), map = h.object.material[slot];
    map.updateMatrix();
    const uv = h.uv.applyMatrix3(map.matrix);
    const i = Math.floor(uv.x*1024), j = Math.floor(uv.y*1024);
    let sum = 0;
    for (let v = j-1; v <= j+1; v++) for (let u = i-1; u <= i+1; u++) sum += pixels[v*1024+u];
    return sum / 9;
  };
}
const day = await sample('map', material.pbrMetallicRoughness.baseColorTexture.index);
const night = await sample('emissiveMap', material.emissiveTexture.index);
for (const side of [-1, 1]) {
  const pier = lib + side*2.39*4.5;
  for (const dx of [-1, 1]) {
    assert.ok(day(pier+dx*.05, 9.4) > day(pier+dx*.56, 9.4) + 16, 'stone reveal in daylight');
    assert.ok(night(pier+dx*.05, 4.65) > night(pier+dx*.56, 4.65) + 80, 'centred pool of light');
  }
  assert.ok(Math.abs(night(pier-.05, 4.65) - night(pier+.05, 4.65)) < 8, 'seam across the pier');
}
// Behind the central doors, the lobby strip lights the entrance.
assert.ok(night(lib+.32, 2.62) > night(lib+2.32, 2.62) + 40, 'central doors');
assert.ok(night(lib+.32, 2.62) > night(lib+.32, 1.5) + 45, 'library lobby');


console.log('[PASS] Seoul City Hall and Library', summary(stats));
