import assert from 'node:assert/strict';

const requests=[], results=[], images=[];
globalThis.self={postMessage:(data,transfer)=>results.push({data,transfer})};
globalThis.OffscreenCanvas=class {
  constructor(width,height) {images.push([width,height]);}
  getContext(){return {scale(){}};}
  transferToImageBitmap(){return {};}
};
const stops=[
  [-79800,406000,0,0,'터미널'],
  [-158000,330000,0,0,null],
  [-80300,402000,0,0,'This exceeds the length limit']
];
globalThis.fetch=async url=>{
  requests.push(url);
  return url.includes('missing') ? new Response(null,{status:404}) : Response.json(stops);
};
await import('../src/regional-worker.js');
const key='-1_2', path='https://example.test/korea/bs_-1_2.json';
async function request(stopsOnly,url=path) {
  const urls=[null,null,null,url];
  await self.onmessage({data:{key,urls,stopsOnly}});
  return results.pop();
}
const overlay=await request(true);
assert.deepEqual(overlay.data,{key,labels:[['터미널','bus',8020,8600]]});
assert.equal(overlay.transfer,undefined);
assert.deepEqual(images,[],'late stops require no 1600x1600 raster');
const main=await request(false);
assert.deepEqual(main.data.labels,overlay.data.labels);
assert.deepEqual(main.transfer,[main.data.image]);
assert.deepEqual(images,[[1600,1600]]);
const missing=await request(true,'https://example.test/missing.json');
assert.deepEqual(missing.data,{key,partial:true,labels:[]});
assert.equal(images.length,1);
assert.deepEqual(requests,[path,path,'https://example.test/missing.json']);
console.log('[PASS] Regional bus labels use identical local coordinates without a second bitmap');
