// A renderer-only skyline. Reuse the authored HLOD in Seoul. Other cities
// have the same building records but no baked skyline table. Select their
// silhouettes from the source loader, without constructing street meshes.
import { Color,SRGBColorSpace } from 'three';
import { centre,proxyShape } from '../../../scripts/lib/skyline-lots.mjs';
import { hlodByte } from '../../../scripts/lib/hlod-colour.mjs';
import { BFLAG_FILL,CHUNK_SIZE,decodeChunk,decodeHLOD,encodeHLOD,procGlass,rnd,ROOF_PALETTE,unpackRoofIndex,
  TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { skylineBox } from '../../../src/skyline-view.js';
import { GLASS,WALL,ROOF,WORKER_TABLES } from '../../../src/worker-tables.js';
import { windowBuildingSeed,windowUvOffset } from '../../../src/night-windows.js';
import { readFileSync } from './build-inputs.mjs';
import { facadeColours } from './facade-finish.mjs';

const profile=WORKER_TABLES[17];
const random=(x,z)=>rnd(Math.round(x),Math.round(z));
const linear=c=>c.map(v=>v**2.2);

// Only the live loader has the lot flags and the unquantized original
// centre. Follow chunk-worker's regional palette, roof index and grid.
// Bay width, floor count and any fallback paint remain estimates.
function lotStyle(b,cx,cz) {
  const {flags,k,h}=b,[x,z]=b.mid??[cx,cz];
  const r=random(x*3,z*3),seed=random(z*5,x*2);
  const glass=!(flags&BFLAG_FILL) && procGlass(flags,k,h,seed);
  const shades=glass?GLASS:WALL[k]??WALL[0];
  const tone=shades[Math.floor(r*shades.length)];
  const shift=(random(x*17,z*19)-.5)*-.04;
  const wall=tone.map((v,i)=>Math.min(1,Math.max(0,v*(.93+seed*.14)+(i-1)*shift)));
  const roof=ROOF_PALETTE[unpackRoofIndex(flags)&63];
  const top=roof?roof.map(v=>Math.min(1,v*(.93+random(x*7,z*7)*.14))):
    ROOF[k===2 && r>.35 ? 1+Math.floor(random(cz,7)*2) : r>.7?3:0];
  const width=profile[12][k];
  return {glass,wall,roof:linear(top),office:k!==1 && k!==2 && (glass || k===3 || k===7),
    bay:glass || k===6 && h>=12?1.6:width<0?-width:width*(.8+.35*random(x*13,z*13)),
    floor:glass?3.8:profile[3][k],seed:windowBuildingSeed(cx,cz)};
}

// The height and area cutoffs, ranking and tall-building exception come
// from build-seoul-25gu and hlod-add-tall. Colours are estimates from the
// original facade palette, using the regional branch of recolor-hlod.
export function regionalBlocks(buildings,{extra=0,paint=false}={}) {
  if(!Number.isInteger(extra) || extra<0 || extra>24) throw Error('Invalid skyline density');
  const ranked=[];
  for (const b of buildings) {
    if (b.h<16 || b.pts.length<6) continue;
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for (let i=0;i<b.pts.length;i+=2) {
      const x=b.pts[i],z=b.pts[i+1];
      x0=Math.min(x0,x);x1=Math.max(x1,x);
      z0=Math.min(z0,z);z1=Math.max(z1,z);
    }
    const area=(x1-x0)*(z1-z0);
    if (area>=110) ranked.push({b,rank:b.h*b.h*Math.sqrt(area)});
  }
  const blocks=[],styles=[];
  for (const [i,{b}] of ranked.sort((a,b)=>b.rank-a.rank).entries()) {
    if (i>=8+extra && b.h<40) continue;
    const [cx,cz]=centre(b.pts);
    const style=lotStyle(b,cx,cz);
    const rgb=style.wall.map(v=>hlodByte(v));
    blocks.push({cx,cz,...proxyShape(b.pts),h:b.h,kind:b.k,r:rgb[0],g:rgb[1],b:rgb[2]});
    if (paint) styles.push(style);
  }
  // Preserve the same orientation quantisation as the baked city.
  const decoded=blocks.length ? decodeHLOD(encodeHLOD(blocks)) : [];
  if (paint) for(const [i,block] of decoded.entries()) block.style=styles[i];
  return decoded;
}

// One kilometre at a time, using the game's map cache and its landmark,
// road and mountain exclusions. Never ask the district worker for meshes.
// Finish the four source reads before a queued jump can switch providers.
export async function regionalTile(manifest,korea,x,z,extra=0) {
  const count=size/CHUNK_SIZE,jobs=[];
  for (let i=x*count;i<(x+1)*count;i++) for (let j=z*count;j<(z+1)*count;j++) {
    if (manifest.chunks[i+','+j] || !korea.hasLandChunk(i,j)) continue;
    jobs.push(korea.buildChunk(i,j));
  }
  const result=[];
  for (const item of await Promise.allSettled(jobs)) {
    if (item.status==='rejected') throw item.reason;
    result.push(...regionalBlocks(decodeChunk(item.value.raw).buildings,{extra,paint:true}));
  }
  return result;
}

// Positions stay in source world metres until a consumer supplies its origin.
export function bakedSkyline(manifest) {
  const baked=new Map();
  if (manifest.hlod) {
    const bytes=readFileSync(new URL('../../../public/'+manifest.hlod.file,import.meta.url));
    for (const block of decodeHLOD(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))) {
      const key=Math.floor(block.cx/size)+','+Math.floor(block.cz/size);
      if (!baked.has(key)) baked.set(key,[]);
      baked.get(key).push(block);
    }
  }
  return (x,z)=>baked.get(x+','+z);
}

export function skylineTiles(manifest,korea) {
  const baked=bakedSkyline(manifest);
  return async (x,z,extra=0)=>[...(baked(x,z)??[]),...await regionalTile(manifest,korea,x,z,extra)];
}

function skylineFaces() {
  const box=skylineBox(),{position,normal}=box.attributes;
  // The source geometry also stores alternate night faces. Emit only the
  // active five faces. The PC window material owns the night transition.
  const active=box.index.array.subarray(box.drawRange.start,box.drawRange.start+box.drawRange.count);
  const used=[...new Set(active)],order=Array.from(active,i=>used.indexOf(i));
  box.dispose();
  return {position,normal,used,order};
}

// Over a straight wall and a single terrain triangle the elevation is
// linear. Clip the four perimeter segments to the triangle in barycentric
// space. The two resulting endpoints include every possible minimum,
// even on the thin fan triangles at a change of resolution.
function contact(rect,ax,az,ay,bx,bz,by,cx,cz,cy) {
  const ux=bx-ax,uz=bz-az,vx=cx-ax,vz=cz-az,det=ux*vz-uz*vx;
  if(!det) return;
  let p=0,q=0,r=0;
  for(let i=0;i<=4;i++) {
    const j=i%4*2,x=rect.points[j]-ax,z=rect.points[j+1]-az;
    const u=(x*vz-z*vx)/det,v=(z*ux-x*uz)/det,w=1-u-v;
    if(i && (p>=0 || u>=0) && (q>=0 || v>=0) && (r>=0 || w>=0)) {
      const t0=Math.max(p<0?p/(p-u):0,q<0?q/(q-v):0,r<0?r/(r-w):0);
      const t1=Math.min(u<0?p/(p-u):1,v<0?q/(q-v):1,w<0?r/(r-w):1);
      if(t0<=t1) {
        const a=p*by+q*cy+r*ay,b=u*by+v*cy+w*ay;
        rect.low=Math.min(rect.low,a+(b-a)*(a<b?t0:t1));
      }
    }
    p=u;q=v;r=w;
  }
}

// Use the actual surfaces submitted to the renderer, including the
// original inner tiles and the reduced outer rim. Never edit those
// surfaces, ask a second DEM or change the lot centre or roof height.
function foundations(blocks,ox,oz,terrain) {
  const bins=new Map(),rects=[];
  const cell=v=>Math.floor(v/100);
  for(const {cx,cz,w,d,yaw=0} of blocks) {
    const c=Math.cos(yaw)*.5,s=Math.sin(yaw)*.5,x=cx-ox,z=cz-oz;
    const dx=Math.abs(c*w)+Math.abs(s*d),dz=Math.abs(s*w)+Math.abs(c*d);
    const rect={points:[x-c*w+s*d,z-s*w-c*d,x+c*w+s*d,z+s*w-c*d,
      x+c*w-s*d,z+s*w+c*d,x-c*w-s*d,z-s*w+c*d],low:Infinity,
      x0:x-dx,x1:x+dx,z0:z-dz,z1:z+dz,last:-1};
    rects.push(rect);
    for(let i=cell(rect.x0);i<=cell(rect.x1);i++) for(let j=cell(rect.z0);j<=cell(rect.z1);j++) {
      const id=i*1024+j;
      if(!bins.has(id)) bins.set(id,[]);
      bins.get(id).push(rect);
    }
  }
  let stamp=0;
  for(const tile of terrain) {
    const packed=!!tile.vertices,p=tile.vertices??tile.pos,index=tile.indices??tile.idx;
    const stride=packed?14:3,X=packed?1:0,Y=packed?2:1,Z=packed?0:2;
    const scale=packed?.01:1,south=packed?-.01:1,x0=packed?0:ox,z0=packed?0:oz;
    for(let k=0;k<index.length;k+=3) {
      const a=index[k]*stride,b=index[k+1]*stride,c=index[k+2]*stride;
      const ax=p[a+X]*scale-x0,bx=p[b+X]*scale-x0,cx=p[c+X]*scale-x0;
      const az=p[a+Z]*south-z0,bz=p[b+Z]*south-z0,cz=p[c+Z]*south-z0;
      const l=Math.min(ax,bx,cx),r=Math.max(ax,bx,cx),t=Math.min(az,bz,cz),u=Math.max(az,bz,cz);
      if(l===r || t===u) continue;
      stamp++;
      // Open high edges avoid walking four buckets for a regular grid
      // triangle. Its neighbour owns a wall that lies exactly on the seam.
      for(let i=cell(l);i<Math.ceil(r/100);i++) for(let j=cell(t);j<Math.ceil(u/100);j++) {
        const list=bins.get(i*1024+j);
        if(!list) continue;
        for(const rect of list) {
          if(rect.last===stamp || rect.x0>r || rect.x1<l || rect.z0>u || rect.z1<t) continue;
          rect.last=stamp;
          contact(rect,ax,az,p[a+Y]*scale,bx,bz,p[b+Y]*scale,cx,cz,p[c+Y]*scale);
        }
      }
    }
  }
  return rects;
}

let faces;
export function skylineMesh(blocks,ox,oz,heightAt,terrain) {
  const {position,normal,used,order}=faces??=skylineFaces();
  const count=blocks.length*used.length,colour=new Color();
  const pos=new Float32Array(3*count),norm=new Float32Array(3*count),col=new Float32Array(3*count);
  const uv=new Float32Array(2*count),idx=new Uint32Array(blocks.length*order.length);
  const rgba=new Float32Array(4*count);
  const support=count && terrain?.length?foundations(blocks,ox,oz,terrain):null;
  let vertices=0,indices=0;
  for (const [id,{cx,cz,w,d,yaw=0,h,kind,r,g,b,style}] of blocks.entries()) {
    const x=cx-ox,z=cz-oz,datum=heightAt(x,z);
    if (datum===undefined) continue;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    let foot=Math.min(datum,support?.[id].low??Infinity);
    for (const u of [-.5,.5]) for (const v of [-.5,.5])
      foot=Math.min(foot,heightAt(x+w*u*c-d*v*s,z+w*u*s+d*v*c)??datum);
    const low=foot-1.5,height=datum+h-low;
    const office=style?.office??(kind===3 || kind===7);
    const row=windowUvOffset(style?.seed??windowBuildingSeed(cx,cz),office);
    const floors=Math.max(1,Math.round(h/(style?.floor??(office?3.8:3)))),start=vertices;
    // The extra buried wall on a slope must not move the windows above
    // the centre datum. Keep its lower end inside the same seed block.
    const bottom=Math.max(-16,floors*(low-datum)/h);
    colour.setRGB(r/255,g/255,b/255,SRGBColorSpace);
    // Feed the source's regional repaint the real position before
    // rebasing. A single wall batch can contain both glass and masonry.
    const paint=facadeColours({pos:[cx,datum,cz],col:style?linear(style.wall):colour.toArray(),
      detail:[0]},[Math.floor(row/512),1],style?.glass?'glass':'wall');
    const roof=style?.roof??linear(ROOF[random(cx*3,cz*3)>.7?3:0]);
    let firstBay=0,lastBay=0;
    for (const i of used) {
      const u=position.getX(i),v=position.getY(i),q=position.getZ(i);
      const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
      const a=vertices*3,t=vertices*2;
      pos[a]=x+c*w*u-s*d*q;pos[a+1]=low+height*v;pos[a+2]=z+s*w*u+c*d*q;
      norm[a]=nx*c-nz*s;norm[a+1]=ny;norm[a+2]=nx*s+nz*c;
      const shade=ny?1:.9+.1*Math.abs(norm[a]);
      const finish=ny?roof:paint;
      for(let k=0;k<3;k++) rgba[4*vertices+k]=col[a+k]=finish[k]*shade;
      rgba[4*vertices+3]=ny?1:paint[3];
      if (!ny) {
        if((vertices-start)%4===0) {
          firstBay=lastBay;
          const bay=kind===4 && norm[a+2]<-.5?1.6:style?.bay??(office?1.6:2.5);
          lastBay+=Math.max(1,Math.round((nx?d:w)/bay));
        }
        const along=nx?q*nx:-u*nz;
        uv[t]=along<0?firstBay:lastBay;
        uv[t+1]=row+(v ? floors : bottom);
      }
      vertices++;
    }
    for (const i of order) idx[indices++]=start+i;
  }
  return {pos:pos.subarray(0,3*vertices),norm:norm.subarray(0,3*vertices),col:col.subarray(0,3*vertices),
    skylineColours:rgba.subarray(0,4*vertices),uv:uv.subarray(0,2*vertices),
    idx:idx.subarray(0,indices),buildings:vertices/used.length};
}
