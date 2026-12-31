import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {modelBytes,fetchModel,warm,offload,modelQueue,enqueue} from '../public/palaces/delivery.js';

const raw=new TextEncoder().encode('glTF'+('a'.repeat(10000)));
for(const block of [raw,gzipSync(raw)]){
  const response=new Response(new ReadableStream({
    start(c){c.enqueue(block.subarray(0,1));c.enqueue(block.subarray(1));c.close()}
  }));
  assert.deepEqual(new Uint8Array(await modelBytes(response)),raw);
}
await assert.rejects(modelBytes(new Response(null,{status:503})),/503/);
await assert.rejects(modelBytes(new Response(gzipSync(raw).subarray(0,20))));
const abort=new AbortController();
abort.abort();
await assert.rejects(fetchModel(async()=>{},'data:application/octet-stream,glTF',abort.signal),{name:'AbortError'});

// Even behind two occupied slots the hall downloads once. Parsing still
// waits for dispatch, and leaving the area cancels the speculative request.
const originalFetch=globalThis.fetch;
try{
  const url='models/khs/geunjeongjeon.glb', requests=[];
  globalThis.fetch=async(path,{signal})=>{
    assert.equal(path,url);
    requests.push(signal);
    return new Response(gzipSync(raw));
  };
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  const gates=[1,2].map(distance=>enqueue({distance},new AbortController().signal,()=>gate));
  await Promise.resolve();
  const enter=new AbortController(),leave=new AbortController();
  const slot={distance:3,spec:['geunjeongjeon']};
  let parsed=false;
  const visit=enqueue(slot,enter.signal,()=>fetchModel(async()=>({
    parseAsync(bytes){assert.deepEqual(new Uint8Array(bytes),raw);parsed=true;return {}}
  }),url,enter.signal));
  const canceled=enqueue(slot,leave.signal,()=>assert.fail('parsed after leaving'));
  leave.abort();
  assert.deepEqual(requests,[enter.signal,leave.signal]);
  assert.equal(parsed,false);
  release();
  await Promise.all([...gates,visit,assert.rejects(canceled,{name:'AbortError'})]);
  assert.ok(parsed);
  assert.equal(requests.length,2);
}finally{globalThis.fetch=originalFetch}

// A turn can put a new gate ahead of an already downloaded hall while
// the decoder is busy. Give the buffered file the next slot, but keep
// distance order if the download is still in flight or has failed.
try{
  for(const state of ['ready','pending','failed','left']){
    let release,finish;
    const busy=new Promise(r=>{release=r});
    const file=new Promise(r=>{finish=r});
    const gates=[1,2].map(distance=>enqueue({distance},new AbortController().signal,()=>busy));
    await Promise.resolve();
    const log=[],hall=new AbortController();
    let requests=0;
    globalThis.fetch=async()=>{
      if(++requests===2)return new Response(raw);
      return {ok:state!=='failed',blob:()=>file};
    };
    const visit=enqueue({distance:60,spec:['geunjeongjeon']},hall.signal,()=>{
      log.push('hall');
      return fetchModel(async()=>({parseAsync(bytes){assert.deepEqual(new Uint8Array(bytes),raw);return {}}}),
        'models/khs/geunjeongjeon.glb',hall.signal);
    });
    const gate=enqueue({distance:4},new AbortController().signal,()=>{
      log.push('gate');
      if(state==='pending')finish(new Blob([raw]));
    });
    if(state!=='pending')finish(new Blob([raw]));
    await new Promise(r=>setImmediate(r));
    assert.deepEqual(log,[],'no extra decoder while travelling');
    if(state==='left')hall.abort();
    release();
    await Promise.all([...gates,gate,state==='left'?assert.rejects(visit,{name:'AbortError'}):visit]);
    assert.deepEqual(log,state==='left'?['gate']:state==='ready'?['hall','gate']:['gate','hall'],state);
    assert.equal(requests,state==='failed'?2:1);
  }
}finally{globalThis.fetch=originalFetch}

const old=globalThis.requestAnimationFrame,frames=[],uploads=[];
try{
  globalThis.requestAnimationFrame=f=>frames.push(f);
  const renderer={initTexture:t=>uploads.push(t)};
  const maps=Array.from({length:3},()=>({isTexture:true,image:{width:2048,height:2048}}));
  const obj={traverse:f=>f({isMesh:true,material:{map:maps[0],normalMap:maps[1],aoMap:maps[2],emissiveMap:maps[0]}})};
  const done=warm(renderer,obj);
  const skipped=warm(renderer,obj,abort.signal);
  assert.equal(frames.length,1);
  frames.shift()();
  assert.equal(uploads.length,1);
  while(frames.length)frames.shift()();
  await Promise.all([done,skipped]);
  assert.deepEqual(uploads,maps);
  // A picture that left main memory: nothing is sent until it is unpacked again, and nobody reads `image` to look.
  let there=false,looked=0;uploads.length=0;
  const card={width:2048,height:2048,load:()=>there},away={isTexture:true,source:{card},get image(){looked++;return there?card:null}};
  const back=warm(renderer,{traverse:f=>f({isMesh:true,material:{map:away}})});
  for(let i=0;i<5;i++)frames.shift()();
  assert.equal(uploads.length,0);there=true;
  while(frames.length)frames.shift()();
  await back;assert.deepEqual(uploads,[away]);assert.equal(looked,0);
}finally{globalThis.requestAnimationFrame=old}
const decoder={decodeGltfBufferAsync(){}},parser={options:{meshoptDecoder:decoder}};
offload(parser);
assert.equal(parser.options.meshoptDecoder,decoder);
console.log('Palace transport, abort, upload budget and decoder fallback OK');

const run=modelQueue(1),order=[],controller=new AbortController();
const visit=(slot,key,signal=controller.signal)=>run(slot,signal,async()=>{
  order.push(key);
  await Promise.resolve();
  if(key==='fail')throw Error('network');
});
const turn={distance:80};
const jobs=[visit(turn,'turn'),visit({distance:20},'far'),visit({distance:10},'fail')];
const stopped=visit({distance:0},'aborted',abort.signal);
turn.distance=5;
await assert.rejects(stopped,{name:'AbortError'});
await assert.rejects(jobs[2],/network/);
await Promise.all(jobs.slice(0,2));
assert.deepEqual(order,['turn','fail','far']);

// Opening and unloading a palace must not change the scene-wide light count.
const T=await import('three');
const {bind,installHall,hallStep,releaseHall}=await import('../public/palaces/hall.js');
const scene=new T.Scene(),light=new T.PointLight(0xffffff,0,19,2);
scene.add(light);
bind(T,()=>{},light);
// One triangle is outside the entrance, the other spans both door leaves.
// Turn the scan about Y, then tilt it so X depends on all three coordinates.
for(const [yaw,tilt] of [[0,0],[Math.PI/2,0],[.5,.2]]){
  const model=new T.Group(),frame=new T.Group(),g=new T.BufferGeometry();
  frame.add(model);
  const m=new T.Mesh(g,new T.MeshStandardMaterial());
  m.material.name='Door';
  m.position.set(.4,0,-.45);
  m.rotation.set(0,yaw,tilt);
  m.updateMatrix();
  const inv=m.matrix.clone().invert(),points=[];
  for(const [x,y] of [[4,2],[5,2],[4,3],[-1,2],[1,2],[.5,3]])
    points.push(...new T.Vector3(x,y,-.45).applyMatrix4(inv));
  const p=new T.Float32BufferAttribute(points,3);
  g.setAttribute('position',p);
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(12),2));
  g.setIndex([0,1,2,3,4,5]);
  g.computeVertexNormals();
  g.computeBoundingBox();
  const read=p.getY;
  let outsideReads=0;
  p.getY=function(i){if(i<3)outsideReads++;return read.call(this,i)};
  model.add(m);
  installHall('geunjeongmun',model,null);
  assert.deepEqual([...g.index.array],[0,1,2]);
  assert.equal(model.children.filter(o=>o.isGroup&&o.children.length).length,2);
  if(!tilt)assert.equal(outsideReads,0,'outside faces need no height projection');
  releaseHall(frame);
}

const gate=new T.Group(),frame=new T.Group();
frame.rotation.y=.3;frame.scale.set(1.1,1.2,.95);frame.position.set(10,5,4);
scene.add(frame);frame.add(gate);
await installHall('geunjeongmun',gate,null,new AbortController().signal);
const P=gate.localToWorld(new T.Vector3(0,1.32,1));
hallStep(P,P.x,P.z,.1,{vy:0},()=>5);
assert.equal(scene.getObjectsByProperty('isPointLight',true).length,1);
assert.equal(light.intensity,6);
assert.equal(light.color.getHex(),0xffefd5);
assert.ok(light.position.distanceTo(gate.localToWorld(new T.Vector3(0,4.01,-1.45)))<1e-6);
releaseHall(frame);
assert.equal(light.intensity,0);
console.log('Stable hall light and world placement OK');

// Keep the cheaper gate drawn while the survey shaders are still linking.
// Leaving in that window must release the detached survey exactly once.
{
  const {setImmediate:turn}=await import('node:timers/promises');
  const {createZeroHitch}=await import('../src/zero-hitch.js');
  const {heritageStream}=await import('../src/landmarks/palace-detail.js');
  const until=async done=>{
    const end=performance.now()+5000;
    while(!done()&&performance.now()<end)await turn();
    assert.ok(done(),'survey stalled');
  };
  const before=globalThis.document;
  globalThis.document={baseURI:new URL('../public/',import.meta.url).href};
  const root=new T.Scene(),nearGroup=new T.Group();
  const copy=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
  root.add(nearGroup);nearGroup.add(copy);
  const e={id:'gwanghwamun',nearGroup,nearLoaded:true};
  let ready,detached,freed=0;
  const properties=new WeakMap();
  const renderer={
    shadowMap:{enabled:false,never:true},properties:{get(m){
      if(!properties.has(m))properties.set(m,{});
      return properties.get(m);
    }},
    extensions:{has:()=>true},compile:()=>[],
    compileAsync:o=>new Promise(done=>{
      detached=o;
      ready=()=>{
        o.traverse(c=>{if(c.isMesh)renderer.properties.get(c.material).currentProgram={};});
        done();
      };
    }),
  };
  const warmup=createZeroHitch({renderer,scene:root,camera:new T.PerspectiveCamera()});
  const loader=async()=>({parseAsync(){
    const scene=new T.Group(),material=new T.MeshStandardMaterial({map:new T.Texture()});
    scene.add(new T.Mesh(new T.BoxGeometry(),material));
    return {scene};
  }});
  const manager=heritageStream(T,loader,()=>freed++,()=>0,null,()=>0,null,root,renderer);
  globalThis.fetch=async url=>{
    assert.equal(url,'models/khs/gwanghwamun.glb');
    return new Response(raw);
  };
  try{
    for(const leave of [true,false]){
      ready=detached=null;
      manager.update(e,0,0);
      const slot=e.khs[0];
      await until(()=>ready||!slot.busy);
      assert.ok(ready,'scene received a gate before its material was prepared');
      assert.equal(detached.parent,null);
      assert.equal(nearGroup.getObjectByName('khs-gwanghwamun'),undefined);
      assert.notEqual(copy.geometry.drawRange.count,0);
      if(leave)manager.clear(e);
      ready();
      await until(()=>!slot.busy);
      assert.equal(freed,1,'only the cancelled survey was released');
      if(leave){
        assert.equal(nearGroup.children.length,1);
        assert.notEqual(copy.geometry.drawRange.count,0);
      }else{
        assert.equal(nearGroup.getObjectByName('khs-gwanghwamun').parent.visible,true);
        assert.equal(copy.geometry.drawRange.count,0);
      }
    }
  }finally{
    ready?.();
    manager.clear(e);manager.dispose();warmup.dispose();
    globalThis.fetch=originalFetch;
    if(before===undefined)delete globalThis.document;else globalThis.document=before;
  }
  assert.equal(freed,2);
}
