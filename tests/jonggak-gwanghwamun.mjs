import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { Raycaster, Vector3 } from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';
import { parseGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { decodeChunk } from '../src/chunk-decode.js';

const bytes = path => readFileSync('public/' + path);
const chunk = decodeChunk(new Uint8Array(bytes('chunks/c_0_-1.bin')).buffer);
const origin = JSON.parse(bytes('chunks/manifest.json')).origin;
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

function checkLandmark({ id, name, enName, h, ptsLen, maxTris, maxBytes, minTopMargin, openFront = false }) {
  const matches = chunk.buildings.filter(b => Math.abs(b.h - h) < 0.2 && b.pts.length === ptsLen);
  assert.equal(matches.length, 1, `${id}: expected unique chunk footprint`);
  const fp = matches[0];
  const n = fp.pts.length / 2;
  let cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { cx += fp.pts[2 * i]; cz += fp.pts[2 * i + 1]; }
  cx /= n; cz /= n;

  const entries = meta.filter(e => e.id === id);
  assert.equal(entries.length, 1, `${id}: expected single landmarks-meta entry`);
  const [asset] = entries;
  assert.equal(asset.name, name);
  assert.equal(en[name], enName);
  assert.ok(typeof worldStatic.landmarkDemY[id] === 'number', `${id}: missing landmarkDemY`);
  assert.ok(asset.inline && asset.approxFacade && asset.approxDims && !asset.far && asset.coll.length === 0);
  assert.ok(Math.abs(asset.h - fp.h) < 0.2);
  assert.ok(Math.abs((asset.lon - origin.lon) * origin.kx - cx) < 0.02, `${id}: lon mismatch`);
  assert.ok(Math.abs((origin.lat - asset.lat) * origin.kz - cz) < 0.02, `${id}: lat mismatch`);

  const glb = bytes(asset.glb);
  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, 2, `${id}: expected 2 draw calls (panel + glow)`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    if (!openFront) assert.ok(yAt(a.min[1]) > 4.5, `${id}: leave storefronts visible`);
    assert.ok(yAt(a.max[1]) < fp.h - minTopMargin, `${id}: leave rooftop sign space visible`);
  }
  return { id, triangles, bytes: glb.length };
}

const sfc = checkLandmark({
  id: 'seoul-finance-center', name: '서울파이낸스센터', enName: 'Seoul Finance Center',
  h: 124.4, ptsLen: 26, maxTris: 5900, maxBytes: 129000, minTopMargin: -4.2, openFront: true
});
const sk = checkLandmark({
  id: 'sk-seorin', name: 'SK 서린빌딩', enName: 'SK Seorin Building',
  h: 160.2, ptsLen: 8, maxTris: 2000, maxBytes: 37000, minTopMargin: 2.0
});

// Read the embedded textures from the delivered, meshopt-packed asset.
// Compare suites on the lit floorplan. A regular diagonal used to repeat
// every few panes, even in broad daylight.
{
  const { json, bin } = parseGlbBuffer(bytes('models/heroes/sk-seorin.glb'));
  const glass = json.materials.find(m => m.emissiveTexture);
  assert.equal(glass.emissiveTexture.texCoord, 1);
  const mesh = json.meshes.flatMap(m => m.primitives)
    .find(p => json.materials[p.material] === glass);
  for (const slot of ['TEXCOORD_0', 'TEXCOORD_1', 'COLOR_0']) assert.ok(slot in mesh.attributes);
  const pixels = index => {
    const im = json.images[json.textures[index].source];
    const { byteOffset = 0, byteLength } = json.bufferViews[im.bufferView];
    return PNG.sync.read(bin.subarray(byteOffset, byteOffset + byteLength));
  };
  const day = pixels(glass.pbrMetallicRoughness.baseColorTexture.index);
  const glow = pixels(glass.emissiveTexture.index);
  assert.ok(day.width >= 48 && day.height >= 64);
  const columns = 17 + 11;
  assert.equal(glow.width, columns * 16);
  assert.equal(glow.height, 34 * 20);
  const suites = new Set();
  let pairs = 0;
  for (let y = 0; y < glow.height; y += 20) {
    let row = '';
    for (let x = 0; x < glow.width; x += 16) {
      const i = 4 * ((y + 11) * glow.width + x);
      assert.ok(glow.data[i] < 20, 'light spills across the vertical frame');
      row += glow.data[i + 28] > 60 ? '1' : '0';
    }
    if (row.includes('111')) pairs++;
    suites.add(row);
  }
  assert.ok(suites.size >= 18 && pairs > 8, 'vary floors and leave neighbouring suites lit');
  const signs = JSON.parse(bytes('data/tower-names.json'));
  assert.ok(!signs.some(([x,z,,,,,,label]) => label === 'SK 서린빌딩' && Math.hypot(x-203,z+366) < 10));
}

// The west flight spans a sloping pavement. Check the compressed surfaces
// after the loader has applied both the node transforms and the site yaw.
{
  const id = 'kyobo-gwanghwamun';
  const site = meta.find(m => m.id === id);
  const { lon, lat } = worldStatic.heroLandmarks.find(m => m.id === id);
  const meshes = await landmarkMeshes(site);
  assert.equal(meshes.length, 5);
  assert.ok(meshes.reduce((n,m) => n + m.geometry.index.count/3, 0) <= 13518);
  assert.ok(bytes(site.glb).length <= 228772);
  const yaw = (x,y,z) => new Vector3(x,y,z).applyAxisAngle(new Vector3(0,1,0), site.ry);
  const cast = (x,y,z,dir=[0,-1,0]) => {
    const hit = new Raycaster(yaw(x,y,z), yaw(...dir)).intersectObjects(meshes)[0];
    assert.ok(hit, [id,x,y,z].join(', '));
    return hit;
  };
  const near = (value,want) => assert.ok(Math.abs(value-want) < .008, value + ' vs ' + want);
  for (const z of [-18.4,-12.8,-7.2]) {
    const p = yaw(-16.9,0,z);
    let y = heightAt((lon-origin.lon)*origin.kx+p.x, (origin.lat-lat)*origin.kz+p.z)
      - worldStatic.landmarkDemY[id];
    for (let i=0; i<4; i++) {
      const step = cast(-16.65+i*.38,1,z).point.y;
      assert.ok(step-y > .1 && step-y < .2, 'buried or high entrance step');
      y = step;
    }
    near(y,.29);
  }
  for (let i=0; i<8; i++) {
    const z = -18.8+i*1.5;
    // The handle has a return to the glass at both ends. Above the doors
    // only the upper light strip of the hall tile belongs in the transom.
    const handle = z+(i%2 ? .18 : 1.32);
    for (const y of [1.22,2.25]) near(cast(-14.67,y,handle-.09,[0,0,1]).distance,.0655);
    const transom = cast(-17.5,3.92,z+.73,[1,0,0]);
    near(transom.distance,2.85);
    assert.ok(transom.uv.y*1024 < 462);
  }
  // Each roof seam sits clear of the deck, within the 97.2 m envelope.
  for (const seam of [-28,-20,-12,-4,4,12,20,28]) {
    near(cast(2.15,100,seam).point.y,97.2);
    near(cast(2.15,100,seam+1).point.y,97.02);
  }
  for (const s of [-1,1]) for (const x of [-16.18,16.18]) {
    const atEnd = y => cast(x,y,s*46,[0,0,-s]).distance;
    near(atEnd(2.2)-atEnd(1),.065);
  }
}

console.log('[PASS] Jonggak and Gwanghwamun facades (SFC, SK Seorin, Kyobo)', sfc, sk);
