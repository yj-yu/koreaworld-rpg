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
