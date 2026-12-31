// Private immutable geometry, local to one Development session.
// No browser path or executable code is accepted. The native reader
// checks every weight, vertex, triangle and transform before drawing.
import { join } from 'node:path';
import { rmSync } from 'node:fs';
import { publish } from './protocol.mjs';

function decode(text,limit) {
  if (typeof text!=='string' || !text.length || text.length>4*Math.ceil(limit/3))
    throw Error('Unexpected activity data size');
  const data=Buffer.from(text,'base64');
  if (data.length>limit || data.length%4) throw Error('Invalid activity data');
  return data;
}

export function geometry(data) {
  if (data.length<32 || data.readUInt32LE()!==0x314d414b || data.readUInt32LE(28))
    throw Error('Invalid activity model');
  const n=data.readUInt32LE(4),m=data.readUInt32LE(8),bones=data.readUInt32LE(12),
    targets=data.readUInt32LE(16),flags=data.readUInt32LE(20),stride=data.readUInt32LE(24);
  if (n<3 || n>65536 || !m || m>300000 || m%3 || flags>3 || bones>64 || targets>16 ||
      stride!==9+(bones?5:0)+targets*6 || data.length!==32+4*(stride*n+m))
    throw Error('Invalid activity model layout');
  return {bones,targets,vertices:flags&2?m:n,indices:m*(1+(flags&1))};
}

export function activityFiles(folder,wardrobe,riders) {
  const live=new Map();
  const file=k=>join(folder,'Activity_'+k+'.kam');
  let latest=0,serial=0,parked;
  function retain(used) {
    for (const id of used) { const shape=live.get(id);if (shape) shape.seen=serial; }
    for (const [id,shape] of live) if (serial-shape.seen>2) {
      try { rmSync(file(id),{force:true}); live.delete(id); }
      catch (e) { if (!['EBUSY','EPERM','EACCES'].includes(e.code)) throw e; }
    }
    serial++;
  }
  return input=>{
    // Only the private page can shorten an unchanged, scenery-only sample.
    // Keep the previous verified ACT1 bytes and its model files together.
    if (parked && input?.sameVerge===parked.id && Object.keys(input).length===1) {
      if (live.size>parked.used.size) retain(parked.used);
      return parked.block;
    }
    parked=undefined;
    const block=input?.poses!==undefined?decode(input.poses,160*1024):undefined;
    const models=input?.models??[];
    if (!Array.isArray(models) || models.length>64 || block && !block.length)
      throw Error('Invalid activity samples');
    const staged=new Map(),used=new Set();
    let last=latest,total=0,bytes=0,vertices=0,indices=0,records=0;
    for (const [id,encoded] of models) {
      if (!Number.isInteger(id) || id<=last || id>=0x40000000)
        throw Error('Invalid activity revision');
      const data=decode(encoded,4*1048576);
      bytes+=data.length;
      if (bytes>8*1048576) throw Error('Too many activity models');
      staged.set(id,{data,description:geometry(data)});
      last=id;
    }
    const groups=wardrobe && input?.venues?.length ? [] : undefined;
    for (let offset=0;offset<(block?.length??0);) {
      if (offset+16>block.length || ++records>64) throw Error('Invalid activity list');
      const id=block.readUInt32LE(offset),count=block.readUInt32LE(offset+4);
      const shape=staged.get(id)?.description??live.get(id)??riders?.shape(id);
      if (!shape || !count || (total+=count)>2048 || shape.bones!==block.readUInt32LE(offset+8) ||
          shape.targets!==block.readUInt32LE(offset+12) ||
          (vertices+=shape.vertices*count)>240000 || (indices+=shape.indices*count)>1440000)
        throw Error('Invalid activity instance');
      used.add(id);
      const end=offset+16+60*count+48*shape.bones+4*shape.targets;
      if (end>block.length) throw Error('Truncated activity');
      groups?.push({offset,end,count,shape});
      for (let i=offset+16;i<end;i+=4) if (!Number.isFinite(block.readFloatLE(i)))
        throw Error('Invalid activity transform');
      offset=end;
    }
    for (const id of staged.keys()) if (!used.has(id)) throw Error('Unused activity model');
    for (const [id,{data,description}] of staged) {
      publish(file(id),data);
      live.set(id,description);
    }
    latest=last;
    retain(used);
    if (groups) return wardrobe.fit(block,groups,input,{total,vertices,indices,records});
    if (Number.isSafeInteger(input?.verge) && input.verge>0 && records<=4 && total<=492 &&
        block && block.length===16*records+60*total) parked={id:input.verge,block,used};
    return block;
  };
}
