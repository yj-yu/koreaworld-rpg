import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, PerspectiveCamera } from 'three';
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
const kinds = new Set(), roofColors = new Set();
let small=0;
for (const mesh of sources()) {
  const matrices = mesh.instanceMatrix.array;
  const rgb = mesh.instanceColor.array;
  for(let i=0;i<mesh.count;i++) {
    kinds.add(Math.round(rgb[i*3+2]*32768)&7);
    roofColors.add(Math.round(rgb[i*3]*1000));
    if (matrices[i*16+5]<7) small++;
  }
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
city.update(pos,false);
assert.equal(city.root.visible,false);
city.update({x:22000,z:22000},true,Infinity);
assert.ok(!sources().includes(hidden[0]));
console.log('Night buildings, local instances, masking and eviction passed',total);
