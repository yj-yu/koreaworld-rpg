import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, PerspectiveCamera, OrthographicCamera, Box3, Matrix4, Vector3 } from 'three';
import { nightBuildings } from '../public/app-ext/night-buildings.js';
import * as THREE from '../src/three-ns.js';
import { planes, inSphere } from '../src/shell-pool.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { buildHLODMesh, initTerrainOverview, heightAt } from '../src/streamer.js';

const read = f => Uint8Array.from(readFileSync(new URL('../public/'+f,import.meta.url))).buffer;
const m = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json',import.meta.url)));
initTerrainOverview(m.grid,read(m.terrain.overview));
const scene = new Scene();
const skyline = buildHLODMesh(scene,read(m.hlod.file));
const city = nightBuildings(scene,skyline,read('data/seoul-night-buildings.bin'),heightAt,{THREE,planes,inSphere,ROOF_PALETTE,CHUNK_SIZE});
const pos = {x:-2900,z:3800};
skyline.setChunkMasked(-5,7,true);
city.update(pos,true,Infinity);
const sources=()=>Array.from(city.live.values(),e=>e.mesh);
const total = sources().reduce((n,m)=>n+m.count,0);
assert.ok(total>10000);
const hidden=sources().filter(m=>!m.visible);
assert.equal(hidden.length,1);
skyline.setChunkMasked(-5,7,false);
assert.equal(hidden[0].visible,true);
skyline.setChunkMasked(-5,7,true);
assert.equal(hidden[0].visible,false);
for (const mesh of sources()) assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
// Check bounds from the actual float transforms, including roofs
// on sloping ground and corners that project beyond a tile boundary.
const local=new Box3(new Vector3(-.5,0,-.5),new Vector3(.5,1,.5));
const matrix=new Matrix4(), building=new Box3(), expected=new Box3();
const kinds = new Set(), roofColors = new Set();
let small=0;
for (const mesh of sources()) {
  expected.makeEmpty();
  const matrices = mesh.instanceMatrix.array;
  const rgb = mesh.instanceColor.array;
  for(let i=0;i<mesh.count;i++) {
    kinds.add(Math.round(rgb[i*3+2]*32768)&7);
    roofColors.add(Math.round(rgb[i*3]*1000));
    if (matrices[i*16+5]<7) small++;
    mesh.getMatrixAt(i,matrix);
    expected.union(building.copy(local).applyMatrix4(matrix));
  }
  for (const end of ['min','max'])
    assert.ok(mesh.boundingBox[end].distanceTo(expected[end])<.01);
}
assert.ok(kinds.has(1) && kinds.has(2) && kinds.has(3));
assert.ok(roofColors.size>4);
assert.ok(small>100);

const cam=new PerspectiveCamera(65,1.6,.5,24000);
cam.position.set(pos.x,850,pos.z);
cam.lookAt(1800,0,6300);
cam.updateMatrixWorld();
scene.updateMatrixWorld();
const render=()=>scene.onBeforeRender(null,scene,cam);
render();
function checkPacking() {
  let n=0;
  for (const {mesh,at} of city.live.values()) {
    if (at<0) continue;
    assert.ok(mesh.visible);
    assert.equal(at,n);
    for(let i=0;i<mesh.count;i++,n++) {
      const target=city.root.children[Math.floor(n/16384)];
      assert.equal(target.instanceMatrix.array[(n%16384)*16+12],mesh.instanceMatrix.array[i*16+12]);
      assert.equal(target.instanceColor.array[(n%16384)*3+2],mesh.instanceColor.array[i*3+2]);
    }
  }
  assert.equal(city.root.children.reduce((sum,m)=>sum+m.count,0),n);
  // Regrouping must not reverse depth ties with the primary skyline
  // or another page when a tile crosses a page boundary.
  city.root.children.forEach((m,i)=>assert.equal(m.renderOrder,i+1));
  assert.ok(n>1000 && n<total);
}
checkPacking();
const version=city.root.children[0].instanceMatrix.version;
render();
assert.equal(city.root.children[0].instanceMatrix.version,version);
skyline.setChunkMasked(-5,7,false);
cam.lookAt(-2200,0,4500);
cam.updateMatrixWorld();
render();
checkPacking();
// Turn back to a narrower view. The additional page stays allocated
// until the player actually travels well beyond the visible skyline.
cam.lookAt(1800,0,6300);
cam.updateMatrixWorld();
render();
render();
checkPacking();
city.update(pos,false);
assert.equal(city.root.visible,false);

// A short visit reuses the completed pages, but a longer trip releases
// only empty draw pages. A return reuses all transforms and masks.
const away={x:189639,z:274528};
const previous=sources(), draws=city.root.children.slice();
const bytes=meshes=>meshes.reduce((n,m)=>n+m.instanceMatrix.array.byteLength+m.instanceColor.array.byteLength,0);
assert.equal(bytes(previous),total*76);
const used=draws.filter(draw=>draw.count), spare=draws.filter(draw=>!draw.count);
assert.ok(spare.length && used.length);
assert.ok(bytes(spare)>=16384*76);
const versions=used.map(m=>[m.instanceMatrix.version,m.instanceColor.version]);
for (const draw of draws) {
  assert.equal(draw.instanceMatrix.count,16384);
  assert.equal(draw.instanceColor.count,16384);
  assert.equal(draw.instanceMatrix.usage,THREE.DynamicDrawUsage);
  assert.equal(draw.instanceColor.usage,THREE.DynamicDrawUsage);
  assert.ok(draw.count<=draw.instanceMatrix.count);
}
let releases=0;
for (const mesh of [...previous,...draws]) mesh.addEventListener('dispose',()=>releases++);
for (const part of [draws[0].geometry,skyline.mat]) part.addEventListener('dispose',()=>assert.fail('shared resource disposed'));
const clock=performance.now;
let now=0;
performance.now=()=>now;
city.update(away,false);
now+=2999;
city.update(away,false);
city.update(pos,true);
assert.equal(releases,0);
assert.equal(city.root.children[0],draws[0]);
city.update({x:28000,z:4000},false);
now+=10000;
city.update({x:28000,z:4000},false);
assert.equal(releases,0,'crossing the visibility boundary does not discard pages');
city.update(away,false);
now+=3000;
city.update(away,false);
city.update(away,false);
assert.equal(releases,spare.length);
assert.equal(city.live.size,previous.length);
assert.equal(city.root.children.length,used.length);
assert.ok(spare.every(mesh=>mesh.parent===null));
performance.now=clock;
city.update(pos,true,0);
render();
checkPacking();
for (const [i,mesh] of sources().entries()) assert.equal(mesh,previous[i]);
for (const [i,m] of used.entries()) {
  assert.equal(city.root.children[i],m);
  assert.deepEqual([m.instanceMatrix.version,m.instanceColor.version],versions[i]);
}
skyline.setChunkMasked(-5,7,true);
assert.equal(hidden[0].visible,false);
cam.lookAt(-2200,0,4500);
cam.updateMatrixWorld();
render();
checkPacking();
assert.ok(city.root.children.length>used.length);
assert.ok(city.root.children.every(m=>!spare.includes(m)));
console.log('Released spare night draw buffers',bytes(spare),'kept active buffers',bytes(used));
// Keep a grazing tile for the same 80 m on a turn, then leave
// it out until the view catches its outermost corner again.
const edge=Array.from(city.live.values()).find(e=>e.mesh.visible);
const {min,max}=edge.mesh.boundingBox;
const strip=new OrthographicCamera(0,50,1000,-1000,.1,5000);
function along(offset) {
  strip.position.set(max.x+offset,(min.y+max.y)*.5,max.z+10);
  strip.updateMatrixWorld();
  scene.onBeforeRender(null,scene,strip);
  return edge.at>=0;
}
assert.ok(along(-.2) && along(79));
assert.ok(!along(81) && !along(1) && along(-.2));
city.update({x:22000,z:22000},true,Infinity);
assert.ok(!sources().includes(hidden[0]));
// On WebGPU a dynamic attribute is sent every pass, even without a
// new version. A stationary scene should not keep sending the city.
const gpuScene=new Scene(), backdrop={mat:skyline.mat,isMasked:()=>false};
const tile=new Uint8Array([0,0,1,0,10,0,20,0,9,7,14,0,0]);
const blocks=nightBuildings(gpuScene,backdrop,tile.buffer,()=>0,{THREE,planes,ROOF_PALETTE,CHUNK_SIZE});
blocks.update({x:0,z:0},true,Infinity);
const show=()=>gpuScene.onBeforeRender({isWebGPURenderer:true},gpuScene,{isArrayCamera:true});
show();
const [gpuPage]=blocks.root.children;
const attrs=[gpuPage.instanceMatrix,gpuPage.instanceColor];
for (const a of attrs) {
  assert.notEqual(a.usage,THREE.DynamicDrawUsage);
  assert.equal(a.keepsArray,true);
  assert.ok(a.version>0);
}
const first=attrs.map(a=>a.version);
show();
assert.deepEqual(attrs.map(a=>a.version),first);
backdrop.onMask(0,0,true);
show();
assert.equal(gpuPage.count,0);
backdrop.onMask(0,0,false);
show();
assert.equal(gpuPage.count,1);
assert.ok(attrs.every((a,i)=>a.version>first[i]));
console.log('Night buildings, local instances, masking and eviction passed',total);
