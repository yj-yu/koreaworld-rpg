import assert from 'node:assert/strict';
import {deflateRawSync} from 'node:zlib';

const requests=[], results=[], images=[];
globalThis.self={postMessage:(data,transfer)=>results.push({data,transfer})};
globalThis.OffscreenCanvas=class {
  constructor(width,height) {images.push([width,height]);}
  getContext(){return {scale(){},stroke(){}};}
  transferToImageBitmap(){return {};}
};
globalThis.Path2D=class {
  moveTo(){}
  lineTo(){}
};
// One valid SKRR road segment in the first cell of a pack.
const header=4+1025*4;
const road=Buffer.alloc(header+16);
road.write('SKRR');
road.writeUInt32LE(header,4);
for(let i=8;i<header;i+=4) road.writeUInt32LE(road.length,i);
road.writeUInt16LE(1,header);
road.writeUInt16LE(2,header+6);
road.writeInt16LE(100,header+12);
const stops=[
  null,
  [null,406000,0,0,'bad coordinates'],
  [-79800,406000,0,0,'터미널'],
  [-158000,330000,0,0,null],
  [-80300,402000,0,0,'This exceeds the length limit']
];
globalThis.fetch=async url=>{
  requests.push(url);
  if(url.endsWith('bad.json')) return Response.json({error:'unavailable'});
  if(url.endsWith('.bin')) return new Response(deflateRawSync(url.endsWith('road.bin')?road:road.subarray(0,20)));
  return url.includes('missing') ? new Response(null,{status:404}) : Response.json(stops);
};
await import('../src/regional-worker.js');
const key='-1_2', path='https://example.test/korea/bs_-1_2.json';
async function request(stopsOnly,url=path,layers=[null,null,null]) {
  const urls=[...layers,url];
  await self.onmessage({data:{key,urls,stopsOnly}});
  return results.pop();
}
const overlay=await request(true);
assert.deepEqual(overlay.data,{key,labels:[['터미널','bus',8020,8600]]});
assert.equal(overlay.transfer,undefined);
assert.deepEqual(images,[],'late stops require no 1600x1600 raster');
const main=await request(false,path,[null,null,'road.bin']);
assert.deepEqual(main.data.labels,overlay.data.labels);
assert.deepEqual(main.transfer,[main.data.image]);
assert.deepEqual(images,[[1600,1600]]);
const missing=await request(true,'https://example.test/missing.json');
assert.deepEqual(missing.data,{key,partial:true,labels:[]});
assert.equal(images.length,1);
assert.deepEqual(requests,[path,'road.bin',path,'https://example.test/missing.json']);

for(const layers of [['missing',null,'missing'],['short.bin','short.bin','short.bin']]) {
  const failed=await request(false,path,layers);
  assert.deepEqual(failed.data,{key,labels:overlay.data.labels,partial:true});
  assert.equal(failed.transfer,undefined);
  assert.equal(images.length,1,'a tile without usable layers needs no bitmap');
}
const mixed=await request(false,path,['short.bin','short.bin','road.bin']);
assert.equal(mixed.data.partial,true);
assert.deepEqual(mixed.data.labels,overlay.data.labels);
assert.deepEqual(mixed.transfer,[mixed.data.image]);
assert.equal(images.length,2,'a valid road survives corrupt land and buildings');
const invalidStops=await request(false,'bad.json',[null,null,'road.bin']);
assert.equal(invalidStops.data.partial,true);
assert.deepEqual(invalidStops.data.labels,[]);
assert.deepEqual(invalidStops.transfer,[invalidStops.data.image]);
// Missing layers with open error bodies must not outlive a partial tile.
let discarded=0;
const normalFetch=globalThis.fetch;
globalThis.fetch=async (url,options)=>{
  if(url!=='busy') return normalFetch(url,options);
  return new Response(new ReadableStream({cancel(){discarded++;}}),{status:503});
};
const busy=await request(false,path,['busy','busy','road.bin']);
assert.equal(busy.data.partial,true);
assert.deepEqual(busy.data.labels,overlay.data.labels);
assert.deepEqual(busy.transfer,[busy.data.image]);
assert.equal(discarded,2);
globalThis.fetch=normalFetch;
console.log('[PASS] Regional bus labels use identical local coordinates without a second bitmap');
