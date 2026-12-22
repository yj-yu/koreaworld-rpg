// Street and northern bicycles with their riders, as the PC client receives them: the same places, wheel and crank angles as the
// browser's shader, the rider's own skinned body, and neither without the other.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo,getSh,lruG } from '../../../src/streamer.js';
import { FIT } from '../../../public/traffic-ext/bicycle.js';
import { createCycleFleet } from '../../../public/traffic-ext/cycle-rider.js';
import { cyclists } from '../../../public/app-ext/north-cycles.js';
import { installTransport } from './transport-source.mjs';
import { installActivities } from './activity-source.mjs';
import { transportFiles } from './transport.mjs';
import { activityFiles } from './activities.mjs';

const element=()=>({style:{},classList:{toggle(){},contains(){return false;}},append(){},querySelector:element,remove(){},appendChild(){},addEventListener(){}});
globalThis.document={getElementById:element,body:element(),head:element(),createElement:element,baseURI:'http://x/'};
const read=p=>fs.readFileSync(new URL('../../../public/'+p,import.meta.url));
globalThis.fetch=async p=>new Response(read(p));
class FileLoader extends GLTFLoader { async loadAsync(p) { const b=read(p);return this.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),''); } }
globalThis.__koopLib={THREE:T,GLTFLoader:FileLoader,lruG,getSh,makeGeo,ldJ:()=>null,mkEl:element};
const AV=await import('../../../public/avatar/avatar.js');
await AV.loadAvatarMeta();
AV.setAvatarUi(JSON.parse(read('data/world-static.json')).avatarUi);
const st={mode:'walk',pos:new T.Vector3(),car:{pos:new T.Vector3()},onGround:true,yaw:0},person=new T.Group();
const avatar=AV.createAvatarManager({st,skins:{casual:person},getPerson:()=>person});
assert.ok(await avatar.ensureReady());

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
  const rides=transportFiles(dir),bodies=activityFiles(dir);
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
      if (bones) { assert.equal(bones,62);places.add([poses.readFloatLE(at+16+36).toFixed(2),poses.readFloatLE(at+16+44).toFixed(2)].join()); }
      at+=16+60*poses.readUInt32LE(at+4)+48*bones+4*poses.readUInt32LE(at+12);
    }
    assert.equal(places.size,bikes,'one body for each bicycle');
    return {rows:a.rows,ox,oz};
  }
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
  // Standing still sends no new models, rolling moves only the turning parts.
  const again=globalThis.__koopTransport(1000,2,2000,1000,2000);
  assert.equal(again.models.length,0);
  assert.deepEqual(again.rows,city.rows);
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
} finally { rmSync(dir,{recursive:true,force:true}); }
console.log('[PASS] PC cyclists: five nearest pairs, wheels, crank and pedals as in the shader, one skinned rider each');
process.exit(0);
