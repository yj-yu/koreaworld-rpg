// A terrain-only continuation of the existing Vista grid. All retained
// vertices, including fan centres, are original samples. A coarser tile
// adopts every edge point of its finer neighbour, in the same order.
import { Document } from '@gltf-transform/core';
import { setImmediate as turn } from 'node:timers/promises';
import { quadH } from '../../../src/chunk-format.js';
import { encodeMesh } from '../ue-mesh.mjs';
import { tileGeometry } from './tile-geometry.mjs';
import { validTile } from './terrain.mjs';

export const outerRadius=20;
const fine=[0,1,2,3,4,5,6,7,8,9,10],medium=[0,2,4,6,8,10],wide=[0,4,6,10];
const blank=[0,10];
const index=(x,z)=>z*11+x;
const height=(p,x,z)=>p[3*index(x,z)+1];
const distance=(i,j)=>Math.max(Math.abs(i),Math.abs(j));
const split=(a,b,c,d,mid)=>Math.abs(a+d-2*mid)<Math.abs(b+c-2*mid);

// Compare all 121 samples to each candidate grid on the actual diagonal.
// Use a tighter vertical tolerance near the centre. Never remove a sample
// in a cell containing a shoreline or a marine boundary.
function fits(p,row,limit) {
  for (let j=1;j<row.length;j++) for (let i=1;i<row.length;i++) {
    const l=row[i-1],r=row[i],t=row[j-1],s=row[j],w=r-l,h=s-t;
    const a=height(p,l,t),b=height(p,r,t),c=height(p,l,s),d=height(p,r,s);
    const diag=split(a,b,c,d,height(p,(l+r)/2,(t+s)/2));
    for (let z=t;z<=s;z++) for (let x=l;x<=r;x++)
      if (Math.abs(height(p,x,z)-quadH(a,b,c,d,(x-l)/w,(z-t)/h,diag))>limit) return false;
  }
  return true;
}
// A 200 m cell can retain one curved edge or its centre without
// forcing every other cell in that kilometre back to full density.
function edgeMask({pos,coast},radius,keep) {
  const limit=radius*1.6;
  let coastTile=false;
  if (coast) {
    const sea=coast[1]>0,wet=coast[0]>0;
    for (let i=0;i<coast.length;i+=2)
      if ((coast[i+1]>0)!==sea || (coast[i]>0)!==wet) {coastTile=true;break;}
    if (!coastTile && sea && fits(pos,blank,.01)) return blank;
  }
  if (!coastTile && fits(pos,wide,limit)) return wide;
  for (let v=0;v<=10;v++) for (let u=0;u<=10;u++) {
    const k=index(u,v),h=pos[k*3+1],b=3*k+1;
    if (u%2 && v%2) {
      const a=pos[b-36],c=pos[b-30],d=pos[b+30],e=pos[b+36];
      if (Math.min(Math.abs(a+e-2*h),Math.abs(c+d-2*h))>2*limit) keep(u,v);
      if (coastTile) {
        const wet=coast[2*k]>0,sea=coast[2*k+1]>0;
        let preserve=false;
        for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) {
          const q=2*index(u+i,v+j);
          if ((coast[q]>0)!==wet || (coast[q+1]>0)!==sea) preserve=true;
        }
        if (preserve) for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) keep(u+i,v+j);
      }
    } else if (u%2 || v%2) {
      const d=u%2 ? 3 : 33;
      if (Math.abs(pos[b-d]+pos[b+d]-2*h)>2*limit) keep(u,v);
    }
  }
  return medium;
}

function geometry(x,z,outer) {
  const n=(2*outer+1)*10+1,ids=new Uint32Array(n*n),kept=new Uint8Array(n*n);
  const pos=[],norm=[],col=[],idx=[],coast=[],landcover=[];
  const ox=x*1000,oz=z*1000;
  const base=(i,j)=>10*((j+outer)*n+i+outer);
  function select(tile,i,j,r,inner,overlap) {
    const origin=base(i,j),keep=(u,v)=>{ kept[origin+v*n+u]=1; };
    const row=overlap && r===inner+1 ? fine : edgeMask(tile,r,keep);
    for (const u of row) for (const v of row) keep(u,v);
    if (r===inner+1) for (const p of fine) {
      if (Math.abs(i)<=inner) keep(p,j<0?10:0);
      if (Math.abs(j)<=inner) keep(i<0?10:0,p);
    }
    return row;
  }
  function add(tile,i,j,row) {
    const {pos:p}=tile,origin=base(i,j),retained=(u,v)=>kept[origin+v*n+u];
    const at=(u,v)=>{
      const k=index(u,v),key=((j+outer)*10+v)*n+(i+outer)*10+u;
      if (ids[key]) return ids[key]-1;
      const m=pos.length/3;
      ids[key]=m+1;
      pos.push(p[3*k]-ox,p[3*k+1],p[3*k+2]-oz);
      for (let a=3*k;a<3*k+3;a++) {norm.push(tile.norm[a]);col.push(tile.col[a]);}
      coast.push(tile.coast?.[2*k]??0,tile.coast?.[2*k+1]??0);
      landcover.push(tile.landcover?.[k]??255);
      return m;
    };
    const sourceCell=(u,v)=>{
      const offset=6*(10*v+u);
      for (let k=offset;k<offset+6;k++) {
        const q=tile.idx[k];
        idx.push(at(q%11,Math.floor(q/11)));
      }
    };
    for (let v=1;v<row.length;v++) for (let u=1;u<row.length;u++) {
      const l=row[u-1],r=row[u],t=row[v-1],s=row[v],mx=(l+r)/2,mz=(t+s)/2;
      const a=at(l,t),b=at(r,t),c=at(l,s),d=at(r,s);
      if (row===fine) {sourceCell(l,t);continue;}
      let side=0;
      for (let x=l+1;x<r;x++) side+=retained(x,t)+retained(x,s);
      for (let y=t+1;y<s;y++) side+=retained(l,y)+retained(r,y);
      if (row===medium && side===4 && retained(mx,mz)) {
        sourceCell(l,t);sourceCell(mx,t);sourceCell(l,mz);sourceCell(mx,mz);
        continue;
      }
      if (!side && !retained(mx,mz)) {
        if (split(pos[a*3+1],pos[b*3+1],pos[c*3+1],pos[d*3+1],height(p,mx,mz))) idx.push(a,c,d,a,d,b);
        else idx.push(a,c,b,b,c,d);
        continue;
      }
      const centre=at(mx,mz);
      let last=a;
      const face=k=>{idx.push(centre,last,k);last=k;};
      for (let y=t+1;y<s;y++) if (retained(l,y)) face(at(l,y));
      face(c);
      for (let x=l+1;x<r;x++) if (retained(x,s)) face(at(x,s));
      face(d);
      for (let y=s-1;y>t;y--) if (retained(r,y)) face(at(r,y));
      face(b);
      for (let x=r-1;x>l;x--) if (retained(x,t)) face(at(x,t));
      face(a);
    }
  }
  function finish() {
    return {pos:Float32Array.from(pos),norm:Float32Array.from(norm),col:Float32Array.from(col),
      coast:Float32Array.from(coast),landcover:Uint8Array.from(landcover),idx:Uint32Array.from(idx)};
  }
  return {select,add,finish};
}

// Live requests yield in short slices and discard the entire result when
// travel changes the requested centre. Offline bakes have no such deadline.
export async function distantMesh(ground,x,z,inner,outer,options={}) {
  if (![x,z,inner,outer].every(Number.isSafeInteger) || inner<2 || inner>=outer ||
      outer>outerRadius || !validTile(x,z)) throw Error('Invalid far terrain range');
  const side=2*outer+1,tiles=new Array(side*side),grid=geometry(x,z,outer);
  const key=(i,j)=>(j+outer)*side+i+outer;
  const {cancel,overlap=false}=options;
  let next=performance.now()+2;
  for (let j=-outer;j<=outer;j++) for (let i=-outer;i<=outer;i++) {
    const r=distance(i,j);
    if (r<=inner || !validTile(x+i,z+j)) continue;
    if (cancel && performance.now()>=next) {
      await turn();
      if (cancel()) return;
      next=performance.now()+2;
    }
    const tile=ground(x+i,z+j);
    if (tile.pos.length!==363 || tile.idx.length!==600) throw Error('Unexpected Vista grid');
    tiles[key(i,j)]={tile,row:grid.select(tile,i,j,r,inner,overlap)};
  }
  for (let j=-outer;j<=outer;j++) for (let i=-outer;i<=outer;i++) {
    const k=key(i,j),entry=tiles[k];
    if (!entry) continue;
    if (cancel && performance.now()>=next) {
      await turn();
      if (cancel()) return;
      next=performance.now()+2;
    }
    grid.add(entry.tile,i,j,entry.row);
    entry.tile=null;
  }
  return grid.finish();
}

export function encodeDistant(part) {
  const doc=new Document(),scene=doc.createScene();
  tileGeometry(doc,doc.createBuffer(),scene,[0,0,0],true)('distant','terrain',part);
  const node=scene.listChildren()[0];
  return encodeMesh(node,node.getMesh().listPrimitives()[0]);
}
