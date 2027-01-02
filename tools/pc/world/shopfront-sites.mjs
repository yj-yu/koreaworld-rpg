// Native presentation of the game's inferred low-rise shop awnings. Keep
// the worker wall, original bay owner, projection hash and entrance veto.
// Nothing here is a surveyed shop, a collider or an opening-hours rule.
import { facesFromShop,placeSigns } from '../../../src/projecting-signs.js';
import { gridIndex,pip,run } from '../../../src/street-props.js';
import { signMount } from '../../../src/signs.js';
import { AWN } from '../../../public/props/shop-alley-shapes.js';
import { garageFronts } from '../../../public/props-ext/garages.js';
import { underRoof } from '../../../public/props-ext/market-lanes.js';
import { DISTRICTS,wallIndex } from '../../../public/props-ext/storefronts.js';
import { HEIGHT,shopFronts } from '../../../public/props-ext/shop-frames.js';
import { existsSync,readFileSync } from './build-inputs.mjs';
import { sitePlacement,siteRoads } from './site-geometry.mjs';
import { canvasMesh,canvasStyle } from './shopfront-canvas.mjs';

const chunks=[[0,0],[1,0],[0,1],[1,1]];
const owner=(tx,tz,i,j)=>(tx*2+i)+','+(tz*2+j);
function geometry(shop) {
  if(!shop || shop.attributes) return shop;
  return {attributes:{position:{array:shop.pos},normal:{array:shop.norm},
    color:{array:shop.col},uv:{array:shop.uv}}};
}

export function hasShopfrontSites(tx,tz,shops) {
  return Number.isSafeInteger(tx) && Number.isSafeInteger(tz) &&
    chunks.some(([i,j])=>geometry(shops?.get(owner(tx,tz,i,j)))?.attributes.position?.array?.length>=12);
}

// Read an authored shop list only in that list's own cells. The original
// wall matcher handles normal direction, 1.2 m tolerance and bay order.
function customFront(tx,tz) {
  const files=[];
  for(const {tiles:[x0,x1,z0,z1],files:names} of DISTRICTS) {
    if(tx*2>x1 || tx*2+1<x0 || tz*2>z1 || tz*2+1<z0) continue;
    for(const name of names) {
      const file=new URL('../../../public/data/storefronts/'+name+'.json',import.meta.url);
      if(existsSync(file)) files.push(JSON.parse(readFileSync(file)));
    }
  }
  return files.length?wallIndex(files):null;
}

// Horizontal oriented rectangles, with a separate vertical interval.
// Half width is along the wall, half depth points towards the street.
function bounds(x,z,nx,nz,w,d,lo,hi) {
  const u=Math.abs(nx)*d+Math.abs(nz)*w,v=Math.abs(nz)*d+Math.abs(nx)*w;
  return {x,z,nx,nz,w,d,lo,hi,extent:[x-u-4,z-v-4,x+u+4,z+v+4]};
}
function intersects(a,b) {
  if(a.lo>b.hi || b.lo>a.hi) return false;
  const x=b.x-a.x,z=b.z-a.z;
  const c=Math.abs(a.nx*b.nx+a.nz*b.nz),s=Math.abs(a.nx*b.nz-a.nz*b.nx);
  return Math.abs(x*a.nx+z*a.nz)<a.d+c*b.d+s*b.w &&
    Math.abs(x*a.nz-z*a.nx)<a.w+c*b.w+s*b.d &&
    Math.abs(x*b.nx+z*b.nz)<b.d+c*a.d+s*a.w &&
    Math.abs(x*b.nz-z*b.nx)<b.w+c*a.w+s*a.d;
}

function reserved(existing,signs,ox,oz) {
  const boxes=[],info=[];
  for(const item of signs??[]) {
    const [f,t,half,,lo,hi,floor,cat,name]=item;
    const x=f[0]+f[8]*t,z=f[1]+f[9]*t,nx=f[6],nz=f[7];
    if(floor===1) info.push([x,z,lo,name,cat,nx,nz,floor]);
    const blade=floor===5,depth=signMount(item)+(blade?.12+2*(f[22]||.37):.2);
    boxes.push(bounds(x+nx*depth*.5,z+nz*depth*.5,nx,nz,blade?.13:half+.02,depth*.5+.02,lo-.02,hi+.02));
  }
  // The market and station generators already did the work. Reserve
  // their actual beams, stalls and portals, including the space beneath
  // arcade roofs. A market radius would also hide unrelated shops.
  for(const {key,part} of existing??[]) {
    const roof=key==='market-roofs';
    if(!roof && !['market-stalls','market-lamps','station-fronts','ktx-forecourts'].includes(key)) continue;
    const {pos,idx}=part;
    for(let k=0;k<idx.length;) {
      let l=Infinity,r=-Infinity,n=Infinity,s=-Infinity,lo=Infinity,hi=-Infinity;
      const end=Math.min(k+(roof?3:36),idx.length);
      for(;k<end;k++) {
        const a=idx[k]*3,x=pos[a],y=pos[a+1],z=pos[a+2];
        l=Math.min(l,x);r=Math.max(r,x);n=Math.min(n,z);s=Math.max(s,z);
        lo=Math.min(lo,y);hi=Math.max(hi,y);
      }
      boxes.push(bounds(ox+(l+r)*.5,oz+(n+s)*.5,0,1,(r-l)*.5+.06,(s-n)*.5+.06,
        roof?-Infinity:lo-.03,hi+.03));
    }
  }
  return {boxes,info};
}

function reserveShopBays(geo,x,z,find,info,H,boxes) {
  const {position,normal,uv}=geo.attributes;
  if(!uv?.array?.length) return;
  if(find) for(const f of shopFronts(position.array,normal.array,uv.array,0,0,Infinity)) {
    const [ax,az,rx,rz,nx,nz,,,w,,,n]=f,m=w*n*.5;
    const wall=find(ax+rx*m,az+rz*m,nx,nz);
    for(let i=0;wall && i<n;i++) if(wall.bays[i]) {
      const t=(i+.5)*w;
      boxes.push(bounds(ax+rx*t,az+rz*t,nx,nz,w*.5,1,-Infinity,Infinity));
    }
  }
  if(info.length) for(const g of run(garageFronts(geo,info,x,z,H)).values())
    boxes.push(bounds(g.cx,g.cz,g.nx,g.nz,g.w*.5,2.6,-Infinity,Infinity));
}

// The source checks the centre and corners of an unrolled box. Also
// check the actual hem against the rendered carriageway and raised walk.
// Only the four supplied chunks are authoritative at an ordinary site.
function clear(it,bAt,rd,coll,H) {
  const {x,z,nx,nz,width,box}=it;
  const n=Math.ceil(width/.25);
  for(let i=0;i<=n;i++) {
    const u=width*(i/n-.5);
    for(let j=0;j<=3;j++) {
      const v=.055+(box.d*2-.055)*j/3;
      const X=x+nz*u+nx*v,Z=z-nx*u+nz*v;
      if(rd(X,Z,.08,5,0,1) || coll.kindAt(X,Z)===1 ||
        Math.max(H(X,Z),coll.sidewalkAt(X,Z,2))>box.lo-2.30 ||
        bAt(X,Z).some(b=>pip(X,Z,b.pts))) return false;
    }
  }
  return true;
}

export function shopfrontRows({tx,tz,shops,coll,roads=[],heightAt,existing,signs},collect) {
  if(!hasShopfrontSites(tx,tz,shops) || !coll) return [];
  const ox=tx*1000,oz=tz*1000;
  const H=(x,z)=>x>=ox && x<ox+1000 && z>=oz && z<oz+1000?heightAt(x,z):Infinity;
  const {boxes,info}=reserved(existing,signs,ox,oz);
  const rd=siteRoads(roads),find=customFront(tx,tz),rows=[];
  for(const [i,j] of chunks) {
    const key=owner(tx,tz,i,j),geo=geometry(shops.get(key));
    if(!geo?.attributes.position?.array?.length) continue;
    const cx=tx*2+i,cz=tz*2+j,bAt=sitePlacement(cx,cz,coll);
    reserveShopBays(geo,cx,cz,find,info,H,boxes);
    const faces=facesFromShop(geo),pos=geo.attributes.position.array;
    for(let k=0;k<faces.length;k++) {
      const f=faces[k],base=pos[k*12+1];
      // The roller lies above the 2.93 m transom in bayBars. A worker
      // wall can be shortened under a low roof. Never shift its awning.
      if(f.st-1.5+AWN.top-.1<base+(f.st-base)*2.93/HEIGHT) continue;
      for(const it of placeSigns({faces:[f],rd,bAt,H})) {
        if(it.s?.[0]!==1.7) continue;
        const nx=Math.cos(it.yaw),nz=-Math.sin(it.yaw);
        if(underRoof(it.x+nx,it.z+nz)) continue;
        const x=it.x+nx*.25,z=it.z+nz*.25,width=(it.s[2]+2.4)/4-.9;
        if(width<=0) continue;
        const style=canvasStyle(it,x,z),d=(1.046-.94*(1-style.open))*.5;
        const lo=it.y+AWN.top-AWN.drop*style.open-AWN.hem;
        const box=bounds(x+nx*d,z+nz*d,nx,nz,width*.5,d,lo,it.y+.4);
        rows.push({key,x,y:it.y,z,nx,nz,width,...style,box,bAt});
      }
    }
  }
  if(!rows.length && !collect) return [];
  const at=gridIndex(boxes.concat(rows.map(it=>it.box)),b=>b.extent);
  const chosen=[],pending=new Set(rows.map(it=>it.box));
  for(const it of rows) {
    const {box,bAt}=it;
    if(at(box.x,box.z).some(b=>!pending.has(b) && intersects(b,box)) || !clear(it,bAt,rd,coll,H)) continue;
    pending.delete(box);
    delete it.bAt;
    chosen.push(it);
    if(chosen.length>=1500) break; // original source dressing budget
  }
  if(collect) {
    // Reuse the same blockers as canvas shades. A rejected awning
    // cannot reserve a bay. Real doors and signs always take priority.
    collect((x,z,nx,nz,w,d,y,h)=>{
      const box=bounds(x+nx*d*.5,z+nz*d*.5,nx,nz,w*.5,d*.5+.025,y-h*.5,y+h*.5);
      return !at(box.x,box.z).some(b=>!pending.has(b)&&intersects(b,box));
    });
  }
  return chosen;
}

export function shopfrontSites(ctx,collect) {
  const {tx,tz}=ctx,groups=new Map();
  for(const row of shopfrontRows(ctx,collect)) {
    if(!groups.has(row.key)) groups.set(row.key,[]);
    groups.get(row.key).push(row);
  }
  return Array.from(groups,([key,items])=>({
    key:'shop-awnings-'+key.replace(',','_'),part:canvasMesh(items,tx*1000,tz*1000)
  }));
}
