// Startup may finish before a texture does. Late textures must still become visible.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RepeatWrapping, LinearMipmapLinearFilter, SRGBColorSpace, NoColorSpace } from 'three';
import { installPbrTextures } from '../src/pbr-textures.js';
import { begin } from '../public/lib/lite.js';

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
const sizes = { exterior_finishes: 1024, facade_detail_atlas: 1024, scan_start: 1024 };
// The full ground scans wait until play has begun. One small sheet stands in for both.
const asked = [...ui.pbr.filter(name => !name.startsWith('scan_')), 'scan_start'];
const removed = new Set();
const fake = name => ({
  name, image: {name, width:sizes[name] || 512, height:name === 'scan_start' ? 1536 : sizes[name] || 512},
  dispose() { assert.ok(!removed.has(name)); removed.add(name); },
});
const read = ({name}, size, height) => {
  if (name === 'scan_start') { // each plane is one value: the sheet arrives upside down, blue first
    assert.deepEqual([size, height], [1024, 1536]);
    const pixels = new Uint8Array(size*height*4);
    for (let y=0;y<height;y++) for (let x=0;x<size;x++) pixels.fill(10*(3-(y>>9))+(x>>9),(y*size+x)*4,(y*size+x)*4+4);
    return pixels;
  }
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
const late = ['scan_start', 'exterior_finishes', 'facade_detail_atlas', 'street_grain', 'turf', 'granite_wall_normal'];
for (const name of asked) if (!late.includes(name)) finish(name, name === 'street_wear' ? null : fake(name));
await ready;
assert.deepEqual([...requests.keys()].sort(), asked.map(name => 'textures/' + name + '.webp').sort());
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
for (const [key, first] of [['tScanTint', 10], ['tScanRelief', 11]]) {
  const t = street[key].value;
  assert.deepEqual([t.image.width, t.image.height, t.colorSpace, t.anisotropy, t.generateMipmaps, t.minFilter, t.wrapS], [512, 512, NoColorSpace, 8, true, LinearMipmapLinearFilter, RepeatWrapping]);
  for (const at of [0, 512 * 512 * 4 - 4]) assert.deepEqual(Array.from(t.image.data.slice(at, at + 4)), [first, first + 10, first + 20, 255]);
}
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
assert.equal(removed.size,8);
assert.equal(registered.size, ui.pbr.length - 1 - 4);
assert.ok(registered.has(rgb) && registered.has(data) && registered.has(atlas));
console.log('[PASS] Late maps and paired facade textures bind once after startup. Failed maps keep fallback.');

// Without the sheet of ground scans never leave
// partially bound scan uniforms or disable the older turf material.
const fallback = { ...street, tScanTint: {}, tScanRelief: {}, uScans: { value: 0 } };
const disposed = [];
await installPbrTextures({
  ui, mats, uniforms, street: fallback, normalMap: 'normalMap', register() {},
  load: async path => path.includes('scan_start') ? null : { dispose() { disposed.push(path); } }
});
// The mock has no image data. Reject all unusable wall layers and
// release the orphaned brick.
assert.deepEqual(disposed.sort(), [
  'wall_rough','hanok_giwa_albedo','hanok_giwa_normal','granite_wall_albedo',
  'granite_wall_normal','villa_brick_albedo','facade_detail_atlas','exterior_finishes',
].map(n => 'textures/'+n+'.webp').sort());
assert.equal(fallback.uScans.value, 0);
assert.equal(fallback.uTurf.value, 1);

// A request for Lite alone is not enough. Until the plain shaders are installed we need the fallback maps.
const lite = { __koopLite: 1, innerWidth: 844, innerHeight: 390, devicePixelRatio: 3 };
const requested = async () => {
  const files = [];
  await installPbrTextures({ ui, mats, uniforms, street: fallback, normalMap: 'normalMap', register() {},
    load: async file => { files.push(file.slice(9, -5)); return null; } });
  return files.sort();
};
globalThis.__koopLite = lite.__koopLite;
assert.deepEqual(await requested(), [...asked].sort());
begin({ isWebGLRenderer: true, getContext: () => ({}), setPixelRatio() {} }, lite);
globalThis.__koopLite = lite.__koopLite;
const unused = ['scan_start', 'street_wear', 'turf', 'exterior_finishes'];
assert.deepEqual(await requested(), asked.filter(n => !unused.includes(n)).sort());
delete globalThis.__koopLite;

// The WebGPU page still takes the full pair before the start.
globalThis.__koopRenderer = {};
const names = [];
await installPbrTextures({ ui, mats, uniforms, street: fallback, normalMap: 'normalMap', register() {}, load: async path => { names.push(path); return null; } });
delete globalThis.__koopRenderer;
assert.deepEqual(names, ui.pbr.map(name => 'textures/' + name + '.webp'));

// scan_start.webp is the full pair two mip levels down, plane by plane.
const { default: sharp } = await import('sharp');
const file = name => sharp(readFileSync(new URL('../public/textures/' + name + '.webp', import.meta.url))).raw().toBuffer({ resolveWithObject: true });
const sheet = await file('scan_start');
assert.deepEqual([sheet.info.width, sheet.info.height], [1024, 1536]);
for (const [t, name] of [[0, 'scan_tint'], [1, 'scan_relief']]) {
  const { data } = await file(name);
  for (let c = 0; c < 3; c++) {
    let off = 0, n = 0;
    for (let y = 1; y < 512; y += 7) for (let x = 1; x < 512; x += 7) {
      let sum = 0;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) sum += data[((y * 4 + j) * 2048 + x * 4 + i) * 3 + c];
      off += (sheet.data[((c * 512 + y) * 1024 + t * 512 + x) * sheet.info.channels] - sum / 16) ** 2; n++;
    }
    assert.ok(Math.sqrt(off / n) < 7, name + ' plane ' + c + ': ' + Math.sqrt(off / n).toFixed(1) + ', run scripts/textures/build-scan-start.mjs');
  }
}
console.log('[PASS] The start sheet matches the full ground scans. WebGPU loads the full pair.');
