import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const HEADER=4104,MAGIC=0x52524b53;
const file=(dir,gx,gz)=>join(dir,`r_${gx}_${gz}.bin`);

export function readPacks(dir,index) {
  const all=new Map();
  for(let i=0;i<index.length;i+=2) {
    const gx=index[i],gz=index[i+1],raw=inflateRawSync(readFileSync(file(dir,gx,gz)));
    if(raw.readUInt32LE(0)!==MAGIC || raw.readUInt32LE(4)!==HEADER ||
       raw.readUInt32LE(HEADER-4)!==raw.length)throw Error('Invalid SKRR');
    for(let j=0;j<1024;j++) {
      let at=raw.readUInt32LE(4+j*4);
      const end=raw.readUInt32LE(8+j*4);
      if(at===end)continue;
      const tx=gx*32+(j&31),tz=gz*32+(j>>5),roads=[];
      const count=raw.readUInt16LE(at);
      at+=2;
      for(let k=0;k<count;k++) {
        const c=raw[at],fl=raw[at+1],w10=raw.readUInt16LE(at+2),n=raw.readUInt16LE(at+4);
        at+=6;
        const pts=new Array(n*2);
        for(let m=0;m<pts.length;m+=2,at+=4) {
          pts[m]=(tx*5000+2500+raw.readInt16LE(at))/10;
          pts[m+1]=(tz*5000+2500+raw.readInt16LE(at+2))/10;
        }
        roads.push({c,fl,w10,pts});
      }
      if(at!==end)throw Error('Invalid SKRR slot');
      all.set(tx+','+tz,{tx,tz,roads});
    }
  }
  return all;
}

export function savePacks(source,dest,index,all,write) {
  let changed=0,bytes=0,slots=0;
  for(let i=0;i<index.length;i+=2) {
    const gx=index[i],gz=index[i+1],set=[];
    let size=HEADER;
    for(let j=0;j<1024;j++) {
      const tile=all.get((gx*32+(j&31))+','+(gz*32+(j>>5)));
      set.push(tile);
      if(!tile)continue;
      slots++;
      if(!tile.roads.length || tile.roads.length>1200)throw Error('SKRR road count out of range');
      size+=2;
      for(const r of tile.roads)size+=6+2*r.pts.length;
    }
    const raw=Buffer.allocUnsafe(size);
    raw.writeUInt32LE(MAGIC,0);
    let at=HEADER;
    for(let j=0;j<1024;j++) {
      raw.writeUInt32LE(at,4+j*4);
      if(!set[j])continue;
      const {tx,tz,roads}=set[j];
      raw.writeUInt16LE(roads.length,at);
      at+=2;
      for(const {c,fl,w10,pts} of roads) {
        if(pts.length<4 || pts.length%2)throw Error('Invalid road');
        raw[at]=c; raw[at+1]=fl;
        raw.writeUInt16LE(w10,at+2); raw.writeUInt16LE(pts.length/2,at+4);
        at+=6;
        for(let k=0;k<pts.length;k+=2,at+=4) {
          raw.writeInt16LE(Math.round((pts[k]-tx*500-250)*10),at);
          raw.writeInt16LE(Math.round((pts[k+1]-tz*500-250)*10),at+2);
        }
      }
    }
    if(at!==size)throw Error('Invalid SKRR length');
    raw.writeUInt32LE(at,4100);
    const orig=source && readFileSync(file(source,gx,gz)),same=orig && inflateRawSync(orig).equals(raw);
    if(!same)changed++;
    if(write && (!same || source!==dest)) {
      const body=same?orig:deflateRawSync(raw,{level:9});
      writeFileSync(file(dest,gx,gz),body);
      bytes+=body.length;
    }
  }
  if(slots!==all.size)throw Error('Road outside atlas');
  return {changed,bytes,slots};
}
