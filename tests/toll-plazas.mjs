import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {createTollPlazas,TOLL_OWN} from '../public/traffic-ext/toll-plazas.js';
const data=JSON.parse(fs.readFileSync('public/data/korea-highway.json','utf8'));
assert.ok(data.est && data.tolls.length>100 && data.cities.length===8);
for(const [,x,z,a,b,c,k,posts] of data.tolls){
  assert.ok([x,z,a,b,c,k,...posts].every(Number.isFinite));
  assert.ok(b<0&&c>0&&c-b<=80&&posts.length>=2);
}
for(const [,x,z,curve] of data.cities){
  assert.ok(Number.isFinite(x)&&Number.isFinite(z)&&curve.length===24);
  assert.ok(curve.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
}
for(const k of TOLL_OWN)assert.ok(data.tolls.some(t=>t[1]+','+t[2]===k));
for(const lowSpec of [true,false]){
  const scene=new THREE.Scene();
  const t=createTollPlazas({THREE,scene,heightAt:()=>10,coll:{roadAt:()=>11},lowSpec},data);
  let time=0,peak=0;
  for(const [,x,z,a] of data.tolls){
    t.update(true,x,z,++time);
    assert.ok(t.active);
    const own=TOLL_OWN.has(x+','+z);
    assert.ok((own||scene.children.length>0)&&scene.children.length<=(lowSpec?1:3));
    peak=Math.max(peak,scene.children.length);
    const group=scene.children.find(g=>g.position.x===x&&g.position.z===z);
    if(own)assert.ok(!group);
    else{assert.ok(group&&group.position.y===11);assert.ok(group.children[0].isInstancedMesh);}
    assert.ok(Math.abs(t.limit(26,[0,0,0,0,x,0,z,Math.sin(a),Math.cos(a)])-Math.sqrt(69))<1e-6);
  }
  t.update(false,0,0,++time);
  assert.equal(t.active,false);assert.equal(scene.children.length,0);
  assert.equal(t.adjustDensity(.6,8,1),.6);
  assert.equal(t.limit(23,[0,0,0,0,0,0,0,0,1]),23);
  console.log('plazas checked', data.tolls.length,'lowSpec',lowSpec,'peak instanced groups',peak);
}
const t=createTollPlazas({THREE,scene:new THREE.Scene(),heightAt:()=>15},
 {...data,tolls:[['',0,0,0,-12,12,0,[-12.8,12.8]]]});
t.update(true,0,0,0);
const speed=(x,z,dx=0,dz=1,v=25)=>t.limit(v,[0,0,0,0,x,0,z,dx,dz]);
assert.equal(speed(0,0,1,0),25);
assert.equal(speed(15,0),25);
assert.equal(speed(0,155),25);
assert.equal(speed(0,0,0,-1),speed(0,0));
assert.ok(speed(0,0)<speed(0,90)&&speed(0,90)<speed(0,145));
assert.equal(speed(0,0,0,1,5),5);
const cityResults=[];
for(const [,x,z] of data.cities){
 t.update(true,x,z,5);
 assert.equal(t.adjustDensity(.5,11,0),.5);
 assert.equal(t.adjustDensity(.5,11,6),.5);
 assert.equal(t.adjustDensity(.5,24,1),t.adjustDensity(.5,0,1));
 cityResults.push(t.adjustDensity(.5,11,1));
}
assert.ok(new Set(cityResults).size>1);
console.log('regional toll clearance, speed caps and weekday profiles passed');
