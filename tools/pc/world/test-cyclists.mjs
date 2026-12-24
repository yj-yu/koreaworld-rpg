// Street and northern bicycles with their riders, as the PC client receives them: the same places, wheel and crank angles as the
// browser's shader, the rider's own skinned body, and neither without the other.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as T from 'three';
import { makeGeo,getSh,lruG } from '../../../src/streamer.js';
import { FIT } from '../../../public/traffic-ext/bicycle.js';
import { createCycleFleet } from '../../../public/traffic-ext/cycle-rider.js';
import { cyclists } from '../../../public/app-ext/north-cycles.js';
import { installTransport } from './transport-source.mjs';
import { installActivities } from './activity-source.mjs';
import { transportFiles } from './transport.mjs';
import { activityFiles } from './activities.mjs';
import { cycleRiders } from './riders.mjs';
import { kit } from './person.mjs';
import { skeletonView } from '../../../public/people/actor.js';
import { lookFrom } from '../../../public/people/wardrobe.js';

const element=()=>({style:{},classList:{toggle(){},contains(){return false;}},append(){},querySelector:element,remove(){},appendChild(){},addEventListener(){}});
globalThis.document={getElementById:element,body:element(),head:element(),createElement:element,baseURI:'http://x/'};
const read=p=>fs.readFileSync(new URL('../../../public/'+p,import.meta.url));
globalThis.fetch=async p=>new Response(read(p));
globalThis.__koopLib={THREE:T,lruG,getSh,makeGeo,ldJ:()=>null,mkEl:element};
// The joints of a realistic person as public/people/stage.js hands them out: no mesh, the picture is the browser's own business.
async function makeDouble(profile,{id,age}={}) {
  const look=lookFrom(profile,{id,age,season:'m'}),list=(await (await kit()).parts.harvest(look)).bones,joints={};
  const obj=new T.Group(),root=new T.Group();
  for (const b of list) {
    const o=joints[b.name]=new T.Group();
    o.position.fromArray(b.offset);o.quaternion.fromArray(b.rest);(b.parent?joints[b.parent]:root).add(o);
  }
  obj.name='person';obj.userData.look=look;obj.add(skeletonView(T,root,joints,list),root);obj.scale.setScalar(look.scale||1);
  return {obj,look,away:null,step(){},still(){},dispose(){obj.removeFromParent();}};
}
const avatar={makeDouble};

const scene=new T.Scene(),dir=mkdtempSync(join(tmpdir(),'koop-cycle-'));
globalThis.__game={scene,THREE:T,avatar,heightAt:()=>0,clockH:()=>12,weather:{mode:'clear',feelsC:15}};
const wait=async f=>{for(let i=0;i<600&&!f();i++)await new Promise(r=>setTimeout(r,20));assert.ok(f(),'riders arrive');};
try {
  const riders=Array.from({length:7},(_,i)=>({i,on:true,v:4})),fleet=createCycleFleet(T,scene,'seoul-cyclists-city',riders);
  const put=()=>{riders.forEach((r,i)=>fleet.place(r,1000+i*3,2,2000,.6,.1,i<6?5+i*3:50));fleet.commit();};
  put();await wait(()=>riders.every(r=>r.person?.d));put();put();
  const trip={path:{deck:0,length:1000,sample:s=>({x:1500,z:s,dx:0,dz:1})},dir:1,phase:500,speed:3,seed:2};
  const north=cyclists({T,scene,trips:[trip],name:'KP plaza cyclists'}),square=scene.getObjectByName('KP plaza cyclists');
  let now=0;const step=()=>north.frame(now+=40,{x:1508,z:500});
  step();await wait(()=>{step();return square.children[0]?.visible;});
  scene.updateMatrixWorld(true);
  assert.ok(installTransport('full')&&installActivities('full'));
  const people=cycleRiders(dir,(key,model)=>globalThis.__koopRiderReady(key,model),{notify(...a){throw Error(a.join(' '));}});
  const rides=transportFiles(dir),bodies=activityFiles(dir,undefined,people);
  // A body is made once, from the look alone. Until it is there the bicycle stays away too, so none rolls along empty.
  const asked=[];
  async function arrive(x,z,n) {
    const sample=()=>globalThis.__koopActivities(x,2,z,1000*Math.floor(x/1000),1000*Math.floor(z/1000));
    const first=sample();
    assert.equal(first.poses,undefined);assert.equal(first.asked.length,n);
    assert.equal(globalThis.__koopTransport(x,2,z,1000*Math.floor(x/1000),1000*Math.floor(z/1000)),undefined,'no bicycle without its rider');
    for (let a=first;;a=sample()) {
      if (a?.asked) { asked.push(...a.asked);people.ask(JSON.parse(JSON.stringify(a.asked))); }
      if (asked.every(q=>globalThis.__koopRiders.get(q.look))) return;
      await new Promise(r=>setTimeout(r,50));
    }
  }
  const point=(pose,v)=>new T.Vector3(-v.z,v.x,v.y).multiply(new T.Vector3().fromArray(pose,7))
    .applyQuaternion(new T.Quaternion().fromArray(pose,3)).multiplyScalar(100).add(new T.Vector3().fromArray(pose));
  const models=new Map();
  function look(x,z,bikes) {
    const ox=1000*Math.floor(x/1000),oz=1000*Math.floor(z/1000);
    const a=globalThis.__koopTransport(x,2,z,ox,oz),b=globalThis.__koopActivities(x,2,z,ox,oz);
    if (!bikes) { assert.equal(a,undefined);assert.equal(b,undefined);return; }
    rides(a);bodies(b);
    for (const [id,text] of a.models) models.set(id,Buffer.from(text,'base64'));
    const poses=Buffer.from(b.poses,'base64'),places=new Set();
    for (let at=0;at<poses.length;) {
      const bones=poses.readUInt32LE(at+8);
      if (bones) { assert.ok(bones>55&&bones<=64);places.add([poses.readFloatLE(at+16+36).toFixed(2),poses.readFloatLE(at+16+44).toFixed(2)].join()); }
      at+=16+60*poses.readUInt32LE(at+4)+48*bones+4*poses.readUInt32LE(at+12);
    }
    assert.equal(places.size,bikes,'one body for each bicycle');
    return {rows:a.rows,poses,ox,oz};
  }
  await arrive(1000,2000,5);
  const city=look(1000,2000,5);
  assert.equal(city.rows.length,5*7,'frame, paint, two wheels, crank and two pedals');
  // The valve of the front wheel and the pedals are where the shader puts them.
  const F=FIT.city,r=riders[0],at=new T.Matrix4();fleet.mesh.getMatrixAt(0,at);
  const roll=(y,z,a)=>[y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)];
  const expected=(x,y,z)=>{const v=new T.Vector3(x,y,z).applyMatrix4(at);return new T.Vector3(-(v.z-city.oz)*100,(v.x-city.ox)*100,v.y*100);};
  const some=(local,want,name)=>assert.ok(city.rows.some(row=>point(row.slice(2,15),local).distanceTo(want)<.05),name);
  let [y,z]=roll(0,.3,r.angle);
  some(new T.Vector3(0,F.hub,F.front+.3),expected(0,F.hub+y,F.front+z),'wheel');
  for (const s of [1,-1]) { [y,z]=roll(0,s*F.reach,r.angle/F.ratio); some(new T.Vector3(s*F.pedal,F.crank[0],F.crank[1]+s*F.reach),expected(s*F.pedal,F.crank[0]+y,F.crank[1]+z),'pedal'); }
  // The skinned body sits on this very bicycle: a hand on each grip, a shoe on each pedal, nothing below the tyres.
  const body=[],{poses,ox,oz}=city,joint=k=>{ const m=Array.from({length:12},(_,i)=>poses.readFloatLE(k+i*4));return new T.Matrix4().set(m[0],m[3],m[6],m[9],m[1],m[4],m[7],m[10],m[2],m[5],m[8],m[11],0,0,0,1); };
  const at0=new T.Vector3().setFromMatrixPosition(at);
  for (let o=0;o<poses.length;) {
    const id=poses.readUInt32LE(o),bones=poses.readUInt32LE(o+8),world=joint(o+16),near=new T.Vector3(ox,0,oz).add(new T.Vector3().setFromMatrixPosition(world));
    if (near.distanceTo(at0)<.5) {
      const file=fs.readFileSync(join(dir,`Activity_${id}.kam`)),list=Array.from({length:bones},(_,i)=>joint(o+76+48*i)),v=new T.Vector3();
      for (let i=0;i<file.readUInt32LE(4);i++) {
        const row=32+56*i,p=new T.Vector3(),q=new T.Vector3(...[0,4,8].map(k=>file.readFloatLE(row+k)));
        for (let k=0;k<4;k++) { const w=file.readFloatLE(row+40+4*k);if (w) p.addScaledVector(v.copy(q).applyMatrix4(list[file[row+36+k]]),w); }
        body.push(p.applyMatrix4(world).add(v.set(ox,0,oz)));
      }
    }
    o+=76+48*bones;
  }
  assert.ok(body.length>5000 && body.length<20000,'a light body '+body.length);
  const gap=(x,y,z)=>{ const p=new T.Vector3(x,y,z).applyMatrix4(at);return Math.min(...body.map(b=>b.distanceTo(p))); };
  for (const s of [1,-1]) {
    assert.ok(gap(s*F.grip[0],F.grip[1],F.grip[2])<.04,'hand on the grip');
    [y,z]=roll(0,s*F.reach,r.angle/F.ratio);assert.ok(gap(s*F.pedal,F.crank[0]+y,F.crank[1]+z)<.05,'shoe on the pedal');
  }
  const low=Math.min(...body.map(b=>b.y)),tall=Math.max(...body.map(b=>b.y));
  assert.ok(low>at0.y && tall-at0.y>1.4 && tall-at0.y<2.1,`rider from ${low-at0.y} to ${tall-at0.y} m`);
  // Standing still sends no new models, rolling moves only the turning parts.
  const again=globalThis.__koopTransport(1000,2,2000,1000,2000);
  assert.equal(again.models.length,0);
  assert.deepEqual(again.rows,city.rows);
  await arrive(1508,500,1);
  const plaza=look(1508,500,1);
  assert.equal(plaza.rows.length,6,'a painted frame needs no extra part');
  for (const {rows} of [city,plaza]) for (const row of rows) assert.ok(models.has(row[0]));
  look(1000,2300,0);
  // Nobody is left on a bicycle, or a bicycle without its rider, when a person steps out of sight.
  riders[1].person.o.visible=false;
  assert.equal(look(1000,2000,5).rows.length,35);
  for (const q of riders.slice(2)) q.person.o.visible=false;
  assert.equal(look(1000,2000,1).rows.length,7);
  north.dispose();fleet.dispose();
  look(1000,2000,0);
  await people.close();
} finally { rmSync(dir,{recursive:true,force:true}); }
console.log('[PASS] PC cyclists: five nearest pairs, wheels, crank and pedals as in the shader, one realistic rider each');

process.exit(0);
