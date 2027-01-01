import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {createFuelStations,createOsmFuelStations,decodeFuel,D} from '../public/traffic-ext/fuel-stations.js';

const scene = new THREE.Scene();
let height = null;
globalThis.__game = {streamer:{hasTerrainAt:()=>height!==null},heightAt:()=>height};
globalThis.fetch = async url => new Response(readFileSync('public/'+url));
for (const [create,name,key] of [[createFuelStations,'fuel-stations','fuelStations'],
                                  [createOsmFuelStations,'fuel-osm','fuelStationsOsm']]) {
  const api = create({THREE,scene,assetUrl:x=>x});
  await new Promise(resolve=>setImmediate(resolve));
  const {s,n} = decodeFuel(Uint8Array.from(readFileSync('public/data/'+name+'.bin')).buffer);
  assert.equal(api.stations,n);
  let i=0;
  while (i<n && (!(s[i*D+3]&3) || (!!s[i*D+6] !== (name==='fuel-osm')))) i++;
  assert(i<n);
  const pos={x:s[i*D],z:s[i*D+1]};
  const update=(time='day',dt=1.1)=>api.update(dt,pos,time);
  const mesh=api.mesh;
  const versions=()=>[mesh.instanceMatrix.version,mesh.instanceColor.version,mesh.geometry.attributes.iKind.version];
  const checkBatch = () => {
    assert.ok(mesh.frustumCulled && mesh.boundingSphere);
    for (const attr of [mesh.instanceMatrix, mesh.instanceColor, mesh.geometry.attributes.iKind])
      assert.deepEqual(attr.updateRanges, [{start:0,count:mesh.count*attr.itemSize}]);
    const M = new THREE.Matrix4(), sphere = new THREE.Sphere();
    for (let j=0;j<mesh.count;j++) {
      mesh.getMatrixAt(j,M);
      sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(M);
      assert.ok(mesh.boundingSphere.center.distanceTo(sphere.center)+sphere.radius <= mesh.boundingSphere.radius+1e-6);
    }
  };
  height=null;
  const empty=versions();
  update();
  assert.equal(mesh.count,0);
  assert.deepEqual(versions(), empty);
  height=20;
  update();
  const original=mesh.count, first=versions();
  assert(api.shown[1]>0);
  checkBatch();
  for(let frame=0;frame<600;frame++) update('day',1/60);
  assert.deepEqual(versions(),first);
  height=null;
  update();
  assert.deepEqual(versions(),first);
  height=23;
  update();
  assert.equal(api.near[0][2],23);
  assert(versions().every((v,i)=>v>first[i]));
  update('night',0);
  assert(mesh.count<original);
  checkBatch();
  update('day',0);
  assert.equal(mesh.count,original);
  checkBatch();
  pos.x+=601;
  update();
  const beyond=versions();
  pos.x-=2;
  update();
  assert(versions().every((v,i)=>v>beyond[i]));
  checkBatch();
  const replacement={};
  globalThis.__game[key]=replacement;
  let disposed=0;
  mesh.addEventListener('dispose',()=>disposed++);
  api.dispose();
  api.dispose();
  assert.equal(disposed,1);
  assert.equal(globalThis.__game[key],replacement);
  assert.equal(api.nearest(pos.x,pos.z),null);
  assert.equal(api.evNear(pos.x,pos.z,1000),null);
  assert.deepEqual(api.drawn(),[]);
  assert.equal(scene.children.length,0);
  console.log(name,original,'instances, 600 unchanged frames');
}
