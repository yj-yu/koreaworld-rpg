// Startup may finish before a texture does. Late textures must still become visible.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RepeatWrapping, LinearMipmapLinearFilter, SRGBColorSpace, NoColorSpace } from 'three';
import { installPbrTextures } from '../src/pbr-textures.js';

const { ui } = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url)));
const uniforms = ui.r01.map(names => Object.fromEntries(names.split(',').map(k => [k, { value: 0 }])));
const street = { tScanTint: { value: null }, tScanRelief: { value: null }, uScans: { value: 0 } };
for (const k of ['StreetGrain', 'StreetWear', 'Turf', 'RoadAge']) {
  street['u' + k] = { value: 0 };
  street['t' + k] = { value: null };
}
street.uExterior = { value: 0 };
const mats = { road: {}, wall: {}, glass: {}, shop: {}, trunk: { color: { setRGB() {} }, normalScale: { set() {} } } };
const requests = new Map(), registered = new Set();
const sizes = { exterior_finishes: 1024, facade_detail_atlas: 1024 };
const removed = new Set();
const fake = name => ({
  name, image: {name, width:sizes[name] || 512, height:sizes[name] || 512},
  dispose() { assert.ok(!removed.has(name)); removed.add(name); },
});
const read = ({name}, size) => {
  const pixels = new Uint8Array(size*size*4);
  const i = ui.pbr.indexOf(name);
  pixels.set([i,i+32,i+64,255]);
  pixels.set([i+1,i+33,i+65,255],pixels.length-4);
  return pixels;
};
const ready = installPbrTextures({
  read,
  ui, mats, street, uniforms, normalMap: 'normalMap',
  load: name => new Promise(resolve => requests.set(name, resolve)),
  register(texture) {
    assert.ok(!registered.has(texture));
    registered.add(texture);
  }
}, 1);
const finish = (name, tex) => requests.get('textures/' + name + '.webp')(tex);
const late = ['scan_relief', 'exterior_finishes', 'facade_detail_atlas', 'street_grain', 'turf', 'granite_wall_normal'];
for (const name of ui.pbr) if (!late.includes(name)) finish(name, name === 'street_wear' ? null : fake(name));
await ready;
assert.equal(requests.size, ui.pbr.length);
assert.equal(street.uScans.value, 0);
assert.equal(street.tScanTint.value, null);
assert.equal(street.uExterior.value, 0);
assert.equal(street.uTurf.value, 0);
assert.equal(street.uStreetWear.value, 0);
assert.equal(uniforms[0].uR01Fac.value, 0);
assert.equal(mats.road.roughnessMap.name, 'street_pbr');
const w = uniforms[0];
assert.equal(w.uR01Giwa.value,1);
assert.equal(w.uR01Granite.value,0);
assert.equal(w.uWallRough.value,1);
const rgb=w.tR01Colour.value, data=w.tR01Data.value;
assert.equal(rgb.colorSpace,SRGBColorSpace);
assert.equal(data.colorSpace,NoColorSpace);
for(const [t,depth] of [[rgb,2],[data,3]]) {
  assert.ok(t.isDataArrayTexture && t.generateMipmaps);
  assert.equal(t.image.depth,depth);
  assert.equal(t.minFilter,LinearMipmapLinearFilter);
  assert.equal(t.wrapT,RepeatWrapping);
  assert.equal(t.anisotropy,8);
}
assert.equal(data.image.data[512*512*4],0);
assert.deepEqual(Array.from(data.image.data.slice(-4)),[1,33,65,255]);
for (const name of late) finish(name, fake(name));
await new Promise(resolve => setImmediate(resolve));
assert.equal(street.uScans.value, 1);
assert.equal(street.tScanTint.value.name, 'scan_tint');
assert.equal(street.tScanRelief.value.name, 'scan_relief');
assert.equal(street.uExterior.value, 1);
assert.equal(street.uTurf.value, 1);
assert.equal(street.tTurf.value.name, 'turf');
assert.equal(street.uRoadAge.value, 1);
assert.equal(street.tRoadAge.value.name, 'road_age');
assert.equal(w.tR01Data.value,data);
assert.equal(w.tR01Colour.value,rgb);
assert.equal(w.uR01Granite.value,1);
assert.equal(rgb.image.data[0],5);
assert.equal(rgb.image.data[512*512*4],7);
assert.equal(data.image.data[0],6);
assert.equal(data.image.data[512*512*4],8);
assert.equal(data.image.data[512*512*8+1],32);
assert.equal(street.uStreetWear.value, 0);
assert.equal(street.tStreetGrain.value, mats.road.map);
assert.equal(uniforms[0].uR01Fac.value, 1);
assert.equal(uniforms[0].tR01BrickA.value.name, 'villa_brick_albedo');
const atlas=w.tR01At.value;
assert.equal(atlas.colorSpace,NoColorSpace);
assert.deepEqual(Array.from(atlas.image.data.slice(0,3)),[16,48,14]);
assert.deepEqual(Array.from(atlas.image.data.slice(-4,-1)),[17,49,15]);
assert.equal(removed.size,7);
assert.equal(registered.size, ui.pbr.length - 1 - 4);
assert.ok(registered.has(rgb) && registered.has(data) && registered.has(atlas));
console.log('[PASS] Late maps and paired facade textures bind once after startup. Failed maps keep fallback.');

// A failed relief map must release its orphaned partner. Never leave
// partially bound scan uniforms or disable the older turf material.
const fallback = { ...street, tScanTint: {}, tScanRelief: {}, uScans: { value: 0 } };
const disposed = [];
await installPbrTextures({
  ui, mats, uniforms, street: fallback, normalMap: 'normalMap', register() {},
  load: async path => path.includes('scan_relief') ? null : { dispose() { disposed.push(path); } }
});
// The mock has no image data. Reject all unusable wall layers and
// release the orphaned brick as well as the missing scan's partner.
assert.deepEqual(disposed.sort(), [
  'wall_rough','hanok_giwa_albedo','hanok_giwa_normal','granite_wall_albedo',
  'granite_wall_normal','villa_brick_albedo','facade_detail_atlas','exterior_finishes','scan_tint',
].map(n => 'textures/'+n+'.webp').sort());
assert.equal(fallback.uScans.value, 0);
assert.equal(fallback.uTurf.value, 1);
