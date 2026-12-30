import {streamPictures,show,streamOf} from '../lib/picture-stream.js';
// Model bytes remain identical to the source after the transport layer.
// Development serves plain GLBs. Pages can also serve the precompressed body.
export async function modelBytes(response,signal){
  if(!response.ok)throw Error('Palace model HTTP '+response.status);
  if(!response.body)return response.arrayBuffer();
  const reader=response.body.getReader();
  const first=await reader.read();
  if(first.done)throw Error('Empty palace model');
  // GLB begins with g, gzip with 0x1f. The first network chunk can be one byte.
  const body=new ReadableStream({
    start(c){c.enqueue(first.value)},
    async pull(c){const r=await reader.read();if(r.done)c.close();else c.enqueue(r.value)},
    cancel(reason){return reader.cancel(reason)}
  });
  const stream=first.value[0]===31?body.pipeThrough(new DecompressionStream('gzip'),{signal}):body;
  return new Response(stream).arrayBuffer();
}

// Download the main hall while the gate still owns the decode slot. Keep
// only the transport blob until dispatch, never two decoded halls on mobile.
const incoming=new WeakMap();
const mainHall='models/khs/geunjeongjeon.glb';
export async function fetchModel(loader,url,signal){
  const pending=url===mainHall&&incoming.get(signal);
  if(pending)incoming.delete(signal);
  const response=pending?Promise.resolve(pending).then(blob=>blob?new Response(blob):fetch(url,{signal})):fetch(url,{signal});
  const [l,bytes]=await Promise.all([loader(),response.then(r=>modelBytes(r,signal))]);
  signal?.throwIfAborted();
  const model=await l.parseAsync(bytes,url.slice(0,url.lastIndexOf('/')+1));
  if(model.parser?.pictures?.length)show(model.scene,model.parser.pictures);
  return model;
}

// Give the shared landmark decoder no global worker state. Only large palace
// buffers use this worker, released after the visitor leaves the area.
let worker,serial=0,idle,disabled=false;
const waiting=new Map();
function stop(){
  clearTimeout(idle);
  worker?.terminate();worker=null;
}
function fail(){
  stop();disabled=true;
  for(const item of waiting.values()){clearTimeout(item.timer);item.reject(Error('Decode unavailable'))}
  waiting.clear();
}
function decode(count,size,source,mode,filter){
  if(!worker){
    worker=new Worker(new URL('./unpack.js',import.meta.url),{type:'module'});
    worker.onerror=worker.onmessageerror=fail;
    worker.onmessage=({data:{id,result}})=>{
      const item=waiting.get(id);
      if(!item)return;
      clearTimeout(item.timer);waiting.delete(id);
      if(result)item.resolve(result);else item.reject(Error('Decode failed'));
      if(!waiting.size)idle=setTimeout(stop,15000);
    };
  }
  clearTimeout(idle);
  // The original view shares its buffer with all other meshes and images.
  const data=source.slice(),id=++serial;
  return new Promise((resolve,reject)=>{
    waiting.set(id,{resolve,reject,timer:setTimeout(fail,30000)});
    try{worker.postMessage({id,count,size,data,mode,filter},[data.buffer])}catch{fail()}
  });
}
export function offload(parser){
  streamPictures(parser);
  const base=parser.options.meshoptDecoder;
  if(!base?.decodeGltfBufferAsync||typeof Worker==='undefined')return;
  parser.options.meshoptDecoder={
    supported:base.supported,ready:base.ready,
    async decodeGltfBufferAsync(count,size,source,mode,filter){
      if(!disabled&&count*size>=131072){
        try{return await decode(count,size,source,mode,filter)}catch{/* fall through to the original decoder */}
      }
      return base.decodeGltfBufferAsync(count,size,source,mode,filter);
    }
  };
}

// Share a single upload budget between halls and surveys. Do not expose a
// partially textured building or change filters, dimensions or mip levels.
const uploads=[];
function pump(){
  const start=performance.now();
  let pixels=0;
  do{
    const job=uploads[0];
    if(job.signal?.aborted||job.i===job.maps.length){
      uploads.shift();job.resolve();continue;
    }
    // The picture may have left main memory while it waited here (lib/picture-release.js). It is unpacked again within a few frames.
    const map=job.maps[job.i],card=map.source?.card;
    if(card&&!card.load()&&++job.idle<600)break;
    job.i++;job.idle=0;
    try{job.renderer.initTexture(map)}catch{job.i=job.maps.length;continue}
    pixels+=(card||map.image).width*(card||map.image).height;
  }while(uploads.length&&pixels<3000000&&performance.now()-start<4);
  if(uploads.length)requestAnimationFrame(pump);
}
export function warm(renderer,obj,signal){
  if(!renderer?.initTexture)return;
  const streamed=streamOf(obj);
  if(streamed)return Promise.race([streamed.ready,new Promise(done=>signal?.addEventListener('abort',done,{once:true}))]);
  const maps=new Set();
  obj.traverse(o=>{
    if(!o.isMesh)return;
    for(const value of Object.values(o.material))if(value?.isTexture&&(value.source?.card||value.image)?.width)maps.add(value); // reading `image` would count as an upload
  });
  if(!maps.size)return;
  return new Promise(resolve=>{
    uploads.push({renderer,maps:[...maps],i:0,idle:0,resolve,signal});
    if(uploads.length===1)requestAnimationFrame(pump);
  });
}

// Parts of a palace model that public/palaces/wall.js replaces while the player is near: the plastered wall of Deoksugung along the stone wall street.
const laid={'palace-deoksugung':[['wall',8.1,93.4,0,.1244,42.3,1.1],['wall',76.5,91.3,0,-.1197,26.9,1.1]]};
// Preserve surrounding halls, courtyards, lights and gardens in shared meshes.
// Rebuild the index only on a detail transition, never on ordinary frames.
export function swap(T,e){
  const group=e.nearGroup,active=[...(e.khs||[]).filter(s=>s.obj||s.copy),...(e.surveyCuts||[]),...(e.stoneWall?laid[e.id].map(([name,x,z,y,yaw,w,d])=>({spec:[name,x,z,y,yaw,w,d]})):[])];
  // A stand-alone gate replaces its entire GLB, unlike a hall cut out of
  // a palace. The disposed picture belongs only to that hidden GLB. If
  // the parent still asks for it, it hides the survey until it decodes.
  const gate=['gwanghwamun','daehanmun','changdeokgung-donhwamun'].includes(e.id);
  const slot=gate&&e.khs?.[0];
  if(slot){
    if(slot.obj&&e.pics){slot.copyPics=e.pics;e.pics=null;}
    if(!slot.obj&&slot.copyPics){e.pics=slot.copyPics;slot.copyPics=null;}
  }
  const cuts=active.map(({spec:[name,x,z,,yaw,w,d]})=>({name,x,z,w,d,cs:Math.cos(yaw),sn:Math.sin(yaw)}));
  for(const o of group.children){
    if(!o.isMesh)continue;
    const g=o.geometry,p=g.attributes.position;
    if(!o.khsIndex)o.khsIndex={base:g.index};
    const {base}=o.khsIndex;
    if(!active.length){g.setIndex(base);g.setDrawRange(0,Infinity);continue;}
    if(gate){
      g.setDrawRange(0,0);
      // The survey stands now: the picture of its light copy leaves the graphics card and comes back by itself when drawn again
      if(e.id!=='gwanghwamun')o.material?.map?.dispose();
      continue;
    }
    o.updateMatrix();
    const v=new T.Vector3(),count=base?base.count:p.count;
    const pool=o.khsIndex.pool??=new T.BufferAttribute(new Uint32Array(count),1);
    const out=pool.array;
    let used=0;
    for(let k=0;k<count;k+=3){
      const a=base?base.getX(k):k,b=base?base.getX(k+1):k+1,c=base?base.getX(k+2):k+2;
      v.set((p.getX(a)+p.getX(b)+p.getX(c))/3,(p.getY(a)+p.getY(b)+p.getY(c))/3,(p.getZ(a)+p.getZ(b)+p.getZ(c))/3).applyMatrix4(o.matrix);
      let hidden=false;
      for(const cut of cuts){
        const {name,x,z,w,d,cs,sn}=cut;
        const dx=v.x-x,dz=v.z-z;
        const u=Math.abs(dx*cs-dz*sn),along=dx*sn+dz*cs;
        if((u<w&&Math.abs(along)<d&&name!=='deoksu-bridge')||
          (name==='geunjeongjeon'&&along>=37&&along<81&&u<6.1)||
          (name==='myeongjeongjeon'&&along>=17&&along<61&&u<6.1)||
          (name==='junghwajeon'&&along>=21&&along<55&&u<6.2)){
          hidden=true;break;
        }
      }
      if(!hidden){out[used++]=a;out[used++]=b;out[used++]=c}
    }
    pool.needsUpdate=true;
    g.setIndex(pool);g.setDrawRange(0,used);
  }
}

// Use a completed download before holding it in memory through another
// model's fetch, decode and upload. Among the remaining requests recheck
// distance at dispatch, including after turns and fast travel.
const buffered=job=>incoming.get(job.signal) instanceof Blob;
export function modelQueue(limit){
  const pending=[];
  let active=0;
  function flush(){
    while(active<limit&&pending.length){
      pending.sort((a,b)=>buffered(b)-buffered(a)||a.slot.distance-b.slot.distance);
      const {signal,run,resolve,reject}=pending.shift();
      if(signal.aborted){reject(signal.reason);continue}
      active++;
      Promise.resolve().then(run).then(resolve,reject).finally(()=>{active--;flush()});
    }
  }
  return (slot,signal,run)=>new Promise((resolve,reject)=>{
    pending.push({slot,signal,run,resolve,reject});
    queueMicrotask(flush);
  });
}
export const mobile=globalThis.matchMedia?.('(pointer: coarse)').matches||globalThis.navigator?.deviceMemory<=4;
const dispatch=modelQueue(mobile?1:2);
function forget({target}){incoming.delete(target)}
export function enqueue(slot,signal,run){
  if(slot.spec?.[0]!=='geunjeongjeon'||signal.aborted)return dispatch(slot,signal,run);
  const file=fetch(mainHall,{signal,priority:'high'}).then(r=>r.ok?r.blob():null).catch(()=>null);
  incoming.set(signal,file);
  signal.addEventListener('abort',forget,{once:true});
  file.then(blob=>{
    // A job may already have taken the promise or left the area.
    if(blob&&incoming.get(signal)===file)incoming.set(signal,blob);
  });
  return dispatch(slot,signal,run).finally(()=>{
    signal.removeEventListener('abort',forget);
    incoming.delete(signal);
  });
}
