// Off-screen adaptation of the game's villa and apartment details. Resolve
// the authoring transforms (including hidden instances) before instancing
// the four original pieces. Never add a collider or reposition a window.
import * as THREE from 'three';
import * as props from '../../../src/street-props.js';
import { rnd } from '../../../src/rooftop-props.js';
import { make } from '../../../public/props/wall-units.js';
import { sitePlacement,siteRoads } from './site-geometry.mjs';

export const unitAsset='models/wall-ac-unit';
export const barsAsset='fixtures/window-bars';
export const pipesAsset='fixtures/wall-unit-pipes';
export const hoseAsset='fixtures/wall-unit-hoses';

// Exactly the two arrays attached to shop sign meshes in src/signs.js.
// The game's wallSigns grid consumes these in world metres.
function signRoot(signs,trades) {
  const rects=[],blades=[];
  for (const [face,t,half,,low,high,floor] of signs) {
    const x=face[0]+face[8]*t,z=face[1]+face[9]*t;
    if (floor===5) blades.push(x,z,low,high);
    else rects.push(x,z,low,high,half,face[6],face[7]);
  }
  for (const {x,z,nx,nz,y,free,w,h,seed,box} of trades) {
    const raised=(seed>>>12)%4===0;
    rects.push(x,z,y-.8*h,y+.8*h,raised?free*.5:w*.5,nx,nz);
    if(raised && box) {
      const t=(seed&64?1:-1)*(free*(.43+seed%3*.03)-.15);
      blades.push(x+nz*t,z-nx*t,y+.56,y+1.26);
    }
  }
  return {children:[{children:[{userData:{rects,blades}}]}]};
}

function doors(tx,tz,fixtures) {
  const rows=fixtures.filter(f=>f.asset==='models/villa-stair-entry');
  const array=new Float32Array(rows.length*16);
  rows.forEach(({location:[n,e,y]},i)=>{
    array[16*i+12]=tx*1000+e*.01;
    array[16*i+13]=y*.01;
    array[16*i+14]=tz*1000-n*.01;
  });
  return {name:'villa-stair-entry',instanceMatrix:{array},count:rows.length};
}

// Wall geometry may have been clipped during the overlap pass. Keep a
// narrow index only of vertical faces which survived the actual renderer.
export function supportIndex({pos:p,idx,norm:n}) {
  const cells=new Map(),key=(i,j)=>i*65536+j,cell=x=>Math.floor(x/16);
  for (let t=0;t<idx.length;t+=3) {
    const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3;
    if (Math.abs(n[a+1])>.07) continue;
    const x0=cell(Math.min(p[a],p[b],p[c])-.08),x1=cell(Math.max(p[a],p[b],p[c])+.08);
    const z0=cell(Math.min(p[a+2],p[b+2],p[c+2])-.08),z1=cell(Math.max(p[a+2],p[b+2],p[c+2])+.08);
    for(let i=x0;i<=x1;i++) for(let j=z0;j<=z1;j++) {
      const k=key(i,j);
      if(!cells.has(k)) cells.set(k,[]);
      cells.get(k).push(t);
    }
  }
  return function supported(x,y,z,nx,nz) {
    const spans=cells.get(key(cell(x),cell(z)));
    if(!spans) return false;
    for(const t of spans) {
      const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3;
      if (nx*n[a]+nz*n[a+2]<.985) continue;
      const dx=x-p[a],dz=z-p[a+2],v=y-p[a+1];
      if (Math.abs(dx*nx+dz*nz)>.065) continue;
      const u=dx*nz-dz*nx;
      const r=(p[b]-p[a])*nz-(p[b+2]-p[a+2])*nx,s=p[b+1]-p[a+1];
      const l=(p[c]-p[a])*nz-(p[c+2]-p[a+2])*nx,h=p[c+1]-p[a+1];
      const det=r*h-s*l;
      if (Math.abs(det)<1e-6) continue;
      const i=(u*h-v*l)/det,j=(r*v-s*u)/det;
      if(i>=-.0001 && j>=-.0001 && i+j<=1.0001) return true;
    }
    return false;
  };
}

export function unitWriter(tx,tz,signs,fixtures,trades=[]) {
  let writer;
  const scene=new THREE.Scene(),door=doors(tx,tz,fixtures);
  scene.children.push(door);
  // Exercise the original sign, stair, pipe, hose and aging decisions
  // without starting a browser, loading a model or attaching to a player.
  const factory=make({...props,THREE,rnd,dress:api=>api,stub:()=>new THREE.BufferGeometry(),
    createStreetProps:({write,geometry,onDispose})=>{
      writer=write;
      const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial(),1);
      return {mesh,dispose(){onDispose();mesh.dispose();geometry.dispose();mesh.material.dispose();}};
    }});
  const api=factory.create({scene,streamer:{root:signRoot(signs,trades)}});
  const runs=['wall-unit-pipes','wall-unit-hoses'].map(name=>scene.children.find(m=>m.name===name));
  let next=0;
  const matrix=new THREE.Matrix4(),tint=new THREE.Color();
  // wr accepts an index in its display batch. Reuse a single scratch
  // matrix while the source tracks the indexes of its two cable runs.
  const slot={setMatrixAt:(_,m)=>api.mesh.setMatrixAt(0,m),setColorAt:(_,c)=>api.mesh.setColorAt(0,c)};
  const counts=[0,0];
  function instance(mesh,index,asset) {
    mesh.getMatrixAt(index,matrix);
    mesh.getColorAt(index,tint);
    const m=matrix.elements;
    if(m[5]===0) return;
    // The browser pairs the grille behind the AC and mirrors its Z scale.
    // Its own mesh is already facing out here. Emit only positive scales.
    const x=Math.hypot(m[0],m[2]),z=Math.hypot(m[8],m[10]);
    const row={asset,location:[(tz*1000-m[14])*100,(m[12]-tx*1000)*100,m[13]*100],
      yaw:Math.atan2(m[2],m[0])*180/Math.PI,scale:[z,x,m[5]]};
    if(asset!==barsAsset) row.fixtureTint=tint.toArray().map(v=>Math.round(v*255));
    return row;
  }
  return {
    write(it,result) {
      for(let i=0;i<runs.length;i++) counts[i]=runs[i].count;
      writer(it,next++,slot);
      const item=instance(api.mesh,0,it.s?barsAsset:unitAsset);
      if(!item) return;
      result.push(item);
      for(let i=0;i<runs.length;i++) {
        const m=runs[i];
        if(m.count===counts[i]) continue;
        const wire=instance(m,m.count-1,i===0?pipesAsset:hoseAsset);
        if(wire) result.push(wire);
      }
    },
    dispose(){api.dispose();}
  };
}

export function wallFixtures(ctx,walls,fixtures,stats) {
  const {tx,tz,coll,roads,signs,heightAt:H}=ctx;
  const source=make({...props,THREE,rnd}),rd=siteRoads(roads),out=[];
  const inside=(x,z)=>Math.floor(x/1000)===tx && Math.floor(z/1000)===tz;
  let writer;
  try {
    for(const [key,wall] of walls) {
      const [x,z]=key.split(',').map(Number);
      const own=coll.byChunk.get(key);
      if(!own?.length) continue;
      const bAt=sitePlacement(x,z,coll);
      const items=source.place({coll:own,rd,bAt,H,ter:inside});
      if(!items.length) continue;
      if(stats) stats.candidates+=items.length;
      const support=supportIndex(wall);
      for(const it of items) {
        if(!inside(it.x,it.z)) continue;
        const nx=Math.sin(it.yaw),nz=Math.cos(it.yaw);
        const half=it.s ? it.s[0]*.43 : .34, y=it.y+(it.s?it.s[1]*.5:.14);
        if (!support(it.x-half*nz,y,it.z+half*nx,nx,nz) ||
            !support(it.x+half*nz,y,it.z-half*nx,nx,nz)) continue;
        writer??=unitWriter(tx,tz,signs,fixtures,ctx.trades);
        writer.write(it,out);
      }
    }
    return out;
  } finally {writer?.dispose();}
}
