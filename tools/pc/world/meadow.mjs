// MEA1. One private camera view. Keep the original meadow generator in
// the PC process. The live page returns terrain samples only on movement
// or refresh, without installing a timer, scene node or globals in play.
import { existsSync,rmSync } from 'node:fs';
import { join } from 'node:path';
import { crc32 } from 'node:zlib';
import * as THREE from 'three';
import { createMeadow } from '../../../public/app-ext/meadow.js';
import { clearParkMeadow } from './park-clearings.mjs';
import { publish } from './protocol.mjs';

const limit=6912;
const file=(folder,epoch)=>join(folder,'Meadow_'+epoch+'.kme');

// Serializable by Playwright. In a local replay use play.ground directly.
// The eager collector does not run a separate simulation or load any tile.
function samples([x,y,z],game=globalThis.__game) {
  const streamer=game?.streamer,coll=game?.collider??streamer?.collider;
  const heightAt=streamer?.terrainHeightAt??game?.heightAt,coverAt=game?.coverAt;
  const ready=game?.ready??streamer?.groundReady??streamer?.hasTerrainAt;
  if(!heightAt || !coverAt || !coll?.kindAt || game.st?.metro || game.env?.cutaway ||
    game.weather?.snowCover>.08 || ready && !ready(x,z)) return;
  const ground=heightAt(x,z);
  if(!Number.isFinite(ground) || y-ground>8) return;
  const cx=Math.round(x),cz=Math.round(z),cells=[];
  for(let i=0;i<24;i++) for(let j=0;j<24;j++) {
    const a=cx+i*.5-5.75,b=cz+j*.5-5.75;
    if(ready && (!ready(a,b) || !ready(a+.5,b) || !ready(a,b+.5))) continue;
    const code=coverAt(a,b);
    if(code!==2 && code!==5 || coll.kindAt(a,b)) continue;
    cells.push(i*25+j,code,heightAt(a,b),heightAt(a+.5,b),heightAt(a,b+.5));
  }
  return {ground,cells};
}

// The source uses absolute world metres. Capture in double precision so
// a blade 11 mm wide is still a blade 400 km south of the Seoul origin.
class LocalAttribute extends THREE.BufferAttribute {
  constructor(array,size) { super(new Float64Array(array.length),size); }
}
function capture() {
  const scene=new THREE.Scene(),camera={position:new THREE.Vector3()};
  const cover=new Uint8Array(625),heights=new Float64Array(625);
  let cx,cz,eye;
  const at=(x,z)=>(x-cx+5.75)*50+(z-cz+5.75)*2;
  const source=createMeadow({...THREE,BufferAttribute:LocalAttribute},camera,{
    scene,coverAt:(x,z)=>cover[at(x,z)],coll:{kindAt:()=>0}, // paved cells were already excluded
    heightAt:(x,z)=>x===camera.position.x && z===camera.position.z?eye:heights[at(x,z)]
  });
  const mesh=scene.getObjectByName('lawn-blades');
  function build(pos,field) {
    const {ground,cells}=field;
    if(!Number.isFinite(ground) || pos[1]-ground>8 || !Array.isArray(cells) ||
       cells.length>576*5 || cells.length%5) return;
    camera.position.fromArray(pos);
    cx=Math.round(pos[0]);cz=Math.round(pos[2]);eye=ground;
    cover.fill(0);
    for(let i=0;i<cells.length;i+=5) {
      const k=cells[i],code=cells[i+1];
      if(!Number.isInteger(k) || k<0 || k>=600 || k%25===24 || cover[k] ||
         code!==2 && code!==5) return;
      for(let j=2;j<=4;j++) if(!Number.isFinite(cells[i+j]) || Math.abs(cells[i+j])>5000) return;
      cover[k]=code;
      heights[k]=cells[i+2];heights[k+25]=cells[i+3];heights[k+1]=cells[i+4];
    }
    clearParkMeadow(cx,cz,cover);
    source.update(true);
    if(mesh.visible) return pack(mesh.geometry,cx,cz);
  }
  return {build,dispose:source.dispose};
}

function pack(geometry,cx,cz) {
  const count=geometry.drawRange.count/9;
  if(!Number.isInteger(count) || !count || count>limit || count%12) throw Error('Unexpected meadow topology');
  const p=geometry.attributes.position.array,c=geometry.attributes.color.array;
  const body=Buffer.alloc(16+20*count);
  body.writeInt32LE(cx);body.writeInt32LE(cz,4);body.writeUInt32LE(count,8);
  // Three blades share the root and ground height. Recover the root
  // from the two opposing endpoints, never regenerate the source seed.
  for(let i=0;i<count;i++) {
    const t=i*20+16,k=i*27,x=(p[k]+p[k+3])*.5,z=(p[k+2]+p[k+5])*.5;
    body.writeInt16LE(Math.round((x-cx)*5000),t);
    body.writeInt16LE(Math.round((z-cz)*5000),t+2);
    body.writeFloatLE(p[k+1],t+4);
    for(let j=0;j<3;j++) {
      const o=t+8+j*4,v=k+j*9;
      body.writeInt8(Math.round((x-p[v])*11500),o);
      body.writeInt8(Math.round((z-p[v+2])*11500),o+1);
      body.writeUInt8(Math.round((p[v+7]-p[v+1])*2200),o+2);
      body.writeUInt8(Math.round(c[v+7]*800),o+3);
    }
  }
  const epoch=crc32(body.subarray(16),crc32(body.subarray(0,12)))||1;
  body.writeUInt32LE(epoch,12);
  return body;
}

// Inspection uses the same sampler and encoder, and owns its immutable
// binary beside the saved camera frame instead of a live rotating cache.
export function meadowSample(input,source) {
  if(input.player.inside || input.scene || input.room || input.sky.snow>.08) return;
  const [x,y,z]=input.camera.position,[a,b]=input.tile;
  const pos=[x+a*1000,y,z+b*1000],field=samples(pos,source);
  if(!field?.cells?.length) return;
  const art=capture();
  try {return art.build(pos,field);} finally {art.dispose();}
}

export function meadowFiles(folder,source,now=()=>performance.now()) {
  let art,current,busy,next,closed=false;
  const recent=new Set();
  function retire() {
    current=undefined;
    art?.dispose();
    art=undefined;
  }
  function clear() {
    retire();
    // A late result must never publish a stale scene. An outstanding
    // browser read may finish, but a new request waits for its retirement.
    if(busy) {busy.cancelled=true;busy.resolve();}
    if(next) {next.resolve();next=undefined;}
    for(const path of recent) rmSync(path,{force:true});
    recent.clear();
  }
  function dispose() {closed=true;clear();}
  function send(bytes) {
    const path=file(folder,bytes.readUInt32LE(12));
    if(!recent.has(path) || !existsSync(path)) {
      try {publish(path,bytes);}
      catch(e) {rmSync(path+'.partial',{force:true});throw e;}
    }
    recent.delete(path);recent.add(path);
    while(recent.size>2) {
      const old=recent.values().next().value;
      rmSync(old,{force:true});recent.delete(old);
    }
    return Buffer.from(bytes.subarray(0,16));
  }
  async function pump() {
    if(busy || !next) return;
    const request=busy=next;
    next=undefined;
    try {
      const {pos,cx,cz}=request;
      const field=source.evaluate?await source.evaluate(samples,pos):samples(pos,source);
      if(request.cancelled) return;
      let header;
      if(field?.cells?.length) {
        // Discard the source's 1.5 s cache when rechecking the same cell,
        // even if this caller advances a replay clock faster than wall time.
        if(current?.cx===cx && current.cz===cz) retire();
        art??=capture();
        const bytes=art.build(pos,field);
        if(bytes) header=send(bytes);
      }
      if(!header) retire();
      current={cx,cz,ground:field?.ground,y:pos[1],until:now()+1500,header};
      request.resolve(header);
    } catch(e) {
      if(!request.cancelled) {retire();request.reject(e);}
    } finally {
      busy=undefined;
      if(next) void pump();
    }
  }
  async function frame(input) {
    const t=input?.tile,p=input?.camera?.position;
    if(closed || !t || !p || input.player?.inside || input.scene || input.room || input.sky?.snow>.08 ||
       !Array.isArray(t) || t.length!==2 || !t.every(Number.isSafeInteger) ||
       !Array.isArray(p) || p.length!==3 || !p.every(Number.isFinite)) {clear();return;}
    const pos=[t[0]*1000+p[0],p[1],t[1]*1000+p[2]];
    const cx=Math.round(pos[0]),cz=Math.round(pos[2]);
    if(Math.abs(cx)>1000000 || Math.abs(cz)>1000000) {clear();return;}
    if(busy) {busy.cancelled=true;busy.resolve();}
    if(next) {next.resolve();next=undefined;}
    if(current?.cx===cx && current.cz===cz && now()<current.until &&
       (current.ground!=null ? pos[1]-current.ground<=8 : Math.abs(pos[1]-current.y)<.05))
      return current.header;
    return new Promise((resolve,reject)=>{
      next={pos,cx,cz,resolve,reject};
      void pump();
    });
  }
  return {frame,clear,dispose};
}
