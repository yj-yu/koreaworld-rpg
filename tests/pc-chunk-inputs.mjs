// A new worker field must reach both producers. Check the producers and
// a tiny worker sample here. Full city visits and geographical checks stay manual.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSync } from 'vite';
import { runAll } from '../src/frame-work.js';
import { chunkTask,chunkInit,clearChunkTrees } from '../src/streamer.js';

function nodes(name) {
  const {program,errors}=parseSync(name,readFileSync(new URL('../'+name,import.meta.url),'utf8'));
  assert.deepEqual(errors,[],name);
  const result=[];
  function visit(value) {
    if (!value || typeof value!=='object') return;
    if (Array.isArray(value)) { for (const item of value) visit(item); return; }
    if (!value.type) return;
    if (value.type==='CallExpression' || value.type==='FunctionDeclaration') result.push(value);
    for (const item of Object.values(value)) visit(item);
  }
  visit(program);
  return result;
}
const web=nodes('src/streamer.js'),pc=nodes('tools/pc/world/terrain.mjs');
const worker=nodes('src/chunk-worker.js');
const call=(list,name)=>{
  const found=list.filter(n=>n.callee?.name===name);
  assert.equal(found.length,1,'Expected one shared '+name+' call');
  return found[0];
};
const keys=pattern=>pattern.properties.map(p=>{
  assert.ok(!p.computed && p.key?.name,'Keep worker inputs explicit');
  return p.key.name;
}).sort();
const webJob=call(web,'runW').arguments[0];
assert.equal(webJob.callee?.name,'chunkTask');
const fixed=keys(webJob.arguments[4]);
assert.deepEqual(keys(call(pc,'chunkTask').arguments[4]),fixed,
  'Pass the same fields to the browser and PC, including any deliberate defaults');
call(web,'chunkInit');
call(nodes('tools/pc/world/local-worker.mjs'),'chunkInit');
for (const input of [web,pc]) call(input,'clearChunkTrees');
const exclusions=[];
const readers={north:{clearTrees:()=>exclusions.push('sites')},clearTrack:()=>exclusions.push('rail'),
  clearPlazas:()=>exclusions.push('pavement')};
runAll(clearChunkTrees(readers,{}));
assert.deepEqual(exclusions,[]);
runAll(clearChunkTrees(readers,{trees1Mats:new Float32Array(16)}));
assert.deepEqual(exclusions,['sites','rail','pavement']);
exclusions.length=0;
const passes=clearChunkTrees(readers,{trees1Mats:new Float32Array(16)},null,null,null,null,true);
for (const step of ['sites','rail','pavement']) {
  assert.equal(passes.next().done,false);
  assert.deepEqual(exclusions.splice(0),[step]);
}
runAll(passes);
assert.deepEqual(exclusions,[]);
const args=worker.find(n=>n.id?.name==='buildChunkMesh').params[0];
const original=new ArrayBuffer(4),sent=original.slice(),correct={3:[[1,2],[0]]};
const district={roofCaps:new WeakMap([[original,correct]]),
  north:{walls:(x,z)=>[x,z],crossing:(x,z)=>x+z}};
const manifest={roofParts:{a:17},mapRoads:[]};
const inputs={...Object.fromEntries(fixed.map(key=>[key,null])),key:'a',buffer:sent};
const job=chunkTask(manifest,district,-22,518,inputs,original);
assert.equal(job.type,'build');
assert.equal(job.buffer,sent);
assert.equal(job.caps,correct);
assert.equal(job.roofParts,17);
assert.deepEqual(job.walls,[-22,518]);
assert.equal(job.crossing,496);
for (const field of keys(args))
  if (!['ch','structures','han'].includes(field)) assert.ok(Object.hasOwn(job,field),'Unshared input '+field);
const local=chunkTask(manifest,district,0,0,{buffer:original});
assert.equal(local.caps,correct);
assert.equal(chunkTask(manifest,district,0,0,{buffer:sent}).caps,undefined);
const init=chunkInit(manifest,'https://example.invalid/build/',null,[],{structs:{}});
assert.equal(init.type,'init');
assert.equal(init.sm,'https://example.invalid/build/structs/road-structs.js');
console.log('[PASS] Shared worker inputs, city and regional cap identity, cross-border metadata');

// Reopening a private session in the same worker must drop the previous
// district's edits, including when the incoming message omits an option.
const {encodeChunk}=await import('../src/chunk-format.js');
const {WORKER_TABLES}=await import('../src/worker-tables.js');
let result;
globalThis.self={ postMessage(message) { result=message; } };
await import('../src/chunk-worker.js');
const sample=async edits=>{
  await self.onmessage({data:{type:'init',tables:WORKER_TABLES,...edits}});
  assert.equal(result?.type,'ready');
  const building={k:3,h:17,pts:[25,39,41,39,41,51,25,51]};
  await self.onmessage({data:{type:'build',buffer:encodeChunk(0,0,[building],[]),lod:'near'}});
  assert.equal(result?.type,'built',result?.message);
  assert.ok(result.wall.col.length);
  return result.wall.col;
};
const plain=await sample();
const recoloured=await sample({bldgColors:[[33,45,100,.8,.1,.1,-1]]});
assert.notDeepEqual(plain,recoloured);
assert.deepEqual(await sample(),plain);
console.log('[PASS] Reopening the renderer drops old district colour edits');
