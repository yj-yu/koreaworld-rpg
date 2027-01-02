// Extend the nine inspection tiles without changing any live tile,
// street placement, camera, original model, collision or world coordinate.
import { Document } from '@gltf-transform/core';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { encodeMesh } from '../ue-mesh.mjs';
import { skylineMesh,skylineTiles } from './horizon-city.mjs';
import { distantMesh,encodeDistant,outerRadius } from './horizon-distant.mjs';
import { openLandscape } from './landscape.mjs';
import { bundle,surfaces } from './region.mjs';
import { manifest,validTile } from './terrain.mjs';
import { tileGeometry } from './tile-geometry.mjs';

const step=10,span=3*size,edgeCount=4*span/step;
const key=(x,z)=>x+','+z;
const edge=(x,z)=>x===-size || x===2*size || z===-size || z===2*size;

function mesh(bytes) {
  const v=bytes.readUInt32LE(4),n=bytes.readUInt32LE(8);
  if (bytes.toString('ascii',0,4)!=='KWM1' || bytes.readUInt32LE(12)!==14 ||
      !v || !n || n%3 || bytes.length!==16+56*v+4*n) throw Error('Invalid horizon input');
  return {v,n,vertices:new Float32Array(bytes.buffer,bytes.byteOffset+16,14*v),
    indices:new Uint32Array(bytes.buffer,bytes.byteOffset+16+56*v,n)};
}

// Keep exactly nine terrain sections. The additional vertices and their
// separate triangles share one existing material batch and no indices.
function extend(...parts) {
  const rows=parts.map(mesh);
  const v=rows.reduce((sum,r)=>sum+r.v,0),n=rows.reduce((sum,r)=>sum+r.n,0);
  const bytes=Buffer.alloc(16+56*v+4*n);
  bytes.write('KWM1');bytes.writeUInt32LE(v,4);
  bytes.writeUInt32LE(n,8);bytes.writeUInt32LE(14,12);
  const out=mesh(bytes);
  let vertex=0,index=0;
  for (const row of rows) {
    out.vertices.set(row.vertices,vertex*14);
    for (const i of row.indices) out.indices[index++]=vertex+i;
    vertex+=row.v;
  }
  return bytes;
}

const pair=(a,b)=>a<b?a+'|'+b:b+'|'+a;

// The first and last cells of a row can meet only at a corner. Derive
// ownership from the source atlas, never from the geometry being checked.
function rimPlan(tx,tz,radius,spacing) {
  const inside=new Set(),outside=new Set(),edges=new Set();
  const valid=(x,z)=>validTile(tx+x,tz+z);
  for (const sign of [-1,1]) {
    const side=sign*radius,far=side+sign,at=(side+(sign>0?1:0))*size;
    for(let j=-radius;j<=radius;j++) {
      function line(a,b,id) {
        let last;
        for(let k=0;k<=size;k+=spacing) {
          const p=id(j*size+k);
          if (a) inside.add(p);
          if (b) outside.add(p);
          if (a && b && last) edges.add(pair(last,p));
          last=p;
        }
      }
      line(valid(side,j),valid(far,j),v=>key(at,v));
      line(valid(j,side),valid(j,far),v=>key(v,at));
    }
    for(const k of [-1,1]) if(valid(far,k*(radius+1)))
      outside.add(key(at,(k*radius+(k>0?1:0))*size));
  }
  return {inside,outside,edges};
}

// At a coast the cover halo may have two owners. Use the exact inner
// vertex in both sections, including its normal, colour and water tags.
function matchRim(inner,outer,x,z,radius) {
  const rim=new Map(),limit=(radius+.5)*size*100;
  const {inside,outside,edges}=rimPlan(x,z,radius,100);
  for (const bytes of [inner,outer]) {
    const expected=bytes===inner?inside:outside;
    const {vertices:p,indices}=mesh(bytes);
    const byIndex=new Map(),missing=new Set(edges);
    for (let i=0;i<p.length;i+=14) {
      if (Math.max(Math.abs(p[i+1]-50000),Math.abs(p[i]+50000))!==limit) continue;
      const id=key(p[i+1]/100,-p[i]/100);
      if (!expected.delete(id)) throw Error('Unexpected 100 m terrain join');
      byIndex.set(i/14,id);
      if (bytes===inner) rim.set(id,p.subarray(i,i+14));
      else if (rim.has(id)) p.set(rim.get(id),i);
    }
    if (expected.size) throw Error('Incomplete 100 m terrain join');
    for (let i=0;i<indices.length && missing.size;i++) {
      const a=byIndex.get(indices[i]);
      if (!a) continue;
      const b=byIndex.get(indices[i%3===2?i-2:i+1]);
      if (b) missing.delete(pair(a,b));
    }
    if (missing.size) throw Error('Missing 100 m terrain edge');
  }
}

function encode(kind,part) {
  const doc=new Document(),scene=doc.createScene();
  tileGeometry(doc,doc.createBuffer(),scene,[0,0,0],true)('horizon',kind,part);
  const node=scene.listChildren()[0];
  return encodeMesh(node,node.getMesh().listPrimitives()[0]);
}

// A shared corner can have two fitted heights. Retain both owners of the
// ten-metre edges instead of averaging either one away.
function boundary(parts) {
  const rim=new Map(),segments=new Map();
  const tiles=parts.filter(p=>p.kind==='terrain');
  if (tiles.length!==9) throw Error('Missing inspection neighbourhood');
  for (const {bytes} of tiles) {
    const {v,vertices}=mesh(bytes),local=new Map();
    if (v!==(size/step+1)**2) throw Error('Expected original ten-metre terrain');
    for (let i=0;i<v;i++) {
      const x=vertices[14*i+1]/100,z=-vertices[14*i]/100;
      if (!edge(x,z)) continue;
      const id=key(x,z),point=vertices.subarray(14*i,14*i+14);
      local.set(id,point);
      if (!rim.has(id)) rim.set(id,point);
    }
    for (const [id,a] of local) {
      const x=a[1]/100,z=-a[0]/100;
      for (const next of [key(x+step,z),key(x,z+step)]) {
        const b=local.get(next);
        if (!b) continue;
        segments.set(id+'|'+next,[a,b]);
        segments.set(next+'|'+id,[b,a]);
      }
    }
  }
  if (rim.size!==edgeCount || segments.size!==2*edgeCount) throw Error('Incomplete terrain rim');
  return {rim,segments};
}

function terrainGrid(parts,ox,oz) {
  const {rim,segments}=boundary(parts);
  const {outside,edges}=rimPlan(ox/size,oz/size,1,step);
  const used=new Set();
  const shared=new Map(),patch=new Map(),fine=new Map(),cells=new Map();
  const pos=[],col=[],norm=[],idx=[],coast=[],landcover=[];
  let joined=0,cell;
  function precise(source) {
    if (!fine.has(source)) {
      const id=key(source[1]/100,-source[0]/100);
      if (!outside.has(id)) throw Error('Unexpected fine terrain join');
      used.add(id);
      const i=pos.length/3;
      fine.set(source,i);patch.set(i,source);
      pos.push(source[1]/100,source[2]/100,-source[0]/100);
      // Replaced with the exact original KWM1 vertex after conversion.
      norm.push(0,1,0);col.push(0,0,0);coast.push(0,0);landcover.push(255);
    }
    return fine.get(source);
  }
  function face(a,b,c) {
    idx.push(a,b,c);
    const x=Math.min(pos[3*a],pos[3*b],pos[3*c]),z=Math.min(pos[3*a+2],pos[3*b+2],pos[3*c+2]);
    const k=key(Math.floor(x/cell),Math.floor(z/cell));
    if (!cells.has(k)) cells.set(k,[]);
    cells.get(k).push([a,b,c]);
  }
  function stitch(A,B,C) {
    for (const [a,b,c] of [[A,B,C],[B,C,A],[C,A,B]]) {
      if (!patch.has(a) || !patch.has(b)) continue;
      let x=pos[3*a],z=pos[3*a+2],last=a;
      const dx=pos[3*b]-x,dz=pos[3*b+2]-z;
      if (Math.abs(dx)+Math.abs(dz)!==cell) continue;
      for (let i=0;i<cell/step;i++) {
        const from=key(x,z);
        x+=Math.sign(dx)*step;z+=Math.sign(dz)*step;
        const to=key(x,z),segment=segments.get(from+'|'+to);
        if (!segment || !edges.delete(pair(from,to))) throw Error('Missing fine terrain edge');
        const u=precise(segment[0]),v=precise(segment[1]);
        if (pos[last*3+1]!==pos[u*3+1]) face(last,u,c);
        face(u,v,c);last=v;joined++;
      }
      if (pos[last*3+1]!==pos[b*3+1]) face(last,b,c);
      return;
    }
    face(A,B,C);
  }
  function add(tile,values) {
    cell=size/(Math.sqrt(tile.pos.length/3)-1);
    if (!Number.isInteger(cell/step)) throw Error('Unsupported overview spacing');
    const ids=[];
    for (let i=0;i<tile.pos.length;i+=3) {
      const x=tile.pos[i]-ox,z=tile.pos[i+2]-oz,k=key(x,z);
      if (!shared.has(k)) {
        if (rim.has(k)) shared.set(k,precise(rim.get(k)));
        else {
          shared.set(k,pos.length/3);
          pos.push(x,tile.pos[i+1],z);
          norm.push(...tile.norm.subarray(i,i+3));
          col.push(...tile.col.subarray(i,i+3));
          landcover.push(tile.landcover?.[i/3]??255);
          coast.push(values?.[2*i/3]??0,values?.[2*i/3+1]??0);
        }
      }
      ids.push(shared.get(k));
    }
    for (let i=0;i<tile.idx.length;i+=3)
      stitch(ids[tile.idx[i]],ids[tile.idx[i+1]],ids[tile.idx[i+2]]);
  }
  // Sample the actual triangles, including the fine fan and original
  // diagonals. No second elevation model for distant building feet.
  function heightAt(x,z) {
    const k=key(Math.floor(x/cell),Math.floor(z/cell));
    for (const [a,b,c] of cells.get(k)??[]) {
      const x0=pos[3*a],z0=pos[3*a+2],y0=pos[3*a+1];
      const u=pos[3*b]-x0,v=pos[3*b+2]-z0,w=pos[3*c]-x0,t=pos[3*c+2]-z0,d=u*t-v*w;
      if (!d) continue;
      const l=((x-x0)*t-(z-z0)*w)/d,m=((z-z0)*u-(x-x0)*v)/d;
      if (l>=-1e-7 && m>=-1e-7 && l+m<=1.0000001)
        return y0*(1-l-m)+pos[3*b+1]*l+pos[3*c+1]*m;
    }
  }
  function finish() {
    if (edges.size || used.size!==outside.size) throw Error('Incomplete horizon seam');
    const bytes=encode('terrain',{pos:Float32Array.from(pos),col:Float32Array.from(col),landcover:Uint8Array.from(landcover),
      norm:Float32Array.from(norm),coast:Float32Array.from(coast),idx:Uint32Array.from(idx)});
    const {vertices}=mesh(bytes);
    for (const [i,vertex] of patch) vertices.set(vertex,i*14);
    return bytes;
  }
  return {add,heightAt,finish,get joined(){return joined;}};
}

export async function horizonRing(input,x,z,radius) {
  if (input.toString('ascii',0,4)!=='KWR1' || input.readInt32LE(4)!==x || input.readInt32LE(8)!==z ||
      !Number.isInteger(radius) || radius<2 || radius>12) throw Error('Invalid inspection tile');
  const parts=[];
  let cursor=16;
  for (let i=0;i<input.readUInt32LE(12);i++) {
    const kind=surfaces[input.readUInt32LE(cursor)],length=input.readUInt32LE(cursor+4);
    if (!kind || !length) throw Error('Invalid inspection surface');
    parts.push({kind,bytes:input.subarray(cursor+8,cursor+8+length)});
    cursor+=8+length;
  }
  if (cursor!==input.length) throw Error('Truncated inspection tile');
  const ox=x*size,oz=z*size,grid=terrainGrid(parts,ox,oz),blocks=[];
  const landscape=await openLandscape();
  try {
    await landscape.ground.prepare(x,z,outerRadius);
    const {korea}=landscape.map;
    const skyline=skylineTiles(manifest,korea);
    // A pre-cover pack used alpha 1 for every terrain vertex. A fresh
    // tagged ring must never interpolate that sentinel into a crop band.
    // Keep this entire extension in the incoming pack's representation.
    const tagged=parts.some(p=>p.kind==='terrain' && mesh(p.bytes).vertices[13]!==1);
    function ground(i,j,weight) {
      const tile=landscape.ground(i,j,weight);
      if(!tagged) tile.landcover=undefined;
      return tile;
    }
    // The nine close tiles can still use the original offline overview.
    // Ease in the higher-resolution elevation over the next five cells.
    const blend=(px,pz)=>{
      const d=Math.max(Math.abs(px-ox-size*.5),Math.abs(pz-oz-size*.5))-span*.5;
      const t=Math.min(1,Math.max(0,d/500));
      return t*t*(3-2*t);
    };
    for (let i=x-radius;i<=x+radius;i++) for (let j=z-radius;j<=z+radius;j++) {
      if (Math.max(Math.abs(i-x),Math.abs(j-z))<=1 || !validTile(i,j)) continue;
      const tile=ground(i,j,blend);
      grid.add(tile,tile.coast);
      // Preserve the next ranked real lots at the transition to the
      // nine detailed tiles. Limit even the densest city to 16*4*24
      // additional silhouettes and keep the existing single wall batch.
      const extra=Math.max(Math.abs(i-x),Math.abs(j-z))===2?24:0;
      blocks.push(...await skyline(i,j,extra));
    }
    const terrain=grid.finish(),base=parts.find(p=>p.kind==='terrain');
    const distant=encodeDistant(await distantMesh(ground,x,z,radius,outerRadius));
    matchRim(terrain,distant,x,z,radius);
    base.bytes=extend(base.bytes,terrain,distant);
    const surfaces=parts.filter(p=>p.kind==='terrain').map(p=>mesh(p.bytes));
    const city=skylineMesh(blocks,ox,oz,grid.heightAt,surfaces);
    if (city.idx.length) parts.push({kind:'wall',bytes:encode('wall',city)});
    return {packed:bundle(x,z,parts),buildings:city.buildings,edges:grid.joined};
  } finally {landscape.close();}
}
