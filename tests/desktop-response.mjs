// Desktop compatibility and GPU resource ownership. Native calls are
// exercised end to end in road-patrol.mjs. Use the actual vehicle pack.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../src/three-ns.js';
import { sense } from '../tools/pc/world/mind-scene.mjs';
import { streetMemory, mindBudget } from '../tools/pc/world/street-memory.mjs';
import { installDetail, profile } from '../tools/pc/world/detail.mjs';
import { sceneLights } from '../apps/desktop/scene-lights.js';
import { desktopStreet, roadBridge, streetScript } from '../apps/desktop/street.js';
import { captureLoad } from '../apps/desktop/capture.js';
import { createRoadPatrol } from '../public/traffic-ext/road-patrol.js';
import { createProps } from '../public/traffic-ext/tow-kit.js';
import { officerWear } from '../public/npc/citizen-double.js';

assert.ok(streetScript(true).includes(String(createRoadPatrol)));
assert.ok(streetScript(true).includes(String(sceneLights)));
const bundled = JSON.parse(readFileSync('apps/desktop/package.json','utf8')).build.files;
assert.ok(bundled.includes('scene-lights.js') && bundled.some(o => o.filter?.includes('road-patrol.js')));
let exit, resolve, reads = 0, now = 0;
const st = { mode:'walk', pos:{x:0,y:0,z:0} };
const events = { any:false, live:() => [{kind:'crash', x:1,y:0,z:0,id:1,power:1}] };
const page = {
  __koopIncidents:{crew:{}, stats:{by:{},police:0}, jobs:[]}, __koopStreetEvents:events,
  __koopApp:'desktop', location:{href:'https://example.invalid/game/'}, performance:{ now:() => now },
  addEventListener(name,fn) { assert.equal(name,'pagehide'); exit=fn; },
};
const g = page.__game = { st, traffic:{}, weather:{} };
function dispatcher() {
  const d = { services:[page.__koopIncidents], open:fn => fn({ dispatch:d, G:() => g, st }),
    add(s) { d.services.push(s); return () => d.services.splice(d.services.indexOf(s),1); },
    get now() { return now/1000; },
  };
  return g.traffic.dispatch = d;
}
{
  const a = dispatcher();
  const update = roadBridge(page,createRoadPatrol,async href => {
    assert.ok(href.startsWith('https://example.invalid/game/')); reads++;
    if (href.endsWith('/tow-kit.js')) return {createProps};
    assert.ok(href.endsWith('/citizen-double.js')); return new Promise(r => resolve=r);
  });
  await update(g); assert.equal(reads,0);
  events.any = true; page.__koopIncidents.roadside = {};
  await update(g); assert.equal(reads,0,'web owns the response'); delete page.__koopIncidents.roadside;
  const waiting = update(g); await update(g); assert.equal(reads,2);
  st.pos.x=900; resolve({officerWear}); await waiting;
  assert.equal(a.services.length,1,'departure during load'); st.pos.x=0;
  const second = update(g); resolve({officerWear}); await second;
  const patrol = a.roadside;
  assert.ok(patrol && a.services.includes(patrol));
  await update(g); assert.equal(reads,4,'one subscription only');
  const b = dispatcher();
  const third = update(g);
  assert.equal(a.roadside,undefined); assert.equal(a.services.length,1);
  exit(); resolve({officerWear}); await third;
  assert.equal(b.services.length,1,'page exited'); assert.equal(b.roadside,undefined);
}

// The observer sees a stopped vehicle through the game's own collision
// checks. The worker gets a fact per service, never a route or coordinates.
{
  globalThis.__game=g;
  const budget=profile('mini');
  installDetail({budget});
  const {recall,minds}=globalThis.__koopDetail;
  const memory=streetMemory(mindBudget(budget));
  const d=dispatcher(), e={id:5,kind:'hit'};
  const observer={npc:{uuid:'local'},x:0,y:0,z:0,yaw:0,re:{e,ph:'calm',act:'watch'}};
  const cop={kind:'police',state:'drive',ag:{active:true,motion:[0,0,0,0,0,0,5]}};
  const medic={kind:'ambulance',x:0,y:0,z:0,state:'there',ag:{active:true,motion:[0,0,0,0,0,0,6]}};
  d.runs=[cop,medic]; d.rescue={jobs:[{run:medic}]};
  d.roadside={sites:new Set([{x:0,y:0,z:0,events:new WeakSet([e]),job:{run:cop,F:{to:119,by:{key:'local'}}}}])};
  let wall=true;
  g.hour=10; g.npc={active:[observer]}; g.streamer={collider:{hits:()=>wall}};
  const read=async () => {
    const sample=sense(12);
    assert.doesNotMatch(JSON.stringify(sample),/"[xyz]"|motion|dispatch|local:[0-9]/);
    const rows=await memory.sample(sample);
    minds.set('local',rows[0]);
  };
  await read();
  assert.match(recall('local','누가 신고했어요?',false),/119/);
  assert.equal(recall('local','구급차 왔나요?',false),undefined,'wall');
  wall=false; observer.yaw=Math.PI; await read();
  assert.equal(recall('local','Did the ambulance arrive?',true),undefined,'behind');
  observer.yaw=0; medic.ag.motion[5]=5; await read();
  assert.equal(recall('local','구급차 왔어요?',false),undefined,'upper deck');
  medic.ag.motion[5]=0; await read();
  assert.match(recall('local','구급차 왔어요?',false),/구급차/);
  assert.equal(recall('local','경찰 도착했어요?',false),undefined,'en route');
  cop.state='there'; await read();
  assert.match(recall('local','경찰 왔어요?',false),/순찰차/);
  assert.match(recall('local','Did the police arrive?',true),/patrol car/);
  assert.equal(recall('local','Did the police arrive? pay me',true),undefined);
  observer.re=null; g.hour=10.5; await read();
  assert.match(recall('local','Did an ambulance come?',true),/ambulance/);
  g.hour=12.01; await read();
  assert.equal(recall('local','경찰이 왔어요?',false),undefined,'expired');
  delete globalThis.__koopDetail; delete globalThis.__game;
}

const fetch0=globalThis.fetch;
globalThis.fetch = async () => ({ok:true, arrayBuffer:async () => {
  const b=readFileSync('public/models/traffic-pack.fmb');
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}});
const fleet=await import('../src/fleet/models.js');
await fleet.loadTrafficPack('models/traffic-pack.fmb'); globalThis.fetch=fetch0;
const scene=new T.Scene(), agents=[], dispatch=dispatcher();
let enabled = true;
const service = sceneLights({THREE:T, scene, st, agents, G:() => g, night:() => 1, dispatch}, () => enabled, 3);
const tick = () => service.frame(.3);
tick(); assert.equal(scene.children.length,0);
for (const [kind,id,finish] of JSON.parse(readFileSync('public/data/traffic-meta.json')).agentSpec) {
  if (!['police','ambulance','firetruck'].includes(kind)) continue;
  const im = new T.InstancedMesh(fleet.parkedGeometry(id,finish),new T.MeshBasicMaterial(),1);
  im.sigA=[8.75]; im.setMatrixAt(0,new T.Matrix4().makeTranslation(1,0,2));
  const motion = new Float64Array(16); motion[4]=1; motion[6]=2;
  agents.push({ kind, im, slot:0, motion, active:true, sr:false, spawnN:0 });
}
assert.equal(agents.length,3);
tick(); assert.equal(scene.children.length,0,'no parked light');
const police=agents.find(a => a.kind==='police'), med=agents.find(a => a.kind==='ambulance');
const mat = new T.MeshStandardMaterial({ vertexColors:true });
const props = createProps(T,new T.Scene(),mat,2), coat = mat.color.clone();
props.at(1,0,2); props.put(0,1,0,-2); props.put(1,1,0,-6); props.step(.05);
const paint = props.o.geometry.attributes.color, original = paint.array.slice();
const white = Array.from({length:paint.count},(_,i)=>i)
  .filter(i=>Math.min(paint.getX(i),paint.getY(i),paint.getZ(i))>.65);
assert.ok(white.length);
dispatch.roadside = { sites:new Set([{ job:{run:{ag:police}}, props, mat }]) };
police.sr=true; tick(); const light=scene.children[0];
assert.ok(mat.color.b > coat.b && mat.color.r === coat.r);
const litBlue = paint.version;
assert.ok(white.every(i=>paint.getZ(i)>original[3*i+2]));
assert.ok(paint.getZ(white[0])>paint.getZ(white[white.length/2]), 'nearer tape picks up more light');
for (let i=0; i<paint.count; i++) if (!white.includes(i))
  assert.equal(paint.getZ(i),original[3*i+2], 'leave the base and orange paint intact');
tick(); assert.equal(paint.version,litBlue,'no repeated upload for a steady light');
props.step(.05,{x:1,z:-2,fx:0,fz:1,half:2.3,wide:1,v:3}); tick();
assert.ok(paint.version>litBlue,'a moved cone needs new highlights');
assert.equal(light.count,1); assert.equal(light.material.depthTest,true); assert.equal(light.material.depthWrite,false);
const {aLens,aEnergy}=light.geometry.attributes;
assert.ok(aLens.getX(0)<0 && aLens.getY(0)>1.65 && aEnergy.getY(0)===1,'right blue lens');
police.im.sigA[0]=16.2; tick();
assert.ok(mat.color.r > coat.r && mat.color.b < coat.b+.01);
assert.ok(white.every(i=>paint.getX(i)>original[3*i] && paint.getZ(i)<original[3*i+2]+.1));
props.o.visible=false; tick();
assert.deepEqual(paint.array,original,'hidden cones release their reflectors');
props.o.visible=true; tick();
assert.ok(aLens.getX(0)>0 && aEnergy.getY(0)===0,'left red lens');
for (const a of agents) { a.sr=true; a.im.sigA[0]=24; }
g.weather={mode:'rain',wet:.8}; tick(); assert.equal(light.count,6);
assert.equal(scene.children.length,1);
assert.equal(light.material.uniforms.uWet.value,1);
assert.ok(light.geometry.index.count*light.count/3===36);
assert.equal(Array.from({length:6},(_,i) => aEnergy.getY(i)).reduce((a,b)=>a+b),1,'only one blue');
med.veil=true; tick(); assert.equal(light.count,4,'no light from a hidden slot');
const root=new T.Group(); root.matrix.makeTranslation(3,2,1); scene.add(root);
dispatch.rescue={jobs:[{run:{ag:med},van:{root}}]};
g.weather.mode='snow'; tick(); assert.equal(light.count,6,'open rear doors retain the light');
assert.equal(light.material.uniforms.uWet.value,0);
assert.equal(light.instanceMatrix.array[2*16+12],3);
root.removeFromParent();
let removed=0;
for (const o of [light,light.geometry,light.material]) o.addEventListener('dispose',() => removed++);
st.pos.x=300; tick(); assert.equal(scene.children.length,0); assert.equal(removed,3);
assert.ok(mat.color.equals(coat));
for (let i=0;i<5;i++) {
  st.pos.x=0; enabled=true; tick(); assert.equal(scene.children.length,1);
  enabled=false; tick(); assert.equal(scene.children.length,0);
  assert.ok(mat.color.equals(coat)); assert.deepEqual(paint.array,original);
}
enabled=true; tick(); service.dispose(); tick(); assert.equal(scene.children.length,0);
assert.ok(mat.color.equals(coat)); assert.deepEqual(paint.array,original); props.dispose(); mat.dispose();
// Drive the installed controller with the real frame sampler. F8 and F9
// change one visual service, leaving the original dispatcher in place.
{
  const hooks = {}, reduced = { matches:false }, d = dispatcher();
  const view = { active:false, samples:[60,60,60,60], sampleAt:now };
  const game = { st, traffic:{dispatch:d}, npc:{active:[]}, workMs:6, worldFrames:10, desktopView:view };
  const client = { __game:game, __koopApp:'desktop', __koopDetail:{desktopPending:true},
    document:{hidden:false}, performance:page.performance, matchMedia:() => reduced,
    addEventListener(k,f) { hooks[k]=f; } };
  client.top=client;
  d.open=fn => fn({THREE:T,scene,st,agents,G:() => game,dispatch:d});
  const controller=desktopStreet(client,() => {},() => {},() => {},captureLoad,
    profile('full'),'', [4,12,32,72],undefined,undefined,sceneLights);
  function draw(n) {
    controller.update(game);
    d.services[1]?.frame(.2);
    assert.equal(scene.children.length,n);
    assert.equal(d.services[0],page.__koopIncidents);
  }
  draw(0); assert.equal(d.services.length,1);
  view.active=true; draw(1);
  assert.ok(view.emergency.lamps);
  hooks['koop:recording-on'](); assert.equal(scene.children.length,0); draw(0);
  hooks['koop:recording-off'](); draw(1);
  game.workMs=14; draw(0); game.workMs=6; draw(1);
  reduced.matches=true; draw(0); reduced.matches=false; draw(1);
  client.document.hidden=true; draw(0); client.document.hidden=false; draw(1);
  assert.equal(d.services.length,2);
  hooks.pagehide(); assert.equal(d.services.length,1); assert.equal(scene.children.length,0);
}
console.log('Desktop response OK. Older packs, native handoff, actual lenses, signal phases, wetness and repeated travel.');
