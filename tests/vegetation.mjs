import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import '../scripts/patches/vegetation.mjs';
import { packTreeShadows } from '../src/tree-shadows.js';

const bytes = readFileSync(new URL('../public/textures/turf.webp', import.meta.url));
assert.ok(bytes.length <= 96 * 1024);
const { data, info } = await sharp(bytes).raw().toBuffer({ resolveWithObject: true });
assert.deepEqual([info.width, info.height, info.channels], [512, 512, 3]);
for (let k = 0; k < 3; k++) {
  let sum = 0, edges = 0, inner = 0;
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const i = (y * 512 + x) * 3 + k, v = data[i];
    sum += v;
    if (x) inner += Math.abs(v - data[i - 3]);
    else edges += Math.abs(v - data[i + 511 * 3]);
    if (y) inner += Math.abs(v - data[i - 512 * 3]);
    else edges += Math.abs(v - data[i + 511 * 512 * 3]);
  }
  assert.ok(Math.abs(sum / (512 * 512) - 128) < 4, 'mip averages stay neutral');
  assert.ok(inner > 0 && edges * 511 < 1.3 * inner, 'no artificial line between tiles');
}

// Preserve complete transforms and unused capacity when the camera moves.
const ids = [200, -96, 97, 0, 14, 600];
const transforms = ids.map((x, i) => Float32Array.from({length: 16},
  (_, j) => j === 12 ? x : j === 14 ? 0 : 16 * i + j));
const buffer = Float32Array.from(transforms.flatMap(m => [...m]));
const order = () => ids.map((_, i) => buffer.slice(i * 16, i * 16 + 16));
assert.equal(packTreeShadows(buffer, 80, 0, 0), 3);
assert.deepEqual(order().slice(0, 3), [transforms[1], transforms[3], transforms[4]]);
assert.equal(packTreeShadows(buffer, 80, 200, 0), 1);
assert.deepEqual(order()[0], transforms[0]);
assert.deepEqual(order()[5], transforms[5]);
assert.deepEqual(order().sort((a, b) => a[0] - b[0]), transforms);
console.log('[PASS] Turf tile, shader consistency and tree shadow packing');

// Use the game loader: each tree must still fit a matching pair of
// instance buffers, including impact, wind, winter and shadow passes.
const { parseGlbGeometries } = await import('../src/glb-lite.js');
const recipes = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json',import.meta.url)));
assert.equal(recipes.tex.stems[0][1] - recipes.tex.stems[1][1], 4, 'stem reaches the first fork');
for (const id of ['zelkova', 'ginkgo', 'pine']) {
  const source = readFileSync(new URL('../public/models/tree-' + id + '.glb',import.meta.url));
  assert.ok(source.byteLength < 45*1024);
  const tree = parseGlbGeometries(Uint8Array.from(source).buffer);
  assert.deepEqual(Object.keys(tree).sort(),['Canopy','Trunk']);
  const { Trunk, Canopy } = tree;
  assert.ok(Trunk.index.count + Canopy.index.count < 950*3);
  for (const mesh of [Trunk, Canopy]) {
    for (const attr of ['position','normal','color','uv']) {
      const v = mesh.attributes[attr];
      assert.equal(v.count, mesh.attributes.position.count);
      assert.ok(v.array.every(Number.isFinite));
    }
  }
  Canopy.computeBoundingBox();
  assert.ok(Math.abs(Canopy.boundingBox.max.y - 1) < .001, id + ' normalized height');
  const {position:p} = Trunk.attributes;
  const foot=[], stem=[];
  for(let i=0;i<p.count;i++){
    const y=p.getY(i), r=Math.hypot(p.getX(i),p.getZ(i));
    if(Math.abs(y)<.018) foot.push(r);
    if(y>.1 && y<.19) stem.push(r);
  }
  assert.ok(stem.length && Math.max(...stem) < .03, id + ' taper already baked');
  assert.ok(foot.length >= 12 && Math.max(...foot) > 1.45*Math.max(...stem), id + ' flared collar');
  const uv = Canopy.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const u = uv.getX(i);
    assert.ok(id==='pine' ? u>=0 && u<=1 : id==='ginkgo' ? u>.5 && u<1 : u>0 && u<.5, id + ' leaf atlas');
  }
  Trunk.dispose();
  Canopy.dispose();
}
console.log('[PASS] Fluted trunk, species UV ranges, geometry and file limits on three tree models');

// Near grass stays on the same ground when the camera moves away and back.
{
  const T=await import('../src/three-ns.js');
  const {createMeadow}=await import('../public/app-ext/meadow.js');
  const camera=new T.PerspectiveCamera(), scene=new T.Scene(), weather={snowCover:0};
  const meadow=createMeadow(T,camera,{scene,weather,coverAt:x=>x<0?3:2,
    heightAt:(x,z)=>z*.1,coll:{kindAt:(x,z)=>z<0?1:0}});
  const mesh=scene.getObjectByName('lawn-blades');
  meadow.update(true);
  const {geometry:g}=mesh, n=g.drawRange.count, pos=g.attributes.position;
  assert.ok(mesh.visible && n>0 && n<=pos.count && n%9===0);
  for(let i=0;i<n;i+=3){
    assert.ok(pos.getX(i)>=-.012 && pos.getZ(i)>=-.012);
    assert.ok(Math.abs(pos.getY(i)-pos.getZ(i)*.1)<.017);
    assert.ok(pos.getY(i+2)>pos.getY(i));
  }
  const first=pos.array.slice(0,n*3);
  camera.position.x=-10;
  meadow.update(true);
  assert.ok(!mesh.visible);
  camera.position.x=0;
  meadow.update(true);
  assert.deepEqual(pos.array.slice(0,n*3),first);
  meadow.update(false);
  assert.ok(!mesh.visible);
  weather.snowCover=.5;
  meadow.update(true);
  assert.ok(!mesh.visible);
  meadow.dispose();
  assert.equal(scene.children.length,0);
}
