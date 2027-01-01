// Optional presentation for the two authored adult courses. The browser
// only supplies the already validated instanced transforms and tints. It
// cannot request a mesh, path, profile or file name on the host.
import { Worker } from 'node:worker_threads';
import { Color,Vector3 } from 'three';
import { expression } from './expression.mjs';
import { skateBindings } from './skate-bindings.mjs';

const rgb=new Color();
const at=(rows,a)=>rows[a.type].offset+16+60*a.index;
const number=(block,pos,i)=>block.readFloatLE(pos+i*4);

function aligned(block,rows,anchors) {
  for (const a of anchors) {
    const off=at(rows,a);
    rgb.setHex(a.colour);
    if (Math.abs(number(block,off,12)-rgb.r)>1e-5 ||
        Math.abs(number(block,off,13)-rgb.g)>1e-5 ||
        Math.abs(number(block,off,14)-rgb.b)>1e-5) return false;
    for (let k=0;k<3;k++) {
      if (k===1 && a.type===1) continue; // A posed link can change length.
      const n=off+12*k;
      const scale=Math.hypot(number(block,n,0),number(block,n,1),number(block,n,2));
      if (Math.abs(scale-a.size[k])>1e-5) return false;
    }
  }
  return true;
}

// Link cylinders in the source point from the shoulder or hip down.
// Their axial spin is arbitrary. Use the same forward direction as the
// joint sphere to keep the garment seam on the outer side through turns.
function writeLimbs(out,offset,block,rows,limbs) {
  const vec=(base,i)=>new Vector3(number(block,base,i),number(block,base,i+1),number(block,base,i+2));
  const put=v=>{
    out.writeFloatLE(v.x,offset);out.writeFloatLE(v.y,offset+4);out.writeFloatLE(v.z,offset+8);
    offset+=12;
  };
  const origin=vec(at(rows,limbs[0].joint),9);
  put(new Vector3(1,0,0));put(new Vector3(0,1,0));put(new Vector3(0,0,1));
  put(origin);put(new Vector3(1,1,1));
  for (const {upper,lower,joint} of limbs) {
    const slot=at(rows,joint),centre=vec(slot,9),front=vec(slot,6).normalize();
    const axis=(link,side)=>{
      const base=at(rows,link),y=vec(base,3);
      if (y.lengthSq()<1e-6 || vec(base,9).addScaledVector(y,side*.5).distanceTo(centre)>.001)
        throw Error('Broken source joint');
      return y.multiplyScalar(-1/link.size[1]);
    };
    const a=axis(upper,1),b=axis(lower,-1);
    const middle=a.clone().normalize().add(b.clone().normalize()).normalize();
    centre.sub(origin);
    for (const y of [a,middle,b]) {
      const x=new Vector3().crossVectors(y,front);
      if (x.lengthSq()<1e-6) throw Error('Degenerate fitted axis');
      put(x.normalize());put(y);put(new Vector3().crossVectors(x,y).normalize());put(centre);
    }
  }
  return offset;
}

function writeKit(out,offset,block,rows,kit,clock) {
  const values=expression(clock);
  for (const m of kit.models) {
    out.writeUInt32LE(m.id,offset);
    out.writeUInt32LE(m.anchors.length,offset+4);
    out.writeUInt32LE(m.bones,offset+8);
    out.writeUInt32LE(m.channels.length,offset+12);
    offset+=16;
    if (m.limbs) {
      offset=writeLimbs(out,offset,block,rows,m.limbs);
      continue;
    }
    for(const anchor of m.anchors) {
      const pose=at(rows,anchor);
      block.copy(out,offset,pose,pose+48);
      if (m.ref) for(let j=0;j<9;j++) {
        out.writeFloatLE(number(block,pose,j)/m.ref[Math.floor(j/3)],offset+j*4);
      }
      if (m.wrist) {
        // The hand follows the end and direction of the live forearm.
        // Length can vary as the elbow flexes, finger length cannot.
        const axis=[3,4,5].map(k=>number(block,pose,k));
        const scale=Math.hypot(...[0,1,2].map(k=>number(block,pose,k)))/anchor.size[0];
        const length=Math.hypot(...axis);
        if (length<1e-5) throw Error('Missing wrist axis');
        for (let i=0;i<3;i++) {
          out.writeFloatLE(axis[i]*scale/length,offset+12+4*i);
          out.writeFloatLE(number(block,pose,i+9)+axis[i]*.5,offset+36+4*i);
        }
      }
      for(let k=0;k<3;k++) out.writeFloatLE(1,offset+48+4*k);
      offset+=60;
    }
    for (const channel of m.channels) {
      out.writeFloatLE(values[channel],offset);offset+=4;
    }
  }
  return offset;
}

// Reserve the entire outfit before removing any existing piece. Newer
// geometry is an optional draw, never a reason to drop a person or venue.
export function courseDresser(level,lookup,seconds) {
  const bindings=new Map();
  let last=new Set();
  const ultra=level==='ultra';
  if (!ultra && level!=='full') return;
  function fit(block,groups,metadata,budget) {
    const {venues,focus}=metadata??{};
    if (!Array.isArray(focus) || focus.length!==3 || !focus.every(Number.isFinite) ||
        !Array.isArray(venues) || venues.length>8) return block;
    const sorted=[],seen=new Set();
    for (const venue of venues) {
      const {start,inline}=venue??{};
      if (!Number.isSafeInteger(start) || start<0 || typeof inline!=='boolean' || seen.has(inline)) return block;
      seen.add(inline);
      const begin=groups.findIndex(v=>v.offset===start);
      if (begin<0) return block;
      if (!bindings.has(inline)) bindings.set(inline,skateBindings(inline));
      const rows=groups.slice(begin,begin+3),{counts,people}=bindings.get(inline);
      if (counts.some((n,i)=>n!==rows[i]?.count || rows[i].shape.bones || rows[i].shape.targets))
        return block;
      for (const person of people) {
        const head=person.head0[0][0],pos=at(rows,head);
        const distance=Math.hypot(...focus.map((v,i)=>v-number(block,pos,i+9)));
        if (distance>(ultra?52:36)) continue;
        const key=(inline?'park':'ice')+person.id;
        const prior=last.has(key),rank=distance-(prior?3:0);
        sorted.push({person,rows,key,prior,distance,rank});
      }
    }
    sorted.sort((a,b)=>a.rank-b.rank);
    const selected=[],skip=new Map(),clock=seconds();
    let {vertices,indices,records,total}=budget,size=block.length;
    // One successor may warm up in the background. Looking up every
    // distant candidate queues several large outfits even at a standstill.
    let standby=false;
    for (const item of sorted.slice(0,ultra?5:3)) {
      const {person,rows,key,prior,distance}=item;
      const ready=distance<=(ultra?25:14)+(prior?4:0) && selected.length<(ultra?2:1);
      if (!ready && standby) continue;
      if (!ready) standby=true;
      const kit=lookup(key,person);
      if (!ready || !kit) continue;
      if (!aligned(block,rows,kit.remove)) continue;
      let n=vertices,m=indices,count=total,bytes=size;
      for (const slot of kit.remove) {
        const shape=rows[slot.type].shape;
        n-=shape.vertices;m-=shape.indices;count--;bytes-=60;
      }
      for (const model of kit.models) {
        const copies=model.anchors.length;
        n+=model.vertices*copies;m+=model.indices*copies;count+=copies;
        bytes+=16+60*copies+48*model.bones+4*model.channels.length;
      }
      if (n>240000 || m>1440000 || count>2048 ||
          records+kit.models.length>64 || bytes>160*1024) continue;
      for (const slot of kit.remove) {
        const group=rows[slot.type];
        if (!skip.has(group)) skip.set(group,new Set());
        skip.get(group).add(slot.index);
      }
      vertices=n;indices=m;total=count;size=bytes;records+=kit.models.length;
      selected.push({...item,kit});
    }
    last=new Set(selected.map(p=>p.key));
    if (!selected.length) return block;
    const out=Buffer.alloc(size);
    let offset=0;
    for (const row of groups) {
      const removed=skip.get(row);
      if (!removed) {
        offset+=block.copy(out,offset,row.offset,row.end);continue;
      }
      if (removed.size>=row.count) return block;
      block.copy(out,offset,row.offset,row.offset+16);
      out.writeUInt32LE(row.count-removed.size,offset+4);
      offset+=16;
      let first=0;
      for (const index of [...removed].sort((a,b)=>a-b)) {
        offset+=block.copy(out,offset,row.offset+16+first*60,row.offset+16+index*60);
        first=index+1;
      }
      offset+=block.copy(out,offset,row.offset+16+first*60,row.end);
    }
    for (const {person,rows,kit} of selected)
      offset=writeKit(out,offset,block,rows,kit,clock+person.id*1.91+(person.inline?.73:0));
    return offset===size?out:block;
  }
  return {fit};
}

// Worker messages contain only the authored bind measurements. No camera,
// account or save data. Keep one build in flight, prefer the current nearest
// skater, and retain at most the 22 distinct kits until this session ends.
export function skatingWardrobe(folder,level,{clock=()=>performance.now()/1000,notify=console.warn}={}) {
  if (!['full','ultra'].includes(level)) return;
  const kits=new Map(),failed=new Set();
  let worker,pending,closed=false,disabled=false;
  const stop=error=>{
    if (!disabled && !closed) notify('경기장 기본 의상 사용 / Original skate fittings',error.message);
    disabled=true;
  };
  function lookup(key,person) {
    const ready=kits.get(key);
    if (ready || failed.has(key) || pending || disabled || closed) return ready;
    if (!worker) {
      worker=new Worker(new URL('./skate-worker.mjs',import.meta.url),{workerData:folder});
      worker.on('error',stop);
      worker.on('exit',()=>{if (!closed) stop(Error('Fitting worker stopped'));});
      worker.on('message',({kit,error})=>{
        if (closed || disabled) return;
        const id=pending;pending=null;
        try {
          if (error) throw Error(error);
          kits.set(id,kit);
        } catch (e) {
          failed.add(id);
          notify('기본 의상 유지 / Original skate fittings',e.message);
        }
      });
    }
    pending=key;
    worker.postMessage(person);
  }
  const drawer=courseDresser(level,lookup,clock);
  return {
    fit(block,...rest) {
      if (disabled || closed) return block;
      try {return drawer.fit(block,...rest);}
      catch (e) {stop(e);return block;}
    },
    async close() { closed=true;await worker?.terminate(); }
  };
}
