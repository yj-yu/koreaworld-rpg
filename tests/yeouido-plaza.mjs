import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { createYeouido, mulbitOn } from '../public/hanriver/yeouido.js';
import data from '../public/hanriver/yeouido-data.js';
import { create as visit } from '../public/sights/mulbit.js';
import { local, stairY, FL, FALL } from '../public/nature/mulbit.js';

const july = new Date('2026-07-04T00:00:00Z');
for (const [day,h,expected] of [
  ['07-04',12,true],['07-04',12.5,false],['08-01',21.49,true],['08-01',22,false],
  ['07-06',18,false],['07-03',17,false],['07-03',18,true],['10-03',13,false],
  ['10-03',17,true],['11-03',18,false],['03-03',18,false],['04-04',20,true]
]) assert.equal(mulbitOn(new Date('2026-'+day+'T00:00:00Z'),h,false),expected,day+' '+h);
assert.equal(mulbitOn(july,12,true),false);
for (const file of ['bake_-5_3','bake']) {
  const rows=JSON.parse(fs.readFileSync('public/chunks/'+file+'.json'));
  assert(!rows.some(([k,x,,z])=>k===160 && Math.hypot(x+4346,z-3980.4)<3));
}
let area=0, maxError=0;
for (const poly of data.floors) {
  for (let i=2;i<poly.length;i++) {
    const [[x,y,z],[a,b,c],[u,v,w]]=[poly[0],poly[i-1],poly[i]];
    area+=Math.abs((a-x)*(w-z)-(c-z)*(u-x))/2;
    const e=Math.abs(heightAt((x+a+u)/3,(z+c+w)/3)-(y+b+v)/3);
    maxError=Math.max(maxError,e);
  }
}
assert(maxError<.003);
assert(area>6800 && area<9000);
for(const [x,y,z] of [...data.beds,...data.bank,...data.trees,...data.waders,...data.jets]) {
  assert(Math.abs(y-heightAt(x,z))<.003,'height on the actual bank');
}
for (const [x,,z] of data.beds) {
  const [s,v]=local(x,z);
  assert(s< -1 || s>125 || v< -31.5 || v>29,'planting crosses the deck');
}
const scene=new THREE.Scene(), oldNow=Date.now;
const api=createYeouido(THREE,scene);
try {
  Date.now=()=>+july;
  globalThis.__game={hour:12,weather:{mode:'clear'}};
  const at=(x,z)=>api.update(.016,{x,z});
  at(-4318,3957);
  const [floor,jets,plants,mats]=scene.children;
  const trees=scene.getObjectByName('yeouido-cherries');
  const people=scene.getObjectByName('yeouido-picnickers');
  const signs=scene.getObjectByName('yeouido-signs');
  const sails=scene.getObjectByName('yeouido-cloud-shades');
  const steps=scene.getObjectByName('yeouido-terraces');
  const crowd=scene.getObjectByName('yeouido-water-visitors');
  assert(steps.visible && crowd.visible && jets.visible);
  assert(data.shades.length===11 && data.stones.length>100 && data.bank.length>30);
  for(const [x,y,z,a,b] of data.shades){
    assert(Math.abs(heightAt(x,z)-y)<.01);
    assert(data.mats.some(([u,,v])=>u===a && v===b));
    assert(data.mats.every(([u,,v])=>Math.hypot(u-x,v-z)>1.4));
  }
  for(const [x,,z] of data.waders) assert(Math.hypot(x+4328,z-3962)>4.5);
  const figures=scene.children.filter(m=>m.isInstancedMesh && /picnickers|water-visitors/.test(m.name));
  assert.equal(figures.length,12);
  assert.equal(figures.reduce((n,m)=>n+m.instanceMatrix.count,0),
    data.waders.length+data.mats.reduce((n,_,i)=>n+(i%4?2:1),0));
  assert(figures.every(m=>m.instanceMatrix.array.every(Number.isFinite)));
  // A full pool, partial admission and release must all work at the
  // same camera position. Check feet on the paving and water stairs.
  {
    const drawn=new Set(), P={x:-4318,y:10,z:3957};
    scene.userData.nature={drawn};
    const detail=await visit({scene,THREE,P,st:{mode:'fly'},G:()=>({heightAt}),month:7,hour:12});
    const checkFeet=mask=>{
      let count=0;
      for(const mesh of figures.filter(m=>m.name.includes('water-visitors'))) {
        if(!mesh.visible)continue;
        const M=mesh.instanceMatrix.array;
        for(let i=12;i<mesh.count*16;i+=16) {
          const row=data.waders.find(([x,,z])=>Math.abs(x-M[i])<.002 && Math.abs(z-M[i+2])<.002);
          assert(row);
          const [s,v]=local(row[0],row[2]);
          const key=s<122?1<<Math.floor(s/41):8;
          const y=s<FALL.s?FL:stairY(s)-(v>FALL.v0 && v<FALL.v1 ? .16 : 0);
          assert.equal(row[5],key);
          assert(Math.abs(M[i+1]-((key&mask)?y:row[1]+.038))<.002);
          count++;
        }
      }
      assert.equal(count,data.waders.length);
    };
    checkFeet(0);
    drawn.add('mulbit:basin0~*');
    at(P.x,P.z);
    assert(floor.visible && !steps.visible && jets.visible);
    checkFeet(1);
    for(const name of ['basin1','basin2','stairs'])drawn.add('mulbit:'+name+'~*');
    detail.tick(.016,P);
    at(P.x,P.z);
    assert(scene.getObjectByName('sight-mulbit-water')?.visible);
    assert(!jets.visible && !floor.visible && !steps.visible);
    checkFeet(15);
    detail.leave();
    drawn.clear();
    at(P.x,P.z);
    assert(!scene.getObjectByName('sight-mulbit-water'));
    assert(!('mulbitWater' in scene.userData));
    assert(jets.visible && floor.visible && steps.visible);
    checkFeet(0);
    detail.dispose();
    delete scene.userData.nature;
  }
  const alpha=trees.material.map.image.data.filter((_,i)=>i%4===3);
  assert(alpha.some(x=>x===0) && alpha.some(x=>x===255));
  assert(data.trees.length>=25);
  assert.deepEqual(data.signs.map(s=>s[0]).sort(),[0,0,1,2,3]);
  assert(trees.visible && signs.visible && !people.visible);
  const shader={...THREE.ShaderLib.lambert,uniforms:{}};
  trees.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.parkSeason.value,2);
  Date.now=()=>Date.UTC(2026,3,5);
  at(-4000,4140);
  assert.equal(shader.uniforms.parkSeason.value,1);
  assert(people.visible && mats.visible);
  Date.now=()=>Date.UTC(2026,0,6);
  at(-4000,4140);
  assert.equal(shader.uniforms.parkSeason.value,0);
  assert(!trees.visible && scene.getObjectByName('yeouido-trunks').visible);
  assert(!people.visible && !mats.visible);
  Date.now=()=>+july;
  at(-4318,3957);
  assert(floor.visible && jets.visible && plants.visible && !mats.visible);
  at(-4000,4140);
  assert(mats.visible && !jets.visible);
  const initial=people.instanceMatrix.array.slice();
  at(-3900,4180);
  assert(people.count<people.instanceMatrix.count);
  at(-4000,4140);
  assert.deepEqual(people.instanceMatrix.array,initial);
  // Coordinate and visibility regression checks from the mapped site entrances.
  for(const [id,osm,x,z] of [
    ['stage',2669689424,-4414.7,3797.9],['roll',339498775,-4273.5,4129.2],
    ['play',487936939,-3629,4571],['plaza',4856081121,-3973.4,4301.5],
    ['ticket',10198784618,-3517.7,4630.1],['mapo',5841467531,-4372.9,4049.4],
    ['naru',5841467530,-3848.5,4285.9],['wonhyo',5841467529,-3613.9,4640]
  ]){
    at(x,z);
    const m=scene.getObjectByName('yeouido-site-'+id);
    assert(m.visible && m.userData.osm===osm);
    m.geometry.computeBoundingBox();
    const b=m.geometry.boundingBox;
    assert(x>=b.min.x && x<=b.max.x && z>=b.min.z && z<=b.max.z,id);
    if(id==='stage')assert(b.max.y>15&&b.min.y<3.55);
    if(['mapo','naru','wonhyo'].includes(id)){
      const bikes=scene.getObjectByName('yeouido-'+id+'-rentals');
      const tires=scene.getObjectByName('yeouido-'+id+'-tires');
      assert(bikes.visible && tires.count===bikes.count*2);
    }
  }
  // Check parking independently of the static picnic and fountain crowd.
  assert.equal(data.bays.length,170);
  for(const [x,y,z,a] of data.bays){
    assert(Math.abs(heightAt(x,z)-y)<.01);
    for(const [u,,v] of data.bays){
      if(u===x && v===z)continue;
      assert(Math.abs((x-u)*Math.sin(a)+(z-v)*Math.cos(a))>=4.8 ||
             Math.abs((x-u)*Math.cos(a)-(z-v)*Math.sin(a))>=2.18);
    }
  }
  for(const file of ['bake','bake_-5_4']){
    const rows=JSON.parse(fs.readFileSync('public/chunks/'+file+'.json'));
    assert(!rows.some(([k,x,,z])=>k===149 && Math.hypot(x+4122.7,z-4189.7)<1));
  }
  at(-4130,4160);
  const parked=scene.children.filter(m=>m.name.startsWith('yeouido-parked-'));
  const occupied=parked.reduce((n,m)=>n+m.count,0);
  assert(occupied>50&&occupied<data.bays.length);
  assert(parked.every(m=>m.visible&&m.instanceMatrix.array.every(Number.isFinite)));
  console.log({occupied});
  for(const [name,x,z,bone,speed] of [['cyclist',-4106,4149,'wheel',5.32],['runner',-4452,3851,'calf',3.08]]){
    const body=scene.getObjectByName('yeouido-'+name+'-body0');
    const part=scene.getObjectByName('yeouido-'+name+'-'+bone);
    const pos=()=>new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(body.instanceMatrix.array));
    at(x,z);
    assert(body.visible && part.visible);
    const first=pos(),matrix=part.instanceMatrix.array.slice(0,12);
    api.update(.25,{x,z});
    assert(Math.abs(first.distanceTo(pos())-speed*.25)<.25);
    assert.notDeepEqual(matrix,part.instanceMatrix.array.slice(0,12));
    // The path can surround the eye, even when no one is in front.
    // Check the moving poses at the edges and after turning right back.
    const camera=new THREE.PerspectiveCamera(65,390/712,.2,2000),planes=new THREE.Frustum();
    const matrix4=new THREE.Matrix4(),sphere=new THREE.Sphere();
    const render=cam=>scene.onBeforeRender({shadowMap:{enabled:false}},scene,cam);
    camera.position.set(x,heightAt(x,z)+2,z);
    const poses=scene.children.filter(m=>m.visible && m.name.startsWith('yeouido-'+name+'-'))
      .map(m=>[m,m.instanceMatrix.array.slice(0,16*m.count)]);
    let skipped=0,seen=0;
    for(let j=0;j<=12;j++){
      camera.rotation.y=j*Math.PI/6;
      camera.updateMatrixWorld();
      planes.setFromProjectionMatrix(matrix4.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      render(camera);
      for(const [m,rows] of poses){
        if(!m.count)skipped++;
        const live=m.instanceMatrix.array;
        for(let offset=0;offset<rows.length;offset+=16){
          sphere.copy(m.geometry.boundingSphere).applyMatrix4(matrix4.fromArray(rows,offset));
          if(!planes.intersectsSphere(sphere))continue;
          seen++;
          const inside=Array.from({length:m.count},(_,i)=>i).some(i=>
            rows.subarray(offset,offset+16).every((n,k)=>live[16*i+k]===n));
          assert(inside,m.name+' clipped a visible pose');
        }
      }
    }
    assert(skipped>0 && seen>0,name);
    render({isArrayCamera:true});
    for(const [m,rows] of poses)assert.deepEqual(m.instanceMatrix.array.slice(0,m.count*16),rows);
    for(const mesh of scene.children.filter(m=>m.isInstancedMesh))
      assert(mesh.instanceMatrix.array.every(Number.isFinite));
    globalThis.__game.weather.mode='snow';
    at(x,z);
    assert(!body.visible && !part.visible);
    globalThis.__game.weather.mode='clear';
  }
  globalThis.__game.weather.mode='rain';
  at(-4000,4140);
  assert(!mats.visible && !people.visible && sails.visible);
  at(-4318,3957);
  assert(!jets.visible && !crowd.visible && steps.visible);
  at(0,0);
  for (const m of scene.children) {
    assert(!m.visible);
    const g=m.geometry;
    assert(g.attributes.position.array.every(Number.isFinite));
    assert(g.index.array.every(i=>i<g.attributes.position.count));
  }
  console.log({area,maxError,jets:data.jets.length,beds:data.beds.length,mats:data.mats.length});
} finally {
  Date.now=oldNow;
  delete globalThis.__game;
  api.dispose();
}
assert.equal(scene.children.length,0);
