// Private, session-local transport mesh table. Only numeric, immutable
// names are built here. Never accept a path or decode a web image.
import { join } from 'node:path';
import { rmSync } from 'node:fs';
import { publish } from './protocol.mjs';

const shape=id=>Number.isInteger(id) && id>0 && id<=0x7fffffff;
const bounded=(n,lo,hi)=>Number.isFinite(n) && n>=lo && n<=hi;
export function transportBlock(rows) {
  if (!rows?.length) return;
  if (!Array.isArray(rows) || rows.length>768) throw Error('Invalid transport count');
  const data=Buffer.alloc(rows.length*64);
  const slots=new Set();
  for (const [i,row] of rows.entries()) {
    const [id,kind,...pose]=row;
    if (!shape(id) || !Number.isInteger(kind) || kind<1 || kind>8 || pose.length!==14 ||
        !pose.slice(0,3).every(n=>bounded(n,-400000,400000)) ||
        !bounded(Math.hypot(...pose.slice(3,7)),.9999,1.0001) ||
        !pose.slice(7,10).every(n=>bounded(n,.0001,256)) ||
        !pose.slice(10,13).every(n=>bounded(n,0,4)) ||
        !shape(pose[13]) || slots.has(pose[13]))
      throw Error('Invalid transport pose');
    slots.add(pose[13]);
    data.writeUInt32LE(id,i*64);
    data.writeUInt32LE(kind,i*64+4);
    for (let j=0;j<13;j++) data.writeFloatLE(pose[j],i*64+8+j*4);
    data.writeUInt32LE(pose[13],i*64+60);
  }
  return data;
}

// One row per MOV1 slot, including unpainted props and wires. Both
// decoders confirm the slot, independent of the order of optional blocks.
export function liveryBlock(rides) {
  if (!rides?.liveries?.length) return;
  const {rows,liveries}=rides;
  if (!Array.isArray(liveries) || !rows?.length || rows.length>768 || liveries.length>rows.length)
    throw Error('Invalid paint count');
  const data=Buffer.alloc(rows.length*20);
  let index=0;
  for (const [i,row] of rows.entries()) {
    const slot=row.at(-1);
    data.writeUInt32LE(slot,i*20);
    if (liveries[index]?.[0]!==slot) continue;
    const [,id,...rgb]=liveries[index++];
    const valid=id===1 ? row[1]===1 && rgb[0]===rgb[1] && rgb[1]===rgb[2] : row[1]>=2 && row[1]<=4;
    if (!valid || !shape(id) || rgb.length!==3 || !rgb.every(n=>bounded(n,0,8)))
      throw Error('Invalid vehicle paint');
    data.writeUInt32LE(id,i*20+4);
    rgb.forEach((v,j)=>data.writeFloatLE(v,i*20+8+j*4));
  }
  if (index!==liveries.length) throw Error('Unknown vehicle paint slot');
  return data;
}

export function transportFiles(folder) {
  const live=new Map();
  let latest=0,frame=0;
  const path=id=>join(folder,'Transport_'+id+'.kwm');
  return sample=>{
    const rows=sample?.rows??[],models=sample?.models??[];
    const block=transportBlock(rows);
    if (!Array.isArray(models) || models.length>rows.length) throw Error('Invalid transport models');
    const used=new Set(rows.map(row=>row[0]));
    let bytes=0;
    for (const [id,encoded] of models) {
      if (!used.has(id) || id<=latest || typeof encoded!=='string' || encoded.length>5592408)
        throw Error('Invalid transport revision');
      const data=Buffer.from(encoded,'base64');
      bytes+=data.length;
      if (bytes>8*1048576 || data.length<16 || data.length>4*1048576 ||
          data.toString('latin1',0,4)!=='KWM1' || data.readUInt32LE(12)!==14 ||
          !data.readUInt32LE(4) || !data.readUInt32LE(8) || data.readUInt32LE(8)%3 ||
          data.length!==16+56*data.readUInt32LE(4)+4*data.readUInt32LE(8))
        throw Error('Invalid transport shape');
      publish(path(id),data);
      live.set(id,frame);
      latest=id;
    }
    for (const id of used) {
      if (!live.has(id)) throw Error('Unknown transport shape');
      live.set(id,frame);
    }
    // Keep two earlier samples while the reader finishes its background
    // upload. A retired model is assigned a fresh key on its next visit.
    for (const [id,seen] of live) if (frame-seen>2) {
      try { rmSync(path(id),{force:true}); live.delete(id); }
      catch (e) { if (!['EBUSY','EPERM','EACCES'].includes(e.code)) throw e; }
    }
    frame++;
    return block;
  };
}
