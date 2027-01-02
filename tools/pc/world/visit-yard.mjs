// Visit the real places manager. Its meshes are attached directly to the
// city scene in absolute coordinates, outside the ordinary landmark groups.
import assert from 'node:assert/strict';
import { readInput } from '../editor-input.mjs';
import { Vector3,Quaternion } from 'three';
import { installYards } from './yard-live.mjs';

async function inspect({id,x,z,lat,lon}) {
  const g=window.__game,{st,streamer,camera,scene,renderer,THREE}=g;
  if (await g.safeTeleport(x,z,id,lat,lon)===false) throw Error('Travel rejected '+id);
  await g.ensureInteract();
  if (!(await import('./places/places.js')).start()) throw Error('Missing place manager');
  await g.settleScene(2000);
  g.places.look(x,z);
  const until=performance.now()+60000;
  let entry,objects;
  for (;;) {
    streamer.update(st.pos,null,true,camera);
    g.places.step(.05);
    entry=g.places.live.get(id);
    // The loose flying disc and other handheld objects arrive before
    // the paths. Wait for the current terrain-dependent build.
    if (id==='forest-park') {
      const park=entry?.part?.B;
      objects=park && [park.still,park.water];
    } else objects=entry?.K?.meshes.filter(o=>o.name.startsWith('place-'+id));
    if (entry?.part && objects?.length>=2) break;
    if (entry?.bad || performance.now()>until) throw Error('Outdoor visit failed '+id);
    await new Promise(resolve=>setTimeout(resolve,40));
  }
  const bounds=new THREE.Box3(),original=new Map(),draws=[],drawn=new Set();
  for (const o of objects) {
    // The wish lantern is deliberately buried while it is off.
    if (o.name!=='place-bongeunsa-yard-glow') bounds.expandByObject(o);
    const prior=o.onBeforeRender;
    original.set(o,prior);
    o.onBeforeRender=function(...args) {
      if (args[2]===camera && args[1]===scene) drawn.add(o.name);
      return prior.apply(this,args);
    };
  }
  try {
    const centre=bounds.getCenter(new THREE.Vector3());
    const d=bounds.getSize(new THREE.Vector3()).length();
    camera.position.copy(centre).addScaledVector(new THREE.Vector3(.24,.72,.8),d);
    camera.lookAt(centre);
    camera.updateMatrixWorld();
    for (const phase of ['noon','sunset','night']) {
      g.env.pinTod(phase);
      g.places.step(.55);
      drawn.clear();
      renderer.render(scene,camera);
      draws.push({phase,names:[...drawn],intensity:objects.map(o=>o.material.emissiveIntensity)});
    }
    const live=globalThis.__koopYards(g,(a,b,c)=>[a-x,b,c-z]);
    const moving=entry.part.W?.movers,park=entry.part.B;
    const pieces=moving && ['log','ladle','lamp','chime'].map(name=>{
      const {from,n}=moving[name];
      return {from,n,name};
    });
    const mats=park?.mats?.map(m=>[m.i,m.on!==false]);
    return {x:entry.K.x,z:entry.K.z,draws,live,pieces,mats,meshes:objects.map(o=>{
      const a=o.geometry.attributes.position.array;
      if (!(a instanceof Float32Array)) throw Error('Unrecognised place buffer');
      const bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
      let text='';
      for (let i=0;i<bytes.length;i+=16384) text+=String.fromCharCode(...bytes.subarray(i,i+16384));
      return {name:o.name,vertices:btoa(text)};
    })};
  } finally {
    for (const [o,callback] of original) o.onBeforeRender=callback;
  }
}

export async function visitYard(page,{site,row},parts,read=part=>{
  assert.match(part.name,/^SM_[a-zA-Z0-9_]+$/);
  return readInput(new URL('../../../out/pc-ue/Unreal/Meshes/'+part.name+'.kwm',import.meta.url));
}) {
  const {x,z,id}=row;
  await page.evaluate(installYards);
  const data=await page.evaluate(inspect,{x,z,id,lat:site.lat,lon:site.lon});
  assert.ok(Math.hypot(data.x-x,data.z-z)<.001,'Outdoor marker moved '+id);
  let maxError=0,vertices=0,hidden=0;
  const local=new Vector3(),world=new Vector3();
  function compare(raw,cooked,count,from=0,pose) {
    const stride=cooked.readUInt32LE(12)*4;
    const turn=pose && new Quaternion(...pose.q),shift=pose && new Vector3(...pose.centre);
    for (let j=0;j<count;j++) {
      const a=(from+j)*12,b=16+j*stride;
      world.set(raw.readFloatLE(a)-x,raw.readFloatLE(a+4),raw.readFloatLE(a+8)-z);
      local.set(cooked.readFloatLE(b+4)/100,cooked.readFloatLE(b+8)/100,-cooked.readFloatLE(b)/100);
      if (pose) local.applyQuaternion(turn).add(shift);
      if (data.mats) {
        const tag=cooked.readFloatLE(b+32);
        if (tag && !(data.live.mats & (1<<(tag-1)))) local.y-=60;
      }
      maxError=Math.max(maxError,world.distanceTo(local));
    }
    vertices+=count;
  }
  if (data.mats) {
    assert.equal(data.live.mats,data.mats.reduce((mask,[i,on])=>on?mask|(1<<i):mask,0));
    assert.ok(data.live.flow>=0 && data.live.flow<=1);
  }
  for (const [i,m] of data.meshes.entries()) {
    const part=parts.find(p=>p.sourceNode===m.name);
    assert.ok(part,'Outdoor geometry missing '+m.name);
    for (const [k,d] of data.draws.entries()) {
      assert.ok(d.names.includes(m.name),m.name+' absent at '+d.phase);
      if (part.lampRamp) assert.ok(Math.abs(d.intensity[i]-part.lampRamp[k])<.0001,m.name+' '+d.phase);
    }
    const raw=Buffer.from(m.vertices,'base64');
    compare(raw,read(part),part.vertices);
    let total=part.vertices;
    if (m.name==='place-bongeunsa-yard-glow') for (const [k,{from,n,name}] of data.pieces.entries()) {
      const sub=parts.find(p=>p.sourceNode==='yard-bell-'+name);
      assert.equal(sub.vertices,n);
      assert.equal(from,total);
      total+=n;
      const pose=data.live.poses[k];
      if (pose) compare(raw,read(sub),n,from,pose);
      else {
        assert.equal(name,'lamp');
        for (let j=from;j<from+n;j++) assert.ok(raw.readFloatLE(j*12+4)<-400);
        hidden+=n;
      }
    }
    assert.equal(raw.length,total*12,m.name);
  }
  console.log({id,draws:data.draws.map(d=>d.names.length),vertices,hidden,maxError});
  assert.ok(maxError<.005,'Check outdoor ground '+id);
}
