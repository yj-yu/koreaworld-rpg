// Optional terrain, separate from the normal tile queue. Keep one
// centre, one 100 m overlap row and no actors, lamps or collision data.
import { mkdirSync,rmSync } from 'node:fs';
import { join } from 'node:path';
import { setImmediate as turn } from 'node:timers/promises';
import { distantMesh,encodeDistant,outerRadius } from './horizon-distant.mjs';
import { bundle } from './region.mjs';
import { publish } from './protocol.mjs';

const key=(x,z)=>x+'_'+z;
const edge=(i,j)=>!j?i:i===10?10+j:j===10?30-i:40-j;

// Only copy the perimeter attributes of the original Vista. Holding a
// view of its buffer would retain the wall mesh of every loaded city.
export function vistaEdge(bytes) {
  if (bytes.toString('ascii',0,4)!=='KWR1' || bytes.readUInt32LE(16)!==0 ||
      bytes.toString('ascii',24,28)!=='KWM1' || bytes.readUInt32LE(28)!==121 ||
      bytes.readUInt32LE(32)!==600 || bytes.readUInt32LE(36)!==14) return;
  const out=new Float32Array(40*12),p=new Float32Array(bytes.buffer,bytes.byteOffset+40,14*121);
  for (let j=0;j<=10;j++) for (let i=0;i<=10;i++) {
    if (i && j && i!==10 && j!==10) continue;
    const k=(j*11+i)*14;
    out.set(p.subarray(k+2,k+14),12*edge(i,j));
  }
  return out;
}

function fit(bytes,east,south,radius,ready) {
  const count=bytes.readUInt32LE(4),p=new Float32Array(bytes.buffer,bytes.byteOffset+16,count*14);
  const clamp=v=>Math.max(-radius,Math.min(radius,Math.floor(v/10)));
  for (let k=0;k<p.length;k+=14) {
    const x=p[k+1]/10000,z=-p[k]/10000;
    if (Math.max(Math.abs(x-5),Math.abs(z-5))!==radius*10+5) continue;
    const i=clamp(x),j=clamp(z);
    const original=ready.get(key(east+i,south+j))?.[2];
    if (!original) continue;
    const start=12*edge(x-i*10,z-j*10);
    p.set(original.subarray(start,start+12),k+2);
  }
}

export function distantScenery(folder,inner,ground,ready) {
  if (![4,8,12].includes(inner)) return;
  const directory=join(folder,'Horizon'),outer=Math.min(outerRadius,inner+8);
  mkdirSync(directory,{recursive:true});
  let last;
  return async ([x,z],cancel)=>{
    const name=key(x,z),file=join(directory,name+'.kwr');
    if (last?.name===name) return last.stats;
    // Let ordinary district generation run first. Each slice of sampling
    // gives new travel precedence over an obsolete background result.
    await turn();
    if (cancel()) return;
    const start=performance.now();
    await ground.prepare?.(x,z,outer,cancel);
    if (cancel()) return;
    const far=await distantMesh(ground,x,z,inner,outer,{cancel,overlap:true});
    if (!far || !far.idx.length || cancel()) return;
    await turn();
    if (cancel()) return;
    const bytes=encodeDistant(far);
    fit(bytes,x,z,inner,ready);
    await turn();
    if (cancel()) return;
    const packed=bundle(x,z,[{kind:'terrain',bytes}]);
    publish(file,packed);
    if (last) rmSync(last.file,{force:true});
    const stats={outer,bytes:packed.length,triangles:far.idx.length/3,ms:Math.round(performance.now()-start)};
    last={name,file,stats};
    return stats;
  };
}
