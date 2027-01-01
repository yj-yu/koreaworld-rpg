// node tests/gwanghwamun-gate.mjs
// Exercise the placed GLB against the existing collision gaps, not a generator proxy.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkGlbStats, inspectGlb, summary } from '../public/contribute/asset-checks.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { meta, fpRects } = JSON.parse(read('data/landmarks-meta.json'));
const gate = meta.find(m => m.id === 'gwanghwamun');
assert.equal(gate.glb, 'models/heroes/gwanghwamun-gate.glb');
const bytes = read(gate.glb);
const stats = inspectGlb(bytes);
assert.deepEqual(checkGlbStats(stats, 'landmark', gate.glb).errors, []);
assert.equal(stats.textures.length, 1);
assert.ok(stats.drawCalls <= 4 && stats.tris <= 30000, 'near-gate draw cost');
assert.ok(stats.max[1] >= 21 && stats.max[1] < 23, 'roof ridge elevation');

// Skip browser texture creation. Three still applies transforms, packed
// UVs and face culling. The shade check decodes the embedded PNG below.
const loader = new GLTFLoader().register(() => ({
  name: 'SkipImageDecode', loadTexture: async () => new Texture(),
}));
const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
scene.updateMatrixWorld(true);
function hit(x, y, side = 1) {
  const ray = new Raycaster(new Vector3(x, y, side * 9), new Vector3(0, 0, -side), 0, 18);
  return ray.intersectObject(scene, true)[0];
}

const piers = fpRects.gwanghwamun;
assert.equal(piers.length, 4);
for (const [i, width, crown] of [[0, 4, 6], [1, 5.6, 7.1], [2, 4, 6]]) {
  const a = piers[i][0] + piers[i][2];
  const b = piers[i + 1][0] - piers[i + 1][2];
  const centre = (a + b) / 2;
  assert.ok(Math.abs(b - a - width) < .001);
  for (const side of [-1, 1]) {
    for (const x of [a + .04, centre, b - .04]) {
      for (const y of [.2, 1.8, 3.95]) assert.ok(!hit(x, y, side), `blocked portal at ${x}, ${y}`);
    }
    assert.ok(!hit(centre, crown - .08, side));
    assert.ok(hit(centre, crown + .08, side));
    assert.ok(hit(a - .08, 2, side) && hit(b + .08, 2, side), 'pier face missing');
  }
}
// The stone arch only spans the entrance and exit. A person walking
// through sees one unbroken, higher, flat timber ceiling between them.
function up(x, z) {
  const [h] = new Raycaster(new Vector3(x, 1.67, z), new Vector3(0, 1, 0), 0, 8)
    .intersectObject(scene, true);
  assert.ok(h, `missing soffit at ${x}, ${z}`);
  return h;
}
for (const [x, r, crown] of [[-7.8, 2, 6], [0, 2.8, 7.1], [7.8, 2, 6]]) {
  const ceiling = up(x, 0).point.y;
  assert.ok(ceiling > crown && ceiling < 8.2);
  for (const k of [-.94, 0, .94]) {
    for (const z of [-4.6, 0, 4.6]) {
      const h = up(x + r * k, z);
      assert.ok(Math.abs(h.point.y - ceiling) < .015 && h.face.normal.y < -.99, 'flat inner ceiling');
    }
    for (const z of [-5.2, 5.2]) {
      const expected = crown - r + r * Math.sqrt(1 - k * k);
      assert.ok(Math.abs(up(x + r * k, z).point.y - expected) < .06, 'arched stone return');
    }
  }
}
// Check the useful area of the central painting, after gltfpack UV scale.
function texel(h) {
  const map = h.object.material.map;
  map.updateMatrix();
  return h.uv.clone().applyMatrix3(map.matrix);
}
// Sample the actual interior faces through the packed UV transform. When
// dynamic shadows are off the recessed masonry still needs ceiling shade.
const packed=bytes.readUInt32LE(12);
const json=JSON.parse(bytes.subarray(20,20+packed));
const image=json.bufferViews[json.images[0].bufferView];
const offset=28+packed+(image.byteOffset||0);
const {data,info}=await sharp(bytes.subarray(offset,offset+image.byteLength)).greyscale().raw().toBuffer({resolveWithObject:true});
function luma(h) {
  const uv=texel(h), i=Math.round(uv.x*info.width), j=Math.round(uv.y*info.height), samples=[];
  for(let y=j-3;y<=j+3;y++)for(let x=i-3;x<=i+3;x++)samples.push(data[y*info.width+x]);
  return samples.sort((a,b)=>a-b)[24];
}
for(const side of [-1,1]) {
  const exposed=luma(hit(4.26,6.78,side));
  for(const [x,r,h] of [[-7.8,2,6],[0,2.8,7.1],[7.8,2,6]]) for(const s of [-1,1]) {
    const start=new Vector3(x+s*.8*r,h-.36,0);
    const [face]=new Raycaster(start,new Vector3(0,0,side),0,5.5).intersectObject(scene,true);
    assert.ok(face && Math.abs(face.distance-4.80)<.02,'inner arch absent');
    const contrast=luma(face)/exposed;
    assert.ok(contrast>.13 && contrast<.55,'arch return needs readable shade');
  }
}
const corner = texel(up(-2.7, -4.6));
assert.ok(corner.distanceTo(texel(up(2.7, -4.6))) > .24, 'mural width');
assert.ok(corner.distanceTo(texel(up(-2.7, 4.6))) > .36, 'mural length');
// Bedding joints continue across the four piers on both faces. The old
// half-height texture repeats put a second ground band halfway up the wall.
for (const side of [-1, 1]) {
  for (const y of [2, 3, 7.25]) {
    const left = texel(hit(4.3, y, side));
    const right = texel(hit(11, y, side));
    assert.ok(Math.abs(left.y - right.y) < .001);
  }
  const courses = [1, 2.8, 3, 7.2].map(y => texel(hit(4.3, y, side)).y);
  for (let i = 1; i < courses.length; i++) assert.ok(courses[i] < courses[i - 1], 'repeated stone courses');
}
const plaque = hit(0, 16.4);
assert.ok(plaque.point.z > 5 && plaque.object.material.emissiveMap, 'plaque faces the square');
const wall = hit(4.3, 2).object;
assert.ok(wall.geometry.hasAttribute('uv1') && wall.material.emissiveMap.channel === 1, 'stone light map');
// The terrain climbs about 1.6 m up the south face of the inner east pier.
// Compare the packed contact band to that pier and its lower north footing.
const columns=[3.1,3.42,3.8,4.26,4.65,5.1,5.55];
const pier=(y,s)=>columns.reduce((sum,x)=>sum+luma(hit(x,y,s)),0)/columns.length;
const foot=pier(1.79,1);
assert.ok(foot<.93*pier(3.46,1) && foot<.94*pier(1.79,-1),'raised footing lacks contact shade');
for(const x of [-52,-30,30,52]) {
  const face=hit(x,3.8);
  assert.ok(luma(hit(x,5.02))<.86*luma(face),'flat wall coping at '+x);
  // The flanking courses now occupy half the old symmetric light patch.
  const p=texel(face);
  assert.ok(p.x<.14 && p.y>.875,'flanking bond missing');
}
for(const z of [1.65,3.6,4.75]) {
  const ends=[-z,z].map(q=>{
    const [h]=new Raycaster(new Vector3(0,2.1,q),new Vector3(1,0,0),0,3).intersectObject(scene,true);
    const map=h.object.material.emissiveMap;
    map.updateMatrix();
    return h.uv1.clone().applyMatrix3(map.matrix);
  });
  assert.ok(ends[0].x>.15 && ends[0].distanceTo(ends[1])<.002,'lamp overlaps masonry');
}

// From pedestrian height on the square, both tiers must have a continuous
// underside behind the projecting corner rafters. The gap is invisible above.
const eye = new Vector3(0, 2.9, 44);
for (const side of [-1, 1]) {
  for (const [x, y] of [[14.2, 12.3], [13, 17.27]]) {
    const toward = new Vector3(x * side, y, 5).sub(eye).normalize();
    const [eave] = new Raycaster(eye, toward).intersectObject(scene, true);
    assert.ok(eave?.face.normal.y < 0, `open eave at ${x * side}, ${y}`);
  }
}
console.log('Gwanghwamun: 3 clear portals, lit stone and south plaque', summary(stats));
