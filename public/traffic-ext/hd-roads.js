// Shared by the near renderer and traffic. Keep a bounded cache of compact
// binary tiles, not the decoded national lane graph. Missing regions and
// failed requests must leave the game's normal road generation in place.
import { createZones } from '../structs/safety-zones/page.js';
import {markSource} from './road-marks/source.js';
const dir = new URL('../data/hd/', import.meta.url);
const names = ['stops','signals','bumps','crossings','links','lanes'];
const widths = [4,3,5,5,6,6];
const cache = new Map();

// The first tiles share a slow line with everything else the start needs. Given up too early, they came up without their
// surveyed paint and were all built a second time.
let quiet=1800;
export function patience(ms=1800) { quiet=ms; }

async function load(name,retry=true) {
  const signal = typeof globalThis.AbortSignal?.timeout === 'function' ? AbortSignal.timeout(30000) : undefined;
  try {
    const res = await fetch(new URL(name,dir), {signal});
    if(retry && res.status>=500)return load(name,false);
    if (!res.ok) throw Error('HD road data unavailable');
    return await (name.endsWith('.json')?res.json():res.arrayBuffer());
  } catch(e) {
    // A near mesh is built only once per visit. Recover one transient
    // transport failure while the shared pack promise is still pending.
    if(retry && (e.name==='TimeoutError' || e.name==='TypeError'))return load(name,false);
    throw e;
  }
}

// The limit is for the waiting, not for the file. On a slow line the same packs were given up and started again every few
// seconds, never arrived and kept everything else off the line (17 times in a minute, 5.8 MB). Now the next one who asks joins
// the transfer that is under way, or takes what has come in meanwhile.
const flights=new Map();
function get(name) {
  let job=flights.get(name);
  const drop=()=>{ if(flights.get(name)===job)flights.delete(name); };
  if(!job) {
    flights.set(name,job=load(name));
    job.catch(drop);
  }
  return new Promise((ok,no)=>{
    let gone=false;
    const late=setTimeout(()=>{
      gone=true;
      no(new DOMException('slow pack','TimeoutError'));
      job.then(()=>setTimeout(drop,60000),()=>{});
    },quiet*1.5);
    job.then(v=>{ clearTimeout(late); if(!gone)drop(); ok(v); },e=>{ clearTimeout(late); no(e); });
  });
}

function tile(id,rev) {
  let job=cache.get(id);
  if (job) cache.delete(id);
  else job=get(id+'.bin?v='+rev).then(buf=>{
    const dv=new DataView(buf);
    if (dv.getUint32(0)!==0x48445231) throw Error('Invalid HDR1 tile');
    let size=28;
    const counts=widths.map((w,i)=>{
      const n=dv.getUint32(4+4*i,true);
      size+=2*w*n;
      return n;
    });
    if (size!==buf.byteLength) throw Error('Truncated HDR1 tile');
    return {dv,counts};
  }).catch(()=>{ if (cache.get(id)===job) cache.delete(id); return null; });
  cache.set(id,job);
  if (cache.size>20) cache.delete(cache.keys().next().value);
  return job;
}

function collect(out,{dv,counts},ox,oz,x,z,r,border,guards) {
  let o=28;
  for (let k=0;k<names.length;k++) {
    const rows=out[names[k]], step=2*widths[k];
    for (let i=0;i<counts[k];i++,o+=step) {
      const a=ox+dv.getInt16(o,true)/10, b=oz+dv.getInt16(o+2,true)/10;
      if (Math.abs(a-x)>r || Math.abs(b-z)>r) {
        // The opposite member of a B2 pair can start outside the halo
        // and end inside it. Supply it only as a paint alignment anchor,
        // without duplicating overlays or changing hdNear's traffic rows.
        if(border && k===0 && Math.abs(a-x)<=r+25 && Math.abs(b-z)<=r+25)
          border.push([a,b,ox+dv.getInt16(o+4,true)/10,oz+dv.getInt16(o+6,true)/10]);
        // A raised crossing can project past the normal 40 m halo. A
        // conventional crossing, bump or bar just beyond it still blocks
        // the new projection. These boxes never become traffic or paint.
        if(guards && (k===0 || k===2 || k===3) && Math.abs(a-x)<=r+75 && Math.abs(b-z)<=r+75) {
          if(k===0) {
            const X=ox+dv.getInt16(o+4,true)/10,Z=oz+dv.getInt16(o+6,true)/10,L=Math.hypot(a-X,b-Z);
            if(L>1)guards.push([(a+X)/2,(b+Z)/2,(b-Z)/L,(X-a)/L,L/2,.225]);
          } else {
            const angle=dv.getInt16(o+4,true)/10000;
            guards.push([a,b,Math.cos(angle),Math.sin(angle),dv.getInt16(o+6,true)/10,dv.getInt16(o+8,true)/10]);
          }
        }
        if(border && k===5 && dv.getInt16(o+8,true)===501) {
          const u=ox+dv.getInt16(o+4,true)/10,v=oz+dv.getInt16(o+6,true)/10;
          if(Math.abs(u-x)<=r && Math.abs(v-z)<=r)border.push([a,b,u,v,501,dv.getInt16(o+10,true)]);
        }
        continue;
      }
      const c=dv.getInt16(o+4,true);
      if (k===1) rows.push([a,b,c]);
      else if (k===2 || k===3) rows.push([a,b,Math.cos(c/10000),Math.sin(c/10000),
        dv.getInt16(o+6,true)/10,dv.getInt16(o+8,true)/10]);
      else {
        const row=[a,b,ox+c/10,oz+dv.getInt16(o+6,true)/10];
        if (k) row.push(dv.getInt16(o+8,true),dv.getInt16(o+10,true));
        rows.push(row);
      }
    }
  }
}

// The first visit can still use whatever arrived. Only check failed
// files again, using the same bounded caches as traffic and adjacent
// chunks. A successful read lets the streamer replace its current mesh.
// Nothing is scheduled here. The streamer owns visibility and eviction.
function missing(defer,load) {
  if(!defer)return;
  let next=0,delay=3000;
  defer(async()=>{
    if(performance.now()<next)return null;
    if(await load().catch(()=>null))return true;
    delay=Math.min(60000,2*delay);
    next=performance.now()+delay;
    return null;
  });
}

// An empty index is authoritative. A failed or malformed index can
// recover later and must never be cached as an empty region.
function catalogue(file,field) {
  let pending;
  return ()=>pending??=get(file).then(data=>{
    const ids=field?data?.[field]:data;
    if(!ids || typeof ids!=='object' || Array.isArray(ids))throw Error('Invalid road index');
    return ids;
  }).catch(()=>{ pending=null; return null; });
}
const roadIds=catalogue('index.json');

export async function hdNear(x,z,r,onMissing,border,guards,defer) {
  const out=Object.fromEntries(names.map(k=>[k,[]]));
  if (!Number.isFinite(x+z+r) || r<0 || r>2000) return out;
  const ids=await roadIds();
  if (!ids) { onMissing?.('index'); missing(defer,roadIds); return out; }
  // Determine tile ownership using segment centres, filter on first point.
  const reach=r+40, jobs=[];
  for (let i=Math.floor((x-reach)/2000); i<=Math.floor((x+reach)/2000); i++)
    for (let j=Math.floor((z-reach)/2000); j<=Math.floor((z+reach)/2000); j++) {
      const id=i+'_'+j;
      if (ids[id]) jobs.push(tile(id,ids[id]).then(t=>[t,i,j]));
    }
  for (const [t,i,j] of await Promise.all(jobs)) {
    if (t) collect(out,t,i*2000,j*2000,x,z,reach,border,guards);
    else {
      const id=i+'_'+j;
      onMissing?.(id);
      missing(defer,()=>tile(id,ids[id]));
    }
  }
  return out;
}

// Sparse 16 km packs shared by neighbouring near chunks. Keep only the
// packed bytes on the main thread and transfer this chunk's entries by value.
const paintIds=catalogue('../paint/index.json');
const paintCache=new Map();
function paintPack(id,rev) {
  let job=paintCache.get(id);
  if(job)paintCache.delete(id);
  else job=get('../paint/'+id+'.bin?v='+rev).then(buf=>{
    const d=new DataView(buf);
    if(d.getUint32(0)!==0x52504c31 || 2054+d.getUint16(2052,true)*10!==buf.byteLength)
      throw Error('Invalid RPL1');
    return d;
  }).catch(()=>{ if(paintCache.get(id)===job)paintCache.delete(id); });
  paintCache.set(id,job);
  if(paintCache.size>6)paintCache.delete(paintCache.keys().next().value);
  return job;
}
export async function paintChunk({tx,tz},defer) {
  const id=(tx>>5)+'_'+(tz>>5);
  const ids=await paintIds();
  if(!ids){missing(defer,paintIds);return;}
  if(!ids[id])return;
  const d=await paintPack(id,ids[id]);
  if(!d){missing(defer,()=>paintPack(id,ids[id]));return;}
  const o=4+2*((tx&31)+32*(tz&31)), start=d.getUint16(o,true), end=d.getUint16(o+2,true);
  if(end<=start || end>d.getUint16(2052,true))return;
  const rows=new Map();
  for(let i=start;i<end;i++) {
    const k=2054+10*i;
    rows.set(d.getUint32(k,true),[d.getUint16(k+4,true),d.getUint16(k+6,true),d.getUint16(k+8,true)]);
  }
  return rows;
}

// Older Seoul T-GIS observations only fill absent styles. Keep these out
// of hdNear: the signal/traffic queries never need pavement decoration.
const streets=new Map();
const streetIds=catalogue('../seoul-lines/index.json','index');
function streetPack(id,rev) {
  let job=streets.get(id);
  if(job)streets.delete(id);
  else job=get('../seoul-lines/'+id+'.bin?v='+rev).then(b=>{
    const d=new DataView(b);
    if(d.getUint32(0)!==0x534c4e31 || 134+9*d.getUint16(132,true)!==b.byteLength)
      throw Error('Invalid SLN1');
    return d;
  }).catch(()=>{if(streets.get(id)===job)streets.delete(id);});
  streets.set(id,job);
  if(streets.size>6)streets.delete(streets.keys().next().value);
  return job;
}
async function cityLines({tx,tz},defer) {
  const x=tx*500+250,z=tz*500+250;
  if(x < -20100 || x > 20100 || z < -16100 || z > 16100)return;
  const index=await streetIds();
  if(!index){missing(defer,streetIds);return;}
  const jobs=[];
  // Up to 20 m from the midpoint to either end, plus the road half width.
  for(let i=Math.floor((x-300)/4000);i<=Math.floor((x+300)/4000);i++)
    for(let j=Math.floor((z-300)/4000);j<=Math.floor((z+300)/4000);j++) {
      const id=i+'_'+j;
      if(!index[id])continue;
      jobs.push(streetPack(id,index[id]).then(d=>{
        if(!d)missing(defer,()=>streetPack(id,index[id]));
        return [d,i,j];
      }));
    }
  const lines=[];
  for(const [d,i,j] of await Promise.all(jobs))if(d) {
    const X=4000*i+2000,Z=4000*j+2000,u=tx-8*i,v=tz-8*j;
    const left=Math.max(0,u-1),right=Math.min(7,u+1);
    // Read at most three contiguous ranges per pack, including a halo.
    for(let row=Math.max(0,v-1);row<=Math.min(7,v+1);row++) {
      const start=d.getUint16(4+16*row+2*left,true),end=d.getUint16(6+16*row+2*right,true);
      if(end>d.getUint16(132,true))continue;
      for(let k=134+9*start;k<134+9*end;k+=9) {
        const a=X+d.getInt16(k,true)/10,b=Z+d.getInt16(k+2,true)/10;
        if(Math.abs(a-x)>315 || Math.abs(b-z)>315)continue;
        lines.push([a,b,X+d.getInt16(k+4,true)/10,Z+d.getInt16(k+6,true)/10,d.getUint8(k+8)]);
      }
    }
  }
  return lines.length?lines:undefined;
}

// Lane arrows of the city survey in 4 km packs, one list for each 500 m cell. A chunk also takes those just over its border,
// because its own roads run on there.
const arrowIds=catalogue('../lane-arrows/index.json','index');
const arrowCache=new Map();
function arrowPack(id,rev) {
  let job=arrowCache.get(id);
  if(job)arrowCache.delete(id);
  else job=get('../lane-arrows/'+id+'.bin?v='+rev).then(b=>{
    const d=new DataView(b);
    if(d.getUint32(0)!==0x4c415231 || 134+6*d.getUint16(132,true)!==b.byteLength)throw Error('Invalid LAR1');
    return d;
  }).catch(()=>{if(arrowCache.get(id)===job)arrowCache.delete(id);});
  arrowCache.set(id,job);
  if(arrowCache.size>6)arrowCache.delete(arrowCache.keys().next().value);
  return job;
}
// Outside Seoul the arrows come from the national survey, with the lines that the lane tiles above leave out.
const regionalMarks=markSource({get,catalogue,missing});
async function laneArrows({tx,tz},defer) {
  const x=tx*500+250,z=tz*500+250;
  if(Math.abs(x)>22300 || Math.abs(z)>18300)return;
  const index=await arrowIds();
  if(!index){missing(defer,arrowIds);return;}
  const jobs=[],rows=[];
  for(let i=Math.floor((x-290)/4000);i<=Math.floor((x+290)/4000);i++)
    for(let j=Math.floor((z-290)/4000);j<=Math.floor((z+290)/4000);j++) {
      const id=i+'_'+j;
      if(index[id])jobs.push(arrowPack(id,index[id]).then(d=>{
        if(!d)missing(defer,()=>arrowPack(id,index[id]));
        return [d,i,j];
      }));
    }
  for(const [d,i,j] of await Promise.all(jobs))if(d) {
    const u=tx-8*i,v=tz-8*j;
    for(let b=Math.max(0,v-1);b<=Math.min(7,v+1);b++)for(let a=Math.max(0,u-1);a<=Math.min(7,u+1);a++) {
      const end=d.getUint16(6+2*(a+8*b),true);
      for(let k=134+6*d.getUint16(4+2*(a+8*b),true);k<134+6*end;k+=6) {
        const X=4000*i+2000+d.getInt16(k,true)/10,Z=4000*j+2000+d.getInt16(k+2,true)/10;
        if(Math.abs(X-x)>290 || Math.abs(Z-z)>290)continue;
        const code=d.getUint16(k+4,true),angle=(code>>4)*Math.PI/2048;
        rows.push([X,Z,Math.cos(angle),-Math.sin(angle),code&15]);
      }
    }
  }
  return rows;
}

// HGP1 paths, HGP2 crossings, HGP3 central bus lanes, HGP4 platforms,
// HGP5 directional clearances, HGP6 raised crossings and HGP7 oblique
// outlines share a grid.
// Even in a sparse 16 km pack, one 500 m cell owns a whole curve,
// including where its ends extend into the neighbouring worker's mesh.
const guideIds=catalogue('../hd-guides/index.json','ids');
const guideCache=new Map();
async function guidePack(id,rev) {
  let job=guideCache.get(id);
  if(job)guideCache.delete(id);
  else job=get('../hd-guides/'+id+'.bin?v='+rev).then(bytes=>{
    const d=new DataView(bytes),count=d.getUint16(4,true),magic=d.getUint32(0);
    if(magic<0x48475031 || magic>0x48475037 || !count || count>1024)throw Error('Invalid guide pack');
    const cells=new Map();
    let prev=-1;
    for(let i=0,o=6;i<count;i++,o+=6) {
      const slot=d.getUint16(o,true),start=d.getUint32(o+2,true);
      const end=i+1<count?d.getUint32(o+8,true):d.byteLength;
      if(slot<=prev || slot>=1024 || !i && start!==6+6*count || end<start+10 || end>d.byteLength)
        throw Error('Invalid guide cell');
      for(let p=start;p<end;) {
        const style=d.getUint8(p),n=d.getUint8(p+1);
        p+=2+n*4;
        if(n<2 || p>end || style>8 || style===3 && (magic<0x48475032 || n!==4) ||
            style===4 && (magic<0x48475033 || n<3 || n>97) ||
            style===6 && (magic<0x48475035 || n<4 || n>100) ||
            style===7 && (magic<0x48475036 || n!==3 && n!==6) ||
            style===8 && (magic<0x48475037 || n<3 || n>14) ||
            style===5 && (magic<0x48475034 || n%2 || n<18 || n>222))
          throw Error('Invalid guide');
      }
      cells.set(slot,[start,end]);
      prev=slot;
    }
    return {d,cells,magic};
  }).catch(()=>{if(guideCache.get(id)===job)guideCache.delete(id);});
  guideCache.set(id,job);
  if(guideCache.size>6)guideCache.delete(guideCache.keys().next().value);
  return job;
}
async function surveyLines({tx,tz},defer) {
  const ids=await guideIds();
  if(!ids){missing(defer,guideIds);return;}
  const jobs=new Map(),paths=[],turns=[],bikes=[],raised=[],medians=[],platforms=[],outlines=[];
  for(let i=tx-1;i<=tx+1;i++)for(let j=tz-1;j<=tz+1;j++) {
    const id=((i+16)>>5)+'_'+((j+16)>>5);
    if(!ids[id])continue;
    if(!jobs.has(id))jobs.set(id,{pack:guidePack(id,ids[id]),cells:[]});
    jobs.get(id).cells.push([i,j]);
  }
  for(const [id,job] of jobs) {
    const pack=await job.pack;
    if(!pack){missing(defer,()=>guidePack(id,ids[id]));continue;}
    const {d,cells,magic}=pack;
    for(const [i,j] of job.cells) {
      const span=cells.get(((i+16)&31)+32*((j+16)&31));
      if(!span)continue;
      const x=i*500+250,z=j*500+250;
      for(let p=span[0];p<span[1];) {
        const style=d.getUint8(p++),n=d.getUint8(p++);
        if(style===8) {
          const a=x+d.getInt16(p,true)*.02,b=z+d.getInt16(p+2,true)*.02;
          if(Math.abs(a-tx*500-250)>290 || Math.abs(b-tz*500-250)>290){p+=4*n;continue;}
          const key=d.getUint32(p+4,true),planes=[];
          p+=8;
          for(let k=2;k<n;k++,p+=4) {
            const angle=d.getInt16(p,true)/10000,limit=d.getInt16(p+2,true)/1000;
            if(Math.abs(angle)<=3.1416 && limit>=.1)planes.push([Math.cos(angle),Math.sin(angle),limit]);
          }
          if(planes.length===n-2)outlines.push([key,planes]);
          continue;
        }
        if(style===5) {
          const profile=[];
          let valid=true,near=false;
          for(let k=0;k<n;k+=2,p+=8) {
            const a=x+d.getInt16(p,true)*.02,b=z+d.getInt16(p+2,true)*.02;
            const A=x+d.getInt16(p+4,true)*.02,B=z+d.getInt16(p+6,true)*.02;
            const prev=profile.at(-1),w=Math.hypot(A-a,B-b);
            if(w<.01 || w>7 || prev && (Math.hypot(prev[0]-a,prev[1]-b)>5 ||
              Math.hypot(prev[2]-A,prev[3]-B)>5))valid=false;
            if(Math.abs(a-tx*500-250)<340 && Math.abs(b-tz*500-250)<340)near=true;
            profile.push([a,b,A,B]);
          }
          if(near && valid)platforms.push({profile,owned:i===tx && j===tz});
          continue;
        }
        if(style===7) {
          const group=[];
          let near=false,valid=true;
          for(let k=0;k<n;k+=3,p+=12) {
            const a=x+d.getInt16(p,true)*.02,b=z+d.getInt16(p+2,true)*.02;
            const u=d.getInt16(p+4,true)*.0001,v=d.getInt16(p+6,true)*.0001;
            const w=d.getInt16(p+8,true)*.01,h=d.getInt16(p+10,true)*.01;
            // Use the same 65 m overlap as the neighbouring stop lines.
            if(Math.abs(a-tx*500-250)<=315 && Math.abs(b-tz*500-250)<=315)near=true;
            if(Math.abs(u*u+v*v-1)>.001 || w<2 || w>32 || h<.75 || h>4.6 || w<1.12*h)valid=false;
            if(k) {
              const [X,Z,U,V,,H]=group[0],gap=Math.abs((a-X)*u+(b-Z)*v)-h-H;
              if(u!==-U || v!==-V || gap<.02 || gap>.95 || Math.abs((a-X)*v-(b-Z)*u)>2.24)valid=false;
            }
            group.push([a,b,u,v,w,h]);
          }
          if(near && valid)raised.push(group);
          continue;
        }
        if(style===3) {
          const a=x+d.getInt16(p,true)*.02,b=z+d.getInt16(p+2,true)*.02;
          const X=x+d.getInt16(p+4,true)*.02,Z=z+d.getInt16(p+6,true)*.02;
          const u=d.getInt16(p+8,true)*.0001,v=d.getInt16(p+10,true)*.0001;
          const w=d.getInt16(p+12,true)*.01,h=d.getInt16(p+14,true)*.01;
          p+=16;
          if(Math.abs(X-tx*500-250)<=291 && Math.abs(Z-tz*500-250)<=291 &&
            Math.abs(u*u+v*v-1)<.001 && w>=2 && w<=32 && h>=.44 && h<=1.9)
            bikes.push([a,b,u,v,w,h,X,Z]);
          continue;
        }
        const row=[style],median=style===4 || style===6;
        let points=n;
        if(median) {
          const first=d.getUint16(p,true),gap=first&255,refs=first>>8;
          const packed=d.getUint16(p+2,true),width=packed&511;
          if(gap!==0 && (gap<13 || gap>(magic>=0x48475035?195:105)) || packed>32767 || width<220 || width>472 ||
              refs>(style===4?0:2) || style===6 && (n<4+refs || n>98+refs)){p+=4*n;continue;}
          row[0]=gap*.01;
          row.push(width*.01);
          row.clearance=2.7+.05*(packed>>9);
          p+=4;
          points--;
          if(style===6) {
            const left=d.getUint16(p,true),right=d.getUint16(p+2,true);
            if(left<270 || right<270 || left>1050 || right>1050){p+=4*points;continue;}
            row.sides=[left*.01,right*.01];
            row.refs=[];
            p+=4;
            points-=1+refs;
            for(let k=0;k<refs;k++,p+=4)
              row.refs.push([x+d.getInt16(p,true)*.02,z+d.getInt16(p+2,true)*.02]);
          }
        }
        let near=false;
        for(let k=0;k<points;k++,p+=4) {
          const a=x+d.getInt16(p,true)*.02,b=z+d.getInt16(p+2,true)*.02;
          row.push(a,b);
          if(Math.abs(a-tx*500-250)<340 && Math.abs(b-tz*500-250)<340)near=true;
        }
        if(near)(median?medians:style===2?turns:paths).push(row);
      }
    }
  }
  if(paths.length || turns.length || raised.length || bikes.length || medians.length || platforms.length || outlines.length)
    return {paths,turns,bikes,medians,platforms,raised,outlines};
}

const safetyZones=createZones({get,missing,catalogue}); // painted areas outside Seoul

// Begin I/O alongside chunk decoding. Use the same bounded request as traffic
// so cold-cache chunks also receive their matching stop lines.
export async function hdChunk(m,defer) {
  const border=[],guards=[];
  const [{stops,crossings,bumps,lanes,links},paint,city,survey,own,marks,zones]=await Promise.all([
    hdNear(500*m.tx+250,500*m.tz+250,250,null,border,guards,defer),paintChunk(m,defer).catch(()=>null),
    cityLines(m,defer).catch(()=>null),surveyLines(m,defer).catch(()=>null),
    laneArrows(m,defer).catch(()=>null),regionalMarks(m,defer).catch(()=>null),
    m.kr && safetyZones(m,defer).catch(()=>null)
  ]);
  const arrows=marks?.arrows.length?marks.arrows.concat(own||[]):own;
  if(survey?.raised?.length && guards.length) {
    const near=guards.filter(([x,z,,,w,h])=>survey.raised.some(g=>g.some(([a,b,,,W,H])=>
      Math.abs(a-x)<=w+h+W+H+6 && Math.abs(b-z)<=w+h+W+H+6)));
    if(near.length)survey.guards=near;
  }
  return zones || survey || city || paint || marks || arrows?.length || stops.length || crossings.length || bumps.length || lanes.length ?
    {stops,crossings,bumps,lanes,paint,city,border,survey,movements:city?.some(r=>r[4]===14)?links:undefined,
      ...(zones && {zones}),...(arrows?.length && {arrows}),
      ...(marks?.solids.length && {solids:marks.solids}),...(marks?.kerbs.length && {kerbs:marks.kerbs})} : null;
}
