// Optional data on a private, local Development link. A consumer must
// advertise a capability for this session before receiving its first block.
// A legacy consumer always gets an unmodified KWF4, including indoor frames.
import { statSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { windowBlock } from './windows.mjs';
import { faceBlock,faceRecord,faceTable } from './faces.mjs';
import { writeFade } from '../../../public/npc/gait.js';
import { encodeFrame,publish } from './protocol.mjs';

export const capabilities=Object.freeze({gait:1,windows:2,atmosphere:4,faces:8,near:16,transport:32,paint:64,
  activities:128,districts:256,landmarks:512,scene:1024,street:2048});
export const maxResidents=4;
export function nearBlock(frame) {
  if (!frame.near?.length) return;
  if (frame.near.length>maxResidents || frame.player.inside || frame.player.mode!=='walk')
    throw Error('Invalid closeup count');
  const slots=new Set(),out=Buffer.alloc(frame.near.length*16);
  let last=-1;
  for (const [i,row] of frame.near.entries()) {
    const [actor,slot,revision,id]=row;
    if (row.length!==4 || !row.every(v=>Number.isInteger(v) && v>=0 && v<=0xffffffff) ||
        actor<=last || slot>=maxResidents || slots.has(slot) || !revision || !id ||
        frame.actors[actor]?.[0]!==id || frame.actors[actor][1]!=='citizen' ||
        !frame.faces?.some(f=>f[0]===actor)) throw Error('Invalid closeup');
    last=actor;slots.add(slot);
    for (const [j,v] of row.entries()) out.writeUInt32LE(v,i*16+j*4);
  }
  return out;
}
const rowBytes=48*20*12*2;
export async function rigTable(session,faces) {
  const [{citizenRigs},{encodeMesh}]=await Promise.all([import('./models.mjs'),import('../unreal.mjs')]);
  const head=Buffer.alloc(16),records=[head],names=new Set();
  head.write('KGC1');
  head.writeUInt32LE(session,4);
  if (!session || !Number.isInteger(session)) throw Error('Missing session');
  for await (const {body,bones,poses,index,node,prim} of citizenRigs()) {
    if (!/^kr-[a-z-]{1,22}$/.test(body.id) || names.has(body.id) || names.size>=32 ||
        bones.quantScale!==2048 || node.getWorldMatrix().some((v,i)=>v!==Number(i%5===0)))
      throw Error('Unexpected crowd rig');
    names.add(body.id);
    const mesh=encodeMesh(node,prim),key=Buffer.alloc(40);
    key.write(body.id);
    key.writeUInt32LE(mesh.length,32);
    // The wrist on these models carries the bag in the original gait shader.
    key.writeUInt32LE(Number([1,3,8].includes(index)),36);
    records.push(key,mesh,poses.subarray(index*rowBytes,(index+1)*rowBytes));
    if (faces && faces.length===index) {
      try {
        if (bones.boneNames?.[5]!=='Head') throw Error('Unexpected head joint');
        faces.push(faceRecord(body,prim));
      } catch (error) {
        console.warn('기본 군중 얼굴 유지 / Keeping source crowd faces',error.message);
      }
    }
  }
  if (!names.size) throw Error('Missing crowd');
  head.writeUInt32LE(names.size,8);
  return Buffer.concat(records);
}

export function gaitBlock(frame) {
  if (!frame.gait?.length || !frame.actors.length) return;
  const rows=Buffer.alloc(frame.gait.length*20);
  let index=-1;
  // Let the web module compute the outgoing pose, clip wrap and weight.
  // Each archetype in the wire format owns its own local 48 row table.
  const attr={
    setZ(k,z) {rows.writeFloatLE(z,k+16);},
    setXYZ(k,x,y,z) {
      rows.writeFloatLE(x,k+8);
      rows.writeUInt32LE(y,k+12);
      rows.writeFloatLE(z,k+16);
    }
  };
  for (const [i,row] of frame.gait.entries()) {
    const [actor,fraction,fadeMode,phase,weight]=row;
    const a=frame.actors[actor],k=i*20;
    if (!Number.isInteger(actor) || actor<=index || a?.[1]!=='citizen' ||
        !(Number.isFinite(fraction) && fraction>=0 && fraction<1)) throw Error('Invalid citizen phase');
    index=actor;
    rows.writeUInt32LE(actor,k);
    rows.writeFloatLE(fraction,k+4);
    if (fadeMode==null || weight==null || weight===0) continue;
    if (![-3,-2,-1,0,1,2].includes(fadeMode) || !Number.isFinite(weight) || weight<0 || weight>1 ||
        !Number.isFinite(phase??0)) throw Error('Invalid citizen transition');
    if (Math.fround(weight)===0) continue;
    const fadePhase=(phase??0)-Math.floor(phase??0);
    writeFade({fadeMode,fadePhase,fadeWeight:weight},attr,k,0);
  }
  return rows;
}

export function skyBlock(frame) {
  if (!frame.atmosphere || frame.player.inside) return;
  const {density,opacity,north,east,film,falling,frost,flash,dust,yellow}=frame.atmosphere;
  const bytes=Buffer.alloc(40);
  const levels=[density,opacity,film,falling,frost,flash,dust,yellow];
  for (const [i,value] of levels.entries()) {
    if (value!==undefined && !(Number.isFinite(value) && value>=0 && value<=1)) return;
    bytes.writeFloatLE(value??0,4*i);
  }
  if (![north,east].every(v=>Number.isFinite(v) && Math.abs(v)<=256)) return;
  if (yellow!==undefined && yellow!==0 && yellow!==1) return;
  if (density && !['rain','snow'].includes(frame.sky.weather)) return;
  bytes.writeFloatLE(north,32);
  bytes.writeFloatLE(east,36);
  return bytes;
}

export function withLayers(base,blocks) {
  const list=Object.entries(blocks).filter(([,data])=>data?.length);
  if (!list.length) return base;
  if (list.length>10 || base.toString('ascii',0,4)!=='KWF4') throw Error('Invalid frame base');
  const head=Buffer.alloc(16);
  head.write('KXL1');
  head.writeUInt32LE(base.length,4);
  head.writeUInt32LE(list.length,8);
  const parts=[head,base];
  for(const [tag,bytes] of list) {
    if (!/^[A-Z][A-Z0-9]{3}$/.test(tag) || !Buffer.isBuffer(bytes) || bytes.length>524288)
      throw Error('Invalid optional layer');
    const h=Buffer.alloc(8);
    h.write(tag);
    h.writeUInt32LE(bytes.length,4);
    parts.push(h,bytes);
  }
  return Buffer.concat(parts);
}

export function frameWriter(folder,session,now=()=>performance.now()) {
  const ready=join(folder,'Features.kxl');
  let enabled=0,advertised=0,next=0;
  async function prepare() {
    enabled|=capabilities.windows|capabilities.atmosphere|capabilities.transport|capabilities.paint|
      capabilities.activities|capabilities.districts|capabilities.landmarks|capabilities.scene|capabilities.street;
    try {
      const faces=[];
      const table=await rigTable(session,faces);
      publish(join(folder,'Citizens.kgc'),table);
      enabled|=capabilities.gait;
      if (faces.length===table.readUInt32LE(8)) {
        try {
          publish(join(folder,'Faces.kgf'),faceTable(session,faces));
          enabled|=capabilities.faces|capabilities.near;
        } catch (error) {
          console.warn('기본 군중 얼굴 유지 / Keeping source crowd faces',error.message);
        }
      }
    } catch (error) {
      console.warn('기본 보행 자세 유지 / Keeping the original poses',error.message);
    }
  }
  function write(frame,serial) {
    const base=encodeFrame(frame,session,serial);
    if (!enabled) return base;
    if (!advertised && now()>=next) {
      next=now()+250;
      try {
        if (statSync(ready).size===12) {
          const ack=readFileSync(ready);
          if (ack.length===12 && ack.toString('latin1',0,4)==='KXA1' && ack.readUInt32LE(4)===session)
            advertised=ack.readUInt32LE(8)&enabled;
        }
      } catch (e) {if (!['ENOENT','EBUSY','EPERM','EACCES'].includes(e.code)) throw e;}
    }
    if (!advertised) return base;
    const blocks={};
    if ((advertised&capabilities.gait) && frame.gait?.length && frame.actors.length) blocks.GAI1=gaitBlock(frame);
    if ((advertised&capabilities.faces) && blocks.GAI1 && !frame.player.inside) blocks.FAC1=faceBlock(frame);
    if ((advertised&capabilities.near) && blocks.FAC1) blocks.NAR1=nearBlock(frame);
    if ((advertised&capabilities.windows) && !frame.player.inside) blocks.WIN1=windowBlock(frame,
      !!(advertised&capabilities.districts),!!(advertised&capabilities.landmarks));
    if (advertised&capabilities.atmosphere) blocks.ATM1=skyBlock(frame);
    if ((advertised&capabilities.scene) && !frame.player.inside) blocks.SCN1=frame.scene;
    if ((advertised&capabilities.transport) && !frame.player.inside && !blocks.SCN1) blocks.MOV1=frame.transport;
    if ((advertised&capabilities.paint) && blocks.MOV1) blocks.MPT1=frame.paint;
    if ((advertised&capabilities.activities) && !frame.player.inside && !blocks.SCN1) blocks.ACT1=frame.activities;
    if ((advertised&capabilities.street) && !frame.player.inside && !blocks.SCN1) blocks.STR1=frame.street;
    if (blocks.STR1 && (advertised&capabilities.scene)) blocks.SGN1=frame.labels;
    return withLayers(base,blocks);
  }
  const required=capabilities.gait|capabilities.faces|capabilities.near;
  return {prepare,write,get canFit(){return (advertised&required)===required;},
    get transport(){return !!(advertised&capabilities.transport);},
    get street(){return !!(advertised&capabilities.street);},
    get scene(){return !!(advertised&capabilities.scene);},
    get activities(){return !!(advertised&capabilities.activities);},
    get paint(){return !!(advertised&capabilities.paint);}};
}
