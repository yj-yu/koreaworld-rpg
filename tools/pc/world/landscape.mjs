// Presentation only. Read the same elevation, land cover, skyline, roads,
// building shapes and night windows as the game. No actors or collisions.
import { Scene,Vector3 } from 'three';
import { Document } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { initTerrainOverview,getTerrainOverview,buildOvMesh,
  fillGridIdx,tCol } from '../../../src/streamer.js';
import { TERRAIN_TILE_SIZE as side,quadFlip,quadH } from '../../../src/chunk-format.js';
import { encodeMesh } from '../ue-mesh.mjs';
import { shoreChannels } from '../surface.mjs';
import { writeCurrents } from '../current.mjs';
import { openMap,manifest,validTile } from './terrain.mjs';
import { bundle } from './region.mjs';
import { placements,landmarks,landmarkTerrain } from './landmarks.mjs';
import { tileGeometry } from './tile-geometry.mjs';
import { forest } from './trees.mjs';
import { treeClearance } from './tree-clearance.mjs';
import { localWorker } from './local-worker.mjs';
import { readFileSync } from './build-inputs.mjs';
import { bakedSkyline,regionalTile,skylineMesh } from './horizon-city.mjs';
import { horizonRelief } from './horizon-relief.mjs';
import { northernRelief } from './horizon-north.mjs';
import { coastChannels } from './coast.mjs';
import { landcover } from './landcover.mjs';

const read=file=>readFileSync(new URL('../../../public/'+file,import.meta.url));
const data=file=>Uint8Array.from(read(file)).buffer;
const silhouettes=new Set(landmarks.filter(site=>site.height>=32 || site.radius>=55).map(site=>site.id));
const up=new Vector3(0,1,0);

// A narrow stream often falls between the vertices of the 10 m grid.
// Lock every triangle touched by its bounds and its immediate neighbours,
// including the dry side. Preserve all original shoreline UVs and vertices.
export function protectedVertices(mesh,land) {
  const {pos,lake}=mesh;
  const locks=new Uint8Array(pos.length/3);
  if (mesh.coast) for (let i=0;i<locks.length;i++)
    if (Math.abs(mesh.coast[2*i])<15) locks[i]=1;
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
    const dest=new source.constructor(count*stride);
    for (let i=0;i<remap.length;i++) if (remap[i]<count)
      for(let j=0;j<stride;j++) dest[remap[i]*stride+j]=source[i*stride+j];
    return dest;
  }
  return {pos:take(pos,3),norm:take(norm,3),col:take(col,3),
    shore:take(land,2),coast:take(mesh.coast,2),landcover:take(mesh.landcover,1),idx:tri,error};
}

function overview(map,folder) {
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
  const region=horizonRelief(manifest.origin,map.korea,folder),north=northernRelief(map);
  const water=(x,z)=>north.water(x,z)??region.water(x,z);
  function ground(tx,tz,blend) {
    const pos=new Float32Array(3*n*n),col=new Float32Array(pos.length),norm=new Float32Array(pos.length);
    const cv=new Uint8Array(n*n),heights=new Float32Array(n*n),gc=[],p=new Vector3();
    const halo=2,w=n+2*halo,ox=tx*side,oz=tz*side;
    const local=sample(ox,oz)>=0 && sample(ox+side,oz+side)>=0;
    const cover=new Uint8Array(w*w),grid=new Float32Array(w*w);
    if (!local) {
      region.begin(ox,oz);
      for (let j=0;j<w;j++) for (let i=0;i<w;i++) {
        const x=ox+(i-halo)*cell,z=oz+(j-halo)*cell,k=j*w+i,a=sample(x,z);
        if (a>=0) {grid[k]=attr.position.getY(a);cover[k]=ov.cover[a];continue;}
        const raw=map.korea.north && north.point(x,z);
        [grid[k],cover[k]]=raw??region.point(x,z,blend?.(x,z)??1);
      }
    }
    for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
      const x=tx*side+i*cell,z=tz*side+j*cell,k=j*n+i,a=sample(x,z);
      if (a>=0) {
        for (const [source,dest] of [[attr.position,pos],[attr.normal,norm],[attr.color,col]])
          dest.set(source.array.subarray(a*3,a*3+3),k*3);
        heights[k]=ov.heights[a];cv[k]=ov.cover[a];
      } else {
        const q=(j+halo)*w+i+halo,y=grid[q];
        cv[k]=cover[q];heights[k]=y;
        const dx=grid[q+1]-grid[q-1],dz=grid[q+w]-grid[q-w];
        pos.set([x,y,z],3*k);
        if (cv[k]===3) up.toArray(norm,3*k);
        else p.set(-dx,2*cell,-dz).normalize().toArray(norm,3*k);
        tCol(col,3*k,cv[k],Math.hypot(dx,dz)/(2*cell),y+3.2,x,z,
          x/cell,z/cell,.94,.12,gc,.35,2.4,1300,500,.56);
      }
    }
    const idx=new Uint32Array(6*(n-1)*(n-1));
    fillGridIdx(idx,n-1,n-1,(i,j)=>quadFlip(heights,cv,j*n+i,n));
    const coast=local ? undefined : coastChannels({pos},{cover,n:w,cell,halo},map.korea.north?water:region.water,manifest.origin);
    return {pos,col,norm,idx,coast,landcover:landcover({cover:cv,n})};
  }
  return Object.assign(ground,{prepare:north.prepare});
}

// The authored HLOD keeps its own centres, heights, yaws and paint.
// Use the very same visible five faces as the inspection renderer.
function skyline(ground) {
  const baked=bakedSkyline(manifest);
  return (tx,tz,relief)=>{
    const blocks=baked(tx,tz);
    if(!blocks?.length) return null;
    relief??=ground(tx,tz);
    return skylineMesh(blocks,tx*side,tz*side,reliefHeight(relief),[relief]);
  };
}

// Overview cells already have a regular grid and an explicit diagonal.
// Sample it directly instead of indexing the entire tile at street density.
function reliefHeight({pos,idx}) {
  const n=Math.sqrt(pos.length/3),width=n-1,step=side/width;
  return (x,z)=>{
    if (x<0 || z<0 || x>side || z>side) return;
    const i=Math.min(width-1,Math.floor(x/step)),j=Math.min(width-1,Math.floor(z/step));
    const k=j*n+i,a=3*k+1,c=a+3*n,flip=idx[6*(j*width+i)+2]===k+n+1;
    return quadH(pos[a],pos[a+3],pos[c],pos[c+3],x/step-i,z/step-j,flip);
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

export async function openLandscape({terrainFolder}={}) {
  initTerrainOverview(manifest.grid,data(manifest.terrain.overview));
  const map=await openMap();
  let dispatch;
  try {
    const ground=overview(map,terrainFolder),city=skyline(ground);
    async function render(tx,tz,level) {
      if(!validTile(tx,tz) || ![1,2].includes(level)) throw Error('Invalid landscape request');
      const {add,finish}=geometry(tx,tz);
      if(level===1) {
        const relief=await landmarkTerrain(tx,tz,async(x,z)=>{
          await ground.prepare(x,z);
          return ground(x,z);
        });
        add('relief','terrain',relief);
        let blocks=city(tx,tz,relief);
        if (blocks) add('skyline','wall',blocks,null,[0,0,0]);
        else {
          const lots=await regionalTile(manifest,map.korea,tx,tz);
          if (lots.length) {
            // Match the owning tile of the later District replacement.
            // Subtract the origin before rounding to Float32, even on Jeju.
            const local=lots.filter(b=>Math.floor(b.cx/side)===tx && Math.floor(b.cz/side)===tz);
            blocks=skylineMesh(local,tx*side,tz*side,reliefHeight(relief),[relief]);
            add('skyline','wall',blocks,null,[0,0,0]);
          }
        }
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
      const stands=[],clearance=treeClearance();
      for(let x=2*tx;x<=2*tx+1;x++) for(let z=2*tz;z<=2*tz+1;z++) {
        const cell=await map.cell(x,z,'mid');
        const job={type:'build',id:1,lod:'mid',...cell};
        const chunk=await dispatch(job,'built');
        map.clearTrees(chunk);
        const {trees0Mats,trees1Mats}=chunk;
        clearance.chunk(chunk,job.ch);
        clearance.stand(trees0Mats);
        clearance.stand(trees1Mats);
        if (trees0Mats?.length || trees1Mats?.length) stands.push({x,z,trees0Mats,trees1Mats});
        for(const group of ['road','wall','glass','shop','det'])
          add(group+'_'+x+'_'+z,group,chunk[group]);
      }
      let trees,treeIssue;
      try {
        await clearance.finish({tx,tz,map,send:dispatch,lod:'mid'});
        trees=forest(tx,tz,detail,tile.lake,stands,clearance.hidden);
      }
      catch (e) { treeIssue=e.message; }
      return {bytes:finish(),instances:placements(tx,tz,tile),trees:trees?.bytes,treeCounts:trees?.counts,treeIssue,
        terrain:detail.idx.length/3,full:tile.idx.length/3,error:detail.error};
    }
    return {render,ground,city,map,close:map.restore};
  } catch (e) {map.restore();throw e;}
}
