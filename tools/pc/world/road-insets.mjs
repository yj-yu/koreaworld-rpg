// One section per kilometre. A rigid repeated quad lifts or sinks on a
// camber. Intersect the estimated footprint with the actual displayed
// triangles instead, and retain their local surface normals.
import { decodeChunk } from '../../../src/chunk-format.js';
import { WORKER_TABLES } from '../../../src/worker-tables.js';
import { existsSync,readFileSync } from './build-inputs.mjs';
import { gridIndex,segD } from '../../../src/street-props.js';
import { siteStreams } from './site-geometry.mjs';
import { streetChannels } from './road-surface.mjs';

const eps=1e-8,clearance=.002,cell=10,radius=.54;
const lids=Array.from({length:16},(_,i)=>{
  const a=Math.PI*i/8;
  return [.435*Math.cos(a),.435*Math.sin(a)];
});
function area(p) {
  let s=0,a=p.at(-1);
  for(const b of p) { s+=a[0]*b[1]-a[1]*b[0];a=b; }
  return s*.5;
}
function footprint({kind,length,width}) {
  const a=length*.5,b=width*.5;
  return kind===0?lids:[[-a,-b],[a,-b],[a,b],[-a,b]];
}
function clip(p,x,z,u,v,dir) {
  if(!p.length) return p;
  const out=[],dx=u-x,dz=v-z;
  let a=p.at(-1),s=((a[1]-z)*dx-(a[0]-x)*dz)*dir;
  for(const b of p) {
    const t=((b[1]-z)*dx-(b[0]-x)*dz)*dir;
    if((s>eps && t<-eps) || (s<-eps && t>eps)) {
      const k=s/(s-t);
      out.push([a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])]);
    }
    if(t>=-eps) out.push(b);
    a=b;s=t;
  }
  return out;
}

// Work in each lid's own axes. The vertices remain double precision
// until after the tile origin is removed. Keep an entire spot clear if
// paint, a pavement or a kerb occupies even part of its surface.
function contact(r,p,i,j,k,asphalt,offsetX,offsetZ) {
  const {c,s}=r,x=r.x-offsetX,z=r.z-offsetZ;
  const ax=p[i]-x,az=p[i+2]-z,bx=p[j]-x,bz=p[j+2]-z,cx=p[k]-x,cz=p[k+2]-z;
  const a=ax*c-az*s,b=ax*s+az*c,d=bx*c-bz*s,e=bx*s+bz*c,f=cx*c-cz*s,g=cx*s+cz*c;
  const det=(d-a)*(g-b)-(e-b)*(f-a);
  if(Math.abs(det)<eps) return;
  const sign=Math.sign(det);
  let q=clip(r.shape,a,b,d,e,sign);
  q=clip(q,d,e,f,g,sign);
  q=clip(q,f,g,a,b,sign);
  if(q.length<3) return;
  const size=area(q);
  if(size<1e-6) return;
  const y=p[i+1],dy=p[j+1]-y,dz=p[k+1]-y;
  const rise=(dy*(g-b)-dz*(e-b))/det,cross=(dz*(d-a)-dy*(f-a))/det;
  const h=y-rise*a-cross*b;
  if(!asphalt) {
    // The centre can lie beyond the end of an inclined rail. Its height
    // is meaningful only inside the polygon that touches the cover.
    let lo=Infinity,hi=-Infinity;
    for(const [u,v] of q) {
      const delta=h+rise*u+cross*v-r.y;
      lo=Math.min(lo,delta);hi=Math.max(hi,delta);
    }
    if(lo<=.25 && hi>=-.25) r.blocked=true;
    return;
  }
  if(Math.abs(h-r.y)>.25) return;
  if(Math.abs(h-r.y)>.095 || Math.hypot(rise,cross)>.18) {
    r.blocked=true;
    return;
  }
  r.pieces.push({q,h,rise,cross});
  r.area+=size;
}

function project(mesh,buckets,ox,oz,site=false) {
  const {idx,detail,norm,col,uv}=mesh;
  if(!site && !detail?.length) return;
  const offsetX=site?ox:0,offsetZ=site?oz:0;
  // streetChannels adjusts the visible surface of surveyed stripes by
  // 25 mm. Only pages that use the signed control channel need a copy.
  let p=mesh.pos;
  if(!site && col.some((v,i)=>i%3===0 && v<=-64 && v>-128 && detail[i/3]>=10)) {
    p=p.slice();
    streetChannels(mesh,true,p);
  }
  for(let h=0;h<idx.length;h+=3) {
    const a=idx[h],tag=site?1:detail[a];
    if(tag<0 || (tag<.5 && uv[a*2]>99)) continue;
    const i=a*3,j=idx[h+1]*3,k=idx[h+2]*3;
    if(!site && norm[i+1]+norm[j+1]+norm[k+1]<1.35) continue;
    const x0=Math.min(p[i],p[j],p[k])-radius+offsetX,x1=Math.max(p[i],p[j],p[k])+radius+offsetX;
    const z0=Math.min(p[i+2],p[j+2],p[k+2])-radius+offsetZ,z1=Math.max(p[i+2],p[j+2],p[k+2])+radius+offsetZ;
    const y0=Math.min(p[i+1],p[j+1],p[k+1])-.25,y1=Math.max(p[i+1],p[j+1],p[k+1])+.25;
    const asphalt=tag>=10 || tag===0;
    for(let u=Math.floor((x0-ox)/cell);u<=Math.floor((x1-ox)/cell);u++)
      for(let v=Math.floor((z0-oz)/cell);v<=Math.floor((z1-oz)/cell);v++) {
        const group=buckets.get(u+v*1024);
        if(!group) continue;
        for(const r of group) {
          if(r.blocked || r.x<x0 || r.x>x1 || r.z<z0 || r.z>z1 || r.y<y0 || r.y>y1) continue;
          contact(r,p,i,j,k,asphalt,offsetX,offsetZ);
        }
      }
  }
}

function pack(rows,ox,oz) {
  let count=0,triangles=0;
  for(const row of rows) for(const {q} of row.pieces) {
    count+=q.length;
    triangles+=q.length-2;
  }
  const part=siteStreams(count,triangles);
  const {pos,col,norm,uv,finish,idx}=part;
  let v=0,i=0;
  for(const {x,z,c,s,length,width,kind,pieces} of rows) for(const {q,h,rise,cross} of pieces) {
    const start=v,len=Math.hypot(rise,1,cross);
    for(const [a,b] of q) {
      pos[3*v]=x-ox+c*a+s*b;
      pos[3*v+1]=h+rise*a+cross*b+clearance;
      pos[3*v+2]=z-oz-s*a+c*b;
      norm[3*v]=-(c*rise+s*cross)/len;
      norm[3*v+1]=1/len;
      norm[3*v+2]=(s*rise-c*cross)/len;
      // The original ground shader uses this linear cast iron shade.
      col[3*v]=.085;col[3*v+1]=.08;col[3*v+2]=.075;
      uv[2*v]=.5+a/length;uv[2*v+1]=.5+b/width;
      finish[2*v+1]=96+kind;
      // A cut within one Float32 unit of an outline corner can round
      // onto the same point after rebasing. Check the emitted positions.
      if(v>=start+2) {
        const a=start*3,b=3*v,d=b-3;
        const twice=(pos[b+2]-pos[a+2])*(pos[d]-pos[a])-(pos[b]-pos[a])*(pos[d+2]-pos[a+2]);
        if(twice>2e-8) {idx[i++]=start;idx[i++]=v;idx[i++]=v-1;}
      }
      v++;
    }
  }
  if(i<idx.length) part.idx=idx.slice(0,i);
  return part;
}

// A road owned outside the kilometre can run through its near cells.
// The worker already requested those chunks for junctions. Reuse only
// their road streams, so an inspection and a later live visit agree.
let widths;
function sidewalks() {
  if(widths) return widths;
  const file=new URL('../../../public/data/worker-tables.json',import.meta.url);
  const tables=existsSync(file)?JSON.parse(readFileSync(file)):null;
  return widths=(Array.isArray(tables)?tables:WORKER_TABLES)[17][5];
}
function approaches(roadNeighbours,tx,tz) {
  const rows=[],seen=new Set(),ox=tx*1000,oz=tz*1000;
  for(const buffer of roadNeighbours??[]) {
    const chunk=decodeChunk(buffer,true);
    if(Math.floor(chunk.tx/2)===tx && Math.floor(chunk.tz/2)===tz) continue;
    const key=chunk.tx+','+chunk.tz;
    if(seen.has(key)) continue;
    seen.add(key);
    for(const {pts,w,c} of chunk.roads) {
      if(c>7) continue;
      const pad=w*.5+.8+(c>0 ? sidewalks()[c]??0 : 0);
      for(let j=2;j<pts.length;j+=2) {
        const x=pts[j-2],z=pts[j-1],u=pts[j],v=pts[j+1];
        const bounds=[Math.min(x,u)-pad,Math.min(z,v)-pad,Math.max(x,u)+pad,Math.max(z,v)+pad];
        if(bounds[0]>ox+1000 || bounds[1]>oz+1000 || bounds[2]<ox || bounds[3]<oz) continue;
        rows.push({x,z,u,v,pad,bounds});
      }
    }
  }
  const nearby=gridIndex(rows,r=>r.bounds);
  return (x,z)=>nearby(x,z).some(r=>segD(x,z,r.x,r.z,r.u,r.v)<r.pad);
}

export function roadInsets({tx,tz,coll,roadNeighbours,existing},rows,stats) {
  const reserved=approaches(roadNeighbours,tx,tz);
  const ox=tx*1000,oz=tz*1000,buckets=new Map(),queue=[];
  for(const row of rows) {
    const x=row.x-ox,z=row.z-oz;
    // The owner only sees its four near colliders. Do not infer a flat
    // far-side contact from an unloaded neighbour.
    if(x<radius || z<radius || x>1000-radius || z>1000-radius) continue;
    if(reserved(row.x,row.z)) continue;
    const key=Math.floor(x/cell)+Math.floor(z/cell)*1024;
    if(!buckets.has(key)) buckets.set(key,[]);
    const sample={...row,shape:footprint(row),pieces:[],area:0};
    buckets.get(key).push(sample);
    queue.push(sample);
  }
  for(let x=tx*2;x<tx*2+2;x++) for(let z=tz*2;z<tz*2+2;z++) {
    const mesh=coll.hasRoad(x,z);
    if(mesh) project(mesh,buckets,ox,oz);
  }
  // Respect the actual elevated decks, projected station sites, block
  // yards and paved surfaces already fitted by the region builder.
  for(const {part} of existing??[]) project(part,buckets,ox,oz,true);
  const accepted=[],nearby=new Map(),kinds=[0,0,0];
  for(const r of queue) {
    if(r.blocked || Math.abs(r.area-area(r.shape))>.00001) continue;
    const x=Math.floor((r.x-ox)*.5),z=Math.floor((r.z-oz)*.5);
    // Two distinct axes at one junction may generate the same spot.
    let clear=true;
    for(let i=x-1;i<=x+1;i++) for(let j=z-1;j<=z+1;j++) {
      const other=nearby.get(i+j*1024);
      if(other?.some(q=>Math.abs(q.y-r.y)<.25 && Math.hypot(q.x-r.x,q.z-r.z)<radius*2)) clear=false;
    }
    if(!clear) continue;
    const key=x+z*1024;
    if(!nearby.has(key)) nearby.set(key,[]);
    nearby.get(key).push(r);
    accepted.push(r);
    kinds[r.kind]++;
  }
  if(stats) Object.assign(stats,{kinds,accepted:accepted.length});
  return accepted.length ? pack(accepted,ox,oz) : null;
}
