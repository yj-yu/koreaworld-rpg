// Cheonggye Plaza keeps the existing collision, spring and channel. Decode the
// marked, compressed model through the runtime manager at both distance scales.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { validateBytes } from 'gltf-validator';
import { Box3, Raycaster, Scene, Vector3 } from 'three';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { cgcFloorAt, setCheonggyeData } from '../src/cheonggyecheon.js';
import { ChunkCollider, sampleTri } from '../src/streamer.js';

const read = f => readFileSync(new URL('../public/'+f, import.meta.url));
const json = f => JSON.parse(read('data/'+f+'.json'));
const id = 'cheonggye-plaza', catalog = json('landmarks-meta');
const matches = catalog.meta.filter(m => m.id === id || m.glb === 'models/heroes/'+id+'.glb');
assert.equal(matches.length, 1);
const [m] = matches;
assert.equal(WORLD_STATIC.heroLandmarks.filter(h => h.id === id).length, 1);
assert.equal(catalog.meta.filter(m => m.id === 'cheonggye-spring').length, 1);
assert.equal(m.emissiveNight, 1.4);
assert.deepEqual(m.coll, [[33,43.5,-5,8,.69], [52.2,52.8,-.05,15,1.37]]); // open on the north side, where the stair goes down
assert.ok(m.plat.some(p => p.d === .13));
const buf = read(m.glb);
assert.ok(buf.length < 240*1024);
for (const blind of [false,true]) assert.ok(verifyGlbBuffer(buf, { blind }).passed);
const { issues } = await validateBytes(buf);
assert.equal(issues.numWarnings + issues.numErrors, 0);
const end = 20 + buf.readUInt32LE(12);
const doc = JSON.parse(buf.toString('utf8', 20, end));
assert.ok(doc.extensionsRequired.includes('EXT_meshopt_compression'));
const primitives = doc.meshes.flatMap(o => o.primitives);
const tris = primitives.reduce((sum, p) => sum + doc.accessors[p.indices].count/3, 0);
assert.equal(primitives.length, 5);
assert.ok(tris < 8600);
assert.equal(doc.images.length, 4);
const [stone, water] = ['Plaza_Stone','Plaza_Water'].map(n => doc.materials.find(m => m.name === n));
assert.equal(stone.extras.receiveShadow, true);
assert.equal(stone.emissiveTexture.index, water.emissiveTexture.index);
assert.equal(stone.pbrMetallicRoughness.baseColorTexture.index, water.pbrMetallicRoughness.baseColorTexture.index);
const [day, night] = await Promise.all([water.pbrMetallicRoughness.baseColorTexture, water.emissiveTexture].map(async t => {
  const source = doc.textures[t.index].extensions.EXT_texture_webp.source;
  const view = doc.bufferViews[doc.images[source].bufferView];
  const offset = end + 8 + view.byteOffset;
  const { data, info } = await sharp(buf.subarray(offset, offset+view.byteLength)).removeAlpha().raw()
    .toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width,info.height,info.channels], [512,512,3]);
  return (x, y) => {
    const i = 3*(Math.floor(y)*512+Math.floor(x));
    return [...data.subarray(i,i+3)];
  };
}));

const tile = decodeTerrainTile(Uint8Array.from(read('chunks/height_0_-1.bin')).buffer, 1);
const channel = json('cheonggyecheon');
setCheonggyeData(channel);
const heightAt = (x,z) => cgcFloorAt(x,z) ?? sampleTri(tile.heights, tile.n, tile.n,
  tile.x0, tile.z0, tile.cell, x, z, tile.cover);
const restore = localLandmarkFiles(), serve = globalThis.fetch;
globalThis.fetch = async r => (r.url ?? r) === 'data/landmarks-meta.json'
  ? Response.json({ ...catalog, meta: matches }) : serve(r);

try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  for (const scale of [1, .6]) {
    const coll = new ChunkCollider();
    const lm = createLandmarkManager({ scene: new Scene(), heightAt, coll, nearScale: () => scale });
    const e = lm.get(id), start = { x:101.65, z:-291 };
    await lm.ensureNear(start);
    lm.update(start);
    const group = e.nearGroup;
    group.updateMatrixWorld(true);
    assert.ok(group.visible && group.children.length === 6);
    assert.ok(Math.abs(e.y-39.7)<.002 && Math.abs(e.z+300)<.005);
    const bounds = new Box3().setFromObject(group, true);
    assert.ok(bounds.max.x <= 56.001, 'do not enter Mojeongyo');
    const meshes = group.children.filter(o => o.name !== 'fountain-jets');
    const liquid = meshes.find(o => o.material.name === 'Plaza_Water');
    const granite = meshes.find(o => o.material.name === 'Plaza_Stone');
    assert.ok(granite.receiveShadow && granite.castShadow && !liquid.castShadow);
    for (const [time, factor] of [['night',1], ['sunset',.55], ['noon',0]]) {
      lm.setTod({ id:time });
      for (const { material } of [liquid, granite]) {
        assert.ok(Math.abs(material.emissiveIntensity - factor*m.emissiveNight) < .001);
        assert.ok(!material.transparent && material.map && material.emissiveMap);
      }
    }
    const ray = new Raycaster();
    const probe = (x,y,z, direction, objects=meshes) => {
      ray.set(new Vector3(x,y,z), new Vector3(...direction));
      return ray.intersectObjects(objects, false)[0];
    };
    const sample = (hit, fn) => {
      const map = hit.object.material.map;
      map.updateMatrix();
      const v = hit.uv.clone().applyMatrix3(map.matrix);
      return fn(v.x*512,v.y*512);
    };
    const east = [-1,0,0], down = [0,-1,0];
    // The lip, stream and toe follow a parabola. The old asset had two
    // equally high, flat opaque panels and an unlit white box at the foot.
    const column = [39.58,39.07,38.07,35.49].map(y => probe(56,y,-294.3,east,[liquid]).point.x);
    assert.ok(column[0] > 52.8 && column[0] < 53.1);
    assert.ok(column[1] > column[0] && column[2] > column[1] && column[3] > column[2]);
    // Midday in December at the plaza. The stone behind the sheet faces
    // away from the sun. Water droplets still scatter daylight with lamps off.
    const sun = new Vector3(-.12715, .47930, .86839);
    const front = [];
    for (let z = -299.0; z < -289.4; z += .047) {
      const hit = probe(56,36.3,z,east);
      assert.equal(hit?.object, liquid);
      assert.ok(hit.point.x > 53.28 && hit.point.x < 53.71);
      const normal = hit.normal.clone().transformDirection(hit.object.matrixWorld);
      front.push([sample(hit,day)[1], sample(hit,night)[2], normal.dot(sun)]);
    }
    assert.ok(front.filter(([,,dot]) => dot > .09).length > .9*front.length);
    assert.ok(front.reduce((sum, [g]) => sum+g, 0)/front.length > 90);
    for (const i of [0,1]) {
      const a = front.map(p => p[i]);
      assert.ok(Math.max(...a) - Math.min(...a) > 90);
    }
    for (const z of [-1.5,-.5,.5,1.5].map(k => -294.3+k*10.9/4.6)) {
      const hit = probe(56,40.49,z,east);
      assert.ok(hit?.object === granite && Math.abs(hit.point.x-52.898)<.02);
      const [r,,b] = sample(hit, night);
      assert.ok(b > r + 15);
    }
    for (const z of [-299,-297,-295,-293,-290]) {
      const toe = probe(53.735,36,z,down,[liquid]);
      assert.ok(toe.point.y > 35.02 && toe.point.y < 35.21);
      assert.ok(sample(toe, night)[0] > 123);
    }
    // Four granite shoulder slabs on either side remain above the channel.
    // Sample the submerged LED on each curb at the exact downstream join.
    for (const [inner, sign] of [[-300.1,1], [-288.5,-1]]) {
      if (sign < 0) for (let i = 0; i < 4; i++) {
        const slab = probe(52.68,43,inner-sign*(.35+.675*i),down);
        assert.ok(slab?.object === granite && Math.abs(slab.point.y-40.123)<.005);
      }
      const edge = probe(55.98,35.145,inner+sign*.32,[0,0,-sign]);
      assert.ok(edge?.object === granite && Math.abs(edge.point.z-inner)<.04);
      const [red,,blue] = sample(edge, night);
      assert.ok(blue > red+35 && blue > 185);
      const seam = probe(55.98,38,inner-sign*1.7,down);
      assert.ok(Math.abs(seam.point.y-35.316)<.004);
    }
    assert.ok(!probe(55.98,36,-294.3,down,[liquid]));
    const pond = [-303.4,-298.5,-293.6].map(z => sample(probe(34.7,41,z,down,[liquid]), night));
    assert.ok(pond[0][2] > pond[0][0] && pond[1][0] > pond[1][2] && pond[2][2] > pond[2][1]);
    for (const z of [-288.0,-286.9,-285.5]) {
      for (let i = 0; i <= 16; i++) {
        const x = 53.225 + .17*i;
        const y = heightAt(x,z);
        assert.ok(Math.abs(y-35.30)<.0001);
        const p = probe(x,43,z,down);
        assert.ok(p?.object === granite && Math.abs(p.point.y-y-.016)<.004,
          'clear towpath above each water edge');
        assert.ok(!coll.push({x,z},.4,y+1));
      }
    }
    for (const [x,z] of [[35,-301],[52.52,-295]]) {
      assert.ok(coll.push({x,z},.4,heightAt(x,z)+.18)?.b._landmark);
    }
    // The established route from Spring to the north stair landing passes
    // the basin and upper retaining wall on their north sides.
    for (const [x0,z0,x1,z1] of [[0,-300,28,-305.85],[28,-305.85,54,-305.75],[54,-305.75,56,-305.7]]) {
      for (let i = 0; i <= 60; i++) {
        const x = x0+(x1-x0)*i/60, z = z0+(z1-z0)*i/60;
        const y = heightAt(x,z);
        assert.ok(!coll.push({x,z},.4,y+1));
        const hit = probe(x,43,z,down);
        assert.ok(!hit || hit.point.y < y+.56);
      }
    }
    lm.update({ x:e.x+scale*m.near+1, z:e.z });
    assert.ok(!group.visible);
    lm.dispose();
  }
} finally {
  restore();
  setCheonggyeData(null);
}
console.log('Cheonggye Plaza', buf.length, 'bytes,', tris, 'triangles, five draws plus the jets, both promenade widths and distance scales');
