// Presentation only. Read the same elevation, land cover, skyline, roads,
// building shapes and night windows as the game. No actors or collisions.
import { Matrix3,Matrix4,Scene,Vector3 } from 'three';
import { Document } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { initTerrainOverview,getTerrainOverview,buildHLODMesh,buildOvMesh,
  fillGridIdx,tCol } from '../../../src/streamer.js';
import { TERRAIN_TILE_SIZE as side,quadFlip } from '../../../src/chunk-format.js';
import { windowBuildingSeed,windowUvOffset } from '../../../src/night-windows.js';
import { encodeMesh } from '../ue-mesh.mjs';
import { shoreChannels } from '../surface.mjs';
import { writeCurrents } from '../current.mjs';
import { openMap,manifest,validTile } from './terrain.mjs';
import { bundle } from './region.mjs';
import { placements,landmarks,landmarkTerrain } from './landmarks.mjs';
import { tileGeometry } from './tile-geometry.mjs';
import { forest } from './trees.mjs';
import { localWorker } from './local-worker.mjs';
import { readFileSync } from './build-inputs.mjs';

const read=file=>readFileSync(new URL('../../../public/'+file,import.meta.url));
const data=file=>Uint8Array.from(read(file)).buffer;
const silhouettes=new Set(landmarks.filter(site=>site.height>=32 || site.radius>=55).map(site=>site.id));
const key=(x,z)=>x+'_'+z;
const up=new Vector3(0,1,0);

// A narrow stream often falls between the vertices of the 10 m grid.
// Lock every triangle touched by its bounds and its immediate neighbours,
// including the dry side. Preserve all original shoreline UVs and vertices.
export function protectedVertices(mesh,land) {
  const {pos,lake}=mesh;
  const locks=new Uint8Array(pos.length/3);
  if (!lake?.idx.length) return locks;
  const grid=101, step=side/(grid-1);
  if (pos.length!==grid*grid*3) return locks.fill(1);
  for(let v=0;v<locks.length;v++) if (land?.[2*v+1]) locks[v]=1;
  const p=lake.pos;
  for(let i=0;i<lake.idx.length;i+=3) {
    const a=lake.idx[i]*3,b=lake.idx[i+1]*3,c=lake.idx[i+2]*3;
    const x0=Math.max(0,Math.floor((Math.min(p[a],p[b],p[c])-pos[0])/step)-1);
    const x1=Math.min(grid-1,Math.ceil((Math.max(p[a],p[b],p[c])-pos[0])/step)+1);
    const z0=Math.max(0,Math.floor((Math.min(p[a+2],p[b+2],p[c+2])-pos[2])/step)-1);
    const z1=Math.min(grid-1,Math.ceil((Math.max(p[a+2],p[b+2],p[c+2])-pos[2])/step)+1);
    if (x0<=x1) for(let z=z0;z<=z1;z++) locks.fill(1,z*grid+x0,z*grid+x1+1);
  }
  return locks;
}

export async function simplifyTerrain(mesh,land) {
  await MeshoptSimplifier.ready;
  const {pos,idx,col,norm}=mesh,locks=protectedVertices(mesh,land);
  const indices=idx instanceof Uint32Array?idx:Uint32Array.from(idx);
  // Work in local metres. The absolute coordinates of Jeju are six digits.
  const local=pos.map((v,i)=>v-(i%3===1?0:pos[i%3]));
  const [tri,error]=MeshoptSimplifier.simplifyWithAttributes(indices,local,3,
    col,3,[2,2,2],locks,Math.floor(indices.length/24)*3,.45,['LockBorder','ErrorAbsolute']);
  if (!tri.length || !(error<=.451)) throw Error('Invalid terrain reduction');
  const [remap,count]=MeshoptSimplifier.compactMesh(tri);
  function take(source,stride) {
    if (!source) return;
    const dest=new Float32Array(count*stride);
    for (let i=0;i<remap.length;i++) if (remap[i]<count)
      for(let j=0;j<stride;j++) dest[remap[i]*stride+j]=source[i*stride+j];
    return dest;
  }
  return {pos:take(pos,3),norm:take(norm,3),col:take(col,3),
    shore:take(land,2),idx:tri,error};
}

function overview(map) {
  // Take Seoul samples from the original 100 m mesh, including diagonals
  // along the water. Elsewhere sample the game's national relief.
  const scene=new Scene(),ov=getTerrainOverview(),cell=ov.cell;
  const {mesh}=buildOvMesh(scene,ov,{name:'relief'});
  const attr=mesh.geometry.attributes;
  const n=side/cell+1;
  if (!Number.isSafeInteger(n) || n<=1 || n>101) throw Error('Incompatible height grid');
  const sample=(x,z)=>{
    const i=(x-ov.x0)/cell,j=(z-ov.z0)/cell;
    if(Number.isInteger(i)&&Number.isInteger(j)&&i>=0&&j>=0&&i<ov.nx&&j<ov.nz)
      return j*ov.nx+i;
    return -1;
  };
  function height(x,z) {
    const a=sample(x,z);
    return a>=0?attr.position.getY(a):map.korea.macroHeightAt(x,z)-3.2;
  }
  return (tx,tz)=>{
    const pos=new Float32Array(3*n*n),col=new Float32Array(pos.length),norm=new Float32Array(pos.length);
    const cv=new Uint8Array(n*n),heights=new Float32Array(n*n),gc=[],p=new Vector3();
    for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
      const x=tx*side+i*cell,z=tz*side+j*cell,k=j*n+i,a=sample(x,z);
      if (a>=0) {
        for (const [source,dest] of [[attr.position,pos],[attr.normal,norm],[attr.color,col]])
          dest.set(source.array.subarray(a*3,a*3+3),k*3);
        heights[k]=ov.heights[a];cv[k]=ov.cover[a];
      } else {
        const y=height(x,z);
        cv[k]=map.korea.macroCoverAt(x,z);heights[k]=y;
        const dx=height(x+cell,z)-height(x-cell,z),dz=height(x,z+cell)-height(x,z-cell);
        pos.set([x,cv[k]===3?-4.4:y,z],3*k);
        if (cv[k]===3) up.toArray(norm,3*k);
        else p.set(-dx,2*cell,-dz).normalize().toArray(norm,3*k);
        tCol(col,3*k,cv[k],Math.hypot(dx,dz)/(2*cell),y+3.2,x,z,
          x/cell,z/cell,.94,.12,gc,.35,2.4,1300,500,.56);
      }
    }
    const idx=new Uint32Array(6*(n-1)*(n-1));
    fillGridIdx(idx,n-1,n-1,(i,j)=>quadFlip(heights,cv,j*n+i,n));
    return {pos,col,norm,idx};
  };
}

function skyline() {
  if (!manifest.hlod) return ()=>null;
  const source=buildHLODMesh(new Scene(),data(manifest.hlod.file));
  if(!source) return ()=>null;
  const boxes=source.mesh,tiles=new Map();
  const v=new Vector3(),m=new Matrix4(),nm=new Matrix3(),c=boxes.instanceColor;
  for(let i=0;i<boxes.count;i++) {
    boxes.getMatrixAt(i,m);v.setFromMatrixPosition(m);
    const id=key(Math.floor(v.x/side),Math.floor(v.z/side));
    if(!tiles.has(id)) tiles.set(id,[]);
    tiles.get(id).push(i);
  }
  const {position,normal}=boxes.geometry.attributes,order=boxes.geometry.index.array;
  return (tx,tz)=>{
    const list=tiles.get(key(tx,tz));
    if (!list) return null;
    const count=position.count*list.length;
    const pos=new Float32Array(3*count),col=new Float32Array(3*count),norm=new Float32Array(3*count);
    const uv=new Float32Array(2*count),idx=new Uint32Array(order.length*list.length);
    let start=0,offset=0;
    for (const i of list) {
      boxes.getMatrixAt(i,m);nm.getNormalMatrix(m);
      v.setFromMatrixPosition(m);
      const seed=windowBuildingSeed(v.x,v.z),kind=Math.round(c.getZ(i)*32768)&7;
      const office=kind===3 || kind===7;
      const row=windowUvOffset(seed,office);
      const a=m.elements,w=Math.hypot(a[0],a[2]),d=Math.hypot(a[8],a[10]);
      // The overview has no surveyed window bays. Keep the block's
      // original transform, colour and use, and estimate the grid only.
      const floors=Math.max(1,Math.round((a[5]-1.5)/(office?3.8:3)));
      for(let j=0;j<position.count;j++) {
        const k=start+j;
        v.fromBufferAttribute(position,j).applyMatrix4(m).toArray(pos,3*k);
        v.fromBufferAttribute(normal,j).applyNormalMatrix(nm).toArray(norm,3*k);
        col.set([c.getX(i),c.getY(i),c.getZ(i)],3*k);
        if (!normal.getY(j)) {
          uv[2*k]=(normal.getX(j)?(position.getZ(j)+.5)*d:(position.getX(j)+.5)*w)/(office?1.6:2.5);
          uv[2*k+1]=row+floors*(position.getY(j)*a[5]-1.5)/(a[5]-1.5);
        }
      }
      for (const index of order) idx[offset++]=start+index;
      start+=position.count;
    }
    return {pos,norm,col,uv,idx,buildings:list.length};
  };
}

function geometry(tx,tz) {
  const doc=new Document(),scene=doc.createScene(),buffer=doc.createBuffer();
  const add=tileGeometry(doc,buffer,scene,[tx*side,0,tz*side],true);
  function finish() {
    const parts=[];
    scene.traverse(node=>{
      for(const p of node.getMesh()?.listPrimitives()??[])
        parts.push({kind:p.getMaterial().getName(),bytes:encodeMesh(node,p)});
    });
    const water=parts.filter(p=>p.kind==='water');
    if (water.length) writeCurrents(water.map(p=>p.bytes));
    return bundle(tx,tz,parts);
  }
  return {add,finish};
}

export async function openLandscape() {
  initTerrainOverview(manifest.grid,data(manifest.terrain.overview));
  const map=await openMap();
  let dispatch;
  try {
    const ground=overview(map),city=skyline();
    async function render(tx,tz,level) {
      if(!validTile(tx,tz) || ![1,2].includes(level)) throw Error('Invalid landscape request');
      const {add,finish}=geometry(tx,tz);
      if(level===1) {
        const relief=await landmarkTerrain(tx,tz,ground),blocks=city(tx,tz);
        add('relief','terrain',relief);
        add('skyline','wall',blocks);
        const instances=placements(tx,tz,relief).filter(row=>silhouettes.has(row.id));
        return {bytes:finish(),instances,buildings:blocks?.buildings??0};
      }
      const tile=await map.mesh(tx,tz);
      if(!tile.pos?.length) return;
      const {land,stream}=shoreChannels(tile);
      const detail=await simplifyTerrain(tile,land);
      add('terrain','terrain',detail,detail.shore);
      add('lake','water',tile.lake,stream);
      dispatch??=await localWorker(manifest);
      const stands=[];
      for(let x=2*tx;x<=2*tx+1;x++) for(let z=2*tz;z<=2*tz+1;z++) {
        const cell=await map.cell(x,z,'mid');
        const chunk=await dispatch({type:'build',id:1,lod:'mid',...cell},'built');
        map.clearTrees(chunk);
        const {trees0Mats,trees1Mats}=chunk;
        if (trees0Mats?.length || trees1Mats?.length) stands.push({x,z,trees0Mats,trees1Mats});
        for(const group of ['road','wall','glass','shop','det'])
          add(group+'_'+x+'_'+z,group,chunk[group]);
      }
      let trees,treeIssue;
      try { trees=forest(tx,tz,detail,tile.lake,stands); }
      catch (e) { treeIssue=e.message; }
      return {bytes:finish(),instances:placements(tx,tz,tile),trees:trees?.bytes,treeCounts:trees?.counts,treeIssue,
        terrain:detail.idx.length/3,full:tile.idx.length/3,error:detail.error};
    }
    return {render,ground,city,map,close:map.restore};
  } catch (e) {map.restore();throw e;}
}
