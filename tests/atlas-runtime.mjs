import assert from 'node:assert/strict';
import { regionalAtlas } from '../public/app-ext/regional-atlas.js';

const frames=new Map(), timers=new Map(), images=[], requests=[], workers=[];
let id=0, paints=0;
const schedule=(queue,fn)=>{queue.set(++id,fn);return id;};
function flush(queue) {
  for(const [token,fn] of [...queue]) if(queue.delete(token)) fn();
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
class Picture {
  constructor() {
    this.ready=Promise.withResolvers();
    images.push(this);
  }
  decode() {return this.ready.promise;}
  removeAttribute(name) {assert.equal(name,'src'); delete this.src;}
}
class TileWorker {
  constructor() {workers.push(this);this.jobs=[];}
  postMessage(job) {this.jobs.push(job);}
  terminate() {this.terminated=true;}
  deliver(key,image,labels=[]) {this.onmessage({data:{key,image,labels}});}
}
const listeners=new Map();
const canvas={
  clientWidth:390,clientHeight:780,
  addEventListener(name,fn){listeners.set(name,fn);},
  removeEventListener(name,fn){assert.equal(fn,listeners.get(name));listeners.delete(name);}
};
const drawn=[];
const g={drawImage(image){drawn.push(image);},stroke(){}};
const atlas={lcTiles:[-1,2,4,1],mTiles:[-1,2],rTiles:[-1,2]};
const bounds={x0:-256000,x1:440000,z0:-624000,z1:504000};
const place={x:-8000,z:40000};
const directory={bounds:[0,0,16000,16000],names:[],bus:['-1_2','7_1']};
const bitmap=()=>({closed:0,close(){this.closed++;}});
Object.assign(globalThis,{
  window:{devicePixelRatio:2},Image:Picture,Worker:TileWorker,
  OffscreenCanvas:class {},Path2D:class {},
  requestAnimationFrame:fn=>schedule(frames,fn),cancelAnimationFrame:id=>frames.delete(id),
  setTimeout:(fn,ms)=>{fn.delay=ms;return schedule(timers,fn);},clearTimeout:id=>timers.delete(id),
  fetch:(path,{signal})=>{
    const job=Promise.withResolvers();
    requests.push({path,signal,respond:data=>job.resolve({ok:true,json:async()=>data})});
    return job.promise;
  }
});
const map=regionalAtlas(canvas,x=>x,()=>paints++,()=>new TileWorker());
function open() {
  // Isolate the data lifecycle from label imports.
  delete globalThis.document;
  map.reset(bounds,true,place,true);
  globalThis.document={baseURI:'https://example.test/world/'};
}
function paint(){
  drawn.length=0;
  map.paint(g,map.view(),{atlas,network:[]});
  flush(timers);
}
assert.equal(requests.length+images.length+workers.length,0);
open();
open();
assert.equal(requests.length,2,'same visit shares the directory');
paint();
const abandoned=workers[0];
assert.equal(abandoned.jobs[0].key,'-1_2');
map.stop();
assert.ok(abandoned.terminated && requests.every(r=>r.signal.aborted));
assert.ok(!images[0].src);
assert.equal(frames.size+timers.size,0);

open();
map.paint(g,map.view(),{atlas,network:[]});
const firstTimer=[...timers.keys()];
assert.equal(firstTimer.length,1);
map.paint(g,map.view(),{atlas,network:[]});
assert.deepEqual([...timers.keys()],firstTimer,'a repaint keeps the pending deadline');
flush(timers);
const current=workers[1];
const stale=bitmap();
abandoned.deliver('-1_2',stale);
abandoned.onerror();
assert.equal(stale.closed,1);
assert.ok(!current.terminated);
requests[0].respond(['-1_0']);
requests[1].respond(directory);
images[0].ready.resolve();
await settle();
assert.ok(!map.hasGround);
assert.equal(frames.size,0,'old visit cannot wake the new map');

const raster=bitmap();
current.deliver('-1_2',raster);
paint();
assert.deepEqual(drawn,[raster]);
assert.equal(current.jobs.length,1);
requests[3].respond(directory);
await settle();
flush(frames);
assert.equal(paints,1);
paint();
const add=current.jobs[1];
assert.equal(add.stopsOnly,true);
assert.deepEqual(add.urls,[null,null,null,'https://example.test/world/korea/bs_-1_2.json']);
current.deliver('-1_2',null,[['A','bus',8000,8000]]);
paint();
assert.equal(current.jobs.length,2);
assert.deepEqual(drawn,[raster],'the original tile is reused');
images[1].ready.resolve();
await settle();
assert.ok(map.hasGround,'the sheet index does not block the background');

// An isolated bus stop without a land or road pack needs no bitmap.
map.center(120000,24000);
paint();
assert.equal(raster.closed,1);
assert.equal(current.jobs.at(-1).key,'7_1');
assert.equal(current.jobs.at(-1).stopsOnly,true);
map.center(72000,24000);
paint();
assert.ok(current.terminated,'panning away terminates obsolete requests');
const next=workers[2];
assert.equal(next.jobs[0].key,'4_1');
requests[2].respond(['1_0']);
await settle();
map.zoom(-1);
paint();
const mid=images.at(-1);
assert.equal(mid.src,'data/regional/1_0.webp');
map.center(-8000,40000);
paint();
assert.ok(!mid.src && !mid.onload);
map.stop();
map.stop();
assert.deepEqual([...timers.values()].map(fn=>fn.delay),[20000]);
open();
assert.ok(map.hasGround);
assert.equal(requests.length,4,'briefly closing a loaded map does not refetch the directory');
assert.equal(timers.size,0);
map.stop();
flush(timers);
assert.ok(!images[1].src,'the overview expires while playing');
open();
assert.equal(requests.length,6);
assert.ok(!map.hasGround);
requests[4].respond([]);
requests[5].respond(directory);
images.at(-1).ready.resolve();
await settle();
assert.ok(map.hasGround);
map.stop();
map.dispose();
assert.ok(!map.hasGround && !map.active);
assert.equal(listeners.size+timers.size+frames.size,0);
assert.ok(images.every(image=>!image.src));
assert.ok(workers.every(worker=>worker.terminated));
console.log('[PASS] Regional map lifecycle, stale worker isolation and late stop overlays');
