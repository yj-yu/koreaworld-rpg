// Visit the real places manager. Its meshes are attached directly to the
// city scene in absolute coordinates, outside the ordinary landmark groups.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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
    objects=entry?.K?.meshes.filter(o=>o.name.startsWith('place-'+id));
    if (entry?.part && objects?.length>=2) break;
    if (entry?.bad || performance.now()>until) throw Error('Outdoor visit failed '+id);
    await new Promise(resolve=>setTimeout(resolve,40));
  }
  const bounds=new THREE.Box3(),original=new Map(),draws=[],drawn=new Set();
  for (const o of objects) {
    bounds.expandByObject(o);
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
      g.places.step(.05);
      drawn.clear();
      renderer.render(scene,camera);
      draws.push({phase,names:[...drawn],intensity:objects.map(o=>o.material.emissiveIntensity)});
    }
    return {x:entry.K.x,z:entry.K.z,draws,meshes:objects.map(o=>{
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
  return readFileSync(new URL('../../../out/pc-ue/Unreal/Meshes/'+part.name+'.kwm',import.meta.url));
}) {
  const {x,z,id}=row;
  const data=await page.evaluate(inspect,{x,z,id,lat:site.lat,lon:site.lon});
  assert.ok(Math.hypot(data.x-x,data.z-z)<.001,'Outdoor marker moved '+id);
  let maxError=0,vertices=0;
  for (const [i,m] of data.meshes.entries()) {
    const part=parts.find(p=>p.sourceNode===m.name);
    assert.ok(part,'Outdoor geometry missing '+m.name);
    for (const [k,d] of data.draws.entries()) {
      assert.ok(d.names.includes(m.name),m.name+' absent at '+d.phase);
      if (part.lampRamp) assert.ok(Math.abs(d.intensity[i]-part.lampRamp[k])<.0001,m.name+' '+d.phase);
    }
    const raw=Buffer.from(m.vertices,'base64'),cooked=read(part),stride=cooked.readUInt32LE(12)*4;
    assert.equal(raw.length,part.vertices*12,m.name);
    for (let j=0;j<part.vertices;j++) {
      const a=j*12,b=16+j*stride;
      maxError=Math.max(maxError,Math.hypot(
        raw.readFloatLE(a)-x-cooked.readFloatLE(b+4)/100,
        raw.readFloatLE(a+4)-cooked.readFloatLE(b+8)/100,
        raw.readFloatLE(a+8)-z+cooked.readFloatLE(b)/100));
    }
    vertices+=part.vertices;
  }
  console.log({id,draws:data.draws.map(d=>d.names.length),vertices,maxError});
  assert.ok(maxError<.005,'Check outdoor ground '+id);
}
